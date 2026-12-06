import { mkdirSync } from 'node:fs'
import { expect, test } from '@playwright/test'

const screenshotDir = 'docs/screenshots/foundation-1'
const sizes = [{ width: 1280, height: 720 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }]

test('core desktop workspaces fit their viewport', async ({ page }) => {
  test.setTimeout(180_000)
  mkdirSync(screenshotDir, { recursive: true })
  await page.setViewportSize(sizes[1])
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  for (const size of sizes) {
    await page.setViewportSize(size)
    await expect(page.getByRole('button', { name: 'Open 1', exact: true })).toBeVisible()
    await page.screenshot({ path: `${screenshotDir}/cases-${size.width}.png` })
  }

  await page.setViewportSize(sizes[1])
  await page.getByRole('button', { name: 'Open 10', exact: true }).click()
  const opening = page.getByRole('dialog', { name: 'Case opening animation' })
  await opening.getByRole('button', { name: 'Skip opening animation' }).click({ force: true, timeout: 3_000 }).catch(() => undefined)
  const summary = page.getByRole('dialog', { name: 'Case opening batch summary' })
  await expect(summary).toBeVisible({ timeout: 20_000 })
  await expect(summary.getByRole('checkbox')).toHaveCount(10)
  for (const size of sizes) {
    await page.setViewportSize(size)
    const fit = await summary.evaluate((node) => {
      const scroller = node.querySelector('.overflow-y-auto')
      return scroller ? scroller.scrollHeight <= scroller.clientHeight + 2 : false
    })
    expect(fit, `Ten results should fit at ${size.width}×${size.height}`).toBe(true)
    await expect(summary.getByRole('button', { name: 'Sell Selected' })).toBeInViewport()
    await page.screenshot({ path: `${screenshotDir}/results-${size.width}.png` })
  }

  await summary.getByRole('button', { name: /Inspect / }).first().click()
  const inspection = page.locator('[data-onboarding-target="item-details"]')
  for (const size of sizes) {
    await page.setViewportSize(size)
    await expect(inspection.getByText('Estimated Value', { exact: true }).first()).toBeVisible()
    await expect(inspection.getByRole('button', { name: 'Sell Instantly' })).toBeInViewport()
    await page.screenshot({ path: `${screenshotDir}/inspection-${size.width}.png` })
  }
  await inspection.getByRole('button', { name: 'Close item details' }).click()
  await summary.getByRole('button', { name: 'Close opening summary' }).click()

  await page.goto('/work')
  await page.getByRole('button', { name: 'Play Diamond Miner' }).click()
  await page.getByRole('button', { name: 'Start mining' }).click()
  await expect(page.getByLabel('Mining grid').getByRole('button')).toHaveCount(42)
  const firstBlock = page.getByRole('button', { name: /block at depth 1, reachable/ }).first()
  for (let count = 0; count < 4 && await firstBlock.isEnabled(); count += 1) await firstBlock.click()
  for (const size of sizes) {
    await page.setViewportSize(size)
    await expect(page.getByLabel('Mining grid')).toBeInViewport()
    await expect(page.getByRole('button', { name: 'Cash out safely' })).toBeInViewport()
    await page.screenshot({ path: `${screenshotDir}/diamond-${size.width}.png` })
  }
  await page.getByRole('button', { name: 'Close Diamond Miner' }).click()
  await page.getByRole('button', { name: 'Play Warehouse Rush' }).click()
  for (const size of sizes) {
    await page.setViewportSize(size)
    await expect(page.locator('[data-warehouse-lane]')).toHaveCount(4)
    for (const bin of await page.locator('[data-warehouse-lane]').all()) await expect(bin).toBeInViewport()
    await page.screenshot({ path: `${screenshotDir}/warehouse-${size.width}.png` })
  }
})

