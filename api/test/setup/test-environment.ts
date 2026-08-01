import { existsSync } from 'node:fs';
import path from 'node:path';
import { config } from 'dotenv';

export function resolveTestEnvPath(): string {
  if (process.env.DOTENV_CONFIG_PATH) {
    return path.resolve(process.cwd(), process.env.DOTENV_CONFIG_PATH);
  }

  const repoRoot = path.resolve(__dirname, '../../..');
  const localEnv = path.join(repoRoot, '.env.test');
  if (existsSync(localEnv)) return localEnv;
  return path.join(repoRoot, '.env.test.example');
}

export function loadTestEnv(): string {
  const envPath = resolveTestEnvPath();
  config({ path: envPath });
  process.env.DOTENV_CONFIG_PATH = envPath;
  return envPath;
}

export function assertTestEnvironment(action: string): void {
  const database = process.env.POSTGRES_DATABASE ?? '';
  const isTestDatabase = database.toLowerCase().includes('test');
  const isTestRuntime =
    process.env.NODE_ENV === 'test' ||
    process.env.DENTALCORE_TEST_ENV === 'true';

  if (!isTestRuntime || !isTestDatabase) {
    throw new Error(
      [
        `Refusing to run ${action}.`,
        `NODE_ENV=${process.env.NODE_ENV ?? '<unset>'}`,
        `DENTALCORE_TEST_ENV=${process.env.DENTALCORE_TEST_ENV ?? '<unset>'}`,
        `POSTGRES_DATABASE=${database || '<unset>'}`,
        'Expected NODE_ENV=test or DENTALCORE_TEST_ENV=true, and a database name containing "test".',
      ].join(' '),
    );
  }
}
