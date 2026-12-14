import { expect, test } from '@playwright/test'

const saveKey = 'case-opening-simulator:game-state'

async function savedState(page: import('@playwright/test').Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state, saveKey)
}

test('selective ten-case sale keeps seven committed instances and survives reload', async ({ page }, testInfo) => {
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await page.getByRole('button', { name: /^Open 10$/i }).click()
  const animation = page.getByRole('dialog', { name: 'Case opening animation' })
  await animation.getByRole('button', { name: 'Skip opening animation' }).click()
  const results = page.getByRole('dialog', { name: 'Case opening batch summary' })
  await expect(results.getByRole('heading', { name: 'Your Case Results' })).toBeVisible()
  await expect.poll(async () => (await savedState(page))?.lastOpenedItems?.length).toBe(10)
  const opened = await savedState(page)
  const ids = opened.lastOpenedItems.slice(0, 3).map((item: { instanceId: string }) => item.instanceId)
  for (const index of [1, 2, 3]) await results.getByRole('checkbox', { name: new RegExp(`case ${index}$`, 'i') }).check()
  await expect(results).toContainText('3 of 10 Selected')
  for (const [width, height] of [[1920, 1080], [1366, 768], [1280, 720], [768, 1024], [375, 812], [320, 568]]) {
    await page.setViewportSize({ width, height })
    await expect(results.getByRole('button', { name: 'Sell Selected' })).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath(`results-${width}.png`) })
  }
  await results.getByRole('button', { name: 'Sell Selected' }).click()
  await results.getByRole('button', { name: 'Sell 3 Skins' }).click()
  await expect(results.getByRole('status')).toContainText('Sold 3 skins for')
  await expect.poll(async () => (await savedState(page)).inventory.length).toBe(7)
  const after = await savedState(page)
  expect(after.inventory).toHaveLength(7)
  expect(after.inventory.every((item: { instanceId: string }) => !ids.includes(item.instanceId))).toBe(true)
  expect(after.statistics.itemsSold - opened.statistics.itemsSold).toBe(3)
  expect(after.marketplace.transactions.filter((transaction: { item: { instanceId: string } }) => ids.includes(transaction.item.instanceId))).toHaveLength(3)
  await page.reload()
  const recovered = await savedState(page)
  expect(recovered.inventory).toHaveLength(7)
  expect(recovered.statistics.itemsSold).toBe(after.statistics.itemsSold)
})

test('Auto-Sell can be found from Inventory and Cases', async ({ page }) => {
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await expect(page.getByRole('region', { name: 'Auto-Sell' }).getByText('Off', { exact: true })).toBeVisible()
  await page.goto('/inventory')
  await page.getByRole('button', { name: 'Auto-Sell', exact: true }).click()
  await expect(page).toHaveURL(/\/auto-sell$/)
  await expect(page.getByRole('heading', { name: 'Auto-Sell', exact: true, level: 1 })).toBeVisible()
})

test('Auto-Sell acts on committed drops once and retains history after reload', async ({ page }) => {
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await expect.poll(async () => Boolean(await savedState(page))).toBe(true)
  const envelope = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), saveKey)
  envelope.state.autoSellRules = [{ id: 'browser-low-value', enabled: true, type: 'minValue', valueThreshold: 1_000_000 }]
  envelope.state.settings.autoSellEnabled = true
  await page.addInitScript(({ key, value }) => {
    if (sessionStorage.getItem('auto-sell-seeded')) return
    localStorage.setItem(key, value)
    sessionStorage.setItem('auto-sell-seeded', '1')
  }, { key: saveKey, value: JSON.stringify(envelope) })
  await page.reload()
  await expect(page.getByRole('region', { name: 'Auto-Sell' }).getByText('On', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /^Open 10$/i }).click()
  await page.getByRole('dialog', { name: 'Case opening animation' }).getByRole('button', { name: 'Skip opening animation' }).click()
  const results = page.getByRole('dialog', { name: 'Case opening batch summary' })
  await expect(results).toContainText('Auto-Sell Proceeds')
  await results.getByRole('button', { name: 'Inspect', exact: true }).first().click()
  await expect(page.getByTestId('item-detail-backdrop')).toBeVisible()
  await page.getByRole('button', { name: 'Close item details' }).click()
  await expect.poll(async () => (await savedState(page))?.statistics?.casesOpened).toBe(envelope.state.statistics.casesOpened + 10)
  const after = await savedState(page)
  const autoSales = after.marketplace.transactions.filter((transaction: { source?: string }) => transaction.source === 'auto-sell')
  expect(after.inventory).toHaveLength(0)
  expect(autoSales).toHaveLength(10)
  expect(after.statistics.itemsSold - envelope.state.statistics.itemsSold).toBe(10)
  await page.reload()
  const recovered = await savedState(page)
  expect(recovered.inventory).toHaveLength(0)
  expect(recovered.marketplace.transactions.filter((transaction: { source?: string }) => transaction.source === 'auto-sell')).toHaveLength(10)
  expect(recovered.statistics.itemsSold).toBe(after.statistics.itemsSold)
})

