import type { PrismaClient } from '../../src/generated/prisma/client';
import { BASE_ROLE_DEFINITIONS } from '../../src/auth/permission-catalog';

export async function seedRoles(
  prisma: PrismaClient,
  permissionIds: Record<string, string>,
): Promise<Record<string, string>> {
  const roleMap: Record<string, string> = {};

  for (const definition of BASE_ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: { code: definition.code },
      update: {
        name: definition.name,
        description: definition.description,
        isSystem: definition.isSystem,
        isActive: true,
      },
      create: {
        code: definition.code,
        name: definition.name,
        description: definition.description,
        isSystem: definition.isSystem,
        isActive: true,
      },
    });
    roleMap[definition.code] = role.id;

    const desiredPermissionIds = definition.permissions
      .map((code) => permissionIds[code])
      .filter((id): id is string => Boolean(id));

    await prisma.rolePermission.deleteMany({
      where: {
        roleId: role.id,
        permissionId: { notIn: desiredPermissionIds },
      },
    });

    for (const permissionId of desiredPermissionIds) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId: role.id, permissionId },
        },
        update: {},
        create: { roleId: role.id, permissionId },
      });
    }
  }

  return roleMap;
}
