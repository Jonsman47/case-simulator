import { connectTestKits } from './music-library'
import { expect, test, type Page } from '@playwright/test'

const saveKey = 'case-opening-simulator:game-state'

type CashEntry={rewardCash?:number;isClaimed:boolean}
function newAwards(before:CashEntry[],after:CashEntry[]) {
  return after.slice(before.length).reduce((sum,a)=>sum+(a.isClaimed?a.rewardCash??0:0),0)
}

async function dismissTutorial(page: Page) {
  const skip = page.getByRole('button', { name: 'Skip beginner tutorial' })
  await expect.poll(async () => {
    const dismissed = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.ui?.onboarding?.isDismissed === true, saveKey)
    return dismissed || await skip.isVisible().catch(() => false)
  }, { timeout: 20_000 }).toBe(true)
  if (await skip.isVisible().catch(() => false)) await skip.click()
  await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.ui?.onboarding?.isDismissed === true, saveKey)
  const needsRegressionAccess = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.ui?.featureUnlocks?.unlockedIds?.length !== 7, saveKey)
  if (needsRegressionAccess) {
    const fixture = await page.evaluate((key) => {
      const save = JSON.parse(localStorage.getItem(key) ?? '{}')
      const ids = ['collection-book', 'quests', 'market', 'cswear', 'trade-ups', 'business', 'prestige']
      save.state.ui.featureUnlocks = { ...save.state.ui.featureUnlocks, unlockedIds: ids, acknowledgedIds: ids, presentedIds: ids, introducedIds: ids }
      return JSON.stringify(save)
    }, saveKey)
    await page.addInitScript(({ key, value }) => {
      if (sessionStorage.getItem('regression-unlocks-seeded')) return
      localStorage.setItem(key, value)
      sessionStorage.setItem('regression-unlocks-seeded', '1')
    }, { key: saveKey, value: fixture })
    await page.reload()
  }
}

async function dismissEventPopup(page: Page) {
  const dismiss = page.getByRole('button', { name: 'Dismiss event popup' })
  if (await dismiss.isVisible().catch(() => false)) await dismiss.click()
}

async function dismissPwaNotification(page: Page) {
  const dismiss = page.getByRole('button', { name: 'Dismiss PWA notification' })
  if (await dismiss.isVisible().catch(() => false)) await dismiss.click()
}

async function readSave(page: Page) {
  await page.waitForFunction((key) => Boolean(localStorage.getItem(key)), saveKey)
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), saveKey)
}

async function closeSummary(page: Page) {
  const summary = page.getByRole('dialog', { name: 'Case opening batch summary' })
  if (await summary.isVisible().catch(() => false)) await page.getByRole('button', { name: 'Close opening summary' }).click()
}

async function openBatch(page: Page, quantity: number) {
  if (!await page.getByRole('button', { name: new RegExp(`^open ${quantity}$`, 'i') }).isVisible().catch(() => false)) await page.goto('/cases')
  await page.getByRole('button', { name: new RegExp(`^open ${quantity}$`, 'i') }).click()
  const opening = page.getByRole('dialog', { name: 'Case opening animation' })
  await expect(opening).toBeVisible()
  if (quantity > 1) {
    await expect(opening.getByText('Case 01')).toBeVisible()
    await expect(opening.getByText(`Case ${String(quantity).padStart(2, '0')}`)).toBeVisible()
  }
  const skip = page.getByRole('button', { name: 'Skip opening animation' })
  await skip.click()
  const completionState = await page.waitForFunction(() => {
    const dialog = document.querySelector('[role="dialog"][aria-label="Case opening animation"]')
    if (!dialog) return 'closed'
    const action = dialog.querySelector<HTMLButtonElement>('button[aria-label="Skip opening animation"]')
    return action?.textContent?.includes('Close') ? 'close' : false
  }, undefined, { timeout: 15_000 }).then((handle) => handle.jsonValue())
  if (completionState === 'close') {
    // A normal single opening may auto-close between the completion check and
    // this optional click. Premium and batch results remain open and are closed
    // here; a detached button therefore means the intended state already won.
    await skip.click({ timeout: 2_000 }).catch(() => undefined)
  }
  await expect(opening).toBeHidden({ timeout: 15_000 })
  await closeSummary(page)
}

test('new player can complete every supported opening size with exact-once transactions', async ({ page }) => {
  const consoleErrors: string[] = []
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/')
  await dismissTutorial(page)
  await dismissEventPopup(page)
  await dismissPwaNotification(page)
  await page.goto('/cases')
  await expect(page.getByRole('button', { name: 'Open 10' })).toBeVisible()

  const before = await readSave(page)
  const costPanel = await page.getByText('Open Cost', { exact: true }).first().locator('..').textContent()
  const caseCost = Number(costPanel?.match(/\$([\d.]+)/)?.[1])
  for (const quantity of [1, 2, 3, 5, 10]) await openBatch(page, quantity)
  await page.waitForFunction(({ key, expected }) => {
    const value = JSON.parse(localStorage.getItem(key) ?? '{}')
    return value.state?.statistics?.casesOpened >= expected
  }, { key: saveKey, expected: before.state.statistics.casesOpened + 21 })
  const after = await readSave(page)

  expect(after.state.inventory.length - before.state.inventory.length).toBe(21)
  expect(after.state.statistics.casesOpened - before.state.statistics.casesOpened).toBe(21)
  // Milestone rewards also change the wallet. Check the actual cash debits.
  const spent=after.state.statistics.moneySpent-before.state.statistics.moneySpent
  expect(spent).toBeGreaterThan(0)
  expect(spent).toBeLessThanOrEqual(caseCost * 21 + .005)
  expect(after.state.money - before.state.money).toBeCloseTo(newAwards(before.state.achievements,after.state.achievements) + after.state.statistics.moneyEarned - before.state.statistics.moneyEarned - spent, 2)
  expect(consoleErrors).toEqual([])
})

test('batch summary Open Another repeats the same quantity as one fresh exact-once session', async ({ page }) => {
  await page.goto('/')
  await dismissTutorial(page)
  await dismissEventPopup(page)
  await dismissPwaNotification(page)
  await page.goto('/cases')
  const before = await readSave(page)
  const costPanel = await page.getByText('Open Cost', { exact: true }).first().locator('..').textContent()
  const caseCost = Number(costPanel?.match(/\$([\d.]+)/)?.[1])

  async function finishTwoCaseAnimation() {
    const opening = page.getByRole('dialog', { name: 'Case opening animation' })
    await expect(opening).toBeVisible()
    await opening.getByRole('button', { name: 'Skip opening animation' }).click()
    await expect(opening).toBeHidden({ timeout: 15_000 })
    return page.getByRole('dialog', { name: 'Case opening batch summary' })
  }

  await page.getByRole('button', { name: 'Open 2', exact: true }).click()
  const firstSummary = await finishTwoCaseAnimation()
  await expect(firstSummary).toBeVisible()
  await firstSummary.getByRole('button', { name: 'Open Another 2' }).click()
  await expect(firstSummary).toBeHidden()
  const secondSummary = await finishTwoCaseAnimation()
  await expect(secondSummary).toBeVisible()
  await secondSummary.getByRole('button', { name: 'Close opening summary' }).click()

  await page.waitForFunction(({ key, expected }) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.statistics?.casesOpened === expected, { key: saveKey, expected: before.state.statistics.casesOpened + 4 })
  const after = await readSave(page)
  expect(after.state.inventory.length - before.state.inventory.length).toBe(4)
  expect(after.state.statistics.casesOpened - before.state.statistics.casesOpened).toBe(4)
  // Milestone rewards also change the wallet. Check the actual cash debits.
  const spent=after.state.statistics.moneySpent-before.state.statistics.moneySpent
  expect(spent).toBeGreaterThan(0)
  expect(spent).toBeLessThanOrEqual(caseCost * 4 + .005)
  expect(after.state.money - before.state.money).toBeCloseTo(newAwards(before.state.achievements,after.state.achievements) + after.state.statistics.moneyEarned - before.state.statistics.moneyEarned - spent, 2)
})

