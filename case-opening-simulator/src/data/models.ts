import type { ActiveGameEvent, GameEventLog } from '../events/eventManager'
import type { WorkMiniGameCooldowns } from '../utils/workMinigames'

export enum Rarity {
  Consumer = 'Consumer',
  Industrial = 'Industrial',
  MilSpec = 'MilSpec',
  Restricted = 'Restricted',
  Classified = 'Classified',
  Covert = 'Covert',
  SpecialItem = 'SpecialItem',
  Contraband = 'Contraband',
}

export enum WearCondition {
  FactoryNew = 'FactoryNew',
  MinimalWear = 'MinimalWear',
  FieldTested = 'FieldTested',
  WellWorn = 'WellWorn',
  BattleScarred = 'BattleScarred',
}

export enum CaseStatus {
  Locked = 'Locked',
  Unlocked = 'Unlocked',
  Retired = 'Retired',
}

export enum UpgradeCategory {
  Opening = 'Opening Upgrades',
  Clicker = 'Clicker Upgrades',
  Market = 'Market Upgrades',
  Automation = 'Automation Upgrades',
  Capacity = 'Capacity Upgrades',
  Luck = 'Luck Upgrades',
}

export enum UpgradeId {
  OpeningMotor = 'opening_motor',
  BulkLoader = 'bulk_loader',
  CaseContract = 'case_contract',
  WearTuning = 'wear_tuning',
  ClickIncome = 'click_income',
  MarketSignal = 'market_signal',
  TrendScanner = 'trend_scanner',
  AutomationServos = 'automation_servos',
  ModuleBay = 'module_bay',
  WarehouseRows = 'warehouse_rows',
  RarityLuck = 'rarity_luck',
}

export enum PrestigeBonusId {
  SellValue = 'sell_value',
  CaseDiscount = 'case_discount',
  DropLuck = 'drop_luck',
  AutomationSpeed = 'automation_speed',
  StartingMoney = 'starting_money',
  InventoryCapacity = 'inventory_capacity',
  MarketKnowledge = 'market_knowledge',
}

export enum SkillNodeId {
  SellSpecialist = 'sell_specialist',
  WearWhisperer = 'wear_whisperer',
  BulkAutomation = 'bulk_automation',
  TradeUpEdge = 'trade_up_edge',
  MarketOracle = 'market_oracle',
  GoldenTouch = 'golden_touch',
  OfflineOperator = 'offline_operator',
  EventHunter = 'event_hunter',
  PrestigeScholar = 'prestige_scholar',
}

export enum TrophySlotId {
  BestKnife = 'best_knife',
  BestGloves = 'best_gloves',
  MostExpensiveSkin = 'most_expensive_skin',
  RarestSkin = 'rarest_skin',
  BestFloat = 'best_float',
  BiggestProfitPull = 'biggest_profit_pull',
  FavouriteCollection = 'favourite_collection',
}

export enum DailyRewardKind {
  Money = 'money',
  CaseDiscountBuff = 'case_discount_buff',
  RandomSkin = 'random_skin',
  RareCase = 'rare_case',
}

export enum DailyChallengeType {
  OpenCases = 'open_cases',
  OpenDifferentCases = 'open_different_cases',
  CompleteOpeningSessions = 'complete_opening_sessions',
  DiscoverSkins = 'discover_skins',
  EarnCareerXp = 'earn_career_xp',
  CollectionMilestone = 'collection_milestone',
  SellValue = 'sell_value',
  ObtainRarity = 'obtain_rarity',
  CompleteTradeUps = 'complete_trade_ups',
}

export interface DailyRewardDefinition {
  day: number
  kind: DailyRewardKind
  label: string
  money?: number
  caseDiscountPercent?: number
  durationMs?: number
  skinRarity?: Rarity
  caseId?: string
  openingCredits?: number
}

export interface DailyRewardClaim {
  claimedAt: number
  day: number
  dayKey: string
  label: string
}

export interface DailyCaseDiscountBuff {
  percent: number
  expiresAt: number
}

