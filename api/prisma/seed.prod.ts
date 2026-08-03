import { config } from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { seedClinic } from './seeds/clinic.seed';
import { seedPermissions } from './seeds/permissions.seed';
import { seedRoles } from './seeds/roles.seed';
import { deleteTestUsers, seedProductionUsers } from './seeds/prod-users.seed';

config();

async function main() {
  const adapter = new PrismaPg({
    host: process.env.POSTGRES_HOST!,
    port: Number(process.env.POSTGRES_PORT) || 5432,
    user: process.env.POSTGRES_USERNAME!,
    password: process.env.POSTGRES_PASSWORD!,
    database: process.env.POSTGRES_DATABASE!,
  });

  const prisma = new PrismaClient({ adapter });

  console.log('=== DentalCore Production Seed ===\n');

  const clinicId = await seedClinic(prisma);
  console.log(`  Clinic: ready`);

  const permissionIds = await seedPermissions(prisma);
  console.log(`  Permissions: ${Object.keys(permissionIds).length}`);

  const roleIds = await seedRoles(prisma, permissionIds);
  console.log(`  Roles: ${Object.keys(roleIds).length}`);

  let removedTestUsers = 0;
  try {
    removedTestUsers = await deleteTestUsers(prisma);
  } catch (err) {
    console.warn(`  Test user cleanup skipped: ${(err as Error).message}`);
  }
  if (removedTestUsers > 0) {
    console.log(`  Removed test users (.test): ${removedTestUsers}`);
  }

  const userIds = await seedProductionUsers(prisma, roleIds);
  console.log(`  Users: ${Object.keys(userIds).length}`);

  console.log('\n=== Production Seed Complete ===');

  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
