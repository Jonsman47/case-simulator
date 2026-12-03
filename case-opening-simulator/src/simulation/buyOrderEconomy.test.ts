import { describe, expect, it } from 'vitest'
import { defaultGameState } from '../data/gameState'
import { gameReducer } from '../data/gameReducer'
import { SKIN_DEFINITIONS } from '../data/skins'
import { getReservedBuyOrderCash } from '../marketplace/buyOrders'
import { createVirtualListing } from '../marketplace/virtualMarket'
import { parseGameSaveText, serializeGameState } from '../utils/save'

const now = 1_764_800_000_000
const skin = SKIN_DEFINITIONS.find((item) => item.baseValue >= 5 && item.baseValue < 50)!
const epoch = Math.floor(now / (7 * 24 * 60 * 60_000))
const listing = createVirtualListing({ skin, marketValues: defaultGameState.marketValues, epoch, seed: 0x435332, sourceIndex: 5 })

function initial(cash = 10_000) {
  return { ...defaultGameState, money: cash, marketplace: { ...defaultGameState.marketplace, virtualMarketEpoch: epoch, virtualMarketNextEpochAt: (epoch + 1) * 7 * 24 * 60 * 60_000, npcListings: [listing], lastSupplyTick: now, nextSupplyTick: now + 60_000 } }
}

describe('Buy Order economy simulation', () => {
  it('compares low, market, and generous ceilings without inventing items or income', () => {
    const observations: { strategy: string; filled: number; reserved: number; spent: number; averagePaid: number }[] = []
    for (const [strategy, ceiling] of [['low', .01], ['market', listing.askingPrice], ['generous', 100]] as const) {
      const start = initial()
      const placed = gameReducer(start, { type: 'PLACE_BUY_ORDER', orderId: strategy, skinId: skin.id, quantity: 3, maxPriceEach: ceiling, now })
      const after = gameReducer(placed, { type: 'TICK_MARKETPLACE', now: now + 60_001 })
      const order = after.marketplace.buyOrders[0]
      const spent = order.fills.reduce((sum, fill) => sum + fill.price, 0)
      observations.push({ strategy, filled: order.fills.length, reserved: getReservedBuyOrderCash(after.marketplace), spent, averagePaid: order.fills.length ? spent / order.fills.length : 0 })
      expect(after.money + getReservedBuyOrderCash(after.marketplace)).toBeCloseTo(start.money - spent)
      expect(new Set(after.inventory.map((item) => item.instanceId)).size).toBe(after.inventory.length)
      expect(order.fills.every((fill) => fill.price <= ceiling)).toBe(true)
    }
    expect(observations[0].filled).toBe(0)
    expect(observations[2].filled).toBe(1)
    console.log('BUY_ORDER_CEILINGS', JSON.stringify(observations))
  })

  it('bounds ten simultaneous orders, checks replay after save/load, and releases only unused cash', () => {
    let current = initial()
    for (let index = 0; index < 10; index++) current = gameReducer(current, { type: 'PLACE_BUY_ORDER', orderId: `order-${index}`, skinId: skin.id, quantity: 2, maxPriceEach: 100, now })
    const before = current.money + getReservedBuyOrderCash(current.marketplace)
    const start = performance.now()
    current = gameReducer(current, { type: 'TICK_MARKETPLACE', now: now + 60_001 })
    const tickMs = performance.now() - start
    const filled = current.marketplace.buyOrders.reduce((sum, order) => sum + order.fills.length, 0)
    const paid = current.marketplace.buyOrders.flatMap((order) => order.fills).reduce((sum, fill) => sum + fill.price, 0)
    expect(filled).toBeGreaterThan(0)
    expect(filled).toBeLessThanOrEqual(10)
    expect(new Set(current.inventory.map((item) => item.instanceId)).size).toBe(filled)
    expect(current.money + getReservedBuyOrderCash(current.marketplace)).toBeCloseTo(before - paid)
    const restored = parseGameSaveText(serializeGameState(current))
    const repeated = gameReducer(restored, { type: 'TICK_MARKETPLACE', now: now + 60_001 })
    expect(repeated.inventory).toHaveLength(filled)
    for (const order of [...repeated.marketplace.buyOrders]) current = gameReducer(current, { type: 'CANCEL_BUY_ORDER', orderId: order.id, now: now + 120_000 })
    expect(getReservedBuyOrderCash(current.marketplace)).toBe(0)
    expect(current.money).toBeCloseTo(before - paid)
    console.log('BUY_ORDER_TEN', JSON.stringify({ orders: 10, requested: 20, filled, paid, averagePaid: paid / filled, tickMs: Math.round(tickMs), saveBytes: serializeGameState(restored).length }))
  })

  it('does not substitute ordinary patterns or replay an offline interval', () => {
    const pattern = listing.item.paintSeed === 1000 ? 999 : (listing.item.paintSeed ?? -1) + 1
    const placed = gameReducer(initial(), { type: 'PLACE_BUY_ORDER', orderId: 'rare-pattern', skinId: skin.id, quantity: 1, maxPriceEach: 100, patternId: pattern, now })
    const offline = gameReducer(placed, { type: 'APPLY_OFFLINE_PROGRESS', state: { ...placed, lastSaved: now + 60 * 60_000 } })
    expect(offline.marketplace.buyOrders[0].fills).toHaveLength(0)
    const invalid = gameReducer(offline, { type: 'FILL_BUY_ORDER', orderId: 'rare-pattern', listingId: listing.id, requestId: 'rare-attempt', now: now + 60 * 60_000 })
    expect(invalid.marketplace.buyOrders[0].fills).toHaveLength(0)
    expect(invalid.money + getReservedBuyOrderCash(invalid.marketplace)).toBe(10_000)
  })
})
