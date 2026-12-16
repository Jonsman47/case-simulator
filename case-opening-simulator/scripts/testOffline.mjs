import { chromium, expect } from '@playwright/test'
import { previewGame } from './previewGame.mjs'

// A registered worker can have a broken precache. Exercise actual navigation and
// one new offline opening in a clean browser without contacting a live account.
const site = await previewGame(4391)
let browser
try {
  browser = await chromium.launch()
  const context = await browser.newContext({ baseURL: site.origin, viewport: { width: 375, height: 812 } })
  const page = await context.newPage()
  const key = 'case-opening-simulator:game-state'
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByTestId('first-steps')).toBeVisible({ timeout: 20000 })
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated', null, { timeout: 60000 })
  expect(await page.evaluate(async () => !!(await caches.match('/index.html', { ignoreSearch: true })))).toBe(true)

  await context.setOffline(true)
  const first = await page.reload()
  expect(first.fromServiceWorker()).toBe(true)
  await expect(page.getByTestId('first-steps')).toBeVisible({ timeout: 20000 })
  await page.getByRole('button', { name: /Open 1 ·/ }).click()
  await expect(page.getByTestId('opening-receipt')).toBeVisible({ timeout: 25000 })
  const snapshot = () => page.evaluate(storageKey => {
    const state = JSON.parse(localStorage.getItem(storageKey)).state
    return { money: state.money, count: state.statistics.casesOpened, held: state.inventory.length }
  }, key)
  await page.waitForFunction(k => JSON.parse(localStorage.getItem(k)).state.statistics.casesOpened === 1, key)
  const offline = await snapshot()
  expect(offline).toMatchObject({ count: 1, held: 1 })
  const second = await page.reload()
  expect(second.fromServiceWorker()).toBe(true)
  await expect(page.getByTestId('opening-receipt')).toBeVisible({ timeout: 16000 })
  const afterReload = await snapshot()
  expect(afterReload).toEqual(offline)
  await context.setOffline(false)
  const connected = page.waitForResponse(r => r.url().endsWith('/api/game') && r.ok())
  await page.goto('/online')
  await connected
  await expect(page.locator('.on-access form')).toBeVisible({ timeout: 13000 })
  const afterReconnect = await snapshot()
  expect(afterReconnect).toEqual(offline)
  const cacheInfo = await page.evaluate(async () => {
    const names = await caches.keys()
    const files = (await Promise.all(names.map(async name => (await (await caches.open(name)).keys())
      .map(request => new URL(request.url).pathname)))).flat()
    return { entries: files.length, cachedApi: files.filter(path => path.startsWith('/api/')).length }
  })
  expect(cacheInfo.cachedApi).toBe(0)
  expect(errors).toEqual([])
  console.log(JSON.stringify({ client: 'Production Chromium 375x812', ...cacheInfo, offlineNavigations: 2,
    offline, afterReload, afterReconnect, pageErrors: errors.length, onlineLoginAfterReconnect: true }))
} finally {
  await browser?.close()
  await site.close()
}
