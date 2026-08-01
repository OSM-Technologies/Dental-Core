import type { PrismaClient } from '../../src/generated/prisma/client';
import * as bcrypt from 'bcrypt';
import { TEST_USERS, ROLE_CODES } from './constants';

export async function seedUsers(
  prisma: PrismaClient,
  roleIds: Record<string, string>,
): Promise<Record<string, string>> {
  const userMap: Record<string, string> = {};

  for (const u of TEST_USERS) {
    const passwordHash = await bcrypt.hash(u.password, 12);

    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        firstName: u.firstName,
        lastName: u.lastName,
        status: u.status,
        emailVerifiedAt: new Date(),
      },
      create: {
        id: u.id,
        firstName: u.firstName,
        lastName: u.lastName,
        email: u.email,
        status: u.status,
        emailVerifiedAt: new Date(),
        credential: { create: { passwordHash } },
      },
      include: { credential: true },
    });

    if (!user.credential) {
      await prisma.credential.upsert({
        where: { userId: user.id },
        update: { passwordHash },
        create: { userId: user.id, passwordHash },
      });
    }

    userMap[u.id] = user.id;
  }

  const adminUser = await prisma.user.findUnique({
    where: { email: TEST_USERS[0].email },
  });
  if (!adminUser) throw new Error('Admin user not found');

  const roleAssignments: {
    userId: string;
    roleCode: string;
    assignedById: string;
  }[] = [
    {
      userId: TEST_USERS[0].id,
      roleCode: ROLE_CODES.ADMIN,
      assignedById: adminUser.id,
    },
    {
      userId: TEST_USERS[1].id,
      roleCode: ROLE_CODES.DENTIST,
      assignedById: adminUser.id,
    },
    {
      userId: TEST_USERS[2].id,
      roleCode: ROLE_CODES.DENTIST,
      assignedById: adminUser.id,
    },
    {
      userId: TEST_USERS[3].id,
      roleCode: ROLE_CODES.DENTIST,
      assignedById: adminUser.id,
    },
    {
      userId: TEST_USERS[4].id,
      roleCode: ROLE_CODES.DENTIST,
      assignedById: adminUser.id,
    },
    {
      userId: TEST_USERS[5].id,
      roleCode: ROLE_CODES.RECEPTIONIST,
      assignedById: adminUser.id,
    },
    {
      userId: TEST_USERS[6].id,
      roleCode: ROLE_CODES.ASSISTANT,
      assignedById: adminUser.id,
    },
    {
      userId: TEST_USERS[7].id,
      roleCode: ROLE_CODES.INVENTORY_LAB_MANAGER,
      assignedById: adminUser.id,
    },
    {
      userId: TEST_USERS[8].id,
      roleCode: ROLE_CODES.AUDITOR,
      assignedById: adminUser.id,
    },
  ];

  for (const ra of roleAssignments) {
    const roleId = roleIds[ra.roleCode];
    if (!roleId) continue;
    const userId = userMap[ra.userId];
    const assignedById = userMap[ra.assignedById];
    if (!userId || !assignedById) continue;
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      update: {},
      create: { userId, roleId, assignedById },
    });
  }

  return userMap;
}
