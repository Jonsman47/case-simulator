import { expect, test } from '@playwright/test'

const saveKey = 'case-opening-simulator:game-state'
async function state(page: import('@playwright/test').Page) { return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state, saveKey) }
async function seedMarketplace(page: import('@playwright/test').Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await expect.poll(async () => (await state(page))?.ui?.onboarding?.isDismissed).toBe(true)
  const envelope = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), saveKey)
  envelope.state.money = 1_000
  const ids = ['collection-book', 'quests', 'market', 'cswear', 'trade-ups', 'business', 'prestige']
  envelope.state.ui.featureUnlocks = { ...envelope.state.ui.featureUnlocks, unlockedIds: ids, acknowledgedIds: ids, presentedIds: ids, introducedIds: ids }
  await page.addInitScript((save) => {
    if (sessionStorage.getItem('buy-order-seeded')) return
    localStorage.setItem('case-opening-simulator:game-state', save)
    sessionStorage.setItem('buy-order-seeded', '1')
  }, JSON.stringify(envelope))
  await page.reload()
}

test('Buy Now buys three exact listings for their individual prices once', async ({ page }) => {
  await seedMarketplace(page)
  await page.goto('/cswear')
  await page.getByRole('textbox', { name: 'Search skin markets' }).fill('P250 Sand Dune')
  await page.getByRole('button', { name: /P250 \| Sand Dune.*View all listings/i }).first().click()
  const before = await state(page)
  await page.getByText('Buy multiple copies').click()
  const panel = page.getByRole('region', { name: 'Buy Available Skins' })
  await panel.getByRole('spinbutton', { name: 'Quantity' }).fill('3')
  await panel.getByRole('button', { name: 'Review Purchase' }).click()
  const dialog = page.getByRole('dialog', { name: 'Buy 3 Skins?' })
  await expect(dialog.locator('li')).toHaveCount(3)
  await dialog.getByRole('button', { name: 'Buy 3 Skins' }).click()
  await expect(panel.getByText('Purchase Complete')).toBeVisible()
  await expect.poll(async () => (await state(page)).inventory.length).toBe(before.inventory.length + 3)
  const after = await state(page)
  const acquired = after.inventory.slice(0, 3).map((item: { instanceId: string }) => item.instanceId)
  expect(new Set(acquired).size).toBe(3)
  const transactions = after.marketplace.transactions.filter((transaction: { item: { instanceId: string } }) => acquired.includes(transaction.item.instanceId))
  expect(transactions).toHaveLength(3)
  expect(after.achievements).toEqual(expect.arrayContaining([expect.objectContaining({isClaimed:true,rewardCash:2})]))
  expect(after.money).toBeCloseTo(before.money + 2 - transactions.reduce((sum: number, entry: { price: number }) => sum + entry.price, 0))
  await page.reload()
  expect((await state(page)).inventory.length).toBe(after.inventory.length)
})

test('Buy Order reserves cash, receives one online fill, then releases only its remainder', async ({ page }, testInfo) => {
  await seedMarketplace(page)
  await page.goto('/cswear?tab=orders')
  await page.getByRole('textbox', { name: 'Skin to Buy' }).fill('P250 Sand Dune')
  await page.getByRole('combobox', { name: 'Skin to Buy' }).selectOption({ label: 'P250 | Sand Dune' })
  await page.getByRole('spinbutton', { name: 'Quantity Wanted' }).fill('5')
  await page.getByRole('spinbutton', { name: 'Maximum Price Per Skin' }).fill('100')
  await page.getByText(/Any wear · Any edition/).click()
  await page.getByRole('combobox',{name:'Condition',exact:true}).selectOption('FieldTested')
  await page.getByRole('combobox',{name:'Edition',exact:true}).selectOption('normal')
  await expect(page.getByText('Cash to Reserve').locator('..')).toContainText('$500.00')
  await page.getByRole('button', { name: 'Place Buy Order' }).first().click()
  await page.getByRole('dialog', { name: 'Place This Buy Order?' }).getByRole('button', { name: 'Place Buy Order' }).click()
  await expect.poll(async () => (await state(page)).marketplace.buyOrders.length).toBe(1)
  const placed = await state(page)
  expect(placed.money).toBe(500)
  expect(placed.inventory).toHaveLength(0)
  for (const [width, height] of [[1920, 1080], [1366, 768], [1280, 720], [768, 1024], [375, 812], [320, 568]]) {
    await page.setViewportSize({ width, height })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await page.getByRole('button', { name: 'Cancel Order' }).scrollIntoViewIfNeeded()
    await expect(page.getByRole('button', { name: 'Cancel Order' })).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath(`buy-order-${width}.png`) })
  }
  await page.addInitScript((key) => {
    if (sessionStorage.getItem('order-tick-seeded')) return
    const save = JSON.parse(localStorage.getItem(key) ?? '{}')
    save.state.marketplace.buyOrders[0].lastMatchedAt = Date.now() - 120_000
    localStorage.setItem(key, JSON.stringify(save))
    sessionStorage.setItem('order-tick-seeded', '1')
  }, saveKey)
  await page.reload()
  await expect.poll(async () => (await state(page)).marketplace.buyOrders[0].fills.length).toBe(1)
  const filled = await state(page)
  const fill = filled.marketplace.buyOrders[0].fills[0]
  const bought=filled.inventory.find((i:{instanceId:string})=>i.instanceId===fill.itemInstanceId)
  expect(bought.wear).toBe('FieldTested')
  expect(bought.statTrak||bought.souvenir).toBeFalsy()
  expect(fill.price).toBeLessThanOrEqual(100)
  expect(filled.inventory.map((item: { instanceId: string }) => item.instanceId)).toContain(fill.itemInstanceId)
  expect(filled.achievements).toEqual(expect.arrayContaining([expect.objectContaining({isClaimed:true,rewardCash:2})]))
  expect(filled.money).toBeCloseTo(600 + 2 - fill.price)
  await page.getByRole('button', { name: 'Cancel Order' }).click()
  await page.getByRole('dialog', { name: 'Cancel This Buy Order?' }).getByRole('button', { name: 'Cancel Buy Order' }).click()
  await expect.poll(async () => (await state(page)).marketplace.buyOrders[0].status).toBe('cancelled')
  const cancelled = await state(page)
  expect(cancelled.money).toBeCloseTo(1_000 + 2 - fill.price)
  expect(cancelled.inventory).toHaveLength(1)
  await page.reload()
  expect((await state(page)).marketplace.buyOrders[0].status).toBe('cancelled')
  expect((await state(page)).inventory).toHaveLength(1)
})

