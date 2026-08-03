import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.E2E_BASE_URL || 'http://localhost:5174';
const apiURL = process.env.E2E_API_HEALTH_URL || 'http://localhost:3100/health';
const graphqlURL = process.env.VITE_API_URL || `${new URL(apiURL).origin}/graphql`;
const webPort = new URL(baseURL).port || '5174';
const apiPort = new URL(apiURL).port || '3100';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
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
        `PORT=${apiPort} CORS_ORIGIN=${baseURL} DOTENV_CONFIG_PATH=\${DOTENV_CONFIG_PATH:-../.env.test.example} NODE_ENV=test DENTALCORE_TEST_ENV=true npm --prefix api run start:dev`,
      url: apiURL,
      reuseExistingServer: false,
      timeout: 60000,
    },
    {
      command: `VITE_API_URL=${graphqlURL} VITE_PUBLIC_SITE_URL=${baseURL} npm --prefix web run dev -- --host 0.0.0.0 --port ${webPort}`,
      url: baseURL,
      reuseExistingServer: false,
      timeout: 60000,
    },
  ],
});