test('opening advances a tracked story quest and the exact-once reward survives reload', async ({ page }) => {
  await page.goto('/')
  await dismissTutorial(page)
  await dismissEventPopup(page)
  await expect(page.getByText('The First Crack').first()).toBeVisible()
  const before = await readSave(page)
  await openBatch(page, 1)
  await page.goto('/quests')
  const quest = page.getByTestId('quest-story-first-crack')
  await expect(quest).toContainText('Stage 2/3')
  await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.quests?.progress?.['story-first-crack']?.stageIndex === 1, saveKey)
  const claimed = await readSave(page)
  expect(claimed.state.quests.processedRequestIds.filter((id: string) => id.startsWith('auto-quest:story-first-crack:'))).toHaveLength(1)
  expect(claimed.state.dailyRewards.openingCredits - before.state.dailyRewards.openingCredits).toBeGreaterThanOrEqual(1.5)
  await page.reload()
  await expect(page.getByTestId('quest-story-first-crack')).toContainText('Stage 2/3')
  const reloaded = await readSave(page)
  expect(reloaded.state.dailyRewards.openingCredits).toBe(claimed.state.dailyRewards.openingCredits)

  await expect(page.getByRole('navigation', { name: 'Quest sections' }).getByRole('button')).toHaveCount(3)
  await expect(page.getByRole('button', { name: 'Characters' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Collection Hunts' }).click()
  await expect(page.getByTestId('quest-hunt-sidearm-sampler')).toBeVisible()
  await page.getByRole('button', { name: 'Current Quests' }).click()
  await expect(page.getByTestId('quest-story-first-crack')).toContainText('Stage 2/3')
})

test('deterministic Gold fixture is skippable and creates a permanent journal record', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => .999999 })
  await page.goto('/')
  await dismissTutorial(page)
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Open 1', exact: true }).click()
  const opening = page.getByRole('dialog', { name: 'Case opening animation' })
  await expect(opening).toBeVisible()
  await page.getByRole('button', { name: 'Skip opening animation' }).click()
  await expect(opening.getByText('Personal best')).toBeVisible({ timeout: 15_000 })
  await expect(opening.getByText('First rare drop')).toBeVisible()
  await page.getByRole('button', { name: 'Skip opening animation' }).click()
  await page.goto('/quests?tab=completed')
  await expect(page.getByText('1 notable openings')).toBeVisible()
  await expect(page.getByText(/Pattern #/).first()).toBeVisible()
  const save = await readSave(page)
  expect(save.state.dropJournal.specialCount).toBe(1)
  expect(save.state.dropJournal.entries).toHaveLength(1)
})

test('work jobs are usable and skill jobs claim only once', async ({ page }) => {
  await page.goto('/work')
  await dismissTutorial(page)
  await dismissEventPopup(page)
  await dismissPwaNotification(page)
  await expect(page.locator('[data-guide-target=work-job-card]')).toHaveCount(8)

  await page.getByRole('button', { name: 'Play Sort Boxes' }).click()
  for (const color of ['Red', 'Blue', 'Green', 'Yellow']) {
    await page.getByRole('button', { name: `${color} box` }).click()
    await page.getByRole('button', { name: `${color} container` }).click()
  }
  await expect(page.getByText('All four boxes sorted. +$20')).toBeVisible()

  await page.getByRole('button', { name: 'Close Sort Boxes' }).click()
  await page.getByRole('button', { name: 'Play Precision Strike' }).click()
  await page.getByRole('button', { name: 'Start Precision Strike' }).click()
  for (let attempt = 0; attempt < 5; attempt += 1) await page.getByRole('button', { name: 'Stop precision marker' }).click()
  await expect(page.getByRole('dialog', { name: 'Precision Strike minigame' }).getByText(/Score \d+%/)).toBeVisible()
  await page.getByRole('button', { name: 'Close Precision Strike' }).click()
  await page.waitForFunction((key) => {
    const value = JSON.parse(localStorage.getItem(key) ?? '{}')
    return value.state?.statistics?.workJobsCompleted === 2
  }, saveKey)
  const save = await readSave(page)
  expect(save.state.statistics.workJobsCompleted).toBe(2)
  expect(save.state.money).toBeGreaterThanOrEqual(126.5)
  expect(save.state.money).toBeLessThanOrEqual(133.5)
})

test('mining and music settle once while a missed flight allows a retry', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0 })
  await page.goto('/work')
  await page.getByRole('button',{name:'Skip beginner tutorial'}).click()
  const before = await readSave(page)

  await page.getByRole('button', { name: 'Play Diamond Miner' }).click()
  await page.getByRole('button', { name: 'Start mining' }).click()
  await page.getByRole('button', { name: /dirt block at depth 1/i }).first().click()
  await page.getByRole('button', { name: 'Cash out safely' }).click()
  await expect(page.getByText('Mining Complete')).toBeVisible()
  await expect(page.getByText(/You earned \$\d+/)).toBeVisible()
  await page.getByRole('button', { name: 'Close Diamond Miner' }).click()

  await page.getByRole('button', { name: 'Play Flap Finch' }).click()
  await page.getByRole('button', { name: 'Boost', exact:true }).click()
  await expect(page.getByText(/Try again · No cooldown/)).toBeVisible()
  await page.getByRole('button', { name: 'Close Flap Finch' }).click()

  await page.getByRole('button', { name: 'Play Guess the Music Kit' }).click()
  if (!await connectTestKits(page)) {
    const after=await readSave(page)
    expect(after.state.statistics.workJobsCompleted-before.state.statistics.workJobsCompleted).toBe(1)
    expect(after.state.workMiniGameCooldowns.diamondMiner).toBeGreaterThan(0)
    expect(after.state.workMiniGameCooldowns.musicQuiz??0).toBe(0)
    return
  }
  await page.getByRole('button', { name: 'Start quiz' }).click()
  const game = page.getByTestId('musicQuiz-game')
  for(let i=0;i<5;i++){
    await expect(game.locator('.kit-choices button')).toHaveCount(4)
    await game.locator('.kit-choices button').first().click()
    await expect(game.locator('[data-mark=right]')).toHaveCount(1)
    await expect(game.locator('.kit-record .kit-cover')).toBeVisible()
    if(i<4) await game.getByRole('button',{name:'Next round'}).click()
  }
  await expect(game.getByText(/Final score/)).toBeVisible()

  await page.waitForFunction(({ key, count }) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.statistics?.workJobsCompleted === count, { key: saveKey, count: before.state.statistics.workJobsCompleted + 2 })
  const after = await readSave(page)
  expect(after.state.statistics.workJobsCompleted - before.state.statistics.workJobsCompleted).toBe(2)
  expect(after.state.money).toBeGreaterThan(before.state.money)
  for (const gameId of ['diamondMiner', 'musicQuiz']) expect(after.state.workMiniGameCooldowns[gameId]).toBeGreaterThan(0)
})

test('case roulette center marker stays centered above the animated track', async ({ page }) => {
  await page.goto('/')
  await dismissTutorial(page)
  await page.goto('/cases')
  await page.getByRole('button', { name: 'Open 1', exact: true }).click()
  const marker = page.getByTestId('roulette-center-marker')
  await expect(marker).toBeVisible({ timeout: 5_000 })
  const geometry = await marker.evaluate((element) => {
    const markerBox = element.getBoundingClientRect()
    const stageBox = element.parentElement!.getBoundingClientRect()
    const style = getComputedStyle(element)
    return {
      markerCenter: markerBox.left + markerBox.width / 2,
      pointerEvents: style.pointerEvents,
      stageCenter: stageBox.left + stageBox.width / 2,
      width: markerBox.width,
      zIndex: Number(style.zIndex),
    }
  })
  expect(Math.abs(geometry.markerCenter - geometry.stageCenter)).toBeLessThanOrEqual(1)
  expect(geometry.width).toBeGreaterThanOrEqual(3)
  expect(geometry.zIndex).toBeGreaterThanOrEqual(30)
  expect(geometry.pointerEvents).toBe('none')
  await page.getByRole('button', { name: 'Skip opening animation' }).click()
})

