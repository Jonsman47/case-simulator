import { getInstantProceeds, getSellerFeeRate, getSellerProceeds } from '../marketplace/sellingFees'
import { careerUpgradesById, getCareerUpgradeCurrentEffect } from '../career/careerUpgrades'
import { describe, expect, it } from 'vitest'
import { createDefaultMarketplaceState, createMarketplaceNpc } from '../marketplace/marketplace'
import { gameReducer, MAX_PLAYER_MARKET_LISTINGS } from './gameReducer'
import { defaultGameState } from './gameState'
import { Rarity, WearCondition, type NpcMarketListing, type SkinInstance } from './models'
import { SKIN_DEFINITIONS } from './skins'
import { createVirtualListing } from '../marketplace/virtualMarket'

function item(): SkinInstance {
  return {
    id: 'market-test', weapon: 'M4A1-S', finish: 'Test Finish', rarity: Rarity.Classified,
    baseValue: 100, caseIds: ['crate-test'], image: '/assets/placeholder.png', instanceId: 'exact-instance',
    wear: WearCondition.MinimalWear, floatValue: .12, paintSeed: 661,
    pattern: { family: 'case_hardened', name: 'Blue Gem', tier: 'exceptional', premiumMultiplier: 2, referenceConfidence: 'estimated' },
    marketValue: 200, isLocked: false, isFavorited: false, discoveredAt: 1,
  }
}

function listing(): NpcMarketListing {
  const exactItem = item()
  return {
    id: 'listing', item: exactItem, seller: createMarketplaceNpc(99, exactItem),
    askingPrice: 180, reservationPrice: 165, fairMarketValue: 200,
    liquidityScore: .2, scarcityScore: .8, createdAt: 1, expiresAt: 10_000,
  }
}

