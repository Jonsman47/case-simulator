import { expect, test, type Locator, type Page } from '@playwright/test'
import { FEATURE_WALKTHROUGHS } from '../src/data/featureWalkthroughs'

const saveKey = 'case-opening-simulator:game-state'

async function expectDemo(guide: Locator, id: string) {
  const video = guide.locator('[data-demo="' + id + '"] video')
  await expect(video).toBeVisible()
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) =>
    v.muted && v.loop && v.playsInline && v.videoWidth === 640 && v.readyState >= 2 && v.duration > 2 && v.duration < 6
  )).toBe(true)
  return video
}

async function clearOfTarget(guide: Locator, target: Locator) {
  await expect.poll(async () => {
    const [a,b] = await Promise.all([guide.boundingBox(), target.boundingBox()])
    return a && b && (a.x + a.width <= b.x || b.x + b.width <= a.x ||
      a.y + a.height <= b.y || b.y + b.height <= a.y)
  }).toBe(true)
}

async function onboardingNav(page: Page) {
  const guide = page.getByTestId('onboarding-tutorial')
  await guide.getByText('Continue', { exact: true }).click()
  await expect(guide).toContainText('Your Money')
  await expect(guide.locator('video')).toHaveCount(0)
  await guide.getByText('Continue', { exact: true }).click()
  return guide
}

test('one silent preview loops, pauses independently, and respects motion preferences', async ({ page }) => {
  const media: string[] = []
  page.on('request', request => {
    if (request.url().endsWith('.webm')) media.push(request.url())
  })
  await page.goto('/')
  await page.getByTestId('tour').click()
  const guide = page.getByTestId('onboarding-tutorial')
  const video = await expectDemo(guide, 'welcome')
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(.1)
  await video.evaluate((v: HTMLVideoElement) => { v.currentTime = v.duration - .18 })
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeLessThan(2)
  expect(new Set(media).size).toBe(1)
  await guide.getByRole('button', { name: 'Stop preview' }).click()
  await expect(video).toHaveJSProperty('paused', true)
  await guide.getByRole('button', { name: 'Play preview' }).press('Enter')
  await expect(video).toHaveJSProperty('paused', false)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(video).toHaveJSProperty('paused', true)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await guide.getByLabel('Skip animations').check()
  await expect(video).toHaveJSProperty('paused', true)
  await onboardingNav(page)
  const nav = await expectDemo(guide, 'cases')
  await expect(nav).toHaveJSProperty('paused', true)
  await guide.getByRole('button', { name: 'Play preview' }).click()
  await expect(nav).toHaveJSProperty('paused', false)
  await guide.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect(page.locator('.lesson-demo')).toHaveCount(0)
  await page.getByRole('button', { name: 'Resume tutorial' }).click()
  await expectDemo(guide, 'cases')
  await expect(page).toHaveURL(/\/$/)
  await expect.poll(() => page.evaluate(k =>
    JSON.parse(localStorage.getItem(k) ?? '{}').state?.statistics.casesOpened, saveKey)).toBe(0)
})

