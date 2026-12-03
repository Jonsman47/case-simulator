import type { BuyOrder, MarketplaceState, NpcMarketListing, SkinBase } from '../data/models'
import { createVirtualListing, generateVirtualListingPage, getVirtualSkinSupply, hashVirtualMarketValue } from './virtualMarket'
import { roundCurrency } from '../utils/safeNumbers'

export const MAX_ACTIVE_BUY_ORDERS = 10
export const MAX_BUY_ORDER_QUANTITY = 10
export const MAX_BULK_PURCHASE = 10

export function getOrderReservedCash(order: BuyOrder) {
  return order.status === 'open' ? roundCurrency((order.quantity - order.fills.length) * order.maxPriceEach) : 0
}

export function getReservedBuyOrderCash(marketplace: MarketplaceState) {
  return roundCurrency(marketplace.buyOrders.reduce((sum, order) => sum + getOrderReservedCash(order), 0))
}

export function resolveBuyableListing(marketplace: MarketplaceState, skin: SkinBase, marketValues: Record<string, number>, listingId: string, now: number): NpcMarketListing | undefined {
  if (marketplace.removedVirtualListingIds.includes(listingId)) return undefined
  const override = marketplace.npcListings.find((entry) => entry.id === listingId)
  if (override) return override.item.id === skin.id && override.expiresAt > now ? override : undefined
  const match = /^vm-([0-9a-z]+)-([0-9a-z]+)-([0-9a-z]+)$/.exec(listingId)
  if (!match) return undefined
  const epoch = Number.parseInt(match[1], 36)
  const sourceIndex = Number.parseInt(match[3], 36)
  if (epoch !== marketplace.virtualMarketEpoch || match[2] !== hashVirtualMarketValue(skin.id).toString(36)
    || !Number.isSafeInteger(sourceIndex) || sourceIndex < 0
    || sourceIndex >= getVirtualSkinSupply(skin, marketValues[skin.id], epoch, marketplace.virtualMarketSeed)) return undefined
  const listing = createVirtualListing({ skin, marketValues, epoch, seed: marketplace.virtualMarketSeed, sourceIndex })
  return listing.id === listingId && listing.expiresAt > now ? listing : undefined
}

export function orderMatchesListing(order: BuyOrder, listing: NpcMarketListing) {
  const item = listing.item
  return item.id === order.skinId && listing.askingPrice <= order.maxPriceEach
    && (!order.wear || item.wear === order.wear)
    && (!order.edition || (order.edition === 'stattrak' ? Boolean(item.statTrak) : order.edition === 'souvenir' ? Boolean(item.souvenir) : !item.statTrak && !item.souvenir))
    && (order.patternId === undefined || item.paintSeed === order.patternId)
}

export function findOrderListing(order: BuyOrder, marketplace: MarketplaceState, skin: SkinBase, marketValues: Record<string, number>, now: number) {
  const page = generateVirtualListingPage({ skin, marketValues, epoch: marketplace.virtualMarketEpoch, seed: marketplace.virtualMarketSeed, removedListingIds: marketplace.removedVirtualListingIds, overrides: marketplace.npcListings.filter((entry) => entry.item.id === skin.id), sort: 'lowest-price', pageSize: 24, now })
  return page.listings.filter((entry) => orderMatchesListing(order, entry)).sort((a, b) => a.askingPrice - b.askingPrice || a.id.localeCompare(b.id))[0]
}
