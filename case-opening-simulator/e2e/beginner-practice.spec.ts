import { expect, test } from '@playwright/test'

const saveKey = 'case-opening-simulator:game-state'

test('locked beginner can complete and replay Trade-Up practice without changing the save', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/help')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await page.waitForFunction((key) => Boolean(JSON.parse(localStorage.getItem(key) ?? '{}').state), saveKey)
  const before = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state, saveKey)
  await page.getByRole('link', { name: 'Practice Trade-Ups' }).click()
  await expect(page.getByTestId('trade-up-practice')).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('practice-mobile.png'), fullPage: true })
  for (let index = 1; index <= 10; index++) await page.getByRole('button', { name: new RegExp(`Blue skin ${index}\\s*\\$1`) }).click()
  for (let index = 0; index < 3; index++) await page.getByTestId('trade-up-practice').getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Run Practice Trade-Up' }).click()
  await expect(page.getByRole('status')).toContainText('Your real items and balances are untouched')
  const after = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state, saveKey)
  expect(after.inventory).toEqual(before.inventory)
  expect(after.money).toBe(before.money)
  expect(after.career).toEqual(before.career)
  expect(after.quests).toEqual(before.quests)
  expect(after.achievements).toEqual(before.achievements)
  expect(after.statistics).toEqual(before.statistics)
  await page.getByRole('button', { name: 'Try Again' }).click()
  await expect(page.getByTestId('trade-up-practice')).toContainText('0/10 selected')
})

test('a player who cannot afford a case sees Work and Inventory routes', async ({ page }) => {
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await page.waitForFunction((key) => Boolean(JSON.parse(localStorage.getItem(key) ?? '{}').state), saveKey)
  const lowCashSave = await page.evaluate((key) => {
    const save = JSON.parse(localStorage.getItem(key) ?? '{}')
    save.state.money = 0
    save.state.dailyRewards.openingCredits = 0
    return JSON.stringify(save)
  }, saveKey)
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: saveKey, value: lowCashSave })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Cases', exact: true })).toBeVisible()
  const guidance = page.getByRole('region', { name: 'Running Low on Cash' })
  await expect(guidance).toContainText('You can earn more money through Work', { timeout: 15_000 })
  await expect(guidance.getByRole('link', { name: 'Earn Money' })).toHaveAttribute('href', '/work')
  await expect(guidance.getByRole('link', { name: 'View Inventory' })).toHaveAttribute('href', '/inventory')
})