test('the mobile drawer, case, and purchase stay visible and clickable at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await page.getByTestId('tour').click()
  const guide = await onboardingNav(page)
  const spotlight = page.getByTestId('onboarding-spotlight')
  for (const [demo, selector] of [
    ['menu', '[data-onboarding-target="mobile-menu"]'],
    ['mobile-cases', '[data-onboarding-target="mobile-nav-cases"]'],
    ['select', '[data-onboarding-target="starter-case"]'],
    ['open', '[data-guide-target="open-one-button"]'],
  ]) {
    await expectDemo(guide, demo)
    const control = page.locator(selector + ':visible').first()
    await expect(spotlight).toBeVisible()
    await expect(control).toBeInViewport()
    await clearOfTarget(guide, control)
    await expect(guide.locator('video')).toBeInViewport({ ratio: .85 })
    if (demo !== 'open') await control.click()
  }
  const open = page.locator('[data-guide-target="open-one-button"]')
  await page.setViewportSize({ width: 1280, height: 720 })
  await clearOfTarget(guide, open)
  await page.setViewportSize({ width: 320, height: 568 })
  await clearOfTarget(guide, open)
  await open.click()
  await page.getByRole('button', { name: 'Skip opening animation' }).click({ timeout: 3000 }).catch(() => undefined)
  await expect(guide).toContainText('Your First Skin', { timeout: 15000 })
  await expect(guide.locator('video')).toHaveCount(0)
  await guide.getByText('Continue', { exact: true }).click()
  await expectDemo(guide, 'menu')
  await page.locator('[data-onboarding-target="mobile-menu"]').click()
  await expectDemo(guide, 'mobile-inventory')
  await page.locator('[data-onboarding-target="mobile-nav-inventory"]').click()
  await expectDemo(guide, 'inspect')
  const item = page.locator('[data-onboarding-target="acquired-item"]')
  await expect(spotlight).toBeVisible()
  await clearOfTarget(guide, item)
  await item.click()
  await guide.getByText('Keep or sell', { exact: true }).click()
  await expectDemo(guide, 'sell')
  const sell = page.locator('[data-onboarding-target="sell-instantly"]')
  await clearOfTarget(guide, sell)
  await sell.click()
  await expectDemo(guide, 'cancel')
  const dialog = page.getByTestId('instant-sale-dialog')
  await clearOfTarget(guide, dialog)
  await expect(dialog.getByText(/Cash You'll Receive/)).toBeInViewport()
  await dialog.getByText('Cancel', { exact: true }).click()
  await expectDemo(guide, 'sell')
  await guide.getByText('Keep My Skin', { exact: true }).click()
  await guide.getByText('Go Home', { exact: true }).click()
  await expect(guide).toBeHidden()
})

test('every feature guide loads just its current example and leaves the save alone', async ({ page }) => {
  test.setTimeout(180_000)
  await page.goto('/')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await page.waitForFunction(k => JSON.parse(localStorage.getItem(k) ?? '{}').state?.ui.onboarding.isDismissed, saveKey)
  const save = await page.evaluate(k => JSON.parse(localStorage.getItem(k)!), saveKey)
  const unlocked = ['market','cswear','trade-ups','business','prestige','collection-book','quests']
  Object.assign(save.state.ui.featureUnlocks, { unlockedIds: unlocked, presentedIds: [], introducedIds: [], acknowledgedIds: [] })
  await page.addInitScript(({key, save}) => localStorage.setItem(key, JSON.stringify(save)), {key: saveKey, save})
  await page.goto('/quests')
  const intro = page.getByRole('status', { name: 'Quests introduction' })
  await expectDemo(intro, 'track')
  await clearOfTarget(intro, page.locator('[data-guide-target="quest-tabs"]'))
  await intro.getByRole('button', { name: 'Show me around' }).click()
  const guide = page.getByTestId('feature-walkthrough')
  await expectDemo(guide, 'quests')
  await page.locator('[data-guide-target="quest-tabs"] button').first().click()
  await expectDemo(guide, 'track')
  await guide.getByText('Back', { exact: true }).click()
  await expectDemo(guide, 'quests')
  for (const feature of FEATURE_WALKTHROUGHS) {
    await page.goto(feature.path + '?guide=1')
    for (const [i, step] of feature.steps.entries()) {
      await expect(guide.getByRole('heading')).toHaveText(step.title)
      if (step.demo) await expectDemo(guide, step.demo)
      else await expect(guide.locator('video')).toHaveCount(0)
      const spotlight = page.getByTestId('walkthrough-spotlight')
      if (await spotlight.isVisible()) await clearOfTarget(guide, spotlight)
      await guide.getByText(i === feature.steps.length - 1 ? 'Finish' : 'Next', { exact: true }).click()
    }
    await expect(guide).toBeHidden()
    const state = await page.evaluate(k => JSON.parse(localStorage.getItem(k)!).state, saveKey)
    expect(state.inventory).toEqual(save.state.inventory)
    expect(state.money).toEqual(save.state.money)
    expect(state.statistics.casesOpened).toBe(0)
  }
})
test('unavailable media leaves localized instructions and navigation usable', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('simulator.language', 'fr'))
  await page.route('**/*.webm', route => route.abort())
  await page.goto('/')
  await page.getByTestId('tour').click()
  const guide = page.getByTestId('onboarding-tutorial')
  await expect(guide).toContainText('Ouvrez une caisse')
  await expect(guide.locator('.lesson-demo')).toHaveCount(0)
  await guide.locator('.lesson-main').click()
  await expect(guide).toContainText('Les crédits')
  await guide.locator('.lesson-main').click()
  await expect(guide).toContainText('Choisissez Caisses')
  await expect(page.getByTestId('onboarding-spotlight')).toBeVisible()
  await page.locator('[data-onboarding-target="desktop-nav-cases"]:visible').first().click()
  await expect(guide).toContainText('La clé est comprise')
})
