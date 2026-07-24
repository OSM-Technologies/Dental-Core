import { config } from 'dotenv';

if (process.env.DOTENV_CONFIG_PATH) {
  config({ path: process.env.DOTENV_CONFIG_PATH });
} else {
  config();
}

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { runAllSeeds } from './seeds/index';

const adapter = new PrismaPg({
  host: process.env.POSTGRES_HOST!,
  port: Number(process.env.POSTGRES_PORT) || 5432,
  user: process.env.POSTGRES_USERNAME!,
  password: process.env.POSTGRES_PASSWORD!,
  database: process.env.POSTGRES_DATABASE!,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  await runAllSeeds(prisma);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
