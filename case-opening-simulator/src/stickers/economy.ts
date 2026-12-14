import { licenseCostMultiplier } from '../data/casePricing'
import { npcSlots } from './npcSlots'
import type { AppliedSticker, SkinBase } from '../data/models'
import { roundCurrency } from '../utils/safeNumbers'
import { stickers, type Sticker, type StickerCapsule } from './catalog'
import { definitionIndex } from './definitions'

export const stickerById = new Map(stickers.map(sticker => [sticker.id, sticker]))
export const stickerGrades = ['High Grade', 'Remarkable', 'Exotic', 'Extraordinary', 'Contraband']
export const stickerColors = ['#7393ff', '#ae83ff', '#ef79fa', '#ff6969', '#ffc963']
export const grade = (sticker: Sticker) => Math.max(0, stickerGrades.indexOf(sticker.rarity))
export const stickerColor = (sticker: Sticker) => stickerColors[grade(sticker)]
export const canCraft = (skin: Pick<SkinBase, 'weapon'>) => definitionIndex[skin.weapon] > 0 && definitionIndex[skin.weapon] < 500
// Use a key-equivalent adjustment to keep the reference return below 75%
// even for older sets with a separate key or thinly traded listings.
export function openingCost(capsule: StickerCapsule) {
  const expected = capsuleTiers(capsule).reduce((sum, { entries, chance }) =>
    sum + chance * entries.reduce((subtotal, s) => subtotal + s.price, 0) / entries.length, 0)
  return Math.max(capsule.price, Math.ceil(expected / .75 * 100) / 100)
}
export const licenseCost = (capsule: StickerCapsule) => roundCurrency(licenseCostMultiplier * openingCost(capsule))

function noise(key: string) {
  let n = 2166136261
  for (let i = 0; i < key.length; i++) n = Math.imul(n ^ key.charCodeAt(i), 16777619)
  n = Math.imul(n ^ n >>> 16, 0x7feb352d)
  n = Math.imul(n ^ n >>> 15, 0x846ca68b)
  return ((n ^ n >>> 16) >>> 0) / 4294967296
}

// Correlated set demand plus per-design volatility. Interpolate quotes on the
// existing market clock so reloads never reroll prices or speed up a paused market.
export function stickerQuote(sticker: Sticker, tick = 0) {
  if (!tick) return sticker.price
  const minutes = Math.floor(tick / 60000)
  function wave(key: string, duration: number) {
    const t = minutes / duration
    const base = Math.floor(t)
    const frac = t - base
    return noise(key + base) * (1 - frac) + noise(key + (base + 1)) * frac - 0.5
  }
  const factor = 1 + .26 * wave(sticker.capsuleId, 72) + .32 * wave(sticker.id, 23) + .034 * wave(sticker.id, 3)
  return Math.max(.01, roundCurrency(sticker.price * factor))
}

export function stickerAsk(sticker: Sticker, tick: number) {
  const bid = stickerQuote(sticker, tick)
  return Math.max(roundCurrency(bid + .01), roundCurrency(bid * 1.055))
}

export function capsuleTiers(capsule: StickerCapsule) {
  const tiers = [...new Set(capsule.stickers.map(grade))].sort((a,b) => a-b)
  const weights = tiers.map(rank => 5 ** -rank)
  const total = weights.reduce((sum, n) => sum + n, 0)
  return tiers.map((rank, i) => ({
    rank, chance: weights[i] / total, entries: capsule.stickers.filter(sticker => grade(sticker) === rank),
  }))
}

export function rollSticker(capsule: StickerCapsule, roll: number) {
  const tiers = capsuleTiers(capsule)
  for (const tier of tiers) {
    if (roll < tier.chance) return tier.entries[Math.floor(roll / tier.chance * tier.entries.length)]
    roll -= tier.chance
  }
  return tiers[tiers.length - 1].entries.at(-1)!
}

export function validPlacement(value: unknown): value is AppliedSticker {
  if (!value || typeof value !== 'object') return false
  const { stickerId, x, y, side, rotation } = value as AppliedSticker
  return stickerById.has(stickerId) && Number.isFinite(x) && x >= 0 && x <= 1 &&
    Number.isFinite(y) && y >= 0 && y <= 1 && (side === 'front' || side === 'back') &&
    Number.isFinite(rotation) && Math.abs(rotation) <= 360
}

type Craft = Pick<SkinBase, 'weapon'> & { appliedStickers?: AppliedSticker[] }

// Collectors price crafts against the catalog benchmark. Minute-by-minute
// liquidity in the loose-sticker market does not reprice a permanent application.
export function craftPremium(item: Craft, tick = 0) {
  const craft = item.appliedStickers
  if (!craft?.length || !canCraft(item)) return 0
  let value = 0
  for (const p of craft) {
    const sticker = stickerById.get(p.stickerId)
    if (!sticker) continue
    const matching = craft.filter(q => q.stickerId === p.stickerId).length - 1
    const coordinated = craft.some(q => q.stickerId !== p.stickerId && stickerById.get(q.stickerId)?.capsuleId === sticker.capsuleId)
    const crowded = craft.some(q => q !== p && q.side === p.side && Math.hypot(q.x-p.x, (q.y-p.y)*.45) < .078)
    const prominence = p.side === 'back' ? .64 : Math.abs(p.x - .52) < .24 ? 1 : .79
    const share = .047 + grade(sticker) * .014 + matching * .034 + (coordinated ? .018 : 0)
    value += stickerQuote(sticker, tick) * Math.min(.25, share) * prominence * (crowded ? .3 : 1)
  }
  return roundCurrency(value)
}

const common = stickers.filter(s => s.price >= .15 && s.price < 4)
const scarce = stickers.filter(s => s.price >= 4 && s.price <= 175)
const elite = stickers.filter(s => s.price > 175 && s.price < 900)
export function makeNpcCraft(skin: SkinBase, seed: number): AppliedSticker[] | undefined {
  if (seed % 100 >= 22 || !canCraft(skin)) return
  const n = seed >>> 8
  const pool = n % 127 === 0 && elite.length ? elite : n % 6 === 0 && scarce.length ? scarce : common
  if (!pool.length) return
  const count = 1 + (n % 10 < 6 ? 0 : (n >>> 6) % 4 + 1)
  const same = n % 3 === 0
  const slots = npcSlots(skin.weapon)
  return Array.from({length: count}, (_, i) => ({
    stickerId: pool[((n >>> 3) + (same ? 0 : i * 31)) % pool.length].id,
    side: 'front',
    ...slots[i],
    rotation: same ? 0 : ((n >>> (i * 3)) % 25) - 12,
  }))
}
