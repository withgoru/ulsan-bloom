import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  timeout: 180000,
  expect: { timeout: 18000 },
  use: {
    actionTimeout: 18000,
    baseURL: 'http://127.0.0.1:4175/ulsan-bloom/',
    viewport: { width: 1280, height: 720 },
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: ['--enable-unsafe-swiftshader'],
    },
    screenshot: 'only-on-failure',
  },
  webServer: {
    command:
      'npm run preview -- --host 127.0.0.1 --port 4175 --strictPort --bypass-lock --base /ulsan-bloom/',
    url: 'http://127.0.0.1:4175/ulsan-bloom/',
    timeout: 30000,
  },
})