test('desktop menus close and the mobile tutorial follows the drawer', async ({ page }) => {
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  const menu = page.getByRole('button', { name: 'Open Inventory menu' })
  await menu.click()
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('menuitem', { name: 'Inventory' }).click({ timeout: 5_000 })
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await menu.click()
  await page.keyboard.press('Escape')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')

  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('case-opening-simulator:game-state') ?? '{}').state?.ui?.onboarding?.isDismissed)).toBe(true)
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('case-opening-simulator:game-state') ?? '{}'))
  save.state.ui.onboarding = { ...save.state.ui.onboarding, activeStepId: 'inventory_nav', isDismissed: false, isReviewing: true, isPaused: false }
  await page.addInitScript((value) => localStorage.setItem('case-opening-simulator:game-state', value), JSON.stringify(save))
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/cases')
  const guide = page.getByTestId('onboarding-tutorial')
  await expect(guide).toContainText('Open the navigation menu first.')
  const menuButton = page.locator('[data-onboarding-target="mobile-menu"]')
  await expect(page.getByTestId('onboarding-spotlight')).toBeVisible()
  await menuButton.click()
  const mobileInventory = page.locator('[data-onboarding-target="mobile-nav-inventory"]:visible').first()
  await expect(mobileInventory).toBeVisible()
  await mobileInventory.click()
  await expect(page).toHaveURL(/\/inventory/)
  await expect(guide).toContainText('Inspect Your Skin')
  await expect(page.getByTestId('onboarding-spotlight')).toBeHidden()
  await page.setViewportSize({ width: 1366, height: 768 })
  await expect(page.getByTestId('onboarding-spotlight')).toBeHidden()
})

test('other Work boards expose their controls without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/work')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await page.getByRole('button', { name: 'Play Package Delivery' }).click()
  await page.getByRole('button', { name: 'Start route' }).click()
  await expect(page.getByLabel('Delivery map')).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Drive down' })).toBeInViewport()
  await page.getByRole('button', { name: 'Close Package Delivery' }).click()
  await page.getByRole('button', { name: 'Play Circuit Repair' }).click()
  await page.getByRole('button', { name: 'Start repair' }).click()
  await expect(page.getByRole('button', { name: /Rotate circuit tile row 3, column 4/ })).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Hint' })).toBeInViewport()
  await page.getByRole('button', { name: 'Close Circuit Repair' }).click()
  await page.getByRole('button', { name: 'Play Memory Circuit' }).click()
  await page.getByRole('button', { name: 'Start Memory Circuit' }).click()
  await expect(page.getByRole('button', { name: /Memory pad 4/ })).toBeInViewport()
})

test('cancelling the tutorial sale keeps the exact skin', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await page.getByRole('button', { name: 'Open 1', exact: true }).click()
  const opening = page.getByRole('dialog', { name: 'Case opening animation' })
  await opening.getByRole('button', { name: 'Skip opening animation' }).click({ force: true, timeout: 3_000 }).catch(() => undefined)
  const summary = page.getByRole('dialog', { name: 'Case opening batch summary' })
  await expect(summary).toBeVisible({ timeout: 20_000 })
  await summary.getByRole('button', { name: 'Close opening summary' }).click()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('case-opening-simulator:game-state') ?? '{}').state?.lastOpenedItems?.length)).toBe(1)
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('case-opening-simulator:game-state') ?? '{}'))
  const itemId = save.state.lastOpenedItems[0].instanceId as string
  save.state.ui.onboarding = { ...save.state.ui.onboarding, activeStepId: 'selling_vs_cswear', openedItemId: itemId, isDismissed: false, isReviewing: true, isPaused: false }
  await page.addInitScript((value) => localStorage.setItem('case-opening-simulator:game-state', value), JSON.stringify(save))
  await page.goto('/inventory')
  await expect(page.locator('[data-onboarding-target="acquired-item"] [data-testid="inventory-item-card"]')).toBeVisible({ timeout: 5_000 })
  await page.getByTestId('onboarding-tutorial').getByRole('button', { name: 'View My Skin' }).click()
  await expect(page.getByTestId('item-detail-backdrop')).toBeVisible({ timeout: 5_000 })
  await page.getByRole('button', { name: 'Sell Instantly' }).click()
  await expect(page.getByTestId('onboarding-tutorial')).toContainText('Review Your Sale')
  await page.getByTestId('instant-sale-dialog').getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByTestId('instant-sale-dialog')).toBeHidden()
  await page.getByTestId('onboarding-tutorial').getByRole('button', { name: 'Keep My Skin' }).click()
  await expect(page.getByTestId('onboarding-tutorial')).toContainText('Find Something to Work Toward')
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('case-opening-simulator:game-state') ?? '{}').state)
  expect(after.inventory.some((item: { instanceId: string }) => item.instanceId === itemId)).toBe(true)
  expect(after.marketplace.transactions.filter((transaction: { type: string; item: { instanceId: string } }) => transaction.type === 'instant-sale' && transaction.item.instanceId === itemId)).toHaveLength(0)
})
