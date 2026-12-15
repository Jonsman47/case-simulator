import { CASE_DEFINITIONS } from '../data/cases'
import { Rarity, type CollectionEntry, type SkinBase, type SkinInstance } from '../data/models'
import { marketCatalog } from '../stickers/items'
import { capsules } from '../stickers/catalog'
import { rarityCollectionOrder, wearConditionOrder } from './collectionBook'
import { getPossibleWearFloatRangesForSkin } from './wear'

export const sources = [...CASE_DEFINITIONS, ...capsules]
export const sourceNames = new Map(sources.map(c => [c.id, c.name]))
const dropsById = new Map<string, string[]>()
for (const c of CASE_DEFINITIONS) {
  for (const drop of c.dropTable) {
    const ids = dropsById.get(drop.skinId) ?? []
    if (!ids.includes(c.id)) ids.push(c.id)
    dropsById.set(drop.skinId, ids)
  }
}

const ordered = [...marketCatalog].sort((a,b) => a.weapon.localeCompare(b.weapon) || a.finish.localeCompare(b.finish))
let weaponNumber = 0
let stickerNumber = 0
export const catalog = ordered.map(item => {
  const sources = item.stickerGrade ? item.caseIds ?? [] : dropsById.get(item.id) ?? []
  const number = item.stickerGrade ? ++stickerNumber : ++weaponNumber
  const serial = (item.stickerGrade ? 'S' : 'W') + String(number).padStart(4,'0')
  const ranges = item.stickerGrade ? {} : getPossibleWearFloatRangesForSkin(item)
  const wears = wearConditionOrder.filter(wear => wear in ranges)
  const rarity = rarityCollectionOrder.indexOf(item.rarity)
  const search = [item.weapon, item.finish, serial, item.stickerGrade, item.rarity,
    ...sources.map(id => sourceNames.get(id)), ...item.collections ?? []].join(' ').toLowerCase()
  return { item, serial, rarity, sources, search, wears }
})
export const designs = new Map(catalog.map(card => [card.item.id, card]))
export const collectibleGrades = new Set([Rarity.Covert, Rarity.SpecialItem, Rarity.Contraband])

export interface AlbumCard extends Omit<typeof catalog[number], 'item'> {
  item: SkinBase
  entry?: CollectionEntry
  seen: boolean
  held: number
  applied: boolean
  complete: boolean
  price: number
  recent: number
  bestCopy?: SkinInstance
}

export function indexCopies(inventory: SkinInstance[]) {
  const copies = new Map<string, { count: number; best: SkinInstance }>()
  for (const item of inventory) {
    const previous = copies.get(item.id)
    if (!previous) copies.set(item.id, { count: 1, best: item })
    else {
      previous.count++
      if (item.marketValue > previous.best.marketValue ||
          (item.marketValue === previous.best.marketValue && item.floatValue < previous.best.floatValue)) previous.best = item
    }
  }
  return copies
}
