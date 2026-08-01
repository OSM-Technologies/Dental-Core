import { execFileSync } from 'node:child_process';
import path from 'node:path';
import {
  assertTestEnvironment,
  loadTestEnv,
} from './test-environment';
import {
  createTestPrismaClient,
  truncatePublicData,
} from './test-database';

async function main() {
  const envPath = loadTestEnv();
  assertTestEnvironment('test database setup');

  const apiRoot = path.resolve(__dirname, '../..');
  const env = { ...process.env, DOTENV_CONFIG_PATH: envPath };

  execFileSync('npx', ['prisma', 'generate'], {
    cwd: apiRoot,
    env,
    stdio: 'inherit',
  });
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    cwd: apiRoot,
    env,
    stdio: 'inherit',
  });

  const prisma = await createTestPrismaClient();
  try {
    await truncatePublicData(prisma);
  } finally {
    await prisma.$disconnect();
  }

  execFileSync('npx', ['prisma', 'db', 'seed'], {
    cwd: apiRoot,
    env,
    stdio: 'inherit',
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
