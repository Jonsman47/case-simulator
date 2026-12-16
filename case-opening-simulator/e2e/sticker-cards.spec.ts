import { expect, test } from '@playwright/test'

const saveKey = 'case-opening-simulator:game-state'

test('crafted cards keep the right copy, stickers and side when filtering or showcasing', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1366, height: 900 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key) ?? '{}').state?.ui?.onboarding?.isDismissed, saveKey)
  const save = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), saveKey)
  const now = Date.now()
  const skins = [
    ['skin-09205674e246_ak_47_asiimov', 'AK-47', 'Asiimov', 'Covert'],
    ['skin-657a59e6566b_karambit_fade', 'Karambit', 'Fade', 'SpecialItem'],
    ['skin-6e390882e9a0_glock_18_vogue', 'Glock-18', 'Vogue', 'Classified'],
    ['skin-05f333baf59c_awp_black_nile', 'AWP', 'Black Nile', 'MilSpec'],
    ['skin-0e160542d6d4_m4a4_etch_lord', 'M4A4', 'Etch Lord', 'Restricted'],
    ['skin-09205674e246_ak_47_asiimov', 'AK-47', 'Asiimov', 'Covert'],
  ]
  save.state.inventory = skins.map(([file, weapon, finish, rarity], index) => ({
    id: file.split('_')[0], image: '/assets/cs2/skins/' + file + '.png', weapon, finish, rarity,
    instanceId: 'sticker-card-' + index, baseValue: 20, marketValue: 20, caseIds: [],
    paintSeed: 193 + index * 36, discoveredAt: now - index, isLocked: index === 1,
    isFavorited: index === 2, statTrak: index === 0, souvenir: index === 3,
    wear: index % 2 ? 'FactoryNew' : 'FieldTested', floatValue: index % 2 ? .003512 : .248913,
    appliedStickers: index === 0 ? [0.35, 0.46, 0.57, 0.68, 0.79].map(x => ({
      stickerId: 'sticker-60', side: 'front', x, y: .32, rotation: 5,
    })) : index === 2 ? [{ stickerId: 'sticker-34', side: 'back', x: .51, y: .28, rotation: -12 }] : undefined,
  }))
  save.state.trophyAssignments = {
    showcase_1: { slotId: 'showcase_1', itemId: 'sticker-card-2', assignedAt: now },
  }
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), { key: saveKey, value: save })
  await page.goto('/inventory')
  const cards = page.getByTestId('inventory-item-card')
  await expect(cards).toHaveCount(skins.length)
  const applied = cards.first().getByRole('group', { name: 'Applied stickers' })
  await expect(applied.getByRole('img', { name: /iBUYPOWER/ })).toHaveCount(5)
  await expect(cards.first().locator('.skin-art-mask img')).toHaveCount(5)
  await expect(cards.nth(2).locator('.skin-artwork')).toHaveAttribute('data-side', 'back')
  await expect(cards.last().getByRole('group', { name: 'Applied stickers' })).toHaveCount(0)
  const grid = page.getByRole('grid')
  if (process.env.CARD_PREVIEW) {
    await grid.scrollIntoViewIfNeeded()
    await page.waitForFunction(() => Array.from(document.querySelectorAll<HTMLImageElement>('[role=grid] img')).every(img => img.complete))
    for (const width of [1366, 390]) {
      await page.setViewportSize({ width, height: 900 })
      await grid.screenshot({path: testInfo.outputPath('cards-' + width + '.png')})
    }
    await page.setViewportSize({ width: 1366, height: 900 })
  }
  await page.getByRole('button', { name: /^Filters/ }).click()
  await page.getByRole('button', { name: 'Stickered', exact: true }).click()
  await expect(cards).toHaveCount(2)
  await page.getByRole('searchbox', { name: 'Search inventory' }).fill('banana')
  await expect(cards).toHaveCount(1)
  await expect(cards.first()).toContainText('Vogue')
  await page.goto('/trophy-room')
  await expect(page.getByRole('group', { name: 'Applied stickers' }).getByRole('img', { name: 'Banana' })).toBeVisible()
  await expect(page.locator('.exhibit .skin-artwork')).toHaveAttribute('data-side', 'back')
})