test('Career XP, rank progress, and save reload remain consistent', async ({ page }) => {
  await page.goto('/career')
  await dismissTutorial(page)
  await expect(page.getByRole('main').getByRole('heading', { name: 'Career & Upgrades' })).toBeVisible()
  await expect(page.getByTestId('career-level')).toHaveText('1')
  await expect(page.getByTestId('career-rank')).toHaveText('New Collector')

  await page.goto('/work')
  await page.getByRole('button', { name: 'Play Sort Boxes' }).click()
  for (const color of ['Red', 'Blue', 'Green', 'Yellow']) {
    await page.getByRole('button', { name: `${color} box` }).click()
    await page.getByRole('button', { name: `${color} container` }).click()
  }
  await expect(page.getByText('All four boxes sorted. +$20')).toBeVisible()
  await page.goto('/career')
  const earnedXp = (await readSave(page)).state.career.currentRunXp
  expect(earnedXp).toBeGreaterThan(0)
  await expect(page.getByTestId('career-xp')).toContainText(`${earnedXp} current-run XP`)
  await page.reload()
  await expect(page.getByTestId('career-xp')).toContainText(`${earnedXp} current-run XP`)

  await page.addInitScript(({ key, rankXp }) => {
    const envelope = JSON.parse(localStorage.getItem(key) ?? '{}')
    envelope.state.career.currentRunXp = rankXp
    envelope.state.career.lifetimeXp = Math.max(envelope.state.career.lifetimeXp, rankXp)
    localStorage.setItem(key, JSON.stringify(envelope))
  }, { key: saveKey, rankXp: 7_532 })
  await page.reload()
  await expect(page.getByTestId('career-level')).toHaveText('15')
  await expect(page.getByTestId('career-rank')).toHaveText('Independent Trader')
})

test('Prestige preserves a Vault item and verified recovery replaces rather than merges lineages', async ({ page }) => {
  await page.goto('/')
  await dismissTutorial(page)
  await dismissEventPopup(page)
  await openBatch(page, 1)
  await page.waitForFunction((key) => (JSON.parse(localStorage.getItem(key) ?? '{}').state?.inventory?.length ?? 0) > 0, saveKey)
  const before = await readSave(page)
  const kept = before.state.inventory[0]
  const xp = 16_992
  before.state.money = 20_000
  before.state.inventoryValue = Math.max(25_000, before.state.inventoryValue)
  before.state.statistics.casesOpened = 800
  before.state.career.currentRunXp = xp
  before.state.career.lifetimeXp = Math.max(before.state.career.lifetimeXp, xp)
  before.state.career.currentRunDiscoveryKeys = Array.from({ length: 100 }, (_, index) => `e2e-discovery-${index}`)
  before.state.economyLedger.currentRun.tradeUpOutputValue = 6_000
  before.state.economyLedger.itemCostBasis[kept.instanceId] = 123.45
  await page.addInitScript(({ key, envelope }) => {
    if (sessionStorage.getItem('prestige-e2e-seeded')) return
    localStorage.setItem(key, JSON.stringify(envelope))
    sessionStorage.setItem('prestige-e2e-seeded', 'true')
  }, { key: saveKey, envelope: before })
  await page.reload()
  await page.goto('/prestige')
  await dismissTutorial(page)
  await page.getByRole('button', { name: /Prestige · \+\d+ PP/ }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText(/Legacy Vault · 0\/1/)).toBeVisible()
  await dialog.locator('section button').first().click()
  await dialog.getByRole('checkbox').check()
  await dialog.getByRole('button', { name: /Confirm Prestige/ }).click()
  await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.prestigeLevel === 1, saveKey)
  const after = await readSave(page)
  expect(after.state.inventory).toHaveLength(1)
  expect(after.state.inventory[0]).toMatchObject({ instanceId: kept.instanceId, paintSeed: kept.paintSeed, floatValue: kept.floatValue })
  expect(after.state.economyLedger.itemCostBasis[kept.instanceId]).toBe(123.45)
  expect(after.state.prestigeSystem.runHistory).toHaveLength(1)
  expect(await page.evaluate(() => Object.keys(localStorage).some((key) => key.startsWith('case-opening-simulator:prestige-recovery:')))).toBe(true)

  await page.goto('/settings')
  await page.getByRole('button', { name: 'Restore Snapshot' }).click()
  const recoveryDialog = page.getByRole('dialog')
  await expect(recoveryDialog.getByText('Restore Pre-Prestige Save?')).toBeVisible()
  await recoveryDialog.getByRole('button', { name: 'Replace With Recovery Save' }).click()
  await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.prestigeLevel === 0, saveKey)
  const restored = await readSave(page)
  expect(restored.state.prestigeLevel).toBe(0)
  expect(restored.state.prestigeSystem.runHistory).toHaveLength(0)
  expect(restored.state.inventory.some((item: { instanceId: string }) => item.instanceId === kept.instanceId)).toBe(true)
  expect(restored.state.money).toBe(20_000)
})

test('Collection Book switches between permanent and Current Run scopes', async ({ page }) => {
  await page.goto('/collection-book')
  await dismissTutorial(page)
  await expect(page.getByRole('button', { name: 'All Time' })).toBeVisible()
  await page.getByRole('button', { name: 'Current Run' }).click()
  await expect(page.getByText(/Pre-v38 discoveries could not be assigned reliably/)).toBeVisible()
  await page.getByRole('button', { name: 'All Time' }).click()
  await expect(page.getByText('Collection Rewards')).toBeVisible()
})

test('Career specializations purchase, activate, and persist an upgrade', async ({ page }) => {
  await page.goto('/career')
  await dismissTutorial(page)
  const seeded = await readSave(page)
  seeded.state.money = 5_000_000
  seeded.state.career.currentRunXp = 4_000_000
  seeded.state.career.lifetimeXp = Math.max(seeded.state.career.lifetimeXp, 4_000_000)
  for (const specialization of Object.values(seeded.state.career.specializations)) {
    specialization.currentRunXp = 100_000
    specialization.lifetimeXp = Math.max(specialization.lifetimeXp, 100_000)
  }
  await page.addInitScript(({ envelope, key }) => {
    if (sessionStorage.getItem('career-upgrades-seeded')) return
    localStorage.setItem(key, JSON.stringify(envelope))
    sessionStorage.setItem('career-upgrades-seeded', '1')
  }, { envelope: seeded, key: saveKey })
  await page.reload()

  for (const branch of ['Case Opening', 'Trading', 'Collecting', 'Trade-Ups', 'Business']) {
    await expect(page.getByRole('tab', { name: new RegExp(branch) })).toBeVisible()
  }
  await page.getByRole('tab', { name: /Trading/ }).click()
  await expect(page.getByRole('heading', { name: 'Upgrades', exact: true })).toBeVisible()
  await page.getByRole('tab', { name: /Case Opening/ }).click()

  const upgrade = page.locator('[data-upgrade-id="case-opening.batch-controls"]')
  await upgrade.getByRole('button').first().click()
  await upgrade.getByRole('button', { name: 'Buy Upgrade' }).click()
  await expect(upgrade).toContainText('Lv 1/4')
  await expect(upgrade).toContainText('Maximum: 15 cases')

  await page.reload()
  await expect(page.locator('[data-upgrade-id="case-opening.batch-controls"]')).toContainText('Lv 1/4')
})

test('Business hires, funds, schedules, and persists a paid Case Operator', async ({ page }) => {
  await page.goto('/')
  await dismissTutorial(page)
  const seeded = await readSave(page)
  seeded.state.money = 10_000
  seeded.state.career.currentRunXp = 7_532
  seeded.state.career.lifetimeXp = Math.max(seeded.state.career.lifetimeXp, 7_532)
  await page.addInitScript(({ envelope, key }) => {
    if (sessionStorage.getItem('business-career-seeded')) return
    localStorage.setItem(key, JSON.stringify(envelope))
    sessionStorage.setItem('business-career-seeded', '1')
  }, { envelope: seeded, key: saveKey })
  await page.goto('/business')
  await expect(page.getByRole('heading', { name: 'Business', exact: true })).toBeVisible()
  const caseOperator = page.locator('article').filter({ has: page.getByRole('heading', { name: 'Case Operator' }) }).first()
  await caseOperator.getByRole('button', { name: /Hire/ }).click()
  await expect(caseOperator.getByRole('button', { name: 'Configure' })).toBeVisible()
  await caseOperator.getByRole('button', { name: 'Configure' }).click()
  const configuration = page.getByRole('dialog')
  await configuration.getByRole('spinbutton', { name: 'Budget amount' }).fill('250')
  await configuration.getByRole('button', { name: 'Allocate' }).click()
  await configuration.getByRole('button', { name: 'Close configuration' }).click()
  await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.business?.employees?.caseOperator?.availableCapital === 250, saveKey)
  const before = await readSave(page)
  await caseOperator.getByRole('button', { name: 'Start' }).click()
  await page.waitForFunction(({ key, expected }) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.statistics?.casesOpened > expected, { key: saveKey, expected: before.state.statistics.casesOpened }, { timeout: 45_000 })
  const after = await readSave(page)
  // The operator spends its own budget. Milestones can still pay the player.
  expect(after.state.money - before.state.money).toBeCloseTo(newAwards(before.state.achievements,after.state.achievements) + after.state.statistics.moneyEarned - before.state.statistics.moneyEarned, 2)
  expect(after.state.business.employees.caseOperator.availableCapital).toBeLessThan(250)
  expect(after.state.business.recentOperations[0].type).toBe('case-opened')
  expect(after.state.career.specializations.business.currentRunXp).toBeGreaterThan(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Business', exact: true })).toBeVisible()
  await expect(page.getByRole('status', { name: /Hiring your first employee|Configure operations/ })).toHaveCount(0)
})

