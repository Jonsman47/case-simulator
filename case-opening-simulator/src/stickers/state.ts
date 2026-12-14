import type { GameState } from '../data/gameState'
import type { AppliedSticker } from '../data/models'
import { getInstantProceeds } from '../marketplace/sellingFees'
import { roundCurrency } from '../utils/safeNumbers'
import { capsules } from './catalog'
import { canCraft, licenseCost, openingCost, rollSticker, stickerAsk, stickerById, stickerQuote, validPlacement } from './economy'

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

export type StickerAction = { revision: number } & (
  | { type: 'LICENSE_CAPSULE'; capsuleId: string }
  | { type: 'OPEN_CAPSULE'; capsuleId: string; roll: number }
  | { type: 'BUY_STICKER' | 'SELL_STICKER'; stickerId: string; quote: number }
  | { type: 'APPLY_STICKER'; instanceId: string; placement: AppliedSticker }
)

export function transactSticker(state: GameState, action: StickerAction): GameState {
  const current = state.stickerBook
  if (current.revision !== action.revision) return state
  const book = { ...current, revision: current.revision + 1, counts: { ...current.counts }, basis: { ...current.basis } }
  const fail = (lastError: string) => ({ ...state, lastError })
  const consume = (id: string) => {
    if (!book.counts[id]) return false
    const cost = book.basis[id] ?? 0
    book.basis[id] = roundCurrency(cost - cost / book.counts[id])
    if (--book.counts[id] === 0) {
      delete book.counts[id]
      delete book.basis[id]
    }
    return true
  }
  let cost = 0
  let income = 0
  switch (action.type) {
    case 'LICENSE_CAPSULE':
    case 'OPEN_CAPSULE': {
      const capsule = capsules.find(c => c.id === action.capsuleId)
      if (!capsule) return state
      const licensed = current.licenses.includes(capsule.id)
      if (action.type === 'LICENSE_CAPSULE') {
        if (licensed) return state
        cost = licenseCost(capsule)
        book.licenses = [...current.licenses, capsule.id]
      } else {
        if (!licensed || !(action.roll >= 0 && action.roll < 1)) return state
        cost = openingCost(capsule)
        const reward = rollSticker(capsule, action.roll)
        book.basis[reward.id] = roundCurrency((book.basis[reward.id] ?? 0) + cost)
        book.lastDrop = reward.id
        book.opened++
        book.counts[reward.id] = (book.counts[reward.id] ?? 0) + 1
      }
      break
    }
    case 'BUY_STICKER':
    case 'SELL_STICKER': {
      const sticker = stickerById.get(action.stickerId)
      if (!sticker) return state
      if (action.type === 'BUY_STICKER') {
        cost = stickerAsk(sticker, state.lastMarketTick)
        book.basis[sticker.id] = roundCurrency((book.basis[sticker.id] ?? 0) + cost)
        book.counts[sticker.id] = (book.counts[sticker.id] ?? 0) + 1
      } else {
        if (!consume(sticker.id)) return state
        income = getInstantProceeds(stickerQuote(sticker, state.lastMarketTick))
      }
      if (action.quote !== cost + income) return fail('This sticker quote has changed. Check the refreshed price.')
      break
    }
    case 'APPLY_STICKER': {
      const item = state.inventory.find(i => i.instanceId === action.instanceId)
      const p = action.placement
      if (!item || item.isLocked || !canCraft(item) || !validPlacement(p) ||
        (item.appliedStickers?.length ?? 0) >= 5 || !consume(p.stickerId)) return state
      const updated = { ...item, appliedStickers: [...(item.appliedStickers ?? []), { ...p }] }
      const replace = (i: typeof updated | typeof item) => i.instanceId === updated.instanceId ? updated : i
      // Transfer the consumed copy's actual cost into the skin. Otherwise
      // selling a loss-making craft could manufacture profitable trade XP.
      const ledger = state.economyLedger
      const basis = ledger.itemCostBasis[item.instanceId]
      const spent = (current.basis?.[p.stickerId] ?? 0) - (book.basis[p.stickerId] ?? 0)
      const economyLedger = basis === undefined ? ledger : {
        ...ledger, itemCostBasis: { ...ledger.itemCostBasis, [item.instanceId]: roundCurrency(basis + spent) },
      }
      return { ...state, economyLedger, stickerBook: book, inventory: state.inventory.map(replace),
        recentDrops: state.recentDrops.map(replace), lastOpenedItems: state.lastOpenedItems.map(replace), lastError: undefined }
    }
  }
  if (state.money < cost) return fail('Not enough cash for this purchase.')
  return {
    ...state, stickerBook: book, money: roundCurrency(state.money - cost + income), lastError: undefined,
    statistics: { ...state.statistics,
      moneySpent: roundCurrency(state.statistics.moneySpent + cost),
      moneyEarned: roundCurrency(state.statistics.moneyEarned + income),
    },
  }
}
