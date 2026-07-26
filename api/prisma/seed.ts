import { config } from 'dotenv';

if (process.env.DOTENV_CONFIG_PATH) {
  config({ path: process.env.DOTENV_CONFIG_PATH });
} else {
  config();
}

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import * as bcrypt from 'bcrypt';
import { seedPermissions } from './seeds/permissions.seed';
import { seedRoles } from './seeds/roles.seed';
import { ROLE_CODES } from './seeds/constants';

const ROLE_USER_SEEDS = [
  {
    email: 'admin@dentalcore.com',
    firstName: 'Admin',
    lastName: 'DentalCore',
    password: 'Admin123!',
    roleCode: ROLE_CODES.ADMIN,
    staffId: '00000000-0000-0000-0000-000000000002',
    staffRole: 'CHIEF ADMINISTRATOR',
  },
  {
    email: 'dentist@dentalcore.com',
    firstName: 'Diana',
    lastName: 'Odontologa',
    password: 'Dentist123!',
    roleCode: ROLE_CODES.DENTIST,
    staffId: '00000000-0000-0000-0000-000000000031',
    staffRole: 'DENTIST',
    specialty: 'ODONTOLOGIA_GENERAL',
  },
  {
    email: 'assistant@dentalcore.com',
    firstName: 'Miguel',
    lastName: 'Asistente',
    password: 'Assistant123!',
    roleCode: ROLE_CODES.ASSISTANT,
    staffId: '00000000-0000-0000-0000-000000000032',
    staffRole: 'ASSISTANT',
  },
  {
    email: 'reception@dentalcore.com',
    firstName: 'Laura',
    lastName: 'Recepcion',
    password: 'Reception123!',
    roleCode: ROLE_CODES.RECEPTIONIST,
    staffId: '00000000-0000-0000-0000-000000000033',
    staffRole: 'RECEPTIONIST',
  },
  {
    email: 'inventory.lab@dentalcore.com',
    firstName: 'Sofia',
    lastName: 'Inventario',
    password: 'Inventory123!',
    roleCode: ROLE_CODES.INVENTORY_LAB_MANAGER,
    staffId: '00000000-0000-0000-0000-000000000034',
    staffRole: 'INVENTORY_LAB_MANAGER',
  },
  {
    email: 'auditor@dentalcore.com',
    firstName: 'Jorge',
    lastName: 'Auditor',
    password: 'Auditor123!',
    roleCode: ROLE_CODES.AUDITOR,
  },
] as const;

const adapter = new PrismaPg({
  host: process.env.POSTGRES_HOST!,
  port: Number(process.env.POSTGRES_PORT) || 5432,
  user: process.env.POSTGRES_USERNAME!,
  password: process.env.POSTGRES_PASSWORD!,
  database: process.env.POSTGRES_DATABASE!,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding DentalCore...');

  const permissionIds = await seedPermissions(prisma);
  const roleIds = await seedRoles(prisma, permissionIds);

  const clinic = await prisma.clinic.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'DentalCore',
      address: '742 Evergreen Terrace',
      city: 'Springfield',
      phone: '+52 449 123 4567',
      email: 'contacto@dentalcore.com',
      timezone: 'America/Mexico_City',
      smsEnabled: false,
      autoSyncEnabled: false,
      theme: 'light',
    },
  });

  await seedPermanentRoleUsers(roleIds, clinic.id);

  const hours = [
    { dayOfWeek: 1, openTime: '08:00', closeTime: '18:00' },
    { dayOfWeek: 2, openTime: '08:00', closeTime: '18:00' },
    { dayOfWeek: 3, openTime: '08:00', closeTime: '18:00' },
    { dayOfWeek: 4, openTime: '08:00', closeTime: '18:00' },
    { dayOfWeek: 5, openTime: '08:00', closeTime: '18:00' },
    { dayOfWeek: 6, openTime: '09:00', closeTime: '14:00' },
    { dayOfWeek: 0, openTime: '00:00', closeTime: '00:00', isClosed: true },
  ];

  for (const h of hours) {
    await prisma.businessHours.upsert({
      where: { clinicId_dayOfWeek: { clinicId: clinic.id, dayOfWeek: h.dayOfWeek } },
      update: h,
      create: { ...h, clinicId: clinic.id },
    });
  }

  console.log('Seed complete: clinic, hours, permanent role users, staff, PBAC');
  console.log('\nPermanent role users:');
  for (const user of ROLE_USER_SEEDS) {
    console.log(`  ${user.roleCode}: ${user.email} / ${user.password}`);
  }
}

async function seedPermanentRoleUsers(
  roleIds: Record<string, string>,
  clinicId: string,
) {
  let admin:
    | {
        id: string;
        email: string;
      }
    | null = null;

  for (const seed of ROLE_USER_SEEDS) {
    const roleId = roleIds[seed.roleCode];
    if (!roleId) throw new Error(`Role not seeded: ${seed.roleCode}`);

    const passwordHash = await bcrypt.hash(seed.password, 12);
    const user = await prisma.user.upsert({
      where: { email: seed.email },
      update: {
        firstName: seed.firstName,
        lastName: seed.lastName,
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
      create: {
        firstName: seed.firstName,
        lastName: seed.lastName,
        email: seed.email,
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
        credential: { create: { passwordHash } },
      },
      select: { id: true, email: true },
    });

    await prisma.credential.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id, passwordHash },
    });

    if (seed.roleCode === ROLE_CODES.ADMIN) admin = user;
  }

  if (!admin) throw new Error('Admin user not seeded');

  for (const seed of ROLE_USER_SEEDS) {
    const user = await prisma.user.findUnique({
      where: { email: seed.email },
      select: { id: true },
    });
    const roleId = roleIds[seed.roleCode];
    if (!user || !roleId) continue;

    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId } },
      update: { expiresAt: null },
      create: { userId: user.id, roleId, assignedById: admin.id },
    });

    if ('staffId' in seed) {
      const specialty = 'specialty' in seed ? seed.specialty : null;

      await prisma.staffMember.upsert({
        where: { id: seed.staffId },
        update: {
          clinicId,
          userId: user.id,
          role: seed.staffRole,
          specialty,
          status: 'ACTIVE',
          isActive: true,
        },
        create: {
          id: seed.staffId,
          clinicId,
          userId: user.id,
          role: seed.staffRole,
          specialty,
          status: 'ACTIVE',
          isActive: true,
        },
      });
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