test('focused Which Skin Costs More? stays visible, completes all rounds, and cannot claim twice', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0 })
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/work')
  await dismissTutorial(page)
  const before = await readSave(page)
  await page.getByRole('button', { name: 'Play Which Skin Costs More?' }).click()
  const dialog = page.getByRole('dialog', { name: 'Which Skin Costs More? minigame' })
  await expect(dialog).toBeVisible()
  const activeGameScroll = await page.evaluate(() => window.scrollY)

  const assertGameVisible = async () => {
    const box = await page.getByTestId('priceQuiz-game').boundingBox()
    expect(box).not.toBeNull()
    expect(box!.y).toBeGreaterThanOrEqual(0)
    expect(box!.y + box!.height).toBeLessThanOrEqual(720)
    expect(await page.evaluate(() => window.scrollY)).toBe(activeGameScroll)
  }
  await assertGameVisible()
  for (let round = 1; round <= 5; round++) {
    const cards = dialog.locator('[data-pick]')
    await expect(cards).toHaveCount(2)
    await expect(cards.locator('b')).toHaveCount(0)
    await cards.first().click()
    await expect(cards.locator('b')).toHaveCount(2)
    await expect(cards.last()).toBeDisabled()
    await assertGameVisible()
    if (round < 5) await dialog.getByRole('button', {name:'Next round'}).click()
  }
  await expect(page.getByText(/Final score/)).toBeVisible()
  await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.statistics?.workJobsCompleted === 1, saveKey)
  const after = await readSave(page)
  expect(after.state.money).toBeGreaterThan(before.state.money)
  expect(after.state.statistics.workJobsCompleted).toBe(1)

  await page.locator('[data-pick]').last().click({ force: true })
  await page.waitForTimeout(100)
  const afterDuplicateAttempt = await readSave(page)
  expect(afterDuplicateAttempt.state.money).toBe(after.state.money)
  expect(afterDuplicateAttempt.state.statistics.workJobsCompleted).toBe(1)
  await page.getByRole('button', { name: 'Close Which Skin Costs More?' }).click()
  await expect(page.getByRole('button', { name: 'On cooldown' }).last()).toBeDisabled()
})

test('tutorial progress persists, completion stays dismissed, and Settings can replay it', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('tour').click()
  await expect(page.getByTestId('onboarding-tutorial')).toBeVisible()
  await expect(page.getByText('Welcome to the Case Simulator', { exact: false })).toBeVisible()
  await dismissPwaNotification(page)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText('Your Money')).toBeVisible()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.getByText('Your Money')).toBeVisible()
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('button', { name: 'Resume tutorial' }).click()
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.getByTestId('onboarding-tutorial')).toBeHidden()
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Review Tutorial' }).click()
  await expect(page.getByText('Welcome to the Case Simulator', { exact: false })).toBeVisible()
})

test('numbered achievement notifications derive from claimable state and clear after Collect Available Rewards', async ({ page }) => {
  await page.goto('/')
  await dismissTutorial(page)
  const save = await readSave(page)
  save.state.achievements = [
    { id: 'first_case_opened', isClaimed: false, unlockedAt: 1 },
    { id: 'cases_opened_100', isClaimed: false, unlockedAt: 2 },
    { id: 'cases_opened_10000', isClaimed: false, unlockedAt: 3 },
  ]
  await page.addInitScript(({ key, envelope }) => localStorage.setItem(key, JSON.stringify(envelope)), { key: saveKey, envelope: save })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Open Progression menu' }).click()
  await expect(page.getByRole('status', { name: 'Achievements & Stats, 3 notifications' })).toHaveText('3')
  await page.goto('/progress?tab=achievements')
  await page.getByRole('button', { name: 'Collect Available Rewards (3)' }).click()
  await expect(page.getByRole('status', { name: /Achievements & Stats/ })).toHaveCount(0)
})

test('quest notification derives from a legacy completed stage and clears after collecting', async ({ page }) => {
  await page.goto('/')
  await dismissTutorial(page)
  const save = await readSave(page)
  save.state.quests.activity.manualCases = 1
  await page.addInitScript(({ key, envelope }) => localStorage.setItem(key, JSON.stringify(envelope)), { key: saveKey, envelope: save })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Open Cases menu' }).click()
  await expect(page.getByRole('status', { name: 'Quests & Collection Hunts, 1 notification' })).toHaveText('1')
  await page.goto('/quests')
  await page.getByRole('button', { name: 'Claim stage' }).first().click()
  await page.getByRole('button', { name: 'Open Cases menu' }).click()
  await expect(page.getByRole('status', { name: /Quests & Collection Hunts/ })).toHaveCount(0)
})

