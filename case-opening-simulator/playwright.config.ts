import { defineConfig, devices } from '@playwright/test'

const engine = process.env.PLAYWRIGHT_ENGINE || 'chromium'
if (engine !== 'chromium' && engine !== 'firefox' && engine !== 'webkit') {
  throw new Error('PLAYWRIGHT_ENGINE must be chromium, firefox or webkit')
}
const useExternalServer = process.env.PLAYWRIGHT_EXTERNAL_SERVER === '1'
const port = Number(process.env.PLAYWRIGHT_PORT ?? 4173)
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  // Opening animations and visual checks are GPU-heavy. Keeping one browser
  // worker makes the release suite deterministic on CI and low-end machines.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  timeout: 120_000,
  use: {
    baseURL,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: engine, use: engine === 'chromium'
      ? { ...devices['Desktop Chrome'], ...(process.env.PLAYWRIGHT_USE_SYSTEM_CHROME === '1' ? { channel: 'chrome' as const } : {}) }
      : { browserName: engine } },
  ],
  webServer: useExternalServer ? undefined : {
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort`,
    env: { PLAYWRIGHT_PORT: String(port) },
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    url: `${baseURL}/`,
  },
})
