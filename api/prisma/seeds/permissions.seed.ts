import type { PrismaClient } from '../../src/generated/prisma/client';
import { PERMISSIONS, type PermissionCode } from '../../src/auth/permission-catalog';

export async function seedPermissions(
  prisma: PrismaClient,
): Promise<Record<PermissionCode, string>> {
  const map = {} as Record<string, string>;

  for (const permission of PERMISSIONS) {
    const record = await prisma.permission.upsert({
      where: { code: permission.code },
      update: {
        name: permission.name,
        module: permission.module,
        action: permission.action,
        isActive: true,
      },
      create: {
        code: permission.code,
        name: permission.name,
        module: permission.module,
        action: permission.action,
        isActive: true,
      },
    });
    map[permission.code] = record.id;
  }

  return map;
}
