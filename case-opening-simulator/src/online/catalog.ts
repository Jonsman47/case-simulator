import { CASE_DEFINITIONS } from '../data/cases'
import { normalizeDropTable } from '../data/dropLogic'
import { capsuleCases, marketCatalog } from '../stickers/items'

export { CURRENT_SAVE_VERSION } from '../data/saveVersion'

// This module is bundled separately for the API. No browser save is an input.
export const items = new Map(marketCatalog.map(i => [i.id, {
  key: i.id, name: i.weapon + ' | ' + i.finish, sticker: !!i.stickerGrade,
  rarity: i.stickerGrade || i.rarity, image: i.image, value: Math.max(1, Math.round(i.baseValue * 100)),
}]))
function group(sticker: boolean) {
  return (sticker ? [...capsuleCases.values()] : CASE_DEFINITIONS)
    .filter(c => c.cost > 0 && c.dropTable.length && c.dropTable.every(d => items.has(d.skinId)))
    .sort((a,b) => a.cost - b.cost)
    .map((c,index) => {
      const table = normalizeDropTable(c.dropTable)
      const total = table.reduce((s,d) => s + d.weight, 0)
      const expected = table.reduce((s,d) => s + items.get(d.skinId)!.value * d.weight / total, 0)
      // Cap long-run resale returns, even if a catalog price changes.
      const cost = Math.max(1, Math.round(c.cost * 100), Math.ceil(expected))
      return {id:c.id, name:c.name, image:c.image, cost, sticker,
        level: 1 + Math.floor(index / 4), xp: Math.min(50, Math.max(1, Math.floor(cost / 10))), table}
    })
}
export const cases = [...group(false), ...group(true)].sort((a,b) => a.level - b.level || a.cost - b.cost)
