import { describe, expect, it } from 'vitest'
import { defaultGameState } from '../data/gameState'
import { gameReducer } from '../data/gameReducer'
import { SKIN_DEFINITIONS } from '../data/skins'
import { createVirtualListing } from './virtualMarket'
import { getReservedBuyOrderCash } from './buyOrders'
import { parseGameSaveText, serializeGameState } from '../utils/save'

const now = 1_764_800_000_000
const skin = SKIN_DEFINITIONS.find((entry) => entry.baseValue < 10)!

function seeded() {
  const epoch = Math.floor(now / (7 * 24 * 60 * 60_000))
  const listing = createVirtualListing({ skin, marketValues: defaultGameState.marketValues, epoch, seed: 0x435332, sourceIndex: 5 })
  const state = { ...defaultGameState, money: 1_000, marketplace: { ...defaultGameState.marketplace, virtualMarketEpoch: epoch, virtualMarketNextEpochAt: (epoch + 1) * 7 * 24 * 60 * 60_000, npcListings: [listing], lastSupplyTick: now, nextSupplyTick: now + 60_000 } }
  return { state, listing }
}

describe('Buy Order transaction authority', () => {
  it('reserves spendable cash without recording income or an acquired item', () => {
    const { state } = seeded()
    const placed = gameReducer(state, { type: 'PLACE_BUY_ORDER', orderId: 'order-1', skinId: skin.id, quantity: 5, maxPriceEach: 100, now })
    expect(placed.money).toBe(500)
    expect(getReservedBuyOrderCash(placed.marketplace)).toBe(500)
    expect(placed.inventory).toHaveLength(0)
    expect(placed.economyLedger.currentRun.cashIncome).toBe(state.economyLedger.currentRun.cashIncome)
    expect(gameReducer(placed, { type: 'PLACE_BUY_ORDER', orderId: 'order-1', skinId: skin.id, quantity: 5, maxPriceEach: 100, now })).toBe(placed)
  })

  it('fills one exact listing, releases excess reserve, and cancels only the remainder', () => {
    const { state, listing } = seeded()
    const placed = gameReducer(state, { type: 'PLACE_BUY_ORDER', orderId: 'order-1', skinId: skin.id, quantity: 5, maxPriceEach: 100, now })
    const filled = gameReducer(placed, { type: 'FILL_BUY_ORDER', orderId: 'order-1', listingId: listing.id, requestId: 'fill-1', now: now + 60_000 })
    expect(filled.inventory.map((item) => item.instanceId)).toEqual([listing.item.instanceId])
    expect(filled.marketplace.buyOrders[0].fills).toHaveLength(1)
    expect(filled.money).toBe(600 - listing.askingPrice)
    expect(getReservedBuyOrderCash(filled.marketplace)).toBe(400)
    expect(filled.economyLedger.currentRun.marketplacePurchases).toBeCloseTo(listing.askingPrice)
    expect(gameReducer(filled, { type: 'FILL_BUY_ORDER', orderId: 'order-1', listingId: listing.id, requestId: 'fill-1', now: now + 60_000 }).inventory).toHaveLength(1)
    const cancelled = gameReducer(filled, { type: 'CANCEL_BUY_ORDER', orderId: 'order-1', now: now + 120_000 })
    expect(cancelled.money).toBe(1_000 - listing.askingPrice)
    expect(getReservedBuyOrderCash(cancelled.marketplace)).toBe(0)
    expect(cancelled.inventory).toHaveLength(1)
    expect(gameReducer(cancelled, { type: 'CANCEL_BUY_ORDER', orderId: 'order-1', now: now + 120_000 })).toBe(cancelled)
  })

  it('uses exact listing prices for coordinated bulk purchases and rejects stale prices', () => {
    const { state, listing } = seeded()
    const other = createVirtualListing({ skin, marketValues: state.marketValues, epoch: state.marketplace.virtualMarketEpoch, seed: 0x435332, sourceIndex: 6 })
    const selections = [listing, other].map((entry) => ({ skinId: skin.id, listingId: entry.id, instanceId: entry.item.instanceId, expectedPrice: entry.askingPrice }))
    const stale = gameReducer(state, { type: 'BUY_MARKET_LISTINGS', listings: [{ ...selections[0], expectedPrice: 0 }, selections[1]], requestId: 'bulk-1', now })
    expect(stale.inventory).toHaveLength(0)
    const bought = gameReducer(state, { type: 'BUY_MARKET_LISTINGS', listings: selections, requestId: 'bulk-1', now })
    expect(bought.inventory.map((item) => item.instanceId).sort()).toEqual([listing.item.instanceId, other.item.instanceId].sort())
    expect(bought.money).toBeCloseTo(1_000 - listing.askingPrice - other.askingPrice)
    expect(gameReducer(bought, { type: 'BUY_MARKET_LISTINGS', listings: selections, requestId: 'bulk-1', now }).inventory).toHaveLength(2)
  })

  it('matches at most once per online minute and persists exact order obligations', () => {
    const { state } = seeded()
    const placed = gameReducer(state, { type: 'PLACE_BUY_ORDER', orderId: 'clock-order', skinId: skin.id, quantity: 3, maxPriceEach: 100, now })
    const saved = parseGameSaveText(serializeGameState(placed))
    expect(saved.money).toBe(700)
    expect(getReservedBuyOrderCash(saved.marketplace)).toBe(300)
    const first = gameReducer(saved, { type: 'TICK_MARKETPLACE', now: now + 60_001 })
    expect(first.marketplace.buyOrders[0].fills).toHaveLength(1)
    const repeated = gameReducer(first, { type: 'TICK_MARKETPLACE', now: now + 60_001 })
    expect(repeated.marketplace.buyOrders[0].fills).toHaveLength(1)
    expect(new Set(repeated.inventory.map((item) => item.instanceId)).size).toBe(repeated.inventory.length)
  })

  it('loads old v43 saves without adding or removing cash', () => {
    const { state } = seeded()
    const save = JSON.parse(serializeGameState(state))
    delete save.state.marketplace.buyOrders
    const loaded = parseGameSaveText(JSON.stringify(save))
    expect(loaded.marketplace.buyOrders).toEqual([])
    expect(loaded.money).toBe(1_000)
  })

  it('does not let two orders acquire the same listing or spend reserved cash twice', () => {
    const { state, listing } = seeded()
    const first = gameReducer(state, { type: 'PLACE_BUY_ORDER', orderId: 'first', skinId: skin.id, quantity: 1, maxPriceEach: 100, now })
    const both = gameReducer(first, { type: 'PLACE_BUY_ORDER', orderId: 'second', skinId: skin.id, quantity: 1, maxPriceEach: 100, now })
    expect(both.money).toBe(800)
    const acquired = gameReducer(both, { type: 'FILL_BUY_ORDER', orderId: 'first', listingId: listing.id, requestId: 'fill:first', now: now + 60_000 })
    const replay = gameReducer(acquired, { type: 'FILL_BUY_ORDER', orderId: 'second', listingId: listing.id, requestId: 'fill:second', now: now + 60_000 })
    expect(replay.inventory.map((item) => item.instanceId)).toEqual([listing.item.instanceId])
    expect(replay.marketplace.buyOrders.find((order) => order.id === 'second')?.fills).toHaveLength(0)
    expect(replay.money + getReservedBuyOrderCash(replay.marketplace)).toBeCloseTo(1_000 - listing.askingPrice)
  })

  it('requires an exact pattern and rejects unsupported rule values at command level', () => {
    const { state, listing } = seeded()
    const wrongPattern = listing.item.paintSeed === 1000 ? 999 : (listing.item.paintSeed ?? -1) + 1
    const placed = gameReducer(state, { type: 'PLACE_BUY_ORDER', orderId: 'pattern', skinId: skin.id, quantity: 1, maxPriceEach: 100, patternId: wrongPattern, now })
    const unmatched = gameReducer(placed, { type: 'FILL_BUY_ORDER', orderId: 'pattern', listingId: listing.id, requestId: 'pattern-fill', now: now + 60_000 })
    expect(unmatched.inventory).toHaveLength(0)
    expect(unmatched.marketplace.buyOrders[0].fills).toHaveLength(0)
    expect(unmatched.money + getReservedBuyOrderCash(unmatched.marketplace)).toBe(1_000)
    const invalid = gameReducer(state, { type: 'PLACE_BUY_ORDER', orderId: 'bad-wear', skinId: skin.id, quantity: 1, maxPriceEach: 100, wear: 'Impossible' as never, now })
    expect(invalid.marketplace.buyOrders).toHaveLength(0)
    expect(invalid.money).toBe(1_000)
  })

  it('does not match orders during offline progress or repeated cancellation', () => {
    const { state } = seeded()
    const placed = gameReducer(state, { type: 'PLACE_BUY_ORDER', orderId: 'offline', skinId: skin.id, quantity: 2, maxPriceEach: 100, now })
    const offline = gameReducer(placed, { type: 'APPLY_OFFLINE_PROGRESS', state: { ...placed, lastSaved: now + 10 * 60_000 } })
    expect(offline.marketplace.buyOrders[0].fills).toHaveLength(0)
    const cancelled = gameReducer(offline, { type: 'CANCEL_BUY_ORDER', orderId: 'offline', now: now + 11 * 60_000 })
    expect(cancelled.money).toBe(1_000)
    expect(gameReducer(cancelled, { type: 'CANCEL_BUY_ORDER', orderId: 'offline', now: now + 12 * 60_000 }).money).toBe(1_000)
  })

  it('rejects fractional-cent reservations and tampered duplicate fills on load', () => {
    const { state, listing } = seeded()
    const invalid = gameReducer(state, { type: 'PLACE_BUY_ORDER', orderId: 'fractional', skinId: skin.id, quantity: 2, maxPriceEach: 1.005, now })
    expect(invalid.marketplace.buyOrders).toHaveLength(0)
    expect(invalid.money).toBe(1_000)
    const first = gameReducer(state, { type: 'PLACE_BUY_ORDER', orderId: 'first', skinId: skin.id, quantity: 1, maxPriceEach: 100, now })
    const second = gameReducer(first, { type: 'PLACE_BUY_ORDER', orderId: 'second', skinId: skin.id, quantity: 1, maxPriceEach: 100, now })
    const filled = gameReducer(second, { type: 'FILL_BUY_ORDER', orderId: 'first', listingId: listing.id, requestId: 'fill:first', now: now + 60_000 })
    const save = JSON.parse(serializeGameState(filled))
    save.state.marketplace.buyOrders[0].fills = [...save.state.marketplace.buyOrders[1].fills]
    save.state.marketplace.buyOrders[0].status = 'completed'
    expect(() => parseGameSaveText(JSON.stringify(save))).toThrow()
  })
})
