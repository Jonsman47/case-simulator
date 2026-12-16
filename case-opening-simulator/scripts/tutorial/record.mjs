// Run from the project root with the development server running. Requires
// Playwright Chromium and FFmpeg with libvpx-vp9. Pass section names to re-record
// just those sections, e.g. node scripts/tutorial/record.mjs cases inventory.
import { chromium } from '@playwright/test'
import { encode } from './encode.mjs'

const browser = await chromium.launch()
const page = await browser.newPage({
  baseURL: 'http://127.0.0.1:5173', viewport: { width: 1366, height: 858 },
  deviceScaleFactor: 1.5, locale: 'en-US',
})
const studio = await browser.newPage()
const key = 'case-opening-simulator:game-state'
const find = css => page.locator(css).first()
const button = name => page.getByRole('button', { name, exact: true }).first()
const target = id => find('[data-onboarding-target="' + id + '"]')
const guide = id => find('[data-guide-target="' + id + '"]')
const testId = id => page.getByTestId(id).first()
const go = path => page.goto('/' + path, { waitUntil: 'domcontentloaded' })
const clips = new Map()
const clip = (name, ...scenes) => clips.set(name, scenes)
page.setDefaultTimeout(12000)

// Crop relative to the real control. Cursor coordinates are calculated from
// the same element Playwright uses for the click, in CSS pixels before scaling.
async function shot(anchor, { click, x = 0, y = 0, w, h, hold } = {}) {
  await anchor.scrollIntoViewIfNeeded()
  await page.mouse.move(0, 0)
  await page.waitForTimeout(240)
  const box = await anchor.boundingBox()
  const crop = { x: box.x + x, y: box.y + y, width: w ?? box.width, height: h ?? box.height }
  let point
  if (click) {
    const b = await click.boundingBox()
    point = [(b.x + b.width * .61 - crop.x) / crop.width, (b.y + b.height * .64 - crop.y) / crop.height]
    if (point.some(n => n < 0 || n > 1)) throw new Error('Click outside frame for ' + click)
  }
  const image = await page.screenshot({ clip: crop, animations: 'disabled', type: 'png' })
  return { image: image.toString('base64'), point, hold }
}

async function press(control, opts = {}) {
  const before = await shot(opts.anchor ?? control, { click: control, ...opts })
  await control.click()
  return before
}

async function search(input, query, result) {
  const field = input.locator('..')
  const before = await shot(field, { w: 325 })
  await input.click()
  before.point = [.43, .52]
  await input.fill(query)
  return [before, await shot(field, { w: 325, hold: .75 }), await shot(result, { w: 300, h: Math.min(115, (await result.boundingBox()).height), hold: 1.3 })]
}

async function cases() {
  const nav = target('desktop-nav-cases')
  const enter = await press(nav, { x: -88, w: 295 })
  const card = target('starter-case')
  const options = { w: 514, h: 162 }
  const choose = await shot(card, options)
  choose.point = [.32, .64]
  await card.click()
  const open = guide('open-one-button')
  const selected = await shot(open, { x: -7, y: -108, w: 255, h: 170 })
  clip('cases', enter, { ...choose, point: undefined })
  clip('select', choose, selected)
  await page.clock.install()
  const pay = await press(open, { w: 244 })
  const reel = testId('case-opening-reel')
  // Sample the real CSS reel transition. Pause the game's reveal timer so
  // taking screenshots cannot consume the time needed to finish the spin.
  const track = testId('roulette-track')
  await page.waitForFunction(() => document.querySelector('.roulette-track')?.getAnimations().length)
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 250))
  await track.evaluate(el => el.getAnimations()[0].pause())
  const box = await reel.boundingBox()
  const crop = { ...box, x: box.x + box.width / 2 - 300, width: 600 }
  const spin = []
  for (let i = 0; i < 24; i++) {
    await track.evaluate((el, i) => {
      const roll = el.getAnimations()[0]
      roll.currentTime = Number(roll.effect.getTiming().duration) * (.25 + .74 * i / 23)
    }, i)
    const image = await page.screenshot({ clip: crop })
    spin.push({ image: image.toString('base64'), hold: 1 / 24 })
  }
  await page.clock.resume()
  await target('opening-result').waitFor({ timeout: 20000 })
  const width = (await reel.boundingBox()).width
  const winner = await shot(reel, { x: width / 2 - 300, w: 600, hold: 1.9 })
  clip('open', pay, ...spin, { ...winner, hold: 1.55 })
  clip('welcome', choose, pay, ...spin, { ...winner, hold: 1.55 })
  await page.waitForFunction(k => JSON.parse(localStorage.getItem(k) ?? '{}').state?.inventory.length, key)
  await go('cases')
}

