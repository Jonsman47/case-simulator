import { expect, test } from '@playwright/test'

const saveKey = 'case-opening-simulator:game-state'

test('fresh player follows the real first-opening tutorial and returns to Home', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/')
  await page.getByTestId('tour').click()
  const guide = page.getByTestId('onboarding-tutorial')
  await expect(guide).toContainText('Welcome to the Case Simulator')
  await guide.getByRole('button', { name: 'Continue' }).click()
  await expect(guide).toContainText('Your Money')
  await guide.getByRole('button', { name: 'Continue' }).click()
  await expect(guide).toContainText('Open Your First Case')
  await page.locator('[data-onboarding-target="desktop-nav-cases"]:visible').first().click()
  await expect(guide).toContainText('Check the Price')
  await page.locator('[data-onboarding-target="starter-case"]').click()
  await expect(guide).toContainText('Ready to Open?')
  await page.waitForFunction((key) => Boolean(JSON.parse(localStorage.getItem(key) ?? '{}').state?.statistics), saveKey)
  const before = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state.statistics.casesOpened, saveKey)
  await page.getByRole('button', { name: 'Open 1', exact: true }).click()
  await expect(guide).toContainText('Watch the result')
  const opening = page.getByRole('dialog', { name: 'Case opening animation' })
  await expect(opening).toBeVisible()
  await expect(page.getByTestId('toast-stack')).toBeHidden()
  await opening.getByRole('button', { name: 'Skip opening animation' }).click({ force: true, timeout: 3_000 }).catch(() => undefined)
  await expect(guide).toContainText('Your First Skin', { timeout: 15_000 })
  await page.waitForFunction(({ key, expected }) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.statistics?.casesOpened === expected, { key: saveKey, expected: before + 1 })
  const after = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state.statistics.casesOpened, saveKey)
  expect(after).toBe(before + 1)
  await guide.getByRole('button', { name: 'Continue' }).click()
  const close = opening.getByRole('button', { name: 'Skip opening animation' })
  if (await close.isVisible().catch(() => false)) await close.click().catch(() => undefined)
  await expect(opening).toBeHidden({ timeout: 15_000 })
  await expect(guide).toContainText('Your Inventory')
  const inventoryLink = page.locator('[data-onboarding-target="desktop-nav-inventory"]:visible').first()
  await expect(inventoryLink).toBeVisible()
  await expect(page.getByTestId('onboarding-spotlight')).toBeVisible({ timeout: 15_000 })
  // Sample both boxes in the same frame after the navigation transition.
  await expect.poll(() => inventoryLink.evaluate(node => {
    const marker = document.querySelector('[data-testid="onboarding-spotlight"]')
    return marker ? Math.abs(marker.getBoundingClientRect().x - node.getBoundingClientRect().x) : Infinity
  })).toBeLessThan(9)
  await inventoryLink.click()
  await expect(page).toHaveURL(/\/inventory/, { timeout: 20_000 })
  await expect(guide).toContainText('Inspect Your Skin', { timeout: 20_000 })
  await page.locator('[data-onboarding-target="acquired-item"]').click()
  for (const [target, lesson] of [
    ['inspection-name', 'weapon, then its skin design'],
    ['inspection-rarity', 'Rarity tells'],
    ['inspection-float', 'Float is a wear score'],
    ['inspection-pattern', 'pattern number identifies'],
    ['inspection-value', "Estimated value is a price guide"],
  ]) {
    await expect(guide).toContainText(lesson)
    await expect(page.locator(`[data-onboarding-target="${target}"]`)).toBeVisible()
    if (target === 'inspection-float') {
      await guide.getByRole('button',{name:'0.04'}).click()
      await expect(guide).toContainText('Right!')
      await expect(guide).toContainText(/Float 0\.\d{4}/)
      for (const size of [{ width: 1280, height: 720 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }]) {
        await page.setViewportSize(size)
        await page.screenshot({ path: `test-results/tutorial/float-tutorial-${size.width}.png` })
      }
      await page.setViewportSize({ width: 1366, height: 768 })
    }
    await page.locator(`[data-onboarding-target="${target}"]`).click()
    await guide.getByRole('button', { name: 'Next' }).click()
  }
  await expect(guide).toContainText('Turn Skins Into Cash')
  await expect(page.locator('[data-onboarding-target="sell-instantly"]')).toBeVisible()
  await page.locator('[data-onboarding-target="sell-instantly"]').click()
  await expect(guide).toContainText("This is the cash you'll receive")
  await expect(page.getByTestId('instant-sale-dialog')).toBeVisible()
  const confirm = page.getByTestId('instant-sale-dialog').getByRole('button', { name: 'Confirm Sale' })
  for (const size of [{ width: 1280, height: 720 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(size)
    await expect(confirm).toBeInViewport()
    await page.screenshot({ path: `test-results/tutorial/sale-tutorial-${size.width}.png` })
  }
  await page.setViewportSize({ width: 1366, height: 768 })
  const guideBox = await guide.boundingBox()
  const confirmBox = await confirm.boundingBox()
  expect(guideBox).not.toBeNull()
  expect(confirmBox).not.toBeNull()
  expect(guideBox!.x + guideBox!.width <= confirmBox!.x || confirmBox!.x + confirmBox!.width <= guideBox!.x || guideBox!.y + guideBox!.height <= confirmBox!.y || confirmBox!.y + confirmBox!.height <= guideBox!.y).toBe(true)
  const beforeSale = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state.inventory.length, saveKey)
  await confirm.click()
  await expect.poll(() => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state.inventory.length, saveKey)).toBe(beforeSale - 1)
  await expect(guide).toContainText('What would you like to try?')
  await guide.getByRole('button', {name: /Try sticker capsules/}).click()
  const activity = page.getByTestId('feature-walkthrough')
  await expect(activity).toContainText('Preview a capsule')
  await activity.getByRole('button', {name: 'All activities'}).click()
  await guide.getByRole('button', {name: /Earn cash in Work/}).click()
  await expect(activity).toContainText('Choose a job')
  await activity.getByRole('button', {name: 'All activities'}).click()
  await guide.getByRole('button', { name: 'Go Home' }).click()
  await expect(guide).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Continue Opening' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Current goals' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Recent activity' })).toBeVisible()
})

