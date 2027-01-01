import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 45000,
  expect: { timeout: 8000 },
  workers: 2,
  use: { baseURL: 'http://127.0.0.1:4189', trace: 'retain-on-failure', viewport: { width: 1440, height: 900 } },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4189 --strictPort',
    url: 'http://127.0.0.1:4189',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', launchOptions: { args: ['--enable-unsafe-swiftshader'] } } },
    {
      name: 'firefox',
      use: {
        browserName: 'firefox',
        // Use Windows software rendering for WebGL on hosts without a GPU.
        launchOptions: { firefoxUserPrefs: process.platform === 'win32' ? {
          'webgl.force-enabled': true,
          'webgl.angle.force-warp': true,
        } : {} },
      },
    },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
})
