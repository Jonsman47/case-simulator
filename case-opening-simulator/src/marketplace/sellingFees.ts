import { CSWEAR_BASE_FEE, getCareerSellerFeeDiscount, type CareerUpgradeState } from '../career/careerUpgrades'
import { roundCurrency } from '../utils/safeNumbers'

export const INSTANT_SALE_RATE = 0.85

export function getSellerFeeRate(upgrades: CareerUpgradeState) {
  return Number((CSWEAR_BASE_FEE - getCareerSellerFeeDiscount(upgrades)).toFixed(3))
}

// Settle each individual sale to the nearest cent, including halfway cases.
// This makes previews independent of how many listings fill in the same tick.
function saleProceeds(price: number, perThousand: number) {
  const cents = Math.round(roundCurrency(price) * 100)
  return Math.round(cents * perThousand / 1000) / 100
}

export function getSellerProceeds(price: number, upgrades: CareerUpgradeState) {
  return saleProceeds(price, 1000 - Math.round(getSellerFeeRate(upgrades) * 1000))
}

export function getInstantProceeds(estimatedValue: number) {
  return saleProceeds(estimatedValue, INSTANT_SALE_RATE * 1000)
}
