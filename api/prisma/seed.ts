import { PrismaPg } from '@prisma/adapter-pg';
<<<<<<< HEAD
import { PrismaClient } from '../src/generated/prisma/client';
=======
import { PrismaClient } from '@prisma/client';
>>>>>>> feature/dashboard
import * as bcrypt from 'bcrypt';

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

  // Create admin user
  const passwordHash = await bcrypt.hash('Admin123!', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@dentalcore.com' },
    update: {},
    create: {
      firstName: 'Admin',
      lastName: 'DentalCore',
      email: 'admin@dentalcore.com',
      status: 'ACTIVE',
      credential: { create: { passwordHash } },
    },
  });

  // Create default clinic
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

  // Default business hours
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

  // Add admin as staff
  await prisma.staffMember.upsert({
    where: { id: '00000000-0000-0000-0000-000000000002' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000002',
      clinicId: clinic.id,
      userId: admin.id,
      role: 'CHIEF ADMINISTRATOR',
    },
  });

  console.log('Seed complete: admin user, clinic, hours, staff');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
