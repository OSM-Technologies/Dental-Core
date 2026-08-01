import { config } from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { seedClinic } from './seeds/clinic.seed';
import { seedPermissions } from './seeds/permissions.seed';
import { seedRoles } from './seeds/roles.seed';
import { seedUsers } from './seeds/users.seed';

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

  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log('Users already exist, skipping production seed.');
    await prisma.$disconnect();
    return;
  }

  console.log('=== DentalCore Production Seed ===\n');

  const clinicId = await seedClinic(prisma);
  console.log(`  Clinic: created`);

  const permissionIds = await seedPermissions(prisma);
  console.log(`  Permissions: ${Object.keys(permissionIds).length}`);

  const roleIds = await seedRoles(prisma, permissionIds);
  console.log(`  Roles: ${Object.keys(roleIds).length}`);

  const userIds = await seedUsers(prisma, roleIds);
  console.log(`  Users: ${Object.keys(userIds).length}`);

  console.log('\n=== Production Seed Complete ===');

  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
