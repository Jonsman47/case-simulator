import { expect, test, type Locator, type Page } from '@playwright/test'

const saveKey = 'case-opening-simulator:game-state'
const preview = process.env.CAPSULE_PREVIEW === '1'

function readSave(page: Page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}').state, saveKey)
}

async function price(locator: Locator) {
  const match = (await locator.innerText()).match(/\$([\d,.]+)/)
  expect(match).toBeTruthy()
  return Number(match![1].replace(/,/g, ''))
}

async function checkWidth(page: Page) {
  await expect.poll(() => page.evaluate(() =>
    document.documentElement.scrollWidth <= window.innerWidth &&
    [...document.querySelectorAll('dialog[open]')].every(node => node.scrollWidth <= node.clientWidth + 1),
  )).toBe(true)
}

test('buy a license, open, inspect and trade loose stickers across desktop, mobile and reload', async ({ page }, testInfo) => {
  const shot = async (label: string) => {
    if (preview) await page.screenshot({ path: testInfo.outputPath(label + '.png') })
  }
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setViewportSize({ width: 1366, height: 900 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Skip beginner tutorial' }).click()
  await expect.poll(async () => (await readSave(page))?.ui?.onboarding?.isDismissed).toBe(true)
  await page.goto('/stickers')
  const catalog = page.locator('.st-page')
  const details = page.getByRole('dialog', { name: 'Sticker details' })
  const contents = page.getByRole('dialog', { name: 'Capsule contents' })
  const starting = await readSave(page)
  expect(starting.stickerBook.licenses).toEqual([])
  expect(starting.stickerBook.counts).toEqual({})
  await expect(catalog.getByRole('heading', { name: 'Sticker Capsules' })).toBeVisible()
  const rmr = catalog.getByRole('button', { name: /2020 RMR Legends/ })
  if (preview) await catalog.locator('.st-cap-grid img').evaluateAll(images =>
    Promise.all(images.slice(0, 12).map(image => (image as HTMLImageElement).decode())),
  )
  await shot('desktop-catalog')
  await rmr.click()
  await expect(contents.getByRole('button', { name: /^Open capsule/ })).toHaveCount(0)
  const license = contents.getByRole('button', { name: /^Buy license/ })
  const licenseCost = await price(license)
  await license.click()
  await contents.getByRole('button', { name: /^Confirm license/ }).click()
  const open = contents.getByRole('button', { name: /^Open capsule/ })
  await expect(open).toBeEnabled()
  const openCost = await price(open)
  if (preview) await expect.poll(() => contents.locator('.st-tile img').evaluateAll(images =>
    images.filter(image => (image as HTMLImageElement).naturalWidth > 0).length,
  ), { timeout: 20000 }).toBeGreaterThan(9)
  await shot('desktop-contents')
  await open.click()
  const result = contents.getByRole('button', { name: /Added to collection/ })
  await expect(contents.getByRole('status', { name: 'Opening capsule' })).toBeVisible()
  await expect(result).toHaveCount(0)
  await expect(contents.getByText('×1', { exact: true })).toHaveCount(0)
  await shot('desktop-roll')
  await expect(result).toBeVisible({ timeout: 12000 })
  await result.click()
  await expect(details.getByText(/1 owned/)).toBeVisible()
  const name = await details.getByRole('heading').innerText()
  const zoom = details.getByRole('button', { name: 'Zoom sticker' })
  await zoom.click()
  await expect(zoom).toHaveAttribute('aria-pressed', 'true')
  await shot('desktop-inspect')
  await page.keyboard.press('Escape')
  await expect(details).toHaveCount(0)
  await expect(contents).toBeVisible()
  await contents.getByRole('button', { name: 'Close Capsule contents' }).click()
  await expect.poll(async () => (await readSave(page)).stickerBook.opened).toBe(1)
  const opened = await readSave(page)
  expect(opened.money).toBeCloseTo(starting.money - licenseCost - openCost)
  expect(opened.stickerBook.licenses).toEqual(['crate-4743'])
  expect(opened.stickerBook.counts).toEqual({ [opened.stickerBook.lastDrop]: 1 })

  await page.setViewportSize({ width: 375, height: 812 })
  await page.reload()
  await expect(rmr).toContainText('Licensed')
  await checkWidth(page)
  await shot('mobile-catalog')
  await rmr.click()
  await expect(open).toBeEnabled()
  await checkWidth(page)
  await shot('mobile-contents')
  await contents.getByRole('button', { name: 'Close Capsule contents' }).click()
  const owned = catalog.getByRole('button', { name: 'My stickers', exact: true })
  await owned.click()
  await expect(catalog.getByText(name, { exact: true })).toBeVisible()
  await page.setViewportSize({ width: 320, height: 640 })
  await checkWidth(page)
  await shot('narrow-collection')
  await catalog.getByRole('button', { name: 'Market', exact: true }).click()
  await catalog.getByRole('textbox', { name: 'Search sticker catalog' }).fill('banana')
  await catalog.getByText('Banana', { exact: true }).click()
  const sell = details.getByRole('button', { name: /^Sell instantly/ })
  const buy = details.getByRole('button', { name: /^Buy one/ })
  await expect(sell).toBeDisabled()
  const cost = await price(buy)
  await buy.click()
  await expect(details.getByText(/1 owned/)).toBeVisible()
  await expect.poll(async () => (await readSave(page)).stickerBook.counts['sticker-34']).toBe(1)
  expect((await readSave(page)).money).toBeCloseTo(opened.money - cost)
  if (preview) await details.getByRole('img', { name: 'Banana' }).evaluate((img: HTMLImageElement) => img.decode())
  await checkWidth(page)
  await shot('mobile-trade')
  await sell.click()
  await details.getByRole('button', { name: 'Cancel' }).click()
  await expect(sell).toBeEnabled()
  const proceeds = await price(sell)
  expect(proceeds).toBeLessThan(cost)
  await sell.click()
  await details.getByRole('button', { name: /^Confirm sale/ }).click()
  await expect(sell).toBeDisabled()
  await expect.poll(async () => (await readSave(page)).stickerBook.counts).toEqual(opened.stickerBook.counts)
  await page.reload()
  await owned.click()
  await expect(catalog.getByText(name, { exact: true })).toBeVisible()
  const saved = await readSave(page)
  expect(saved.money).toBeCloseTo(opened.money - cost + proceeds)
  expect(saved.stickerBook.counts).toEqual(opened.stickerBook.counts)
  expect(errors).toEqual([])
})