async function navigation() {
  const items = await press(target('desktop-nav-inventory'), { x: -101, w: 218 })
  const grid = await shot(testId('inventory-item-card'), { h: 216 })
  clip('inventory', items, grid)
  const jobs = await press(target('desktop-nav-work'), { x: -179, w: 256 })
  const play = await shot(guide('work-play'), { x: -9, w: 315, y: -70, h: 112 })
  clip('work', jobs, play)
  await page.setViewportSize({ width: 375, height: 812 })
  await go('')
  const hamburger = await press(target('mobile-menu'))
  hamburger.point = [.93, .6]
  const list = await shot(target('mobile-nav-home'), { h: 84 })
  clip('menu', hamburger, list)
  for (const [section, after] of [['cases', clips.get('cases')[1]], ['inventory', grid], ['work', play]]) {
    const link = target('mobile-nav-' + section)
    const before = await shot(link, { click: link })
    before.point = [.27, .61]
    clip('mobile-' + section, before, after)
  }
  await page.setViewportSize({ width: 1366, height: 858 })
}

async function inventory() {
  await go('inventory')
  const item = testId('inventory-item-card')
  const first = await shot(item, { h: 216 })
  first.point = [.61, .58]
  await item.click()
  const detail = await shot(target('item-details'), { w: 298, h: 126 })
  clip('inspect', first, detail)
  const sell = target('sell-instantly')
  const review = await press(sell)
  const confirm = target('sale-confirmation')
  const cash = await shot(confirm, { y: -64, h: 125 })
  clip('sell', review, cash)
  const cancel = await press(button('Cancel'), { anchor: confirm })
  clip('cancel', cancel, await shot(sell))
  const lock = await press(target('sale-controls').getByLabel('Lock item', {exact:true}), { x: -199, w: 394 })
  clip('lock', lock, await shot(target('sale-controls').getByLabel('Unlock item', {exact:true}), { x: -199, w: 394 }))
  await target('sale-controls').getByLabel('Unlock item', {exact:true}).click()
  const query = await target('inspection-name').innerText()
  await button('Close item details').click()
  clip('filter', ...await search(page.getByPlaceholder('Search weapon or finish'), query.split(' | ')[1], item))
}

async function work() {
  await page.route('**/__local_music/**', route => route.abort())
  await go('work')
  const play = await press(button('Play Which Skin Costs More?'))
  const pair = find('.pq-pair')
  const pick = await press(find('[data-pick]'), { anchor: pair })
  clip('quiz', play, pick, await shot(pair))
  await button('Close Which Skin Costs More?').click()
  const music = await press(button('Play Guess the Music Kit'))
  clip('music', music, await shot(button('Choose CS2 folder'), { x: -109, y: -58, w: 432, h: 110 }))
}

async function quests() {
  await go('quests')
  await page.setViewportSize({ width: 410, height: 850 })
  const current = guide('quest-tabs').locator('button').first()
  const tab = await press(current)
  const card = find('[data-guide-target=quest-list] article')
  clip('quests', tab, await shot(card, { h: 98 }))
  const star = find('[data-guide-target=quest-list] button[aria-label^="Track "]')
  const trackName = await star.getAttribute('aria-label')
  const pin = await press(star, { x: -275, w: 320, h: 61 })
  clip('track', pin, await shot(button('Untrack ' + trackName.slice(6)), { x: -275, w: 320, h: 61 }))
  const past = await press(guide('quest-tabs').locator('button').last())
  clip('journal', past, await shot(page.getByText('Permanent Drop Journal'), { w: 236, h: 48 }))
  await page.setViewportSize({ width: 1366, height: 858 })
}

async function album() {
  await go('collection-book')
  const card = testId('collection-card')
  const inspect = await press(card, { w: 470 })
  const pin = await press(button('Pin to Home'), { anchor: find('.folio-links') })
  clip('album', inspect, pin, await shot(find('.folio-links')))
}

async function market() {
  await go('market')
  const row = testId('market-row')
  clip('search', ...await search(page.getByPlaceholder('Search skins, stickers or rarity'), 'Hybrid', row))
  const open = await shot(row, { w: 288, h: 68 })
  open.point = [.46, .52]
  await row.click()
  clip('price', open, await shot(find('[aria-label$="price details"] header'), { w: 432, h: 90 }))
}

async function cswear() {
  await go('cswear')
  const tile = find('.market-tile')
  clip('browse', ...await search(page.getByPlaceholder('Search skins or stickers'), 'Hybrid', tile))
  const view = await press(tile)
  const negotiate = guide('negotiate')
  clip('compare', view, await shot(testId('cswear-listing-card').locator(':scope > div:nth-child(3)'), { x: -10, y: -10, w: 132, h: 88 }))
  const chat = await press(negotiate)
  const discount = await press(button('-10%'), { anchor: find('[aria-label="Offer percentage shortcuts"]'), h: 94 })
  const offer = await shot(button('Send offer').locator('..'), { click: button('Send offer') })
  await button('Send offer').click()
  clip('offer', chat, discount, offer, await shot(find('.deal-chat .player'), { hold: 1.2 }))
  await button('Close negotiation').click()
  const listings = await press(find('[data-guide-target=cswear-tabs] button:nth-child(3)'), { x: -131, w: 267 })
  clip('listings', listings, await shot(find('[data-guide-target=cswear-tabs] button:nth-child(3)'), { x: -131, w: 267 }))
}

