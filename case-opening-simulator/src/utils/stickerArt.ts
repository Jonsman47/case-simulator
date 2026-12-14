import type { SkinInstance } from '../data/models'
import { stickerById } from '../stickers/economy'

const pistols = new Set([
  'CZ75-Auto', 'Desert Eagle', 'Dual Berettas', 'Five-SeveN', 'Glock-18',
  'P2000', 'P250', 'R8 Revolver', 'Tec-9', 'USP-S', 'Zeus x27',
])

/** Fraction of the visible width, shared by the inspection and thumbnail renderers. */
export function stickerWidth(item: Pick<SkinInstance, 'weapon'>) {
  return pistols.has(item.weapon) ? 0.16 : 0.105
}

export function appliedArt(item: Pick<SkinInstance, 'appliedStickers'>) {
  return (item.appliedStickers ?? []).flatMap(placement => {
    const sticker = stickerById.get(placement.stickerId)
    return sticker ? [{ placement, sticker }] : []
  })
}

export function stickerSearchText(item: SkinInstance) {
  if (!item.appliedStickers?.length) return ''
  return appliedArt(item).map(({ sticker }) => sticker.name).join(' ').toLowerCase()
}