export interface DailyChallengeReward {
  money?: number
  openingCredits?: number
  caseDiscountPercent?: number
  durationMs?: number
}

export interface DailyChallenge {
  id: string
  type: DailyChallengeType
  title: string
  description: string
  target: number
  progress: number
  reward: DailyChallengeReward
  isClaimed: boolean
  rarity?: Rarity
  generatedAt: number
  progressKeys?: string[]
}

export interface DailyRewardsState {
  streak: number
  lastClaimTime: number
  lastClaimDayKey?: string
  lastChallengeResetDayKey: string
  freeRerollDayKey?: string
  freeRerollsUsed: number
  caseDiscountBuff?: DailyCaseDiscountBuff
  lastReward?: DailyRewardClaim
  challenges: DailyChallenge[]
  openingCredits: number
}

export enum AutoSellRuleType {
  Program = 'program',
  MinValue = 'minValue',
  MaxRarity = 'maxRarity',
  SellDuplicates = 'sellDuplicates',
  MaxWear = 'maxWear',
  SellBelowValuePerRarity = 'sellBelowValuePerRarity',
  SellWearBelow = 'sellWearBelow',
  SellNonFavoritedBelow = 'sellNonFavoritedBelow',
  SellDuplicatesKeepOne = 'sellDuplicatesKeepOne',
  SellNonKnifeUnderValue = 'sellNonKnifeUnderValue',
  KeepFactoryNew = 'keepFactoryNew',
  ExcludedIds = 'excludedIds',
}

export interface SkinBase {
  stickerGrade?: string
  id: string
  weapon: string
  finish: string
  rarity: Rarity
  baseValue: number
  caseIds: string[]
  image: string
  statTrak?: boolean
  souvenir?: boolean
  /** CS paint kit id. Variants such as Doppler phases are separate paint kits. */
  paintIndex?: number
  /** Source-provided paint-kit variant, for example "Ruby" or "Phase 2". */
  phase?: string
  /** Imported CS2 float bounds. Optional only for the tiny built-in fallback catalog. */
  minFloat?: number
  maxFloat?: number
  /** Imported collection names used by current trade-up outcome grouping. */
  collections?: string[]
  /** Imported condition intersections. */
  wearRanges?: Partial<Record<WearCondition, { min: number; max: number }>>
  hasStatTrak?: boolean
  hasSouvenir?: boolean
}

export type PatternFamily =
  | 'standard'
  | 'case_hardened'
  | 'heat_treated'
  | 'fade'
  | 'doppler'
  | 'gamma_doppler'
  | 'marble_fade'
  | 'crimson_web'
  | 'slaughter'
  | 'patterned'

export type PatternTier = 'standard' | 'notable' | 'rare' | 'exceptional' | 'iconic'
export type PatternReferenceConfidence = 'verified' | 'estimated' | 'neutral'

export interface SkinPattern {
  family: PatternFamily
  name: string
  tier: PatternTier
  premiumMultiplier: number
  referenceConfidence: PatternReferenceConfidence
  bluePercentage?: number
  fadePercentage?: number
  phase?: string
  description?: string
}

export interface AppliedSticker {
  stickerId: string
  /** Surface position in the tight artwork bounds. Back uses the same physical axes. */
  x: number
  y: number
  rotation: number
  side: 'front' | 'back'
}

export interface SkinInstance extends SkinBase {
  appliedStickers?: AppliedSticker[]
  instanceId: string
  wear: WearCondition
  floatValue: number
  marketValue: number
  isLocked: boolean
  isFavorited: boolean
  discoveredAt: number
  /** Absent only on legacy items created before save schema v29. Never rerolled. */
  paintSeed?: number
  pattern?: SkinPattern
  /** Condition/edition-adjusted value before the stored pattern premium. */
  baseMarketValue?: number
  patternPremium?: number
  /** Optional risk-control window used by discounted acquisition channels. */
  instantSaleAvailableAt?: number
}