test('standalone quests keep progress and exact-once rewards on a legacy character save', async ({ page }) => {
  await page.goto('/')
  await dismissTutorial(page)
  const save = await readSave(page)
  save.version = 42
  save.state.quests.npc['rook-vega'].rivalScore = 99
  save.state.quests.activity.manualCases = 1
  await page.addInitScript(({ key, envelope }) => localStorage.setItem(key, JSON.stringify(envelope)), { key: saveKey, envelope: save })
  await page.goto('/quests?tab=characters')
  await expect(page.getByRole('heading', { name: 'Quests', exact: true })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Quest sections' }).getByRole('button')).toHaveCount(3)
  await expect(page.getByRole('button', { name: /Meet Character/ })).toHaveCount(0)
  const before = await readSave(page)
  await page.getByTestId('quest-story-first-crack').getByRole('button', { name: 'Claim stage' }).click()
  await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.quests?.progress?.['story-first-crack']?.stageIndex === 1, saveKey)
  const claimed = await readSave(page)
  expect(claimed.version).toBe(43)
  expect(claimed.state.quests.npc['rook-vega'].rivalScore).toBe(99)
  expect(claimed.state.dailyRewards.openingCredits - before.state.dailyRewards.openingCredits).toBe(1.5)
  await page.getByRole('button', { name: 'Collection Hunts' }).click()
  await expect(page.getByRole('heading', { name: 'Quests', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Completed & Journal' }).click()
  await expect(page.getByText('Permanent Drop Journal')).toBeVisible()
})

test('contextual Float help works by hover, keyboard and touch-sized tap', async ({ page }) => {
  await page.goto('/help')
  await dismissTutorial(page)
  await page.goto('/inventory')
  await page.locator('summary').filter({hasText:'How It Works'}).click()
  const term = page.getByRole('button', { name: 'Explain Wear condition' })
  await term.hover()
  await expect(page.getByRole('dialog', { name: 'Wear condition explanation' })).toContainText('how worn')
  await page.getByRole('button', { name: 'More details' }).click()
  await expect(page.getByRole('dialog')).toContainText('Factory New')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.setViewportSize({ width: 375, height: 812 })
  await page.getByRole('button', { name: 'Explain Wear condition' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('link', { name: 'Help Center' }).click()
  await expect(page).toHaveURL(/\/help\?term=wear/)
  await expect(page.getByTestId('help-article')).toContainText('Wear condition')
  await page.locator('summary').filter({ hasText: 'More details' }).click()
  await expect(page.getByTestId('help-article')).toContainText('Factory New')
})

test('Case Opening Funds quote uses real payment and Work does not advance sale income', async ({ page }) => {
  await page.goto('/')
  await dismissTutorial(page)
  const save = await readSave(page)
  save.state.dailyRewards.openingCredits = 2
  await page.addInitScript(({ key, envelope }) => { if (!sessionStorage.getItem('funds-seeded')) {localStorage.setItem(key, JSON.stringify(envelope)); sessionStorage.setItem('funds-seeded','1')} }, { key: saveKey, envelope: save })
  await page.goto('/cases')
  const breakdown = page.getByLabel('Opening payment breakdown')
  await expect(breakdown).toContainText('Case Opening Funds used')
  await expect(breakdown).toContainText('Cash you pay')
  const before = await readSave(page)
  const fullCost = Number((await breakdown.textContent())?.match(/Open 1 cost: \$([\d.]+)/)?.[1])
  const fundsUsed = Number((await breakdown.textContent())?.match(/Funds used: −\$([\d.]+)/)?.[1])
  const cashCost = Number((await breakdown.textContent())?.match(/Cash you pay: \$([\d.]+)/)?.[1])
  expect(fullCost - fundsUsed).toBeCloseTo(cashCost, 2)
  await openBatch(page, 1)
  await page.waitForFunction(({ key, count }) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.statistics?.casesOpened > count, { key: saveKey, count: before.state.statistics.casesOpened })
  const afterOpen = await readSave(page)
  const awards = afterOpen.state.achievements.slice(before.state.achievements.length).reduce((sum:number, a:{rewardCash?:number;isClaimed:boolean}) => sum + (a.isClaimed ? a.rewardCash ?? 0 : 0), 0)
  expect(awards).toBeGreaterThan(0)
  const earnings = afterOpen.state.statistics.moneyEarned - before.state.statistics.moneyEarned
  expect(before.state.money + awards + earnings - afterOpen.state.money).toBeCloseTo(cashCost, 2)
  expect(afterOpen.state.statistics.moneySpent - before.state.statistics.moneySpent).toBeCloseTo(cashCost, 2)
  expect(afterOpen.state.quests.processedRequestIds.some((id: string) => id.startsWith('auto-quest:story-first-crack:'))).toBe(true)
  expect(before.state.dailyRewards.openingCredits - afterOpen.state.dailyRewards.openingCredits).toBeCloseTo(fundsUsed - 1.5, 2)
  await page.goto('/work')
  await page.getByRole('button', { name: 'Play Sort Boxes' }).click()
  for (const color of ['Red', 'Blue', 'Green', 'Yellow']) {
    await page.getByRole('button', { name: `${color} box` }).click()
    await page.getByRole('button', { name: `${color} container` }).click()
  }
  await page.waitForFunction(({ key, amount }) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.statistics?.moneyEarned > amount, { key: saveKey, amount: afterOpen.state.statistics.moneyEarned })
  const afterWork = await readSave(page)
  expect(afterWork.state.statistics.itemSaleRevenue).toBe(afterOpen.state.statistics.itemSaleRevenue)
})

test('Help Center search and trade-up workbench remain usable at laptop width', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/help')
  await dismissTutorial(page)
  await expect(page.getByTestId('help-center')).toBeVisible()
  await page.getByRole('searchbox').fill('ROI')
  await page.getByRole('button', { name: 'Trade-Ups' }).click()
  await expect(page.getByTestId('help-article')).toContainText('Exchange 10 compatible skins')
  await page.goto('/trade-ups')
  await expect(page.getByTestId('trade-up-workbench')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
})

test('ten-item Trade-Up uses the real executor, reveal, history, and persisted exact-once result', async ({ page }) => {
  await page.goto('/')
  await dismissTutorial(page)
  const seeded = await readSave(page)
  const createdAt = Date.now()
  seeded.state.inventory = Array.from({ length: 10 }, (_, index) => ({
    id: 'e2e-expensive-trade-input',
    weapon: 'AUG',
    finish: 'Surveillance',
    rarity: 'Consumer',
    baseValue: 0.03,
    baseMarketValue: 0.03,
    caseIds: [],
    collections: ['The Control Collection'],
    image: '/assets/cs2/skins/skin-06a633fd8293_aug_surveillance.png',
    instanceId: `e2e-trade-up-${index}`,
    wear: 'FactoryNew',
    floatValue: index / 1000,
    marketValue: 1_000,
    isLocked: false,
    isFavorited: false,
    discoveredAt: createdAt + index,
    paintSeed: index,
    pattern: { family: 'standard', name: 'Standard pattern', premiumMultiplier: 1, referenceConfidence: 'neutral', tier: 'standard' },
    patternPremium: 0,
  }))
  seeded.state.marketValues['e2e-expensive-trade-input'] = 1_000
  seeded.state.inventoryValue = 10_000
  seeded.state.ui.tradeUpHistory = []
  seeded.state.marketplace.pendingAcquisition = undefined
  await page.addInitScript(({ key, envelope }) => {
    if (sessionStorage.getItem('trade-up-journey-seeded')) return
    localStorage.setItem(key, JSON.stringify(envelope))
    sessionStorage.setItem('trade-up-journey-seeded', '1')
  }, { key: saveKey, envelope: seeded })
  await page.goto('/trade-ups')
  const inputs = page.getByTestId('trade-up-inventory-item')
  await expect(inputs).toHaveCount(10)
  for (let index = 0; index < 10; index += 1) await inputs.nth(index).click()
  await expect(page.getByText('10/10 Skins Selected')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Your Trade-Up' })).toBeVisible()
  await expect(page.getByTestId('trade-up-analysis-panel')).toContainText('Possible Results')
  await expect(page.getByTestId('negative-ev-warning')).toBeVisible()
  await page.getByTestId('trade-up-analysis-panel').getByRole('button', { name: 'Review Contract', exact: true }).click()
  await expect(page.getByText('Final irreversible review')).toBeVisible()
  const riskConfirmation = page.getByRole('checkbox', { name: /could lose most/i })
  if (await riskConfirmation.isVisible().catch(() => false)) await riskConfirmation.check()
  await page.getByTestId('execute-trade-up').click()
  const reveal = page.getByRole('dialog')
  await expect(reveal.getByText('Contract sealed')).toBeVisible()
  await reveal.getByRole('button', { name: 'Skip reveal' }).click()
  await expect(reveal.getByText('Contract Result')).toBeVisible()
  await expect(reveal.getByText('Trade-up output')).toBeVisible()
  await page.waitForFunction(({ key, expected }) => {
    const state = JSON.parse(localStorage.getItem(key) ?? '{}').state
    return state?.statistics?.tradeUpsCompleted === expected && state?.inventory?.length === 1 && state?.ui?.tradeUpHistory?.length === 1
  }, { key: saveKey, expected: seeded.state.statistics.tradeUpsCompleted + 1 })
  const afterExecution = await readSave(page)
  expect(afterExecution.state.inventory).toHaveLength(1)
  expect(afterExecution.state.statistics.tradeUpsCompleted).toBe(seeded.state.statistics.tradeUpsCompleted + 1)
  expect(afterExecution.state.ui.tradeUpHistory).toHaveLength(1)
  const outputId = afterExecution.state.inventory[0].instanceId
  await reveal.getByRole('button', { name: 'Claim', exact: true }).click()
  await page.reload({ waitUntil: 'domcontentloaded' })
  const persisted = await readSave(page)
  expect(persisted.state.inventory).toHaveLength(1)
  expect(persisted.state.inventory[0].instanceId).toBe(outputId)
  expect(persisted.state.statistics.tradeUpsCompleted).toBe(afterExecution.state.statistics.tradeUpsCompleted)
  expect(persisted.state.ui.tradeUpHistory).toHaveLength(1)
  await expect(page.getByText('Recent contracts')).toBeVisible()
  await expect(page.getByText('1/24 retained')).toBeVisible()
})

test('Trade-Up picker labels editions and explains incompatible selections', async ({ page }) => {
  await page.goto('/')
  await dismissTutorial(page)
  const seeded = await readSave(page)
  const baseItem = {
    id: 'skin-06a633fd8293', weapon: 'AUG', finish: 'Surveillance', rarity: 'Consumer',
    baseValue: 0.03, baseMarketValue: 0.03, caseIds: [], collections: ['The Control Collection'],
    image: '/assets/cs2/skins/skin-06a633fd8293_aug_surveillance.png', wear: 'FactoryNew',
    floatValue: .01, marketValue: .03, isLocked: false, isFavorited: false,
    discoveredAt: Date.now(), paintSeed: 1,
    pattern: { family: 'standard', name: 'Standard pattern', premiumMultiplier: 1, referenceConfidence: 'neutral', tier: 'standard' },
    patternPremium: 0,
  }
  seeded.state.inventory = [
    { ...baseItem, instanceId: 'edition-st', statTrak: true },
    { ...baseItem, instanceId: 'edition-regular', paintSeed: 2 },
    { ...baseItem, instanceId: 'edition-souvenir', paintSeed: 3, souvenir: true },
  ]
  await page.addInitScript(({ key, envelope }) => {
    if (sessionStorage.getItem('trade-up-editions-seeded')) return
    localStorage.setItem(key, JSON.stringify(envelope))
    sessionStorage.setItem('trade-up-editions-seeded', '1')
  }, { key: saveKey, envelope: seeded })
  await page.goto('/trade-ups')
  await expect(page.getByLabel('Edition: StatTrak™')).toBeVisible()
  await expect(page.getByLabel('Edition: Regular')).toBeVisible()
  await page.getByTestId('trade-up-inventory-item').filter({ hasText: 'StatTrak™' }).click()
  await page.getByRole('button', { name: 'Compatible only' }).click()
  await page.locator('summary').filter({hasText:'Filters & more fill options'}).click()
  await page.getByRole('checkbox', {name:'Protected/ineligible'}).check()
  await expect(page.getByLabel('Edition: Souvenir')).toBeVisible()
  const regular = page.getByTestId('trade-up-inventory-item').filter({has:page.getByLabel('Edition: Regular')})
  await expect(regular).toHaveAttribute('title', /StatTrak™ contract/)
  await regular.click()
  await expect(page.getByRole('alert')).toContainText('Regular AUG | Surveillance')
  await expect(page.getByRole('alert')).toContainText('StatTrak™ contract')
})

test('Trade-Up quick fills stay eligible, unique, and preserve the workspace context', async ({ page }) => {
  await page.goto('/')
  await dismissTutorial(page)
  const seeded = await readSave(page)
  const createdAt = Date.now()
  seeded.state.inventory = Array.from({ length: 14 }, (_, index) => ({
    id: `quick-fill-skin-${index}`,
    weapon: 'P250',
    finish: `Quick Fill ${index}`,
    rarity: 'Consumer',
    baseValue: index + 1,
    baseMarketValue: index + 1,
    caseIds: [],
    collections: ['The Control Collection'],
    image: '/assets/cs2/skins/skin-06a633fd8293_aug_surveillance.png',
    instanceId: `quick-fill-${index}`,
    wear: 'FactoryNew',
    floatValue: (14 - index) / 100,
    marketValue: index + 1,
    isLocked: index === 12,
    isFavorited: index === 13,
    discoveredAt: createdAt + index,
    paintSeed: index,
    pattern: { family: 'standard', name: 'Standard pattern', premiumMultiplier: 1, referenceConfidence: 'neutral', tier: 'standard' },
    patternPremium: 0,
  }))
  seeded.state.inventoryValue = 105
  await page.addInitScript(({ key, envelope }) => localStorage.setItem(key, JSON.stringify(envelope)), { key: saveKey, envelope: seeded })
  await page.goto('/trade-ups')

  const picker = page.getByTestId('trade-up-picker-panel')
  const inventoryItems = picker.getByTestId('trade-up-inventory-item')
  await picker.getByRole('button', { name: 'Compatible only' }).click()
  await picker.locator('summary').filter({hasText:'Filters & more fill options'}).click()
  await picker.getByRole('checkbox', { name: 'Protected/ineligible' }).check()
  await expect(inventoryItems).toHaveCount(14)
  await page.getByTestId('random-trade-up-fill').click()
  await expect(page.getByText('10/10 Skins Selected')).toBeVisible()
  expect(await inventoryItems.evaluateAll((items) => items.filter((item) => item.getAttribute('aria-pressed') === 'true').length)).toBe(10)
  expect(await inventoryItems.evaluateAll((items) => items.filter((item) => item.getAttribute('aria-pressed') === 'true').map((item) => item.textContent).some((text) => text?.includes('Quick Fill 12') || text?.includes('Quick Fill 13')))).toBe(false)

  await page.getByRole('button', { name: 'Clear' }).click()
  await page.getByTestId('cheapest-trade-up-fill').click()
  await expect(page.getByText('10/10 Skins Selected')).toBeVisible()
  const selectedNames = await inventoryItems.evaluateAll((items) => items
    .filter((item) => item.getAttribute('aria-pressed') === 'true')
    .map((item) => (item as HTMLElement).innerText))
  for (let index = 0; index < 10; index += 1) expect(selectedNames.some((name) => new RegExp(`Quick Fill ${index}(?:\\D|$)`).test(name))).toBe(true)

  await page.goto('/inventory')
  await page.goBack()
  await expect(page).toHaveURL(/\/trade-ups$/)
  await expect(page.getByText('10/10 Skins Selected')).toBeVisible()
  expect(await page.getByTestId('trade-up-inventory-item').evaluateAll((items) => items.filter((item) => item.getAttribute('aria-pressed') === 'true').length)).toBe(10)
})

test('Trade-Up picker groups rarities by descending value and restores them after clearing', async ({ page }) => {
  await page.goto('/')
  await dismissTutorial(page)
  const seeded = await readSave(page)
  const template = seeded.state.inventory[0] ?? {
    id: 'skin-06a633fd8293', weapon: 'AUG', finish: 'Surveillance', baseValue: 1,
    caseIds: [], image: '/assets/cs2/skins/skin-06a633fd8293_aug_surveillance.png',
    wear: 'FactoryNew', floatValue: .01, isLocked: false, isFavorited: false,
    discoveredAt: Date.now(), paintSeed: 1,
  }
  seeded.state.inventory = [
    { ...template, id: 'sort-mil-low', instanceId: 'mil-low', rarity: 'MilSpec', finish: 'Mil Low', marketValue: 1 },
    { ...template, id: 'sort-restricted', instanceId: 'restricted', rarity: 'Restricted', finish: 'Restricted', marketValue: 3 },
    { ...template, id: 'sort-mil-high', instanceId: 'mil-high', rarity: 'MilSpec', finish: 'Mil High', marketValue: 5 },
    { ...template, id: 'sort-classified', instanceId: 'classified', rarity: 'Classified', finish: 'Classified', marketValue: 2 },
  ]
  Object.assign(seeded.state.marketValues, { 'sort-mil-low': 1, 'sort-restricted': 3, 'sort-mil-high': 5, 'sort-classified': 2 })
  await page.addInitScript(({ key, envelope }) => {
    if (sessionStorage.getItem('trade-up-sort-seeded')) return
    localStorage.setItem(key, JSON.stringify(envelope))
    sessionStorage.setItem('trade-up-sort-seeded', '1')
  }, { key: saveKey, envelope: seeded })
  await page.goto('/trade-ups')
  const picker = page.getByTestId('trade-up-picker-panel')
  await expect(picker.getByTestId('trade-up-rarity-group')).toHaveCount(3)
  await expect(picker.getByTestId('trade-up-rarity-group').first()).toContainText('Classified')
  await expect(picker.getByTestId('trade-up-rarity-group').nth(1)).toContainText('Restricted')
  await expect(picker.getByTestId('trade-up-rarity-group').last()).toContainText('Mil-Spec')
  await expect(picker.getByTestId('trade-up-rarity-group').last().getByTestId('trade-up-inventory-item').first()).toContainText('Mil High')
  await picker.getByTestId('trade-up-inventory-item').filter({ hasText: 'Mil High' }).click()
  await expect(picker.getByTestId('trade-up-rarity-group')).toHaveCount(1)
  await expect(picker.getByTestId('trade-up-rarity-group').first()).toContainText('Mil-Spec')
  await page.getByRole('button', { name: 'Clear' }).click()
  await expect(picker.getByTestId('trade-up-rarity-group')).toHaveCount(3)
})

test('Bunny Boulevard banks a new row and starts cooldown', async ({page}) => {
  await page.goto('/work')
  await dismissTutorial(page)
  await page.getByRole('button', { name:'Play Bunny Boulevard' }).click()
  const game = page.getByTestId('warehouseRush-game')
  await game.getByRole('button',{name:'Move Left'}).click()
  await expect(game.getByText(/Best row · 0/)).toBeVisible()
  for (let attempt=0;attempt<12;attempt++) {
    await page.waitForTimeout(170)
    if(await game.getByText(/Cash added/).isVisible()) break
    await page.keyboard.press('ArrowUp')
    await page.waitForTimeout(100)
    await game.getByText('Bank earnings').click({timeout:300}).catch(()=>{})
  }
  await expect(game.getByText(/Cash added/)).toBeVisible()
  await page.getByRole('button',{name:'Close Bunny Boulevard'}).click()
  await expect(page.getByRole('article').filter({hasText:'Bunny Boulevard'}).getByRole('button')).toHaveText('Practice · Score only')
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)??'{}').state.workMiniGameCooldowns.warehouseRush>0,saveKey)
})

test('multi-opening reaches its summary automatically and recovers after reload', async ({ page }) => {
  await page.goto('/cases')
  await dismissTutorial(page)
  const before = await readSave(page)
  await page.getByRole('button', { name: 'Open 2', exact: true }).click()
  const opening = page.getByRole('dialog', { name: 'Case opening animation' })
  await expect(opening).toBeVisible()
  const summary = page.getByRole('dialog', { name: 'Case opening batch summary' })
  await expect(summary).toBeVisible({ timeout: 20_000 })
  await expect(opening).toBeHidden()
  await expect(summary.getByText('Total Opening Cost')).toBeVisible()
  await page.waitForFunction((key) => {
    const pending = JSON.parse(sessionStorage.getItem('case-opening:pending-batch') ?? 'null')
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    return pending?.summary && pending?.itemIds?.length === saved?.state?.lastOpenedItems?.length
  }, saveKey)
  await page.reload()
  await expect(summary).toBeVisible()
  const after = await readSave(page)
  expect(after.state.statistics.casesOpened - before.state.statistics.casesOpened).toBe(2)
  await summary.getByRole('button', { name: 'Close opening summary' }).click()
})

test('Large Text and Light theme are readable, persistent, and do not create horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/settings')
  await dismissTutorial(page)
  await page.getByRole('checkbox', { name: 'Large Text' }).check()
  await page.getByRole('button', { name: 'Light', exact: true }).click()
  const appShell = page.locator('[data-theme]').first()
  await expect(appShell).toHaveAttribute('data-theme', 'light')
  await expect(appShell).toHaveAttribute('data-large-text', 'true')
  const sampleSize = await page.locator('.text-sm').first().evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize))
  expect(sampleSize).toBeGreaterThanOrEqual(16)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  await page.reload()
  await expect(page.locator('[data-theme]').first()).toHaveAttribute('data-theme', 'light')
  for (const route of ['/', '/inventory', '/market', '/work', '/business', '/settings']) {
    await page.goto(route)
    await expect(page.locator('[data-theme]').first()).toHaveAttribute('data-theme', 'light')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  }
})

