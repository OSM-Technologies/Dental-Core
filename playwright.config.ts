import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.E2E_BASE_URL || 'http://localhost:5173';
const apiURL = process.env.E2E_API_HEALTH_URL || 'http://localhost:3000/health';
const graphqlURL = process.env.VITE_API_URL || 'http://localhost:3000/graphql';
const webPort = new URL(baseURL).port || '5173';
const apiPort = new URL(apiURL).port || '3000';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command:
        `PORT=${apiPort} DOTENV_CONFIG_PATH=\${DOTENV_CONFIG_PATH:-../.env.test.example} NODE_ENV=test DENTALCORE_TEST_ENV=true npm --prefix api run start:dev`,
      url: apiURL,
      reuseExistingServer: !process.env.CI,
      timeout: 60000,
    },
    {
      command: `VITE_API_URL=${graphqlURL} npm --prefix web run dev -- --host 0.0.0.0 --port ${webPort}`,
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 60000,
    },
  ],
});
