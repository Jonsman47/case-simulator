import { expect, test } from '@playwright/test'

test('notification bell stays in the header and closes without changing layout', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  const bell = page.getByRole('button', { name: /Notifications, .* unread/ })
  const before = await page.locator('main').boundingBox()
  await bell.click()
  await expect(page.getByRole('dialog', { name: 'Notifications' })).toBeVisible()
  const after = await page.locator('main').boundingBox()
  expect(after?.y).toBe(before?.y)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Notifications' })).toHaveCount(0)
})

test('Auto-Sell is reachable and previews rules at desktop size', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await page.getByRole('button', { name: 'Set Up Auto-Sell' }).click()
  await page.getByRole('button', { name: 'Choose My Rules' }).click()
  await expect(page).toHaveURL(/\/auto-sell$/)
  await page.getByRole('button',{name:'+ Condition'}).click()
  await expect(page.getByText(/Other copies > 0/)).toBeVisible()
  await expect(page.getByText(/Test on inventory · 0 sales/)).toBeVisible()
  await page.getByRole('button',{name:'Review & activate'}).click()
  await expect(page.getByText(/Off · Editing draft/)).toBeVisible()
  await page.getByRole('button',{name:'Confirm & activate'}).click()
  await expect(page.getByText(/On · Saved/)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1366)
})

test('a live crash changes the catalog price and chart exactly once across reloads', async ({page}) => {
  const key = 'case-opening-simulator:game-state'
  await page.goto('/events')
  await page.getByRole('button', {name: 'Skip beginner tutorial'}).click()
  await page.waitForFunction(k => !!localStorage.getItem(k), key)
  const save = await page.evaluate(k => JSON.parse(localStorage.getItem(k)!), key)
  const now = Date.now()
  save.state.settings.marketSimulationEnabled = false
  save.state.activeEvents = []
  save.state.upcomingEvents = [{id: 'test-crash', type: 'MarketCrash', startTime: now - 1000, endTime: now + 60_000}]
  await page.addInitScript(({key, save}) => {
    if (sessionStorage.getItem('crash-started')) return
    localStorage.setItem(key, JSON.stringify(save))
    sessionStorage.setItem('crash-started', 'true')
  }, {key, save})
  const card = page.locator('#event-test-crash')
  await page.reload()
  await card.locator('summary').click()
  await expect(card).toContainText('-8%')
  const prices = await card.locator('summary').innerText()
  const [before, after] = [...prices.matchAll(/\$([\d,.]+)/g)].map(m => Number(m[1].replaceAll(',', '')))
  expect(after).toBeCloseTo(before * 0.92, 2)
  await page.reload()
  await expect(card.locator('summary')).toHaveText(prices)
})
