import { expect, test } from '@playwright/test'

const saveKey = 'case-opening-simulator:game-state'
async function savedState(page: import('@playwright/test').Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state, saveKey)
}

test('new fixed rewards collect at completion and legacy achievements collect once', async ({ page }) => {
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await expect.poll(async () => Boolean(await savedState(page))).toBe(true)
  const before = await savedState(page)
  await page.getByRole('button', { name: 'Open 1', exact: true }).click()
  await page.getByRole('dialog', { name: 'Case opening animation' }).getByRole('button', { name: 'Skip opening animation' }).click()
  await page.getByRole('dialog', { name: 'Case opening batch summary' }).getByRole('button', { name: 'Close', exact: true }).click()
  await expect.poll(async () => (await savedState(page)).statistics.casesOpened).toBe(before.statistics.casesOpened + 1)
  const after = await savedState(page)
  const autoClaims = after.quests.processedRequestIds.filter((id: string) => id.startsWith('auto-quest:'))
  expect(autoClaims.length).toBeGreaterThan(0)
  // A fresh run may have no pending rewards at all. Exercise a genuine
  // pre-auto-claim record independently of the randomly drawn rarity.
  expect(after.achievements.filter((a:{rewardCash?:number,isClaimed:boolean})=>a.rewardCash!==undefined && !a.isClaimed)).toHaveLength(0)
  await page.addInitScript(key=>{
    if(sessionStorage.getItem('legacy-award'))return
    const saved=JSON.parse(localStorage.getItem(key)!)
    saved.state.achievements.push({id:'cases_opened_100',isClaimed:false,unlockedAt:1})
    localStorage.setItem(key,JSON.stringify(saved))
    sessionStorage.setItem('legacy-award','1')
  },saveKey)
  await page.goto('/progress?tab=achievements')
  const collect = page.getByRole('button', { name: /Collect Available Rewards/ })
  await expect(collect).toBeEnabled()
  await collect.click()
  await expect(page.getByText(/Collected \d+ rewards\./)).toBeVisible()
  await expect.poll(async () => (await savedState(page)).achievements.filter((entry: { isClaimed: boolean }) => !entry.isClaimed).length).toBe(0)
  const collected = await savedState(page)
  expect(collected.money).toBeGreaterThan(after.money)
  await expect(collect).toBeDisabled()
  expect(collected.achievements.filter((entry: { isClaimed: boolean }) => !entry.isClaimed)).toHaveLength(0)
  await page.reload()
  const recovered = await savedState(page)
  expect(recovered.money).toBe(collected.money)
  expect(recovered.quests.processedRequestIds.filter((id: string) => id.startsWith('auto-quest:'))).toEqual(autoClaims)
})

test('Dismiss All persists informational dismissal without clearing an actionable approval', async ({ page }) => {
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await expect.poll(async () => Boolean(await savedState(page))).toBe(true)
  const envelope = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), saveKey)
  envelope.state.dropJournal.entries = [{ id: 'browser-journal', eventId: 'event', instanceId: 'item', skinId: 'skin', weapon: 'AK-47', finish: 'Test', image: '/assets/placeholder.png', rarity: 'Covert', wear: 'FactoryNew', floatValue: 0.01, valueAtDiscovery: 100, discoveredAt: Date.now(), runId: envelope.state.career.runId, isFirstRare: true, isPersonalBest: true }]
  envelope.state.business.pendingTradeUpApproval = { id: 'browser-approval', inputItemIds: [], inputValue: 10, expectedOutputValue: 12, expectedProfit: 2, expectedRoi: 0.2, createdAt: Date.now(), reason: 'Review' }
  await page.addInitScript(({ key, value }) => {
    if (sessionStorage.getItem('notifications-seeded')) return
    localStorage.setItem(key, value)
    sessionStorage.setItem('notifications-seeded', '1')
  }, { key: saveKey, value: JSON.stringify(envelope) })
  await page.reload()
  await page.getByRole('button', { name: /Notifications, .* unread/ }).click()
  const notifications = page.getByRole('dialog', { name: 'Notifications' })
  await expect(notifications.getByText(/New journal record/)).toBeVisible()
  await page.getByRole('button', { name: 'Dismiss All' }).click()
  await expect(notifications.getByText(/New journal record/)).toHaveCount(0)
  await expect(notifications.getByText(/Trade-up approval required/)).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: /Notifications, .* unread/ }).click()
  await expect(notifications.getByText(/New journal record/)).toHaveCount(0)
  await expect(notifications.getByText(/Trade-up approval required/)).toBeVisible()
})

