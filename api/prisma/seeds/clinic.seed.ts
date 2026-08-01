import type { PrismaClient } from '../../src/generated/prisma/client';
import { CLINIC_ID } from './constants';

export async function seedClinic(prisma: PrismaClient): Promise<string> {
  const clinic = await prisma.clinic.upsert({
    where: { id: CLINIC_ID },
    update: {},
    create: {
      id: CLINIC_ID,
      name: 'DentalCore Clinica Demo',
      address: 'Av. de la Salud 742, Col. Dental',
      city: 'Aguascalientes',
      state: 'Aguascalientes',
      zipCode: '20000',
      phone: '+52 449 123 4567',
      email: 'contacto@dentalcore.test',
      website: 'https://dentalcore.test',
      logoUrl: null,
      timezone: 'America/Mexico_City',
      smsEnabled: false,
      autoSyncEnabled: false,
      theme: 'light',
      isActive: true,
    },
  });

  const businessHours = [
    { dayOfWeek: 1, openTime: '08:00', closeTime: '18:00', isClosed: false },
    { dayOfWeek: 2, openTime: '08:00', closeTime: '18:00', isClosed: false },
    { dayOfWeek: 3, openTime: '08:00', closeTime: '18:00', isClosed: false },
    { dayOfWeek: 4, openTime: '08:00', closeTime: '18:00', isClosed: false },
    { dayOfWeek: 5, openTime: '08:00', closeTime: '18:00', isClosed: false },
    { dayOfWeek: 6, openTime: '09:00', closeTime: '14:00', isClosed: false },
    { dayOfWeek: 0, openTime: '00:00', closeTime: '00:00', isClosed: true },
  ];

  for (const h of businessHours) {
    await prisma.businessHours.upsert({
      where: {
        clinicId_dayOfWeek: { clinicId: clinic.id, dayOfWeek: h.dayOfWeek },
      },
      update: h,
      create: { ...h, clinicId: clinic.id },
    });
  }

  return clinic.id;
}
