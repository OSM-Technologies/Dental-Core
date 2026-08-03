import type { PrismaClient } from '../../src/generated/prisma/client';
import * as bcrypt from 'bcrypt';
import { ROLE_CODES } from './constants';

export interface ProdUserDef {
  email: string;
  firstName: string;
  lastName: string;
  passwordEnv: string;
  roleCode: string;
  staffRole: string;
  specialty: string | null;
}

export const PROD_USERS: ProdUserDef[] = [
  {
    email: 'admin@dentalcore.mx',
    firstName: 'Admin',
    lastName: 'DentalCore',
    passwordEnv: 'SEED_ADMIN_PASSWORD',
    roleCode: ROLE_CODES.ADMIN,
    staffRole: 'CHIEF ADMINISTRATOR',
    specialty: null,
  },
  {
    email: 'luis@dentalcore.mx',
    firstName: 'Luis',
    lastName: 'Hernandez',
    passwordEnv: 'SEED_DENTIST_PASSWORD',
    roleCode: ROLE_CODES.DENTIST,
    staffRole: 'DENTIST',
    specialty: 'ODONTOLOGIA_GENERAL',
  },
  {
    email: 'carlos@dentalcore.mx',
    firstName: 'Carlos',
    lastName: 'Martinez',
    passwordEnv: 'SEED_DENTIST2_PASSWORD',
    roleCode: ROLE_CODES.DENTIST,
    staffRole: 'DENTIST',
    specialty: 'ENDODONCIA',
  },
  {
    email: 'jessica@dentalcore.mx',
    firstName: 'Jessica',
    lastName: 'Ramirez',
    passwordEnv: 'SEED_RECEPTION_PASSWORD',
    roleCode: ROLE_CODES.RECEPTIONIST,
    staffRole: 'RECEPTIONIST',
    specialty: null,
  },
  {
    email: 'alondra@dentalcore.mx',
    firstName: 'Alondra',
    lastName: 'Sanchez',
    passwordEnv: 'SEED_ASSISTANT_PASSWORD',
    roleCode: ROLE_CODES.ASSISTANT,
    staffRole: 'ASSISTANT',
    specialty: null,
  },
  {
    email: 'marco@dentalcore.mx',
    firstName: 'Marco',
    lastName: 'Torres',
    passwordEnv: 'SEED_INVENTORY_LAB_PASSWORD',
    roleCode: ROLE_CODES.INVENTORY_LAB_MANAGER,
    staffRole: 'INVENTORY_LAB_MANAGER',
    specialty: null,
  },
  {
    email: 'colunga@dentalcore.mx',
    firstName: 'Julio',
    lastName: 'Colunga',
    passwordEnv: 'SEED_DENTIST3_PASSWORD',
    roleCode: ROLE_CODES.DENTIST,
    staffRole: 'DENTIST',
    specialty: 'ORTODONCIA',
  },
  {
    email: 'jorge@dentalcore.mx',
    firstName: 'Jorge',
    lastName: 'Rivas',
    passwordEnv: 'SEED_AUDITOR_PASSWORD',
    roleCode: ROLE_CODES.AUDITOR,
    staffRole: 'AUDITOR',
    specialty: null,
  },
];

function resolvePassword(def: ProdUserDef): string {
  const password = process.env[def.passwordEnv];
  if (!password) {
    throw new Error(
      `${def.passwordEnv} is required to seed production user ${def.email} (see .env.example)`,
    );
  }
  return password;
}

export async function seedProductionUsers(
  prisma: PrismaClient,
  roleIds: Record<string, string>,
): Promise<Record<string, string>> {
  const userMap: Record<string, string> = {};
  const clinic = await prisma.clinic.findFirst({ orderBy: { createdAt: 'asc' } });
  if (!clinic) throw new Error('Clinic not found; run seedClinic first');

  for (const def of PROD_USERS) {
    const existingUser = await prisma.user.findUnique({
      where: { email: def.email },
      select: { id: true },
    });

    const existingCredential = existingUser
      ? await prisma.credential.findUnique({
          where: { userId: existingUser.id },
          select: { id: true },
        })
      : null;

    // Only resolve/hash the seed password when creating a fresh credential.
    // Existing users keep whatever password they have (e.g. changed via UI).
    const needsSeedPassword = !existingUser || !existingCredential;
    const passwordHash = needsSeedPassword
      ? await bcrypt.hash(resolvePassword(def), 12)
      : null;

    const user = await prisma.user.upsert({
      where: { email: def.email },
      update: {
        firstName: def.firstName,
        lastName: def.lastName,
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
      create: {
        firstName: def.firstName,
        lastName: def.lastName,
        email: def.email,
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
        credential: needsSeedPassword
          ? {
              create: { passwordHash: passwordHash!, passwordChangedAt: new Date() },
            }
          : undefined,
      },
    });

    const credential = await prisma.credential.findUnique({
      where: { userId: user.id },
    });
    if (!credential && passwordHash) {
      await prisma.credential.create({
        data: { userId: user.id, passwordHash, passwordChangedAt: new Date() },
      });
    }

    const roleId = roleIds[def.roleCode];
    if (roleId) {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId } },
        update: {},
        create: { userId: user.id, roleId, assignedById: user.id },
      });
    }

    const staff = await prisma.staffMember.findFirst({
      where: { userId: user.id },
    });
    if (!staff) {
      await prisma.staffMember.create({
        data: {
          userId: user.id,
          clinicId: clinic.id,
          role: def.staffRole,
          specialty: def.specialty,
          status: 'ACTIVE',
          isActive: true,
        },
      });
    }

    userMap[def.email] = user.id;
  }

  return userMap;
}

export async function deleteTestUsers(prisma: PrismaClient): Promise<number> {
  const testUsers = await prisma.user.findMany({
    where: { email: { endsWith: '.test' } },
    select: { id: true },
  });
  if (testUsers.length === 0) return 0;

  const ids = testUsers.map((u) => u.id);

  const staff = await prisma.staffMember.findMany({
    where: { userId: { in: ids } },
    select: { id: true },
  });
  const staffIds = staff.map((s) => s.id);

  const [appointments, labOrders] = await Promise.all([
    prisma.appointment.count({ where: { staffId: { in: staffIds } } }),
    prisma.laboratoryOrder.count({ where: { staffId: { in: staffIds } } }),
  ]);
  if (appointments > 0 || labOrders > 0) {
    console.warn(
      `Skipping removal of ${ids.length} test users: they still own appointments/lab orders.`,
    );
    return 0;
  }

  await prisma.staffMember.deleteMany({ where: { userId: { in: ids } } });
  await prisma.credential.deleteMany({ where: { userId: { in: ids } } });
  await prisma.userRole.deleteMany({ where: { userId: { in: ids } } });
  await prisma.userPermission.deleteMany({ where: { userId: { in: ids } } });
  await prisma.session.deleteMany({ where: { userId: { in: ids } } });
  await prisma.auditLog.deleteMany({ where: { userId: { in: ids } } });

  const result = await prisma.user.deleteMany({ where: { id: { in: ids } } });
  return result.count;
}
