import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '.env') });

const roles = ['approver', 'submitter', 'endorser'];

const browsers = {
  chromium: {
    desktop: devices['Desktop Chrome'],
  },
  firefox: {
    desktop: devices['Desktop Firefox'],
  },
  safari: {
    desktop: devices['Desktop Safari'],
  },
};

function createProjectSet(browserName: string) {
  const config = browsers[browserName];

  const setups = roles.map((role) => ({
    name: `${role}-setup-${browserName}`,
    testMatch: `auth/${role}.setup.ts`,
    use: {
      ...(config.workflowDevice ?? config.desktop),
    },
  }));

  const workflow = {
    name: `case3-workflow-${browserName}`,
    testMatch: 'tests/case3.spec.ts',
    use: {
      ...(config.workflowDevice ?? config.desktop),
    },
  };

  return [...setups, workflow];
}

export default defineConfig({
  testDir: './',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: process.env.PLAYWRIGHT_PEER_URL,
    trace: 'on-first-retry',
    video: {
      mode: 'on',
      size: { width: 1920, height: 1080 },
    },
    locale: 'en-SG',
    timezoneId: 'Asia/Singapore',
  },
  outputDir: './test-result',
  projects: Object.keys(browsers).flatMap(createProjectSet),
});
