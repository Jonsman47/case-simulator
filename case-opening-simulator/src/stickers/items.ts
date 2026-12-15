import { CaseStatus, Rarity, WearCondition, type CaseDefinition, type SkinBase, type SkinInstance } from '../data/models'
import { SKIN_DEFINITIONS } from '../data/skins'
import { capsules, stickers } from './catalog'
import { capsuleTiers, grade, licenseCost, openingCost } from './economy'

const grades = [Rarity.MilSpec, Rarity.Restricted, Rarity.Classified, Rarity.Covert, Rarity.Contraband]
const capsuleNames = new Map(capsules.map(c => [c.id, c.name]))
export const stickerItems = new Map(stickers.map(s => [s.id, {
  id: s.id, weapon: 'Sticker', finish: s.name, stickerGrade: s.rarity,
  baseValue: s.price, image: s.image, rarity: grades[grade(s)],
  caseIds: [s.capsuleId], collections: [capsuleNames.get(s.capsuleId)!],
} satisfies SkinBase]))
export const marketCatalog: SkinBase[] = [...SKIN_DEFINITIONS, ...stickerItems.values()]

// Inventory and escrow share one serialized envelope. A sticker has no condition,
// so the neutral legacy wear fields must never influence its value or contracts.
export function looseSticker(skin: SkinBase, instanceId: string, discoveredAt: number, marketValue: number): SkinInstance {
  return { ...skin, instanceId, discoveredAt, marketValue, wear: WearCondition.FactoryNew,
    floatValue: 0, isLocked: false, isFavorited: false }
}

export const capsuleCases = new Map<string, CaseDefinition>(capsules.map(c => [c.id, {
  id: c.id, name: c.name, image: c.image, cost: openingCost(c), caseLicenseCost: licenseCost(c),
  status: CaseStatus.Locked,
  dropTable: capsuleTiers(c).flatMap(({ chance, entries }) =>
    entries.map(s => ({ skinId: s.id, weight: chance / entries.length }))),
}]))
