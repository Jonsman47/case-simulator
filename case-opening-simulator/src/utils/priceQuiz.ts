import { SKIN_DEFINITIONS } from '../data/skins'
import type { SkinBase } from '../data/models'

const groups = new Map<string, SkinBase[]>()
for (const skin of SKIN_DEFINITIONS) {
  if (!skin.image || skin.image.includes('placeholder')) continue
  const group = groups.get(skin.weapon) ?? []
  group.push(skin)
  groups.set(skin.weapon, group)
}

export interface PriceCard { skin: SkinBase; cents: number }
export type PricePair = [PriceCard, PriceCard]
export const difficulty = ['wide', 'close', 'wide', 'close', 'close'] as const

// Freeze cent-rounded market quotes when each pair is dealt. A tick during
// deliberation must never change the answer. Sample within one model only.
export function dealPair(prices: Record<string, number>, index: number, excluded: Set<string>, random = Math.random): PricePair | undefined {
  const weapons = [...groups.keys()]
  let alternate: PricePair | undefined
  while (weapons.length) {
    const [weapon] = weapons.splice(Math.floor(random() * weapons.length), 1)
    const cards = groups.get(weapon)!
      .map(skin => ({ skin, cents: Math.round(prices[skin.id] * 100) }))
      .filter(card => !excluded.has(card.skin.id) && Number.isSafeInteger(card.cents) && card.cents > 0)
    const pairs: PricePair[] = []
    for (let i = 0; i < cards.length; i++) {
      const a = cards[i]
      for (let j = i + 1; j < cards.length; j++) {
        const b = cards[j]
        if (a.skin.finish === b.skin.finish || a.skin.image === b.skin.image) continue
        const diff = Math.abs(a.cents - b.cents)
        const gap = diff / Math.min(a.cents, b.cents)
        if (diff < 5 || gap < 0.15) continue
        if (difficulty[index] === 'wide' ? gap >= 2 : gap <= 0.65) pairs.push([a, b])
        else alternate ??= random() < 0.5 ? [a, b] : [b, a]
      }
    }
    if (pairs.length) {
      const [a, b] = pairs[Math.floor(random() * pairs.length)]
      return random() < 0.5 ? [a, b] : [b, a]
    }
  }
  return alternate
}
