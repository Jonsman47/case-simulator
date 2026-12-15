import type { GameState } from '../data/gameState'
import type { AppliedSticker } from '../data/models'
import { looseSticker, stickerItems } from './items'
import { roundCurrency } from '../utils/safeNumbers'
import { capsules } from './catalog'
import { canCraft, stickerById, validPlacement } from './economy'

export interface StickerBook {
  licenses: string[]
  counts: Record<string, number>
  /** Total acquisition cost for each remaining stack, allocated by moving average. */
  basis?: Record<string, number>
  opened: number
  revision: number
  lastDrop?: string
}

export const emptyStickerBook: StickerBook = { licenses: [], counts: {}, opened: 0, revision: 0 }

export function readStickerBook(input: unknown): StickerBook {
  if (!input || typeof input !== 'object') return emptyStickerBook
  const book = input as StickerBook
  const count = (value: number) => Number.isSafeInteger(value) && value > 0 ? value : 0
  return {
    licenses: capsules.filter(c => Array.isArray(book.licenses) && book.licenses.includes(c.id)).map(c => c.id),
    counts: Object.fromEntries(Object.entries(book.counts ?? {}).filter(([id, n]) => stickerById.has(id) && count(n))),
    basis: Object.fromEntries(Object.entries(book.basis ?? {}).filter(([id,cost]) =>
      stickerById.has(id) && count(book.counts?.[id] ?? 0) && Number.isFinite(cost) && cost > 0)),
    opened: count(book.opened),
    revision: count(book.revision),
    lastDrop: book.lastDrop && stickerById.has(book.lastDrop) ? book.lastDrop : undefined,
  }
}

// Split old stacked costs in cents, including any remainder, before clearing the stacks.
export function unpackStickerBook(input: unknown, savedAt: number) {
  const legacy = readStickerBook(input)
  const items = []
  const basis: Record<string, number> = {}
  let total = 0
  for (const [id, count] of Object.entries(legacy.counts)) {
    total += count
    if (total > 100_000) throw new Error('This save contains too many sticker copies to import safely.')
    const skin = stickerItems.get(id)!
    const cost = Math.round((legacy.basis?.[id] ?? 0) * 100)
    for (let i = 0; i < count; i++) {
      const instanceId = 'legacy-' + id + '-' + i
      items.push(looseSticker(skin, instanceId, savedAt, skin.baseValue))
      if (cost) basis[instanceId] = (Math.floor(cost / count) + Number(i < cost % count)) / 100
    }
  }
  return { items, basis, licenses: legacy.licenses,
    book: { ...emptyStickerBook, opened: legacy.opened, revision: legacy.revision } }
}

export type StickerAction = {
  type: 'APPLY_STICKER'
  revision: number
  instanceId: string
  stickerInstanceId: string
  placement: AppliedSticker
}

export function transactSticker(state: GameState, action: StickerAction): GameState {
  const item = state.inventory.find(i => i.instanceId === action.instanceId)
  const copy = state.inventory.find(i => i.instanceId === action.stickerInstanceId)
  const p = action.placement
  if (state.stickerBook.revision !== action.revision) return state
  if (!item || item.isLocked || !canCraft(item) || !validPlacement(p) ||
      (item.appliedStickers?.length ?? 0) >= 5 || !copy?.stickerGrade || copy.id !== p.stickerId ||
      copy.isLocked || copy.isFavorited || Object.values(state.trophyAssignments).some(t => t?.itemId === copy.instanceId)) {
    return { ...state, lastError: 'Choose an available sticker and an unlocked skin with an empty slot.' }
  }
  const updated = { ...item, appliedStickers: [...(item.appliedStickers ?? []), { ...p }] }
  const replace = (i: typeof item) => i.instanceId === updated.instanceId ? updated : i
  const basis = { ...state.economyLedger.itemCostBasis }
  if (basis[item.instanceId] !== undefined && basis[copy.instanceId] !== undefined) {
    basis[item.instanceId] = roundCurrency(basis[item.instanceId] + basis[copy.instanceId])
  } else delete basis[item.instanceId]
  delete basis[copy.instanceId]
  return { ...state, stickerBook: { ...state.stickerBook, revision: action.revision + 1 },
    economyLedger: { ...state.economyLedger, itemCostBasis: basis },
    inventory: state.inventory.filter(i => i !== copy).map(replace),
    recentDrops: state.recentDrops.map(replace), lastOpenedItems: state.lastOpenedItems.map(replace), lastError: undefined }
}