export interface TrophyAssignment {
  slotId: string
  itemId: string
  assignedAt: number
}

export type TrophyAssignments = Record<string, TrophyAssignment | undefined>

export interface CaseDefinition {
  id: string
  name: string
  cost: number
  csFloatPrice?: number
  caseLicenseCost?: number
  status: CaseStatus
  dropTable: {
    skinId: string
    weight: number
  }[]
  image: string
  releaseDate?: number
  unlockRequirement?: {
    casesOpened: number
    prestigeLevel?: number
  }
  retirement?: {
    date: number
  }
  /** Defines the authoritative rarity-selection mechanics for this container. */
  oddsProfile?: 'standard-weapon-case' | 'custom'
}

export interface SellTest {
  field: 'estimate' | 'float' | 'quality' | 'rarity' | 'wear' | 'copies' | 'totalCopies'
  op: '<' | '<=' | '>' | '>=' | '='
  value: string
}
export interface SellBranch {
  action: 'keep' | 'sell'
  join: 'all' | 'any'
  tests: SellTest[]
}
export interface AutoSellRule {
  branches?: SellBranch[]
  fallback?: SellBranch['action']
  id: string
  type: AutoSellRuleType
  enabled: boolean
  valueThreshold?: number
  valueThresholdsByRarity?: Partial<Record<Rarity, number>>
  rarityThreshold?: Rarity
  wearThreshold?: WearCondition
  sellDuplicates?: boolean
  /** Number of highest-valued copies retained by duplicate rules. */
  keepCount?: number
  includeStatTrak?: boolean
  includeSouvenir?: boolean
  protectRarePatterns?: boolean
  protectSpecialItems?: boolean
  excludedIds?: string[]
}

export type MarketplaceConfidence = 'market' | 'listing' | 'simulator-estimate'

export interface MarketplaceNpc {
  id: string
  username: string
  avatarHue: number
  personalitySeed: number
  archetypeId: string
  patience: number
  priceSensitivity: number
  negotiationTolerance: number
  responseDelayMs: number
  preferredWeapons: string[]
}

export interface MarketplaceMessage {
  id: string
  author: 'player' | 'npc'
  amount?: number
  text: string
  createdAt: number
}

export interface MarketplaceNegotiation {
  status: 'open' | 'accepted' | 'declined' | 'walked-away'
  round: number
  patienceRemaining: number
  bestPlayerOffer: number
  currentCounterOffer?: number
  cooldownUntil?: number
  messages: MarketplaceMessage[]
}

export interface NpcMarketListing {
  id: string
  item: SkinInstance
  seller: MarketplaceNpc
  askingPrice: number
  reservationPrice: number
  fairMarketValue: number
  liquidityScore: number
  scarcityScore: number
  createdAt: number
  expiresAt: number
  negotiation?: MarketplaceNegotiation
}

export interface PlayerMarketListing {
  id: string
  item: SkinInstance
  askingPrice: number
  fairMarketValue: number
  createdAt: number
  expiresAt: number
  status: 'active' | 'offer-received'
  incomingOffer?: {
    id: string
    buyer: MarketplaceNpc
    amount: number
    createdAt: number
    expiresAt: number
  }
}

export type MarketplaceTransactionType =
  | 'npc-purchase'
  | 'negotiated-purchase'
  | 'player-sale'
  | 'negotiated-sale'
  | 'instant-sale'
  | 'listing-cancelled'
  | 'npc-offer'

export interface MarketplaceTransaction {
  id: string
  type: MarketplaceTransactionType
  item: SkinInstance
  price: number
  netProceeds?: number
  fairMarketValue: number
  counterparty?: string
  source?: 'auto-sell'
  createdAt: number
}

export interface BuyOrderFill {
  id: string
  listingId: string
  itemInstanceId: string
  transactionId: string
  price: number
  filledAt: number
}