test('Poop Cleaning requires disposal and grants its reward exactly once', async ({ page }) => {
  await page.goto('/work')
  await dismissTutorial(page)
  const before = await readSave(page)
  await page.getByRole('button', { name: 'Play Poop Cleaning' }).click()
  await page.getByRole('button', { name: 'Pick up poop 1' }).dragTo(page.getByRole('button', { name: /Trash can/ }))
  await expect(page.getByRole('button', { name: 'Poop 1 disposed' })).toBeDisabled()
  for (let index = 2; index <= 3; index += 1) {
    await page.getByRole('button', { name: `Pick up poop ${index}` }).click()
    await page.getByRole('button', { name: 'Dispose selected poop in trash can' }).click()
  }
  await expect(page.getByText('Yard cleared. +$3')).toBeVisible()
  await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.statistics?.workJobsCompleted === 1, saveKey)
  const after = await readSave(page)
  expect(after.state.money - before.state.money).toBe(3)
  await page.getByRole('button', { name: 'Poop 3 disposed' }).click({ force: true })
  expect((await readSave(page)).state.money).toBe(after.state.money)
})

test('Market remains a dedicated price checker and links each skin to CSWEAR supply', async ({ page }) => {
  await page.goto('/market')
  await dismissTutorial(page)
  const sort = page.getByRole('combobox', { name: 'Sort items' })
  await expect(sort).toHaveValue('highest-maximum')
  await expect(page.getByText('Valid price range')).toBeVisible()
  const readVisibleRanges = async () => page.getByTestId('market-row').evaluateAll((rows) => rows.slice(0, 3).map((row) => {
    const match = row.textContent?.match(/\$([\d,.]+)\s*–\s*\$([\d,.]+)/)
    return match ? [Number(match[1].replaceAll(',', '')), Number(match[2].replaceAll(',', ''))] : undefined
  }).filter(Boolean) as [number, number][])
  let ranges = await readVisibleRanges()
  expect(ranges[0][1]).toBeGreaterThanOrEqual(ranges[1][1])
  await sort.selectOption('lowest-minimum')
  ranges = await readVisibleRanges()
  expect(ranges[0][0]).toBeLessThanOrEqual(ranges[1][0])
  await page.getByRole('searchbox', { name: /search items/i }).fill('Fade')
  await expect(page.getByRole('button', { name: /View Active Listings on CSWEAR \([\d,]+\)/ }).first()).toBeVisible()
  const row = page.getByTestId('market-row').first()
  await expect(row).toBeVisible()
  await row.click()
  const dialog = page.getByRole('dialog', { name: /price details/i })
  await expect(dialog.getByText('Wear price table')).toBeVisible()
  await expect(dialog.getByText('Pattern price explorer')).toBeVisible()
  const topTen = dialog.getByText('Top 10 patterns')
  if (await topTen.isVisible().catch(() => false)) {
    await expect(dialog.getByRole('spinbutton', { name: 'Search pattern ID' })).toBeVisible()
    expect(await dialog.getByRole('row').count()).toBeLessThan(40)
  }
  await dialog.getByRole('button', { name: 'Close price details' }).click()
  await page.getByRole('button', { name: /View Active Listings on CSWEAR \([\d,]+\)/ }).first().click()
  await expect(page).toHaveURL(/\/cswear\?skin=/)
  await expect(page.getByText('Listing filters')).toBeVisible({ timeout: 20_000 })
})

