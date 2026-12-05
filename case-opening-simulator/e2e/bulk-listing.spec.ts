import { expect, test } from '@playwright/test'

const saveKey = 'case-opening-simulator:game-state'
async function savedState(page: import('@playwright/test').Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state, saveKey)
}

test('ten-case results list exact instances together and retain escrow after reload', async ({ page }, testInfo) => {
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await page.getByRole('button', { name: /^Open 10$/i }).click()
  await page.getByRole('dialog', { name: 'Case opening animation' }).getByRole('button', { name: 'Skip opening animation' }).click()
  let results = page.getByRole('dialog', { name: 'Case opening batch summary' })
  await expect(results.getByRole('heading', { name: 'Your Case Results' })).toBeVisible()
  await expect.poll(async () => (await savedState(page))?.statistics?.casesOpened).toBe(10)
  await results.getByRole('button', { name: 'Close', exact: true }).click()
  // Isolate the listing flow after its normal feature gate; all ten tested drops
  // still come from the second real case opening.
  const unlockedSave = await page.evaluate((key) => {
    const save = JSON.parse(localStorage.getItem(key) ?? '{}')
    save.state.ui.featureUnlocks.unlockedIds = [...new Set([...save.state.ui.featureUnlocks.unlockedIds, 'cswear'])]
    return JSON.stringify(save)
  }, saveKey)
  await page.addInitScript(({ key, value }) => {
    if (sessionStorage.getItem('bulk-listing-gate-seeded')) return
    localStorage.setItem(key, value)
    sessionStorage.setItem('bulk-listing-gate-seeded', '1')
  }, { key: saveKey, value: unlockedSave })
  await page.reload()
  await page.getByRole('button', { name: /^Open 10$/i }).click()
  await page.getByRole('dialog', { name: 'Case opening animation' }).getByRole('button', { name: 'Skip opening animation' }).click()
  results = page.getByRole('dialog', { name: 'Case opening batch summary' })
  await expect(results.getByRole('heading', { name: 'Your Case Results' })).toBeVisible()
  await expect.poll(async () => (await savedState(page))?.statistics?.casesOpened).toBe(20)
  const before = await savedState(page)
  const ids = before.lastOpenedItems.map((item: { instanceId: string }) => item.instanceId)
  for (let index = 1; index <= 10; index++) await results.getByRole('checkbox', { name: new RegExp(`case ${index}$`, 'i') }).check()
  await results.getByRole('button', { name: 'List on CSWEAR' }).click()
  await expect(page.getByRole('heading', { name: 'List Multiple Skins' })).toBeVisible()
  await expect(page.getByText('Skins Selected: 10')).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('bulk-listing-desktop.png'), fullPage: true })
  await page.setViewportSize({ width: 375, height: 812 })
  await expect(page.getByRole('button', { name: 'Review Listings' })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('bulk-listing-mobile.png'), fullPage: true })
  await page.getByRole('button', { name: 'Review Listings' }).click()
  await page.getByRole('button', { name: 'Create 10 Listings' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Created 10 listings.' })).toBeVisible()
  await expect.poll(async () => (await savedState(page)).marketplace.playerListings.length).toBe(10)
  const after = await savedState(page)
  expect(after.marketplace.playerListings.map((entry: { item: { instanceId: string } }) => entry.item.instanceId).sort()).toEqual(ids.sort())
  expect(after.money).toBe(before.money)
  await page.reload()
  const recovered = await savedState(page)
  expect(recovered.marketplace.playerListings).toHaveLength(10)
  expect(recovered.inventory.every((item: { instanceId: string }) => !ids.includes(item.instanceId))).toBe(true)
})
