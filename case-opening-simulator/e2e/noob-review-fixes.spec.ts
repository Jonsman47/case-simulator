import { expect, test } from '@playwright/test'

const saveKey = 'case-opening-simulator:game-state'

test('mobile navigation closes on destination and browser history', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await page.getByRole('button', { name: /Open navigation menu/ }).click()
  const drawer = page.getByRole('dialog', { name: 'Primary navigation' })
  await expect(drawer).toBeVisible()
  await drawer.getByRole('link', { name: /Quests & Collection Hunts/ }).click()
  await expect(page).toHaveURL(/\/quests/)
  await expect(drawer).toBeHidden()
  await page.screenshot({ path: testInfo.outputPath('mobile-quests.png') })
  await page.goBack()
  await expect(page).toHaveURL(/\/cases/)
  await expect(drawer).toBeHidden()
  await page.getByRole('button', { name: /Open navigation menu/ }).click()
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
})

test('trophy picker confirms a real owned instance and survives reload', async ({ page }, testInfo) => {
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await page.getByRole('button', { name: /^Open 1$/i }).click()
  const opening = page.getByRole('dialog', { name: 'Case opening animation' })
  await expect(opening).toBeVisible()
  const skip = opening.getByRole('button', { name: 'Skip opening animation' })
  await skip.click()
  await skip.click({ timeout: 2000 }).catch(() => undefined)
  await expect(opening).toBeHidden()
  const summary = page.getByRole('dialog', { name: 'Case opening batch summary' })
  if (await summary.isVisible().catch(() => false)) await summary.getByRole('button', { name: 'Close opening summary' }).click()
  const itemId = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state.inventory[0].instanceId as string, saveKey)
  await page.goto('/trophy-room')
  await page.getByRole('button', { name: 'Choose Skin' }).first().click()
  const picker = page.getByRole('dialog', { name: 'Choose a Skin to Display' })
  await expect(picker).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('trophy-picker.png') })
  await picker.getByRole('button', { name: new RegExp(itemId) }).click()
  await picker.getByRole('button', { name: 'Display Skin' }).click()
  await expect(picker).toBeHidden()
  await expect.poll(async () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state.trophyAssignments.showcase_1?.itemId as string, saveKey)).toBe(itemId)
  await page.reload()
  await expect.poll(async () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state.trophyAssignments.showcase_1?.itemId as string, saveKey)).toBe(itemId)
})

test('notification deep links select the exact item, result, offer and employee', async ({ page }, testInfo) => {
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await page.waitForFunction((key) => Boolean(localStorage.getItem(key)), saveKey)
  const save = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), saveKey)
  const now = Date.now()
  const item = {
    id: 'e2e-review-item', weapon: 'AUG', finish: 'Surveillance', rarity: 'Consumer',
    baseValue: 0.03, baseMarketValue: 0.03, caseIds: [], collections: ['The Control Collection'],
    image: '/assets/cs2/skins/skin-06a633fd8293_aug_surveillance.png', instanceId: 'review-owned-item',
    wear: 'FactoryNew', floatValue: 0.01, marketValue: 4, isLocked: false,
    isFavorited: false, discoveredAt: now, paintSeed: 1,
    pattern: { family: 'standard', name: 'Standard pattern', premiumMultiplier: 1, referenceConfidence: 'neutral', tier: 'standard' },
    patternPremium: 0,
  }
  const ids = ['collection-book', 'quests', 'market', 'cswear', 'trade-ups', 'business', 'prestige']
  save.state.ui.featureUnlocks = { ...save.state.ui.featureUnlocks, unlockedIds: ids, acknowledgedIds: ids, presentedIds: ids, introducedIds: ids }
  save.state.inventory = [item]
  save.state.inventoryValue = 4
  save.state.marketValues[item.id] = 4
  save.state.ui.tradeUpHistory = [{ id: 'review-result', createdAt: now, inputItemIds: ['consumed-item'], inputValue: 3, outputItem: item, outputValue: 4, profit: 1 }]
  save.state.marketplace.playerListings = [{
    id: 'review-listing', item: { ...item, instanceId: 'review-escrow-item' }, askingPrice: 5,
    fairMarketValue: 4, createdAt: now, expiresAt: now + 86_400_000, status: 'offer-received',
    incomingOffer: { id: 'review-offer', buyer: { id: 'review-buyer', username: 'Browser Buyer', reputation: 90 }, amount: 4.5, createdAt: now, expiresAt: now + 86_400_000 },
  }]
  save.state.business.alerts = [{
    id: 'review-alert', watchlistId: 'review-watch', listingId: 'review-market-listing',
    skinId: item.id, skinName: 'AUG | Surveillance', image: item.image,
    seller: 'Browser Seller', price: 3, wear: 'FactoryNew', float: 0.01,
    estimatedValue: 4, discount: 0.25, confidence: 'market',
    expiresAt: now + 86_400_000, discoveredAt: now, status: 'new',
  }]
  save.state.business.pendingTradeUpApproval = {
    id: 'review-approval', inputItemIds: [], inputValue: 3, expectedOutputValue: 4,
    expectedProfit: 1, expectedRoi: 0.33, createdAt: now, reason: 'Review this contract',
  }
  await page.addInitScript(({ key, envelope }) => {
    if (sessionStorage.getItem('review-deep-links-seeded')) return
    localStorage.setItem(key, JSON.stringify(envelope))
    sessionStorage.setItem('review-deep-links-seeded', '1')
  }, { key: saveKey, envelope: save })

  await page.goto('/inventory?item=review-owned-item')
  await expect(page.getByRole('dialog')).toContainText('AUG | Surveillance')
  await page.screenshot({ path: testInfo.outputPath('inventory-deep-link.png') })
  await page.goto('/trade-ups?result=review-result')
  await expect(page.getByTestId('selected-trade-up-result')).toContainText('AUG | Surveillance')
  await expect.poll(async () => {
    const box = await page.getByTestId('selected-trade-up-result').boundingBox()
    return Boolean(box && box.y >= 0 && box.y < 720)
  }).toBe(true)
  await page.screenshot({ path: testInfo.outputPath('trade-up-result.png') })
  await page.goto('/cswear?tab=sell&offer=review-offer')
  await expect(page.getByTestId('selected-market-offer')).toContainText('Browser Buyer offered')
  await page.screenshot({ path: testInfo.outputPath('market-offer.png') })
  await page.goto('/business?employee=marketScout')
  await expect(page.getByTestId('selected-employee')).toContainText('Market Scout')
  await page.screenshot({ path: testInfo.outputPath('employee-deep-link.png') })
  await page.goto('/business?alert=review-alert')
  await expect(page.getByTestId('selected-business-alert')).toContainText('Browser Seller')
  await page.goto('/business?approval=review-approval')
  await expect(page.getByTestId('selected-business-approval')).toContainText('Review this contract')
  await page.goto('/inventory?item=missing-item')
  await expect(page.getByText('This update is no longer available, but your progress has been saved.')).toBeVisible()
})
