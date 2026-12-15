import { getEmployeeHireCost } from '../business/business'
import { getCareerSnapshot, getWorkPayMultiplier } from '../career/careerProgress'
import { careerUpgradesById, getCareerMultiOpenBatch, getCareerUpgradeStatus } from '../career/careerUpgrades'
import type { FeatureId, GameState } from '../data/gameState'
import { getPrestigeEligibilityV2 } from '../prestige/prestigeSystem'
import { canCraft } from '../stickers/economy'
import { formatCurrency } from '../utils/format'
import { getInventoryFreeSlots } from '../utils/inventoryCapacity'
import { getFeatureProgress } from './featureUnlocks'

type Opportunity = { title: string; detail: string; action: string; path: string }

export function getOpportunities(state: GameState, openingCash: number): Opportunity[] {
  const features = getFeatureProgress(state)
  const unlocked = (id: FeatureId) => features.some(f => f.id === id && f.unlocked)
  const ideas: Opportunity[] = []
  const free = getInventoryFreeSlots(state)
  const contract = features.find(f => f.id === 'trade-ups')!
  const level = getCareerSnapshot(state.career).level
  const offer = state.marketplace.playerListings.find(l => l.incomingOffer)
  const sticker = state.inventory.find(i => i.stickerGrade && !i.isLocked && !i.isFavorited)
  const skin = state.inventory.find(i => !i.isLocked && canCraft(i) && (i.appliedStickers?.length ?? 0) < 5)
  const staff = Object.values(state.business.employees).some(e => e.isHired)
  const recommendUpgrade = (id: string, detail: string) => {
    const definition = careerUpgradesById.get(id)!
    const status = getCareerUpgradeStatus(definition, { ...state, upgrades: state.careerUpgrades })
    if (status.levelMet && status.activityMet && status.prerequisitesMet && status.canAfford && !status.isMaxLevel &&
        state.money - status.cashCost >= openingCash) {
      ideas.push({ title: definition.name + ' · ' + formatCurrency(status.cashCost), detail, action: 'See upgrade', path: '/career?upgrade=' + id })
    }
  }

  if (offer?.incomingOffer) ideas.push({
    title: 'Someone wants your ' + offer.item.finish, detail: 'Compare their offer to your asking price before you decide.',
    action: 'Review offer', path: '/cswear?tab=sell&offer=' + encodeURIComponent(offer.incomingOffer.id),
  })
  if (free < getCareerMultiOpenBatch(state.careerUpgrades)) {
    ideas.push({ title: free + ' free inventory slots', detail: 'Lock favorites, then sell duplicates or use spare skins in a contract.', action: 'Make room', path: '/inventory' })
    recommendUpgrade('collecting.storage-cases', 'Keep your collection intact with 50 more spaces for skins and stickers.')
  }
  if (state.money < openingCash || (state.money === 0 && state.dailyRewards.openingCredits === 0)) ideas.push({
    title: 'Build up your wallet', detail: 'Jobs are free to play. Your level gives you ' + getWorkPayMultiplier(state.career).toFixed(2) + '× base pay, so you can keep your favorite items.',
    action: 'Go to Work', path: '/work',
  })
  if (unlocked('prestige') && getPrestigeEligibilityV2(state).canPrestige) ideas.push({
    title: 'A fresh run is available', detail: 'Preview permanent bonuses and choose what to keep before committing to a reset.', action: 'Preview Prestige', path: '/prestige',
  })
  if (sticker && skin && !state.inventory.some(i => i.appliedStickers?.length)) ideas.push({
    title: 'Try ' + sticker.finish + ' on ' + skin.finish, detail: 'Rotate it or change skins for free. Only confirming uses up a sticker.',
    action: 'Preview a design', path: '/inventory?item=' + encodeURIComponent(sticker.instanceId),
  })
  if (contract.current === contract.target && state.statistics.tradeUpsCompleted === 0) ideas.push({
    title: 'You have a matching set', detail: 'See what ' + contract.target + ' spare skins could become. Compare the possible results with selling them separately.',
    path: '/trade-ups', action: 'Preview a contract',
  })
  if (unlocked('business') && !staff && level >= 15 && state.money >= getEmployeeHireCost('caseOperator') + openingCash) ideas.push({
    title: 'Open cases while you trade', detail: 'A Case Operator costs ' + formatCurrency(getEmployeeHireCost('caseOperator')) + ' to hire. Set aside wages and a separate opening budget.',
    path: '/business', action: 'Explore shifts',
  })
  if (unlocked('cswear') && !state.statistics.marketPurchases && !state.statistics.marketSales && !state.marketplace.playerListings.length) ideas.push({
    title: 'Try negotiating a price', detail: 'Compare seller prices for ' + (sticker?.finish ?? skin?.finish ?? 'a sticker') + '. You can make an offer and leave without buying.',
    path: sticker || skin ? '/cswear?skin=' + encodeURIComponent((sticker ?? skin)!.id) : '/cswear', action: 'Compare offers',
  })
  if (staff) recommendUpgrade('business.scheduler', 'Shorten the wait between employee actions during a shift.')
  if (state.statistics.marketSales) recommendUpgrade('trading.fee-desk', 'Pay a smaller fee every time you sell a listing on CSWEAR.')
  const batch = getCareerMultiOpenBatch(state.careerUpgrades)
  if (state.statistics.casesOpened >= batch) recommendUpgrade('case-opening.batch-controls', 'Open up to ' + (batch + 5) + ' cases or capsules at once. Each still costs the same.')
  if (skin && !sticker && !state.stickerBook.opened) ideas.push({
    title: 'Give ' + skin.finish + ' a personal touch', detail: 'A capsule gives you one random sticker. Keep it, trade it or try it on a skin.',
    action: 'Browse capsules', path: '/stickers',
  })
  if (!state.statistics.casesOpened) ideas.push({
    title: 'Start your collection', detail: 'Two starter cases are already licensed. Check the possible drops and the cost of opening one.', path: '/cases', action: 'See starter cases',
  })
  if (unlocked('market')) ideas.push({
    title: 'What is your collection worth?', detail: 'Look up today’s prices before choosing what to keep, trade or sell.', path: '/market', action: 'Compare values',
  })
  ideas.push({ title: 'Pick a playstyle', detail: 'Opening, collecting and trading earn experience. Mix upgrades across paths at any time.', path: '/career', action: 'Explore upgrades' })
  return ideas.slice(0, 2)
}
