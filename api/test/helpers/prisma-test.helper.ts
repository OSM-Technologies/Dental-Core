import { PrismaClient } from '../src/generated/prisma/client';

let prisma: PrismaClient;

beforeAll(async () => {
  const host = process.env.POSTGRES_HOST || 'localhost';
  const port = parseInt(process.env.POSTGRES_PORT || '5433', 10);
  const username = process.env.POSTGRES_USERNAME || 'postgres';
  const password = process.env.POSTGRES_PASSWORD || 'postgres';
  const database = process.env.POSTGRES_DATABASE || 'dental-core-test';

  if (!process.env.POSTGRES_HOST && !process.env.CI) {
    console.warn(
      'No POSTGRES_HOST set. Integration tests require a running database.\n' +
        'Start test DB: docker compose -f docker-compose.test.yml up -d',
    );
  }

  const url = `postgresql://${username}:${password}@${host}:${port}/${database}`;

  prisma = new PrismaClient({
    datasources: { db: { url } },
  });

  await prisma.$connect();
});

afterAll(async () => {
  await prisma.$disconnect();
});

export function getTestPrisma(): PrismaClient {
  return prisma;
}