test('Inventory Select All Visible sells only matching filtered instances', async ({ page }) => {
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await page.getByRole('button', { name: /^Open 10$/i }).click()
  await page.getByRole('dialog', { name: 'Case opening animation' }).getByRole('button', { name: 'Skip opening animation' }).click()
  await page.getByRole('dialog', { name: 'Case opening batch summary' }).getByRole('button', { name: 'Close', exact: true }).click()
  await expect.poll(async () => (await savedState(page))?.inventory?.length).toBe(10)
  const before = await savedState(page)
  const groups = new Map<string, number>()
  for (const item of before.inventory) groups.set(item.weapon, (groups.get(item.weapon) ?? 0) + 1)
  const search = [...groups].find(([, count]) => count > 0 && count < 10)?.[0]
    ?? before.inventory[0].finish
  const matching = before.inventory.filter((item: { weapon: string; finish: string }) => `${item.weapon} ${item.finish}`.toLowerCase().includes(search.toLowerCase()))
  expect(matching.length).toBeGreaterThan(0)
  expect(matching.length).toBeLessThan(10)
  await page.goto('/inventory')
  await page.getByPlaceholder('Search weapon or finish').fill(search)
  await expect(page.getByText(`${matching.length} of 10 items`)).toBeVisible()
  await page.getByRole('button', { name: 'Select All Visible' }).click()
  const toolbar = page.getByText(`Manage Skins · ${matching.length} selected`)
  await expect(toolbar).toBeVisible()
  await page.getByRole('button', { name: 'Sell Selected' }).click()
  await page.getByRole('dialog', { name: 'Confirm bulk sale' }).getByRole('button', { name: `Sell ${matching.length} Skins` }).click()
  await expect.poll(async () => (await savedState(page))?.inventory?.length).toBe(10 - matching.length)
  const after = await savedState(page)
  const sold = new Set(matching.map((item: { instanceId: string }) => item.instanceId))
  expect(after.inventory.every((item: { instanceId: string }) => !sold.has(item.instanceId))).toBe(true)
  expect(after.statistics.itemsSold - before.statistics.itemsSold).toBe(matching.length)
})

test('block rules persist and settle only unprotected drops in an opening',async({page})=>{
  await page.goto('/auto-sell')
  await page.getByRole('button',{name:'Skip beginner tutorial'}).click()
  await page.getByLabel('Threshold').fill('1000000')
  await page.getByRole('button',{name:'Review & activate'}).click()
  await page.getByRole('button',{name:'Confirm & activate'}).click()
  await expect.poll(async()=> (await savedState(page))?.autoSellRules[0]?.type).toBe('program')
  await page.goto('/cases')
  await page.getByRole('button',{name:/^Open 10$/i}).click()
  await page.getByRole('button',{name:'Skip opening animation'}).click()
  await expect.poll(async()=> (await savedState(page))?.statistics.casesOpened).toBe(10)
  const state=await savedState(page)
  const sales=state.marketplace.transactions.filter((t:{source:string})=>t.source==='auto-sell')
  expect(sales.length+state.inventory.length).toBe(10)
  for(const sale of sales){
    expect(sale.item.statTrak||sale.item.souvenir||sale.item.wear==='FactoryNew'||sale.item.rarity==='SpecialItem').toBeFalsy()
  }
  for(const item of state.inventory) expect(item.statTrak||item.souvenir||item.wear==='FactoryNew'||['SpecialItem','Contraband'].includes(item.rarity)||['exceptional','iconic'].includes(item.pattern?.tier)).toBeTruthy()
})