test('CSWEAR navigates catalog, infinitely loads stable offers, and purchases once', async ({ page }) => {
  await page.goto('/cswear')
  await dismissTutorial(page)
  const catalogSearch = page.getByRole('textbox', { name: 'Search skin markets' })
  await catalogSearch.fill('P250 Sand Dune')
  const skinMarket = page.getByRole('button', { name: /P250 \| Sand Dune.*View all listings/i }).first()
  await expect(skinMarket).toBeVisible()
  await skinMarket.click()
  await expect(page.getByRole('button', { name: /Back to all skin markets/i })).toBeVisible()
  await expect(page.getByText(/Listing filters/)).toBeVisible()
  await expect(page.getByText(/Buy multiple copies/i)).toBeVisible()
  await expect(page).toHaveURL(/\/cswear\?skin=/)
  const virtualList = page.getByTestId('cswear-infinite-list')
  await expect(virtualList).toBeVisible()
  const initialText = await virtualList.getByText(/Offers loaded/).innerText()
  await virtualList.locator('[role="list"]').evaluate((element) => { element.scrollTop = element.scrollHeight })
  await expect.poll(async () => virtualList.getByText(/Offers loaded/).innerText()).not.toBe(initialText)
  const visibleOffers = virtualList.locator('article')
  const idsBefore = await visibleOffers.evaluateAll((articles) => articles.map((article) => article.textContent))
  expect(new Set(idsBefore).size).toBe(idsBefore.length)

  const before = await readSave(page)
  const buy = page.getByRole('button', { name: 'Buy', exact: true }).first()
  await expect(buy).toBeEnabled()
  await buy.click()
  await expect.poll(async () => (await readSave(page)).state.inventory.length).toBe(before.state.inventory.length + 1)
  const after = await readSave(page)
  const debit=after.state.statistics.moneySpent-before.state.statistics.moneySpent
  expect(debit).toBeGreaterThan(0)
  expect(after.state.money-before.state.money).toBeCloseTo(newAwards(before.state.achievements,after.state.achievements)+after.state.statistics.moneyEarned-before.state.statistics.moneyEarned-debit,2)
  expect(after.state.marketplace.removedVirtualListingIds.length).toBeGreaterThan(0)
})