test('fresh Home has truthful empty activity and tutorial survives reload', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('tour').click()
  await expect(page.getByRole('heading', { name: 'Recent activity' })).toBeVisible()
  await expect(page.getByText('Your first opening, quest, or trade-up will appear here.')).toBeVisible()
  await page.getByTestId('onboarding-tutorial').getByRole('button', { name: 'Continue' }).click()
  await page.reload()
  await expect(page.getByTestId('onboarding-tutorial')).toContainText('Your Money')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await page.reload()
  await expect(page.getByTestId('onboarding-tutorial')).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Next unlock' })).toBeVisible()
})

test('real openings permanently unlock early features and compatible Trade-Ups', async ({ page }) => {
  test.setTimeout(180_000)
  await page.goto('/')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await expect(page.getByRole('heading', { name: 'Next unlock' })).toBeVisible()
  await page.goto('/trade-ups')
  await expect(page.getByText('Feature locked')).toBeVisible()
  await page.goto('/work')
  await page.getByRole('button', { name: 'Play Sort Boxes' }).click()
  for (const color of ['Red', 'Blue', 'Green', 'Yellow']) {
    await page.getByRole('button', { name: `${color} box` }).click()
    await page.getByRole('button', { name: `${color} container` }).click()
  }
  await expect(page.getByText('All four boxes sorted. +$20')).toBeVisible()
  await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.statistics?.workJobsCompleted >= 1, saveKey)
  await page.getByRole('button', { name: 'Close Sort Boxes' }).click()
  await page.goto('/cases?case=crate-4904')
  for (let round = 0; round < 6; round += 1) {
    await page.getByRole('button', { name: 'Open 10', exact: true }).click()
    const opening = page.getByRole('dialog', { name: 'Case opening animation' })
    await opening.getByRole('button', { name: 'Skip opening animation' }).click()
    await page.waitForFunction(() => {
      const dialog = document.querySelector('[role="dialog"][aria-label="Case opening animation"]')
      const control = dialog?.querySelector('button[aria-label="Skip opening animation"]')
      return !dialog || control?.textContent?.includes('Close')
    })
    if (await opening.isVisible().catch(() => false)) await opening.getByRole('button', { name: 'Skip opening animation' }).click().catch(() => undefined)
    await expect(opening).toBeHidden({ timeout: 15_000 })
    const summary = page.getByRole('dialog', { name: 'Case opening batch summary' })
    if (await summary.isVisible().catch(() => false)) await summary.getByRole('button', { name: 'Close opening summary' }).click()
    while (await page.getByRole('button', { name: 'Maybe later' }).isVisible().catch(() => false)) await page.getByRole('button', { name: 'Maybe later' }).click()
    await page.waitForFunction(({ key, count }) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.statistics?.casesOpened >= count, { key: saveKey, count: (round + 1) * 10 })
    const unlocked = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.ui?.featureUnlocks?.unlockedIds ?? [], saveKey)
    if (unlocked.includes('trade-ups')) break
  }
  await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.ui?.featureUnlocks?.unlockedIds?.includes('trade-ups'), saveKey)
  const save = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), saveKey)
  expect(save.state.ui.featureUnlocks.unlockedIds).toEqual(expect.arrayContaining(['collection-book', 'quests', 'trade-ups']))
  await page.goto('/trade-ups')
  await expect(page.getByTestId('trade-up-workbench')).toBeVisible()
  await page.reload()
  await expect(page.getByTestId('trade-up-workbench')).toBeVisible()
})

test('v41 returning player keeps old access without a forced welcome', async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction((key) => Boolean(JSON.parse(localStorage.getItem(key) ?? '{}').state), saveKey)
  const legacy = await page.evaluate((key) => {
    const save = JSON.parse(localStorage.getItem(key) ?? '{}')
    save.version = 41
    save.state.ui.onboarding = { ...save.state.ui.onboarding, version: 1, isDismissed: true }
    delete save.state.ui.featureUnlocks
    return JSON.stringify(save)
  }, saveKey)
  await page.addInitScript((value) => { if (!sessionStorage.getItem('legacy-loaded')) { localStorage.setItem('case-opening-simulator:game-state', value); sessionStorage.setItem('legacy-loaded', '1') } }, legacy)
  await page.reload()
  await expect(page.getByTestId('onboarding-tutorial')).toBeHidden()
  await page.goto('/trade-ups')
  await expect(page.getByTestId('trade-up-workbench')).toBeVisible()
  await page.goto('/business')
  await expect(page.getByRole('heading', { name: 'Business', exact: true })).toBeVisible()
})
