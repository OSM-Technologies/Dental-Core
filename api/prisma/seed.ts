import { config } from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { runAllSeeds } from './seeds';

if (process.env.DOTENV_CONFIG_PATH) {
  config({ path: process.env.DOTENV_CONFIG_PATH });
} else {
  config();
}

function assertTestSeedTarget() {
  const isTestEnv =
    process.env.NODE_ENV === 'test' ||
    process.env.DENTALCORE_TEST_ENV === 'true';
  if (!isTestEnv) return;

  const database = process.env.POSTGRES_DATABASE ?? '';
  if (!database.toLowerCase().includes('test')) {
    throw new Error(
      `Refusing to seed test environment against non-test database "${database}".`,
    );
  }
}

assertTestSeedTarget();

const adapter = new PrismaPg({
  host: process.env.POSTGRES_HOST!,
  port: Number(process.env.POSTGRES_PORT) || 5432,
  user: process.env.POSTGRES_USERNAME!,
  password: process.env.POSTGRES_PASSWORD!,
  database: process.env.POSTGRES_DATABASE!,
});

const prisma = new PrismaClient({ adapter });

runAllSeeds(prisma)
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