export interface BuyOrder {
  id: string
  skinId: string
  quantity: number
  maxPriceEach: number
  wear?: WearCondition
  edition?: 'normal' | 'stattrak' | 'souvenir'
  patternId?: number
  createdAt: number
  lastMatchedAt: number
  status: 'open' | 'completed' | 'cancelled'
  fills: BuyOrderFill[]
  cancelledAt?: number
  completedAt?: number
}

export interface AcquisitionReveal {
  id: string
  source: 'market-buy' | 'market-negotiation' | 'trade-up'
  item: SkinInstance
  price?: number
  createdAt: number
}

export interface MarketplaceState {
  /**
   * Materialized virtual listings only. Ordinary catalog supply is generated
   * on demand; a listing is stored here once a negotiation changes it.
   */
  npcListings: NpcMarketListing[]
  playerListings: PlayerMarketListing[]
  transactions: MarketplaceTransaction[]
  buyOrders: BuyOrder[]
  processedRequestIds: string[]
  lastSupplyTick: number
  nextSupplyTick: number
  virtualMarketEpoch: number
  virtualMarketNextEpochAt: number
  virtualMarketSeed: number
  removedVirtualListingIds: string[]
  pendingAcquisition?: AcquisitionReveal
}

export interface CollectionEntry {
  skinId: string
  foundWearConditions: WearCondition[]
  bestFloat?: number
  highestValue?: number
  timesFound: number
  firstFoundAt: number
}

export type CollectionRewardType =
  | 'WeaponSellBonus'
  | 'CaseDiscount'
  | 'RarityLuck'
  | 'FullGamePrestigeBonus'

export interface CollectionRewardProgress {
  id: string
  type: CollectionRewardType
  targetId: string
  bonus: number
  unlockedAt: number
  carriesOver?: boolean
}

export type UpgradeLevels = Partial<Record<UpgradeId, number>>
export type PrestigeBonusLevels = Partial<Record<PrestigeBonusId, number>>

export type AchievementCategory =
  | 'Opening'
  | 'Drops'
  | 'Inventory'
  | 'Trade Ups'
  | 'Progression'
  | 'Collection'
  | 'Automation'
  | 'Trophy Room'

export type AchievementDisplayCategory =
  | 'Case Opening'
  | 'Trading'
  | 'Collecting'
  | 'Trade-Ups'
  | 'Business'
  | 'Career & Prestige'

export type AchievementScope = 'lifetime' | 'currentRun'

export interface AchievementReward {
  money?: number
  upgradePoints?: number
  skillPoints?: number
  badge?: string
  careerXp?: number
}

export interface AchievementProgress {
  rewardCash?: number
  id: string
  isClaimed: boolean
  unlockedAt: number
  scope?: AchievementScope
  runId?: string
}

export interface AutoOpenerState {
  caseId?: string
  intervalMs: number
  isEnabled: boolean
  lastOpenTime: number
  level: number
  totalOpened: number
}

export enum AutomationModuleId {
  OpeningDesk = 'openingDesk',
  CaseFarm = 'caseFarm',
  TradingBot = 'tradingBot',
  MarketAnalyst = 'marketAnalyst',
  WarehouseSystem = 'warehouseSystem',
  AuctionHouse = 'auctionHouse',
}

export interface AutomationModuleState {
  id: AutomationModuleId
  isEnabled: boolean
  lastRunTime: number
  level: number
  totalGenerated: number
  totalRuns: number
}

export type AutomationModulesState = Record<AutomationModuleId, AutomationModuleState>

export interface AuctionHouseDeal {
  id: string
  item: SkinInstance
  listPrice: number
  price: number
  discount: number
  createdAt: number
  expiresAt: number
}

export interface AuctionHouseState {
  deals: AuctionHouseDeal[]
  lastRefreshTime: number
  nextRefreshTime: number
}

export interface AutomationState {
  autoOpener: AutoOpenerState
  auctionHouse: AuctionHouseState
  modules: AutomationModulesState
}

