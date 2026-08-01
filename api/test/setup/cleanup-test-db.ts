import {
  assertTestEnvironment,
  loadTestEnv,
} from './test-environment';
import {
  createTestPrismaClient,
  truncatePublicData,
} from './test-database';

async function main() {
  loadTestEnv();
  assertTestEnvironment('test database cleanup');

  const prisma = await createTestPrismaClient();
  try {
    await truncatePublicData(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
