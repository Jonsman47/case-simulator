import { getCareerSnapshot } from '../career/careerProgress'
import type { FeatureId, GameState } from '../data/gameState'
import { getPrestigeEligibilityV2 } from '../prestige/prestigeSystem'
import { analyzeTradeUp, getTradeUpInputCount, isTradeUpEligibleItem } from '../utils/tradeUp'

export interface FeatureProgress {
  id: FeatureId
  name: string
  description: string
  current: number
  target: number
  unlocked: boolean
  path: string
}

export const featureOrder: FeatureId[] = ['collection-book', 'quests', 'market', 'cswear', 'trade-ups', 'business', 'prestige']
const progressCache = new WeakMap<GameState, FeatureProgress[]>()

function getContractProgress(state: GameState) {
  const groups = new Map<string, typeof state.inventory>()
  for (const item of state.inventory.filter(isTradeUpEligibleItem)) {
    const key = `${item.rarity}:${item.statTrak ? 'st' : 'standard'}`
    const group = groups.get(key)
    if (group) group.push(item)
    else groups.set(key, [item])
  }
  let best = { current: 0, target: 10 }
  for (const group of groups.values()) {
    const target = getTradeUpInputCount(group[0].rarity)
    let current = Math.min(group.length, target)
    if (current === target) {
      if (analyzeTradeUp({ inputItems: group.slice(0, target), marketValues: state.marketValues }).canTradeUp) return { current, target }
      current--
    }
    if (current / target > best.current / best.target) best = { current, target }
  }
  return best
}

export function getTradeUpEligibleProgress(state: GameState) {
  return getContractProgress(state).current
}

export function getFeatureProgress(state: GameState): FeatureProgress[] {
  const cached = progressCache.get(state)
  if (cached) return cached
  const level = getCareerSnapshot(state.career).level
  const permanent = new Set(state.ui.featureUnlocks?.unlockedIds ?? [])
  const opened = state.statistics.casesOpened > 0
  const acquired = state.collectionBook.length > 0 || state.inventory.some(item => !item.stickerGrade)
  const sales = state.statistics.itemsSold + state.statistics.marketSales
  const contract = getContractProgress(state)
  const usedMarket = state.statistics.marketPurchases + state.statistics.marketSales > 0 || state.marketplace.transactions.length > 0
  const usedBusiness = Object.values(state.business.employees).some((employee) => employee.isHired)
  const prestige = getPrestigeEligibilityV2(state)
  const rows: Omit<FeatureProgress, 'unlocked'>[] = [
    { id: 'collection-book', name: 'Collection Book', description: 'Find a skin to start a permanent record. Selling it keeps the discovery.', current: acquired ? 1 : 0, target: 1, path: '/collection-book' },
    { id: 'quests', name: 'Quests', description: 'Open one case or capsule for optional goals that reward your usual play.', current: opened ? 1 : 0, target: 1, path: '/quests' },
    { id: 'market', name: 'Market Price Checker', description: 'Sell once or collect three items to compare prices before trading.', current: sales > 0 || state.inventory.length >= 3 || level >= 3 ? 1 : 0, target: 1, path: '/market' },
    { id: 'cswear', name: 'CSWEAR', description: 'Reach level 3 to make offers and list items for a lower selling fee.', current: Math.min(3, level), target: 3, path: '/cswear' },
    { id: 'trade-ups', name: 'Trade-Ups', description: 'Collect ten skins of matching rarity and edition, or five eligible Covert skins, to preview an exchange.', ...contract, path: '/trade-ups' },
    { id: 'business', name: 'Business', description: 'At level 15 you can hire help to open cases or sell duplicates while you play.', current: Math.min(15, level), target: 15, path: '/business' },
    { id: 'prestige', name: 'Prestige', description: 'At level 20, preview which playstyles can earn permanent bonuses in a fresh run.', current: Math.min(20, level), target: 20, path: '/prestige' },
  ]
  const progress = rows.map((row) => ({ ...row, unlocked: permanent.has(row.id) || row.current >= row.target || (row.id === 'cswear' && usedMarket) || (row.id === 'trade-ups' && state.statistics.tradeUpsCompleted > 0) || (row.id === 'business' && usedBusiness) || (row.id === 'prestige' && (prestige.canPrestige || state.prestigeLevel > 0)) }))
  progressCache.set(state, progress)
  return progress
}

export function isFeatureUnlocked(state: GameState, id: FeatureId) {
  return getFeatureProgress(state).find((feature) => feature.id === id)?.unlocked ?? false
}