describe('marketplace reducer transactions', () => {
  it.each([0, 1, 2, 3, 4, 5])('matches Fee Desk level %i previews and negotiated settlements', (level) => {
    const careerUpgrades = { ...defaultGameState.careerUpgrades, levels: { 'trading.fee-desk': level } }
    const fee = (10 - level) / 1000
    const proceeds = 99 + level / 10
    expect(getSellerFeeRate(careerUpgrades)).toBe(fee)
    expect(getSellerProceeds(100, careerUpgrades)).toBe(proceeds)
    expect(getCareerUpgradeCurrentEffect(careerUpgradesById.get('trading.fee-desk')!, level)).toContain(`${(fee * 100).toFixed(1)}%`)
    const buyer = createMarketplaceNpc(3)
    const listed = {
      id: 'my-list', item: item(), status: 'offer-received' as const, askingPrice: 110,
      fairMarketValue: 100, createdAt: 1, expiresAt: 2000,
      incomingOffer: { id: 'offer', amount: 100, buyer, createdAt: 2, expiresAt: 1500 },
    }
    const initial = { ...defaultGameState, careerUpgrades, money: 0, marketplace: { ...createDefaultMarketplaceState(), playerListings: [listed] } }
    const sold = gameReducer(initial, { type: 'ACCEPT_PLAYER_MARKET_OFFER', listingId: listed.id, now: 10, requestId: 'accept' })
    expect(sold.money).toBe(proceeds)
    expect(sold.statistics.itemSaleRevenue).toBe(proceeds)
    expect(sold.marketplace.transactions[0]).toMatchObject({ price: 100, netProceeds: proceeds })
  })

  it('rounds each listing before summing simultaneous fills', () => {
    expect(getInstantProceeds(.1)).toBe(.09)
    const inventory = [item(), { ...item(), instanceId: 'second' }]
    const initial = { ...defaultGameState, money: 0, inventory, marketplace: createDefaultMarketplaceState(0) }
    const listed = gameReducer(initial, {
      type: 'LIST_ITEMS_ON_MARKET', listings: inventory.map(owned => ({ itemId: owned.instanceId, askingPrice: 10.49 })), requestId: 'two', now: 10,
    })
    const sold = gameReducer(listed, { type: 'TICK_MARKETPLACE', now: 1000, prng: () => 0 })
    expect(sold.money).toBe(20.78)
    expect(sold.marketplace.transactions.map(t => t.netProceeds)).toEqual([10.39, 10.39])
  })

  it('transfers the exact instance and charges once for replayed requests', () => {
    const initial = { ...defaultGameState, money: 500, inventory: [], marketplace: { ...createDefaultMarketplaceState(), npcListings: [listing()] } }
    const action = { type: 'BUY_MARKET_LISTING' as const, listingId: 'listing', requestId: 'request-1', now: 100 }
    const purchased = gameReducer(initial, action)
    const replayed = gameReducer(purchased, action)
    expect(purchased.money).toBe(320)
    expect(purchased.inventory).toHaveLength(1)
    expect(purchased.inventory[0]).toMatchObject({ instanceId: 'exact-instance', floatValue: .12, paintSeed: 661 })
    expect(purchased.marketplace.pendingAcquisition?.item.instanceId).toBe('exact-instance')
    expect(replayed.money).toBe(320)
    expect(replayed.inventory).toHaveLength(1)
    expect(replayed.marketplace.transactions).toHaveLength(1)
  })

  it('rejects insufficient funds without consuming the listing', () => {
    const initial = { ...defaultGameState, money: 5, inventory: [], marketplace: { ...createDefaultMarketplaceState(), npcListings: [listing()] } }
    const next = gameReducer(initial, { type: 'BUY_MARKET_LISTING', listingId: 'listing', requestId: 'request-2', now: 100 })
    expect(next.money).toBe(5)
    expect(next.inventory).toHaveLength(0)
    expect(next.marketplace.npcListings).toHaveLength(1)
    expect(next.lastError).toMatch(/Need/)
  })

  it('rejects an expired NPC snapshot without charging or transferring it', () => {
    const expiredListing = { ...listing(), expiresAt: 99 }
    const initial = { ...defaultGameState, money: 500, inventory: [], marketplace: createDefaultMarketplaceState() }
    const next = gameReducer(initial, { type: 'BUY_MARKET_LISTING', listingId: expiredListing.id, listing: expiredListing, requestId: 'expired-buy', now: 100 })
    expect(next.money).toBe(500)
    expect(next.inventory).toHaveLength(0)
    expect(next.marketplace.processedRequestIds).not.toContain('expired-buy')
    expect(next.lastError).toMatch(/no longer available/i)
  })

  it('buys a generated listing snapshot once and remembers its virtual ID as removed', () => {
    const now = 1_764_800_000_000
    const skin = SKIN_DEFINITIONS.find((entry) => entry.baseValue < 10)!
    const epoch = Math.floor(now / (7 * 24 * 60 * 60_000))
    const virtual = createVirtualListing({ skin, marketValues: defaultGameState.marketValues, epoch, seed: 0x435332, sourceIndex: 1 })
    const initial = { ...defaultGameState, money: 500, inventory: [], marketplace: { ...createDefaultMarketplaceState(), virtualMarketEpoch: epoch, virtualMarketSeed: 0x435332 } }
    const action = { type: 'BUY_MARKET_LISTING' as const, listingId: virtual.id, listing: virtual, requestId: 'virtual-request', now }
    const purchased = gameReducer(initial, action)
    const replayed = gameReducer(purchased, action)
    expect(purchased.money).toBeCloseTo(500 - virtual.askingPrice)
    expect(purchased.inventory).toHaveLength(1)
    expect(purchased.marketplace.removedVirtualListingIds).toContain(virtual.id)
    expect(replayed.money).toBeCloseTo(500 - virtual.askingPrice)
    expect(replayed.inventory).toHaveLength(1)
  })

  it('escrows, expires, and restores a player listing without duplicating it', () => {
    const owned = item()
    const listed = gameReducer({ ...defaultGameState, inventory: [owned], marketplace: createDefaultMarketplaceState() }, {
      type: 'LIST_ITEM_ON_MARKET', itemId: owned.instanceId, askingPrice: 250, requestId: 'list-1', now: 1,
    })
    expect(listed.inventory).toHaveLength(0)
    expect(listed.marketplace.playerListings).toHaveLength(1)
    const expired = gameReducer(listed, { type: 'TICK_MARKETPLACE', now: 8 * 24 * 60 * 60_000, prng: () => 1 })
    expect(expired.inventory.map((candidate) => candidate.instanceId)).toEqual(['exact-instance'])
    expect(expired.marketplace.playerListings).toHaveLength(0)
  })

  it('lists ten exact instances atomically and ignores duplicate submissions', () => {
    const inventory = Array.from({ length: 10 }, (_, index) => ({ ...item(), instanceId: `instance-${index}` }))
    const initial = { ...defaultGameState, inventory, marketplace: createDefaultMarketplaceState() }
    const action = { type: 'LIST_ITEMS_ON_MARKET' as const, listings: inventory.map((owned, index) => ({ itemId: owned.instanceId, askingPrice: 10 + index })), requestId: 'batch-10', now: 100 }
    const listed = gameReducer(initial, action)
    expect(listed.inventory).toHaveLength(0)
    expect(listed.marketplace.playerListings.map((entry) => entry.item.instanceId)).toEqual(inventory.map((owned) => owned.instanceId))
    expect(listed.money).toBe(initial.money)
    expect(gameReducer(listed, action)).toBe(listed)
    expect(gameReducer(listed, { ...action, requestId: 'another-submit' }).marketplace.playerListings).toHaveLength(10)
  })

  it('rejects stale, duplicate, protected, held, invalid, and over-capacity batches without partial escrow', () => {
    const owned = item()
    const second = { ...item(), instanceId: 'second' }
    const initial = { ...defaultGameState, inventory: [owned, second], marketplace: createDefaultMarketplaceState() }
    const base = { type: 'LIST_ITEMS_ON_MARKET' as const, requestId: 'test', now: 100 }
    const invalidBatches = [
      [{ itemId: owned.instanceId, askingPrice: 1 }, { itemId: 'stale', askingPrice: 2 }],
      [{ itemId: owned.instanceId, askingPrice: 1 }, { itemId: owned.instanceId, askingPrice: 2 }],
      [{ itemId: owned.instanceId, askingPrice: 0 }],
      [{ itemId: owned.instanceId, askingPrice: Number.NaN }],
      [{ itemId: owned.instanceId, askingPrice: 1e15 }],
    ]
    for (const listings of invalidBatches) {
      const result = gameReducer(initial, { ...base, listings })
      expect(result.inventory).toHaveLength(2)
      expect(result.marketplace.playerListings).toHaveLength(0)
    }
    for (const protectedItem of [{ ...owned, isLocked: true }, { ...owned, isFavorited: true }, { ...owned, instantSaleAvailableAt: 101 }]) {
      const result = gameReducer({ ...initial, inventory: [protectedItem, second] }, { ...base, listings: [{ itemId: owned.instanceId, askingPrice: 1 }] })
      expect(result.inventory).toHaveLength(2)
      expect(result.marketplace.playerListings).toHaveLength(0)
    }
    const existing = Array.from({ length: MAX_PLAYER_MARKET_LISTINGS }, (_, index) => ({ id: `existing-${index}`, item: { ...owned, instanceId: `already-${index}` }, askingPrice: 1, fairMarketValue: 1, createdAt: 1, expiresAt: 1000, status: 'active' as const }))
    const full = gameReducer({ ...initial, marketplace: { ...initial.marketplace, playerListings: existing } }, { ...base, listings: [{ itemId: owned.instanceId, askingPrice: 1 }] })
    expect(full.inventory).toHaveLength(2)
    expect(full.lastError).toContain('room for 0 more listings')
    const conflicting = gameReducer({ ...initial, marketplace: { ...initial.marketplace, playerListings: [{ ...existing[0], item: owned }] } }, { ...base, listings: [{ itemId: owned.instanceId, askingPrice: 1 }] })
    expect(conflicting.inventory).toHaveLength(2)
    expect(conflicting.marketplace.playerListings).toHaveLength(1)
    expect(conflicting.lastError).toContain('already listed')
  })
})
