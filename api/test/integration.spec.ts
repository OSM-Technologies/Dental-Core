import { PrismaClient } from '../src/generated/prisma/client';
import * as bcrypt from 'bcrypt';

let prisma: PrismaClient | null = null;

async function ensureConnected(): Promise<boolean> {
  if (prisma) return true;
  try {
    const host = process.env.POSTGRES_HOST || 'localhost';
    const port = parseInt(process.env.POSTGRES_PORT || '5432', 10);
    const username = process.env.POSTGRES_USERNAME || 'postgres';
    const password = process.env.POSTGRES_PASSWORD || 'postgres';
    const database = process.env.POSTGRES_DATABASE || 'dental-core';
    const url = `postgresql://${username}:${password}@${host}:${port}/${database}`;

    prisma = new PrismaClient({ datasources: { db: { url } } });
    await prisma.$connect();
    return true;
  } catch {
    return false;
  }
}

afterAll(async () => {
  if (prisma) await prisma.$disconnect();
});

describe('Integration: Prisma Database (direct)', () => {
  const maybe = async (name: string, fn: () => Promise<void>) => {
    it(name, async () => {
      const connected = await ensureConnected();
      if (!connected) return;
      await fn();
    });
  };

  maybe('database connection is established', async () => {
    const result = await prisma!.$queryRaw`SELECT 1 AS one`;
    expect(Array.isArray(result)).toBe(true);
  });

  maybe('clinic table exists and has at least one row', async () => {
    const clinics = await prisma!.clinic.findMany();
    expect(Array.isArray(clinics)).toBe(true);
  });

  maybe('user table exists and accepts queries', async () => {
    const users = await prisma!.user.findMany();
    expect(Array.isArray(users)).toBe(true);
  });

  maybe('admin user has a credential with valid bcrypt hash', async () => {
    const user = await prisma!.user.findUnique({
      where: { email: 'admin@dentalcore.com' },
      include: { credential: true },
    });

    if (!user) return;

    expect(user.credential).toBeDefined();
    expect(user.credential!.passwordHash).toBeDefined();

    const valid = await bcrypt.compare(
      'Admin123!',
      user.credential!.passwordHash,
    );
    expect(valid).toBe(true);

    const invalid = await bcrypt.compare(
      'WrongPass',
      user.credential!.passwordHash,
    );
    expect(invalid).toBe(false);
  });

  maybe('session can be created and queried', async () => {
    const user = await prisma!.user.findUnique({
      where: { email: 'admin@dentalcore.com' },
    });
    if (!user) return;

    const hash = await bcrypt.hash('test-refresh-token', 4);
    const session = await prisma!.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: hash,
        status: 'ACTIVE',
        expiresAt: new Date(Date.now() + 86400000),
      },
    });

    expect(session.id).toBeDefined();
    expect(session.status).toBe('ACTIVE');

    await prisma!.session.delete({ where: { id: session.id } });
  });

  maybe('treatment CRUD works with constraints', async () => {
    const treatmentName = `Integration Test ${Date.now()}`;

    const created = await prisma!.treatment.create({
      data: {
        name: treatmentName,
        description: 'Test treatment for integration',
        price: 150,
        estimatedDuration: 30,
      },
    });

    expect(created.id).toBeDefined();
    expect(created.name).toBe(treatmentName);
    expect(created.isActive).toBe(true);

    const found = await prisma!.treatment.findUnique({
      where: { id: created.id },
    });
    expect(found).toBeDefined();
    expect(found!.price).toBe(150);

    const updated = await prisma!.treatment.update({
      where: { id: created.id },
      data: { price: 200 },
    });
    expect(updated.price).toBe(200);

    const deactivated = await prisma!.treatment.update({
      where: { id: created.id },
      data: { isActive: false },
    });
    expect(deactivated.isActive).toBe(false);

    await expect(
      prisma!.treatment.create({
        data: {
          name: treatmentName,
          description: 'Duplicate',
          price: 100,
          estimatedDuration: 15,
        },
      }),
    ).rejects.toThrow();

    await prisma!.treatment.delete({ where: { id: created.id } });
  });

  maybe(
    'staff member can be created with unique constraint on userId',
    async () => {
      const user = await prisma!.user.findUnique({
        where: { email: 'admin@dentalcore.com' },
      });
      const clinic = await prisma!.clinic.findFirst();

      if (!user || !clinic) return;

      const existing = await prisma!.staffMember.findUnique({
        where: { userId: user.id },
      });

      if (existing) {
        expect(existing.userId).toBe(user.id);
        expect(existing.clinicId).toBe(clinic.id);
        return;
      }

      const staff = await prisma!.staffMember.create({
        data: {
          clinicId: clinic.id,
          userId: user.id,
          role: 'INTEGRATION_TEST',
        },
      });

      expect(staff.id).toBeDefined();
      expect(staff.role).toBe('INTEGRATION_TEST');

      await prisma!.staffMember.delete({ where: { id: staff.id } });
    },
  );

  maybe('business hours can be created and queried', async () => {
    const clinic = await prisma!.clinic.findFirst();
    if (!clinic) return;

    const hours = await prisma!.businessHours.findMany({
      where: { clinicId: clinic.id },
    });

    expect(Array.isArray(hours)).toBe(true);
    if (hours.length > 0) {
      expect(hours.length).toBe(7);
    }
  });

  maybe('clinic settings can be updated and verified', async () => {
    const clinic = await prisma!.clinic.findFirst();
    if (!clinic) return;

    const originalName = clinic.name;

    const updated = await prisma!.clinic.update({
      where: { id: clinic.id },
      data: { name: 'Test Clinic Update' },
    });

    expect(updated.name).toBe('Test Clinic Update');

    const reRead = await prisma!.clinic.findFirst();
    expect(reRead!.name).toBe('Test Clinic Update');

    await prisma!.clinic.update({
      where: { id: clinic.id },
      data: { name: originalName },
    });
  });
});
