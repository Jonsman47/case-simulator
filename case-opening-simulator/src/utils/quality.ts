import type { SkinInstance } from '../data/models'
import { canCraft, craftPremium, stickerById } from '../stickers/economy'

const grade = { Consumer: 0, Industrial: 3, MilSpec: 6, Restricted: 10, Classified: 15, Covert: 20, SpecialItem: 24, Contraband: 26 }
const patternPoints = { standard: 0, notable: 5, rare: 11, exceptional: 17, iconic: 22 }

// A display score only. No pricing or payout code consumes it.
export function collectible(item: SkinInstance) {
  const lo = item.minFloat ?? 0, hi = item.maxFloat ?? 1
  const position = hi > lo ? Math.min(1, Math.max(0, (item.floatValue - lo) / (hi - lo))) : 1
  // Each extra decimal near this finish's floor is worth five points.
  const tail = Math.max(0, Math.min(20, -5 * Math.log10(Math.max(position, .00001) * 10)))
  const condition = Math.round(24 * (1 - position) + tail)
  const p = item.pattern
  const pattern = p ? patternPoints[p.tier] + Math.min(4, Math.max(0, Math.round(3 * Math.log2(Math.max(1,p.premiumMultiplier))))) : 0
  const rarity = grade[item.rarity]
  const edition = item.souvenir ? 9 : item.statTrak ? 6 : item.phase ? 3 : 0
  const value = Math.min(14,Math.round(4 * Math.log10(1 + Math.max(0,item.baseMarketValue ?? item.marketValue))))
  // Use permanent craft value, so fluctuations in the loose-sticker market
  // cannot move a skin across a player's quality-based Auto-Sell threshold.
  const count = item.appliedStickers?.filter(p => stickerById.has(p.stickerId)).length
  const craft = count && canCraft(item)
    ? Math.min(14, count + Math.round(3 * Math.log10(1 + craftPremium(item))))
    : 0
  const score = Math.min(100, condition + rarity + pattern + edition + value + craft)
  return { score, condition, rarity, pattern, edition, value, craft, lo, hi }
}
