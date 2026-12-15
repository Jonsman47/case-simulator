import { collectible } from './quality'
import { stickerSearchText } from './stickerArt'
import { getCurrentItemMarketValue } from './inventory'
import { Rarity, WearCondition, type SkinInstance } from '../data/models'
import { getPatternTierRank, isSpecialPattern } from './skinPatterns'

export type SortCriterion =
  | 'valueDesc'
  | 'valueAsc'
  | 'rarityDesc'
  | 'rarityAsc'
  | 'newest'
  | 'oldest'
  | 'wearBest'
  | 'wearWorst'
  | 'nameAsc'
  | 'nameDesc'
  | 'qualityDesc'
  | 'patternDesc'

export interface InventoryFilters {
  search: string
  rarities: Rarity[]
  wearConditions: WearCondition[]
  lockedOnly: boolean
  favoritedOnly: boolean
  duplicatesOnly: boolean
  specialPatternsOnly: boolean
  stickeredOnly?: boolean
  looseOnly?: boolean
}

export interface InventoryViewUiState {
  filters: InventoryFilters
  sortCriterion: SortCriterion
}

export const defaultInventoryFilters: InventoryFilters = {
  search: '',
  rarities: [],
  wearConditions: [],
  lockedOnly: false,
  favoritedOnly: false,
  duplicatesOnly: false,
  specialPatternsOnly: false,
  stickeredOnly: false,
  looseOnly: false,
}

export const defaultInventoryViewUiState: InventoryViewUiState = {
  filters: defaultInventoryFilters,
  sortCriterion: 'newest',
}

export const raritySortOrder: Record<Rarity, number> = {
  [Rarity.Consumer]: 1,
  [Rarity.Industrial]: 2,
  [Rarity.MilSpec]: 3,
  [Rarity.Restricted]: 4,
  [Rarity.Classified]: 5,
  [Rarity.Covert]: 6,
  [Rarity.SpecialItem]: 7,
  [Rarity.Contraband]: 8,
}

export const wearSortOrder: Record<WearCondition, number> = {
  [WearCondition.FactoryNew]: 1,
  [WearCondition.MinimalWear]: 2,
  [WearCondition.FieldTested]: 3,
  [WearCondition.WellWorn]: 4,
  [WearCondition.BattleScarred]: 5,
}

const inventoryNameCollator = new Intl.Collator(undefined, { sensitivity: 'base' })

function compareText(left: string, right: string) {
  return inventoryNameCollator.compare(left, right)
}

function getItemName(item: SkinInstance) {
  return `${item.weapon} ${item.finish}`
}

function getSortComparator(criterion: SortCriterion, marketValues?: Record<string, number>) {
  // A craft can move a skin well above its original drop value. Compute its
  // current estimate (or quality) only once per item per sort.
  const cached = new Map<SkinInstance, number>()
  function rank(item: SkinInstance) {
    const previous = cached.get(item)
    if (previous !== undefined) return previous
    const value = criterion === 'qualityDesc' ? collectible(item).score :
      marketValues ? getCurrentItemMarketValue(item, marketValues) : item.marketValue
    cached.set(item, value)
    return value
  }
  return (left: SkinInstance, right: SkinInstance) => {
    switch (criterion) {
      case 'qualityDesc':
      case 'valueDesc':
        return rank(right) - rank(left)
      case 'valueAsc':
        return rank(left) - rank(right)
      case 'rarityDesc':
        return raritySortOrder[right.rarity] - raritySortOrder[left.rarity]
      case 'rarityAsc':
        return raritySortOrder[left.rarity] - raritySortOrder[right.rarity]
      case 'newest':
        return right.discoveredAt - left.discoveredAt
      case 'oldest':
        return left.discoveredAt - right.discoveredAt
      case 'wearBest': {
        const wearComparison = wearSortOrder[left.wear] - wearSortOrder[right.wear]

        return wearComparison || left.floatValue - right.floatValue
      }
      case 'wearWorst': {
        const wearComparison = wearSortOrder[right.wear] - wearSortOrder[left.wear]

        return wearComparison || right.floatValue - left.floatValue
      }
      case 'nameAsc':
        return compareText(getItemName(left), getItemName(right))
      case 'nameDesc':
        return compareText(getItemName(right), getItemName(left))
      case 'patternDesc':
        return (
          getPatternTierRank(right.pattern) - getPatternTierRank(left.pattern) ||
          (right.pattern?.premiumMultiplier ?? 1) - (left.pattern?.premiumMultiplier ?? 1) ||
          rank(right) - rank(left)
        )
      default:
        return 0
    }
  }
}

export function getSkinCounts(inventory: SkinInstance[]) {
  const counts = new Map<string, number>()
  for (const item of inventory) counts.set(item.id, (counts.get(item.id) ?? 0) + 1)
  return counts
}

export function getDuplicateSkinIds(inventory: SkinInstance[]) {
  return new Set(
    [...getSkinCounts(inventory)]
      .filter(([, count]) => count > 1)
      .map(([skinId]) => skinId),
  )
}

export function sortInventory(items: SkinInstance[], criterion: SortCriterion, marketValues?: Record<string, number>): SkinInstance[] {
  if (items.length <= 1) {
    return [...items]
  }

  const compare = getSortComparator(criterion, marketValues)

  return items
    .map((item, index) => ({ item, index }))
    .sort((left, right) => compare(left.item, right.item) || left.index - right.index)
    .map(({ item }) => item)
}

export function filterInventory(inventory: SkinInstance[], filters: InventoryFilters) {
  const rarityFilter = filters.rarities.length > 0 ? new Set(filters.rarities) : undefined
  const wearFilter = filters.wearConditions.length > 0 ? new Set(filters.wearConditions) : undefined
  const duplicateSkinIds = filters.duplicatesOnly ? getDuplicateSkinIds(inventory) : undefined
  const search = filters.search.trim().toLowerCase()
  const hasSearch = search.length > 0

  return inventory.filter((item) => {
    if (hasSearch) {
      const weapon = item.weapon.toLowerCase()
      const finish = item.finish.toLowerCase()
      const patternName = item.pattern?.name.toLowerCase() ?? ''
      const seed = item.paintSeed?.toString() ?? ''

      if (
        !weapon.includes(search) &&
        !finish.includes(search) &&
        !`${weapon} ${finish}`.includes(search) &&
        !patternName.includes(search) &&
        !seed.includes(search) &&
        !stickerSearchText(item).includes(search)
      ) {
        return false
      }
    }

    if (rarityFilter && !rarityFilter.has(item.rarity)) {
      return false
    }

    if (filters.looseOnly && !item.stickerGrade) return false
    if (wearFilter && (item.stickerGrade || !wearFilter.has(item.wear))) {
      return false
    }

    if (filters.lockedOnly && !item.isLocked) {
      return false
    }

    if (filters.favoritedOnly && !item.isFavorited) {
      return false
    }

    if (duplicateSkinIds && !duplicateSkinIds.has(item.id)) {
      return false
    }

    if (filters.specialPatternsOnly && !isSpecialPattern(item)) {
      return false
    }

    if (filters.stickeredOnly && !item.appliedStickers?.length) {
      return false
    }

    return true
  })
}

export function filterAndSortInventory(
  inventory: SkinInstance[],
  filters: InventoryFilters,
  sortCriterion: SortCriterion,
  marketValues?: Record<string, number>,
) {
  return sortInventory(filterInventory(inventory, filters), sortCriterion, marketValues)
}