export interface PlayerState {
  stickerBook?: import('../stickers/state').StickerBook
  money: number
  inventory: SkinInstance[]
  inventoryValue: number
  inventoryValueHistory: {
    timestamp: number
    value: number
  }[]
  unlockedCases: string[]
  autoSellRules: AutoSellRule[]
  marketplace?: MarketplaceState
  economyLedger?: import('../economy/economyLedger').EconomyLedgerState
  automation: AutomationState
  business?: import('../business/business').BusinessState
  quests?: import('../quests/questSystem').QuestSystemState
  dropJournal?: import('../quests/dropJournal').DropJournalState
  careerUpgrades?: import('../career/careerUpgrades').CareerUpgradeState
  upgrades: UpgradeLevels
  trophyAssignments: TrophyAssignments
  dailyRewards: DailyRewardsState
  collectionBook: CollectionEntry[]
  currentRunCollectionBook?: CollectionEntry[]
  collectionRewards: CollectionRewardProgress[]
  hasUsedFirstCaseHook: boolean
  lastPoopCleaningAt: number
  workMiniGameCooldowns: WorkMiniGameCooldowns
  prestigeLevel: number
  prestigePoints: number
  prestigeBonuses: PrestigeBonusLevels
  prestigeSystem?: import('../prestige/prestigeSystem').PrestigeSystemState
  upgradePoints: number
  skillPoints: number
  learnedSkillNodeIds: SkillNodeId[]
  achievements: AchievementProgress[]
  marketValues: {
    [skinId: string]: number
  }
  marketHistory: {
    [skinId: string]: {
      timestamp: number
      value: number
    }[]
  }
  activeEvents: ActiveGameEvent[]
  upcomingEvents: ActiveGameEvent[]
  eventHistory: GameEventLog[]
  statistics: {
    auctionPurchases: number
    auctionSavings: number
    casesOpened: number
    moneySpent: number
    moneyEarned: number
    itemSaleRevenue: number
    itemsSold: number
    tradeUpsCompleted: number
    drops: number
    rareDrops: number
    patternDrops: number
    exceptionalPatternDrops: number
    workJobsCompleted: number
    bestPrecisionScore: number
    bestMemoryScore: number
    priceQuizBest: number
    priceQuizGames: number
    priceQuizCorrect: number
    musicQuizBest: number
    musicQuizGames: number
    musicQuizCorrect: number
    marketPurchases: number
    marketSales: number
    dropsByRarity: Record<Rarity, number>
  }
  achievementLifetime?: import('./gameState').AchievementLifetimeCounters
    career?: import('../career/careerProgress').CareerState
  lastBackupAt: number
  lastSaved: number
}

export interface Achievement {
  id: string
  name: string
  description: string
  category: AchievementCategory
  condition: (state: PlayerState) => boolean
  displayCategory?: AchievementDisplayCategory
  scope?: AchievementScope
  target?: number
  getProgress?: (state: PlayerState) => number
  getBlockedReason?: (state: PlayerState) => string | undefined
  isRetired?: boolean
  isHidden?: boolean
  reward?: AchievementReward
  unlockedAt?: number
}

const wearValueMultipliers: Record<WearCondition, number> = {
  [WearCondition.FactoryNew]: 1,
  [WearCondition.MinimalWear]: 0.9,
  [WearCondition.FieldTested]: 0.75,
  [WearCondition.WellWorn]: 0.6,
  [WearCondition.BattleScarred]: 0.4,
}

const rarityWeightMultipliers: Record<Rarity, number> = {
  [Rarity.Consumer]: 1,
  [Rarity.Industrial]: 1.4,
  [Rarity.MilSpec]: 2,
  [Rarity.Restricted]: 3.5,
  [Rarity.Classified]: 6,
  [Rarity.SpecialItem]: 8,
  [Rarity.Contraband]: 9,
  [Rarity.Covert]: 10,
}

export function getWearValueMultiplier(wear: WearCondition) {
  return wearValueMultipliers[wear]
}

export function getRarityWeightMultiplier(rarity: Rarity) {
  return rarityWeightMultipliers[rarity]
}
