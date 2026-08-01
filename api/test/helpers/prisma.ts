import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';
import {
  assertTestEnvironment,
  loadTestEnv,
} from '../setup/test-environment';

loadTestEnv();
assertTestEnvironment('Prisma integration helper');

export function createIntegrationPrismaClient(): PrismaClient {
  const adapter = new PrismaPg({
    host: process.env.POSTGRES_HOST!,
    port: Number(process.env.POSTGRES_PORT) || 5432,
    user: process.env.POSTGRES_USERNAME!,
    password: process.env.POSTGRES_PASSWORD!,
    database: process.env.POSTGRES_DATABASE!,
  });

  return new PrismaClient({ adapter });
}
