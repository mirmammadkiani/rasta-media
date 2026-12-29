import { defineConfig } from '@playwright/test'
const baseURL = process.env.SITE_URL ?? 'http://127.0.0.1:4173'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  use: { baseURL, channel: process.env.BROWSER_CHANNEL, reducedMotion: 'reduce' },
  webServer: process.env.SITE_URL
    ? undefined
    : {
        command: 'npm run preview -- --host 127.0.0.1 --strictPort',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
      },
})