async function trade() {
  await go('trade-ups')
  const pick = testId('trade-up-inventory-item')
  const first = await press(pick)
  const contract = testId('trade-up-contract-panel')
  clip('pick', first, await shot(contract, { h: 149 }))
  await button('Clear').click()
  const fill = await press(testId('cheapest-trade-up-fill'), { x: -141, w: 252 })
  clip('fill', fill, await shot(contract, { h: 149 }))
  const review = await press(button('Review Contract'))
  clip('contract', review, await shot(find('[role=dialog] section'), { w: 361, h: 73 }))
}

async function career() {
  await go('career')
  const tabs = find('[aria-label="Career specializations"]')
  const select = tabs.getByRole('tab').nth(1)
  const path = await press(select, { anchor: tabs, w: 523, h: 96 })
  clip('path', path, await shot(find('[aria-labelledby=upgrade-explorer-title]'), { w: 370, h: 147 }))
  await page.setViewportSize({ width: 460, height: 850 })
  const filters = find('[aria-label="Upgrade filters"]')
  const filter = await press(filters.locator('button').nth(1), { anchor: filters, w: 337 })
  const buy = button('Buy Upgrade')
  const upgrade = buy.locator('../..')
  clip('upgrades', filter, await shot(upgrade))
  await filters.locator('button').last().click()
  const purchase = await press(buy, { anchor: upgrade })
  clip('upgrade', purchase, await shot(upgrade))
}

async function business() {
  await page.setViewportSize({ width: 1600, height: 900 })
  await go('business')
  const hire = await press(page.getByRole('button', { name: /^Hire/ }).first())
  const configure = button('Configure')
  const options = { x: -143, w: 282 }
  const setup = await press(configure, options)
  clip('hire', hire, { ...setup, point: undefined })
  await page.setViewportSize({ width: 660, height: 850 })
  const fund = await press(button('Allocate'), { anchor: guide('business-budget'), h: 96 })
  clip('budget', setup, fund, await shot(button('Release unused'), { x: -87, w: 224 }))
  await button('Close configuration').click()
  await page.setViewportSize({ width: 1600, height: 900 })
  const start = await press(button('Start'))
  await page.waitForTimeout(600)
  clip('shift', start, await shot(button('Pause')))
  const watch = await press(button('Add watch'))
  clip('watch', watch, await shot(button('Edit').locator('..'), { w: 335 }))
}

async function prestige() {
  await page.setViewportSize({ width: 1366, height: 858 })
  await go('prestige')
  const perk = find('[data-guide-target=prestige-perks] button')
  const buy = await press(perk, { anchor: perk.locator('..') })
  clip('perk', buy, await shot(perk.locator('..')))
  const review = await press(find('[data-guide-target=prestige-eligibility] button'))
  const vault = find('[role=dialog] [aria-pressed=false]')
  const protect = await press(vault, { y: -78, h: 146 })
  clip('vault', review, protect, await shot(find('[role=dialog] [aria-pressed=true]')))
}

try {
  await go('')
  await button('Skip beginner tutorial').click()
  await cases()
  // Disposable fixture. No access to the user's save, browser profile or accounts.
  const save = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), key)
  const state = save.state
  const all = ['market','cswear','trade-ups','business','prestige','collection-book','quests']
  Object.assign(state.ui.featureUnlocks, { unlockedIds: all, introducedIds: all, presentedIds: all, acknowledgedIds: all })
  Object.assign(state, { money: 250000, prestigePoints: 10 })
  Object.assign(state.career, { currentRunXp: 500000, lifetimeXp: 500000 })
  Object.assign(state.statistics, { casesOpened: 400, marketSales: 30 })
  const baseItem = state.inventory[0]
  state.inventory = Array.from({ length: 10 }, (_, i) => ({ ...baseItem, instanceId: 'example-' + i }))
  await page.addInitScript(({ key, save }) => {
    if (location.pathname !== '/trade-ups') save.state.inventory = save.state.inventory.slice(0, 1)
    localStorage.setItem(key, JSON.stringify(save))
  }, {key, save})
  for (const record of [navigation, inventory, work, quests, album, market, cswear, trade, career, business, prestige]) {
    if (process.argv.length > 2 && !process.argv.includes(record.name)) continue
    try {
      console.log('Recording', record.name)
      await record()
    } catch (error) {
      console.error(error.message)
      process.exitCode = 1
    }
  }
  for (const [name, shots] of clips) await encode(studio, name, shots)
} finally {
  await browser.close()
}