test('CSWEAR negotiation shortcuts prepare a manual offer and Send offer gets a reply', async ({ page }) => {
  await page.goto('/cswear')
  await dismissTutorial(page)
  // A one-cent listing cannot be discounted. Use an ordinary liquid market.
  await page.getByRole('textbox', { name: 'Search skin markets' }).fill('AK-47 Slate')
  await page.getByRole('button', { name: /AK-47 \| Slate.*View all listings/i }).first().click()
  await page.getByRole('button', { name: 'Negotiate',disabled:false }).first().click()
  const dialog = page.getByRole('dialog')
  const askingText = await dialog.getByText(/asking \$/).textContent()
  const asking = Number(askingText?.match(/asking \$([\d,.]+)/)?.[1].replaceAll(',', ''))
  await dialog.getByRole('button', { name: '-10%' }).click()
  await expect(dialog.getByRole('spinbutton', { name: 'Offer amount' })).toHaveValue((asking * .9).toFixed(2))
  await expect(dialog.getByText(/Round 0/)).toBeVisible()
  await dialog.getByRole('button', {name:'Send offer'}).click()
  await expect(dialog.getByText(/Round 1/)).toBeVisible()
  await expect(dialog.getByText(/Offer \$/)).toBeVisible()
  await expect(dialog.getByText('Typing…')).toHaveCount(0, {timeout: 10000})
  const agree = dialog.getByRole('button', {name:'Agree on price'})
  if (await agree.isVisible()) await agree.click()
  await dialog.getByRole('button', {name:/Buy for/}).click()
  await expect.poll(async () => (await readSave(page)).state.statistics.marketPurchases).toBe(1)
})

test('Inventory lists the exact selected item on CSWEAR through review and escrow', async ({ page }) => {
  await page.goto('/')
  await dismissTutorial(page)
  await openBatch(page, 1)
  await page.goto('/inventory')
  const before = await readSave(page)
  const itemId = before.state.inventory[0].instanceId
  await page.locator('article[title="Tap to inspect, long press to select"]').first().click()
  await page.getByTestId('item-detail-backdrop').getByRole('button', { name: 'List on CSWEAR' }).click()
  await expect(page).toHaveURL(new RegExp(`/cswear\\?tab=sell&item=${itemId}`))
  const itemSelect = page.locator('section').filter({ has: page.getByRole('heading', { name: 'List an Item for Sale' }) }).first().locator('select').first()
  await expect(itemSelect).toHaveValue(itemId)
  await expect(page.getByText('Estimated Cash After Fees')).toBeVisible()
  await page.getByRole('button', { name: 'Review Listing' }).click()
  await expect(page.getByText('Create This Listing?', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Create Listing' }).click()
  await expect.poll(async () => (await readSave(page)).state.marketplace.playerListings.length).toBe(1)
  const after = await readSave(page)
  expect(after.state.inventory.some((item: { instanceId: string }) => item.instanceId === itemId)).toBe(false)
  expect(after.state.marketplace.playerListings[0].item.instanceId).toBe(itemId)
})

test('Collect Available Rewards grants legacy unlocked rewards once', async ({ page }) => {
  await page.goto('/')
  await dismissTutorial(page)
  const before = await readSave(page)
  before.state.achievements=[{id:'first_case_opened',isClaimed:false,unlockedAt:1,rewardCash:1}]
  await page.addInitScript(({key,before})=>{
    if(sessionStorage.getItem('legacy-award'))return
    localStorage.setItem(key,JSON.stringify(before))
    sessionStorage.setItem('legacy-award','1')
  },{key:saveKey,before})
  await page.goto('/achievements')
  const claimAll = page.getByRole('button', { name: /Collect Available Rewards \([1-9]/ })
  await expect(claimAll).toBeEnabled()
  await claimAll.click()
  await expect(page.getByRole('button', { name: 'Collect Available Rewards (0)' })).toBeDisabled()
  await page.waitForFunction(
    ({ key, beforeMoney }) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.money > beforeMoney,
    { key: saveKey, beforeMoney: before.state.money },
  )
  const after = await readSave(page)
  expect(after.state.money).toBe(before.state.money+1)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Collect Available Rewards (0)' })).toBeDisabled()
})

test('progression navigation consolidates achievements, statistics, and legacy deep links', async ({ page }) => {
  await page.goto('/achievements')
  await dismissTutorial(page)
  await expect(page).toHaveURL(/\/progress\?tab=achievements$/)
  await expect(page.getByRole('heading', { name: 'Achievements' })).toBeVisible()
  await page.getByRole('button', { name: 'Statistics & Career History' }).click()
  await expect(page).toHaveURL(/\/progress\?tab=stats$/)
  await expect(page.getByRole('heading', { name: 'Statistics' })).toBeVisible()

  await page.goto('/skill-tree')
  await expect(page).toHaveURL(/\/career$/)
  await expect(page.getByRole('heading', { name: 'Career & Upgrades' })).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\/progress\?tab=stats$/)
})

test('focused Precision Strike remains fully visible at laptop height', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/work')
  await dismissTutorial(page)
  await page.getByRole('button', { name: 'Play Precision Strike' }).click()
  await page.getByRole('button', { name: 'Start Precision Strike' }).click()
  const box = await page.getByTestId('precisionStrike-game').boundingBox()
  expect(box).not.toBeNull()
  expect(box!.y).toBeGreaterThanOrEqual(0)
  expect(box!.y + box!.height).toBeLessThanOrEqual(720)
  await expect(page.getByRole('button', { name: 'Stop precision marker' })).toBeInViewport()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
})

test('inventory images load, selling is exact once, and the result survives reload', async ({ page }) => {
  await page.goto('/')
  await dismissTutorial(page)
  await openBatch(page, 1)
  await page.goto('/inventory')

  const itemCard = page.locator('article[tabindex="0"]').first()
  await expect(itemCard).toBeVisible()
  const inventoryGrid = page.getByRole('grid')
  expect(await inventoryGrid.evaluate((grid) => grid.scrollWidth <= grid.clientWidth + 1)).toBe(true)
  const itemImage = itemCard.locator('img').first()
  await expect(itemImage).toBeVisible()
  expect(await itemImage.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true)

  const beforeSale = await readSave(page)
  await itemCard.click()
  await expect(page.getByRole('dialog').first()).toBeVisible()
  await page.getByRole('button', { name: 'Sell Instantly', exact: true }).click()
  const saleDialog = page.getByRole('dialog', { name: 'Confirm sale' })
  await expect(saleDialog).toBeInViewport()
  await expect(saleDialog.getByRole('button', { name: 'Confirm Sale' })).toBeInViewport()
  await saleDialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(saleDialog).not.toBeVisible()
  await page.getByRole('button', { name: 'Sell Instantly', exact: true }).click()
  await page.getByRole('button', { name: 'Confirm Sale' }).click()
  await page.waitForFunction((key) => {
    const value = JSON.parse(localStorage.getItem(key) ?? '{}')
    return value.state?.inventory?.length === 0 && value.state?.statistics?.itemsSold === 1
  }, saveKey)

  const afterSale = await readSave(page)
  expect(afterSale.state.money).toBeGreaterThan(beforeSale.state.money)
  expect(afterSale.state.statistics.itemsSold).toBe(1)

  await page.reload()
  await expect(page.getByText('No inventory items found')).toBeVisible()
  const afterReload = await readSave(page)
  expect(afterReload.state.money).toBe(afterSale.state.money)
  expect(afterReload.state.statistics.itemsSold).toBe(1)
})

test('every player-facing route renders without console errors or horizontal clipping', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') {
      const source = message.location().url
      errors.push([new URL(page.url()).pathname, source && new URL(source, page.url()).hostname, message.text()].join(' '))
    }
  })
  await page.setViewportSize({ width: 1366, height: 768 })
  for (const route of ['/', '/cases', '/inventory', '/market', '/events', '/business', '/career', '/work', '/upgrades', '/prestige', '/skill-tree', '/progress', '/achievements', '/collection-book', '/trophy-room', '/stats', '/leaderboards', '/profile', '/settings', '/help', '/rewards', '/trade-ups']) {
    await page.goto(route)
    await dismissTutorial(page)
    await expect(page.locator('main.app-content'), `route ${route} should render its application shell`).toBeVisible({ timeout: 15_000 })
    await expect(page.locator('body')).not.toContainText('Something went wrong')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), route).toBe(true)
  }
  expect(errors).toEqual([])
})