test('Buy Now explains unavailable quantity and links to a standing order', async ({ page }) => {
  await seedMarketplace(page)
  await page.goto('/cswear')
  await page.getByRole('textbox', { name: 'Search skin markets' }).fill('AK-47 Redline')
  await page.getByRole('button', { name: /AK-47 \| Redline.*View all listings/i }).first().click()
  await page.getByText('Buy multiple copies').click()
  const panel = page.getByRole('region', { name: 'Buy Available Skins' })
  await panel.getByRole('spinbutton', { name: 'Quantity' }).fill('10')
  await panel.getByRole('spinbutton', { name: 'Maximum Price Per Skin' }).fill('0.01')
  await expect(panel.getByText('Only 0 matching skins are available right now.')).toBeVisible()
  await expect(panel.getByRole('button', { name: 'Review Purchase' })).toBeDisabled()
  await panel.getByRole('button', { name: 'Create Buy Order for 10 More' }).click()
  await expect(page.getByRole('heading', { name: 'Create a Buy Order' })).toBeVisible()
  await expect(page.getByLabel('Quantity Wanted')).toHaveValue('10')
  await expect(page.getByLabel('Maximum Price Per Skin')).toHaveValue('0.01')
  await expect(page.getByRole('combobox', { name: 'Skin to Buy' })).not.toHaveValue('')
})

test('multiple orders retain separate reserves and the beginner guide is replayable', async ({ page }) => {
  await seedMarketplace(page)
  await page.goto('/cswear?tab=orders')
  await page.getByRole('button', { name: 'Two Ways to Buy' }).click()
  for (const title of ['Two Ways to Buy', 'Choose Your Skin', 'Set Your Limit', 'Your Money Is Reserved', 'Wait for a Match', 'Track or Cancel']) {
    await expect(page.getByRole('dialog', { name: title })).toBeVisible()
    await page.getByRole('dialog', { name: title }).getByRole('button', { name: title === 'Track or Cancel' ? 'Got It' : 'Next' }).click()
  }
  await page.getByRole('textbox', { name: 'Skin to Buy' }).fill('P250 Sand Dune')
  await page.getByRole('combobox', { name: 'Skin to Buy' }).selectOption({ label: 'P250 | Sand Dune' })
  await page.getByRole('spinbutton', { name: 'Maximum Price Per Skin' }).fill('100')
  for (let count = 1; count <= 2; count++) {
    await page.getByRole('button', { name: 'Place Buy Order' }).first().click()
    await page.getByRole('dialog', { name: 'Place This Buy Order?' }).getByRole('button', { name: 'Place Buy Order' }).click()
    await expect.poll(async () => (await state(page)).marketplace.buyOrders.length).toBe(count)
  }
  const placed = await state(page)
  expect(placed.money).toBe(800)
  expect(placed.marketplace.buyOrders.map((order: { id: string }) => order.id).every((id: string, index: number, ids: string[]) => ids.indexOf(id) === index)).toBe(true)
  await page.reload()
  expect((await state(page)).marketplace.buyOrders).toHaveLength(2)
})