test('Work symbols and reward controls fit required viewports', async ({ page }, testInfo) => {
  await page.goto('/work')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  for (const [width, height] of [[1920, 1080], [1366, 768], [1280, 720], [768, 1024], [375, 812], [320, 568]]) {
    await page.setViewportSize({ width, height })
    await page.getByRole('button', { name: 'Play Bunny Boulevard' }).click()
    const game = page.getByTestId('warehouseRush-game')
    await expect(game.getByRole('button', { name: 'Move Left' })).toBeVisible()
    await expect(game.getByRole('button', { name: 'Move Right' })).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await page.screenshot({ path: testInfo.outputPath(`warehouse-${width}.png`) })
    await page.getByRole('button', { name: 'Close Bunny Boulevard' }).click()
  }
})

test('case license debits once, celebrates the committed unlock, and survives reload', async ({ page }) => {
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await expect.poll(async () => Boolean(await savedState(page))).toBe(true)
  const envelope = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), saveKey)
  envelope.state.money = 1_000
  await page.addInitScript(({ key, value }) => {
    if (sessionStorage.getItem('license-seeded')) return
    localStorage.setItem(key, value)
    sessionStorage.setItem('license-seeded', '1')
  }, { key: saveKey, value: JSON.stringify(envelope) })
  await page.reload()
  await page.getByText('Recoil Case', { exact: true }).first().click()
  const before = await savedState(page)
  await page.getByRole('button', { name: 'Buy License' }).click()
  const confirmation = page.getByRole('dialog', { name: 'Unlock Recoil Case' })
  await expect(confirmation).toContainText('Opening Cost:')
  const licensePrice = Number((await confirmation.textContent())?.match(/License Price:\s*\$([\d.]+)/)?.[1])
  await confirmation.getByRole('button', { name: 'Buy License' }).click()
  const celebration = page.getByRole('dialog', { name: 'New Case Unlocked' })
  await expect(celebration).toContainText('Recoil Case is ready. Each opening still costs')
  await expect.poll(async () => (await savedState(page)).casesUnlocked.includes('crate-4846')).toBe(true)
  const purchased = await savedState(page)
  expect(before.money - purchased.money).toBeCloseTo(licensePrice, 2)
  await celebration.getByRole('button', { name: 'Explore Cases' }).click()
  await page.reload()
  const recovered = await savedState(page)
  expect(recovered.money).toBe(purchased.money)
  expect(recovered.casesUnlocked.filter((id: string) => id === 'crate-4846')).toHaveLength(1)
})

test('active Quick Opening levels persist without duplicate Career credit alongside the free reveal preference', async ({ page }) => {
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await expect.poll(async () => Boolean(await savedState(page))).toBe(true)
  const envelope = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), saveKey)
  envelope.state.careerUpgrades.levels['case-opening.presentation-drive'] = 3
  envelope.state.careerUpgrades.schemaVersion = 1
  const startingCash = envelope.state.money
  await page.addInitScript(({ key, value }) => {
    if (sessionStorage.getItem('quick-opening-seeded')) return
    localStorage.setItem(key, value)
    localStorage.setItem('cases:quick-opening-skip', 'true')
    sessionStorage.setItem('quick-opening-seeded', '1')
  }, { key: saveKey, value: JSON.stringify(envelope) })
  await page.reload()
  await expect(page.getByRole('checkbox', { name: 'Skip Animations' })).toBeChecked()
  const recovered = await savedState(page)
  expect(recovered.careerUpgrades.levels['case-opening.presentation-drive']).toBe(3)
  await expect.poll(async () => (await savedState(page)).careerUpgrades.migration.transitionCredit).toBe(envelope.state.careerUpgrades.migration.transitionCredit)
  expect(recovered.money).toBe(startingCash)
})
