import { emptyStickerBook, type StickerAction, type StickerBook } from '../stickers/state'
import type { Prng } from './dropLogic'
import {
  AutomationModuleId,
  PrestigeBonusId,
  Rarity,
  SkillNodeId,
  UpgradeId,
  type AchievementProgress,
  type AutomationState,
  type AutoSellRule,
  type CollectionEntry,
  type CollectionRewardProgress,
  type DailyChallenge,
  type DailyRewardClaim,
  type DailyRewardsState,
  type MarketplaceState,
  type NpcMarketListing,
  type WearCondition,
  type PrestigeBonusLevels,
  type SkinInstance,
  type TrophyAssignments,
  type UpgradeLevels,
} from './models'
import {
  createInitialMarketHistory,
  createInitialMarketValues,
  createInitialMarketTrends,
  type ActiveMarketEvent,
  type MarketEventLog,
  type MarketPriceHistory,
  type MarketTrendArrow,
  type MarketTickResult,
} from '../market/marketSimulation'
import type {
  ActiveGameEvent,
  GameEventLog,
  GameEventType,
} from '../events/eventManager'
import {
  defaultInventoryViewUiState,
  type InventoryViewUiState,
} from '../utils/inventoryFilters'
import type { InventoryValuePoint } from '../utils/inventory'
import { defaultAutomationState } from '../utils/automation'
import { createDefaultUpgradeLevels } from './upgrades'
import { createDefaultPrestigeBonusLevels } from './prestige'
import { createDefaultLearnedSkillNodeIds } from './skills'
import { createDefaultTrophyAssignments } from '../utils/trophyRoom'
import { createDefaultDailyRewardsState } from '../rewards/dailyRewards'
import type { WorkMiniGameCooldowns, WorkMiniGameId } from '../utils/workMinigames'
import { createDefaultMarketplaceState } from '../marketplace/marketplace'
import { createEconomyLedger, type EconomyLedgerState } from '../economy/economyLedger'
import { createCareerState, type CareerState } from '../career/careerProgress'
import {
  createDefaultCareerUpgradeState,
  type CareerUpgradeState,
} from '../career/careerUpgrades'
import {
  createDefaultBusinessState,
  type BusinessState,
  type EmployeeRoleId,
  type ScoutWatchlist,
} from '../business/business'
import {
  createDefaultPrestigeSystem,
  type PrestigePerkId,
  type PrestigeSystemState,
} from '../prestige/prestigeSystem'
import { createDefaultQuestSystem, type QuestSystemState } from '../quests/questSystem'
import { createDefaultDropJournal, type DropJournalState } from '../quests/dropJournal'

export type RarityKey =
  | 'consumer'
  | 'industrial'
  | 'milSpec'
  | 'restricted'
  | 'classified'
  | 'covert'
  | 'special'
  | 'contraband'

export type ThemeMode = 'dark' | 'light'
export type AnimationSpeed = 'normal' | 'fast' | 'skip'
export type LanguageCode = 'en' | 'cs' | 'de' | 'es' | 'fr'
export type RarityColorScheme = Record<Rarity, string>

export const defaultRarityColors: RarityColorScheme = {
  [Rarity.Consumer]: '#9ca3af',
  [Rarity.Industrial]: '#5e98d9',
  [Rarity.MilSpec]: '#4b69ff',
  [Rarity.Restricted]: '#8847ff',
  [Rarity.Classified]: '#d32ce6',
  [Rarity.Covert]: '#eb4b4b',
  [Rarity.SpecialItem]: '#ffd700',
  [Rarity.Contraband]: '#e4ae39',
}

export interface GameSettings {
  animationSpeed: AnimationSpeed
  animationsEnabled: boolean
  autosaveEnabled: boolean
  autoSellNotificationsEnabled: boolean
  autoSellEnabled: boolean
  backupPromptEnabled: boolean
  debugMode: boolean
  highContrastMode: boolean
  language: LanguageCode
  largeText: boolean
  marketSimulationEnabled: boolean
  marketEventBannersEnabled: boolean
  musicEnabled: boolean
  rarityColors: RarityColorScheme
  recentDropFeedAnimationsEnabled: boolean
  simplifiedAnimations: boolean
  soundEnabled: boolean
  soundVolume: number
  theme: ThemeMode
}

export type InventoryItem = SkinInstance

export type DropRarityCounts = Record<Rarity, number>

export interface GameStatistics {
  auctionPurchases: number
  auctionSavings: number
  casesOpened: number
  moneySpent: number
  moneyEarned: number
  itemSaleRevenue: number
  itemsSold: number
  marketPurchases: number
  marketSales: number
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
  dropsByRarity: DropRarityCounts
}

export interface AchievementLifetimeCounters {
  casesOpened: number
  moneySpent: number
  tradeUpsCompleted: number
  auctionPurchases: number
  dropsByRarity: DropRarityCounts
}

export type OnboardingStepId =
  | 'welcome'
  | 'cash'
  | 'cases_nav'
  | 'select_starter_case'
  | 'open_case'
  | 'await_opening_result'
  | 'understand_drop'
  | 'inventory_nav'
  | 'inspect_item'
  | 'collection'
  | 'quests'
  | 'work'
  | 'selling_vs_cswear'
  | 'career'
  | 'finish_home'
export type OnboardingTipId =
  | 'cswear'
  | 'trade_up'
  | 'career'
  | 'business'
  | 'business_setup'
  | 'market_scout'
  | 'quests'
  | 'prestige'
  | 'drop_journal'

export interface NotificationUiState {
  acknowledgedPrestigeKey?: string
  acknowledgedUpgradeIds: string[]
  readDropJournalEntryIds: string[]
  dismissedNotificationIds: string[]
}

export interface TradeUpHistoryEntry {
  id: string
  createdAt: number
  inputItemIds: string[]
  inputValue: number
  outputItem: SkinInstance
  outputValue: number
  profit: number
}

export interface OnboardingUiState {
  guided?: boolean
  keptItemId?: string
  version: number
  activeStepId?: OnboardingStepId
  caseOpenBaseline?: number
  openedItemId?: string
  lastValidStepId?: OnboardingStepId
  completedStepIds: OnboardingStepId[]
  dismissedTipIds: OnboardingTipId[]
  isDismissed: boolean
  isPaused: boolean
  isReviewing: boolean
}

export const defaultOnboardingUiState: OnboardingUiState = {
  version: 2,
  activeStepId: 'welcome',
  caseOpenBaseline: 0,
  completedStepIds: [],
  dismissedTipIds: [],
  isDismissed: false,
  isPaused: false,
  isReviewing: false,
}

export type FeatureId = 'collection-book' | 'quests' | 'market' | 'cswear' | 'trade-ups' | 'business' | 'prestige'

export interface FeatureUnlockUiState {
  unlockedIds: FeatureId[]
  acknowledgedIds: FeatureId[]
  presentedIds?: FeatureId[]
  introducedIds: FeatureId[]
  selectedCaseId?: string
}

export const defaultNotificationUiState: NotificationUiState = {
  acknowledgedUpgradeIds: [],
  readDropJournalEntryIds: [],
  dismissedNotificationIds: [],
}

export interface GameUiState {
  inventory: InventoryViewUiState
  notifications: NotificationUiState
  onboarding: OnboardingUiState
  featureUnlocks: FeatureUnlockUiState
  tradeUpHistory: TradeUpHistoryEntry[]
}

export type GameUiEvent =
  | {
      id: string
      type: 'case_opening_started'
      caseId: string
      quantity: number
      cashCost?: number
      fullCost?: number
      openingFundsUsed?: number
      createdAt: number
    }
  | {
      id: string
      type: 'drop_revealed'
      caseId: string
      item: SkinInstance
      createdAt: number
    }
  | {
      id: string
      type: 'case_opening_failed'
      caseId: string
      message: string
      createdAt: number
    }
  | {
      id: string
      type: 'item_sold'
      item: SkinInstance
      salePrice: number
      createdAt: number
    }
  | {
      id: string
      type: 'items_sold'
      items: SkinInstance[]
      itemCount: number
      salePrice: number
      skippedLockedCount: number
      createdAt: number
    }
  | {
      id: string
      type: 'item_sale_failed'
      itemId: string
      message: string
      createdAt: number
    }
  | {
      id: string
      type: 'item_lock_toggled'
      item: SkinInstance
      isLocked: boolean
      createdAt: number
    }
  | {
      id: string
      type: 'item_favorite_toggled'
      item: SkinInstance
      isFavorited: boolean
      createdAt: number
    }
  | {
      id: string
      type: 'items_auto_sold'
      items: SkinInstance[]
      itemCount: number
      salePrice: number
      createdAt: number
    }
  | {
      id: string
      type: 'trade_up_completed'
      inputItems: SkinInstance[]
      item: SkinInstance
      createdAt: number
    }
  | {
      id: string
      type: 'trade_up_failed'
      message: string
      createdAt: number
    }
  | {
      id: string
      type: 'achievement_unlocked'
      achievementId: string
      name: string
      reward?: {
        money?: number
        upgradePoints?: number
        skillPoints?: number
        badge?: string
      }
      createdAt: number
    }
  | {
      id: string
      type: 'achievement_reward_claimed'
      count: number
      cash: number
      createdAt: number
    }
  | {
      id: string
      type: 'collection_reward_unlocked'
      reward: CollectionRewardProgress
      title: string
      effectLabel: string
      createdAt: number
    }
  | {
      id: string
      type: 'game_event_started'
      eventId: string
      name: string
      description: string
      createdAt: number
    }
  | {
      id: string
      type: 'game_event_ended'
      eventId: string
      name: string
      createdAt: number
    }
  | {
      id: string
      type: 'daily_reward_claimed'
      reward: DailyRewardClaim
      createdAt: number
    }
  | {
      id: string
      type: 'daily_challenge_claimed'
      challenge: DailyChallenge
      createdAt: number
    }
  | {
      id: string
      type: 'daily_challenge_rerolled'
      challenge: DailyChallenge
      createdAt: number
    }
  | {
      id: string
      type: 'minigame_completed'
      name: string
      reward: number
      createdAt: number
    }
  | {
      id: string
      type: 'prestige_completed'
      awardedPoints: number
      prestigeLevel: number
      createdAt: number
    }
  | {
      id: string
      type: 'quest_stage_ready'
      questId: string
      message: string
      createdAt: number
    }
  | {
      id: string
      type: 'quest_reward_claimed'
      questId: string
      message: string
      rewardSummary?: string
      createdAt: number
    }
  | {
      id: string
      type: 'buy_order_updated'
      orderId: string
      skinName: string
      count: number
      total: number
      requested: number
      completed: boolean
      itemInstanceId: string
      createdAt: number
    }
  | {
      id: string
      type: 'npc_item_delivered'
      questId: string
      message: string
      createdAt: number
    }

export interface GameState {
  storageBlocked?: boolean
  workSettlement?: { id: string, paid: number }
  openingReceipt?: { id: string, balance: number, bonus: number, cash: number, funds: number, instanceId?: string }
  receipt?: { at: number, label: string, base: number, extras: number, credits: number, xp: number, balance: number }
  stickerBook: StickerBook
  money: number
  inventory: InventoryItem[]
  inventoryValue: number
  inventoryValueHistory: InventoryValuePoint[]
  casesUnlocked: string[]
  favoriteCaseIds: string[]
  specialEventCaseIds: string[]
  autoSellRules: AutoSellRule[]
  marketplace: MarketplaceState
  automation: AutomationState
  upgrades: UpgradeLevels
  trophyAssignments: TrophyAssignments
  dailyRewards: DailyRewardsState
  collectionBook: CollectionEntry[]
  currentRunCollectionBook: CollectionEntry[]
  collectionRewards: CollectionRewardProgress[]
  recentDrops: SkinInstance[]
  lastOpenedItems: SkinInstance[]
  hasUsedFirstCaseHook: boolean
  lastPoopCleaningAt: number
  workMiniGameCooldowns: WorkMiniGameCooldowns
  uiEvents: GameUiEvent[]
  lastError?: string
  prestigeLevel: number
  prestigePoints: number
  prestigeBonuses: PrestigeBonusLevels
  prestigeSystem: PrestigeSystemState
  upgradePoints: number
  skillPoints: number
  learnedSkillNodeIds: SkillNodeId[]
  achievements: AchievementProgress[]
  marketValues: Record<string, number>
  marketHistory: MarketPriceHistory
  marketTrends: Record<string, MarketTrendArrow>
  activeEvents: ActiveGameEvent[]
  upcomingEvents: ActiveGameEvent[]
  eventHistory: GameEventLog[]
  activeMarketEvents: ActiveMarketEvent[]
  upcomingMarketEvents: ActiveMarketEvent[]
  marketEventHistory: MarketEventLog[]
  lastMarketTick: number
  lastEventTick: number
  statistics: GameStatistics
  achievementLifetime: AchievementLifetimeCounters
  economyLedger: EconomyLedgerState
  career: CareerState
  careerUpgrades: CareerUpgradeState
  business: BusinessState
  quests: QuestSystemState
  dropJournal: DropJournalState
  settings: GameSettings
  ui: GameUiState
  lastBackupAt: number
  lastSaved: number
}

export type GameAction =
  | StickerAction
  | { type: 'SET_PAGE'; ids: string[] }
  | { type: 'PAGE_OPTIONS'; stopOnTarget?: boolean; protectFirst?: boolean }
  | { type: 'NAME_MEMORY'; id: string; name: string }
  | { type: 'RECORD_SCORE'; game: string; score: number }
  | { type: 'ADD_MONEY'; amount: number }
  | { type: 'COMPLETE_POOP_CLEANING'; now?: number }
  | { type: 'COMPLETE_POOP_CLEANUP_MINIGAME'; reward?: number; now?: number }
  | { type: 'COMPLETE_WORK_MINIGAME'; gameId: WorkMiniGameId; now?: number; performance?: number; distance?: number }
  | { type: 'SPEND_MONEY'; amount: number }
  | { type: 'ADD_ITEM'; item: InventoryItem }
  | { type: 'REMOVE_ITEM'; itemId: string }
  | { type: 'TOGGLE_ITEM_LOCK'; itemId: string }
  | { type: 'TOGGLE_ITEM_FAVORITE'; itemId: string }
  | { type: 'SELL_ITEM'; itemId: string }
  | { type: 'SELL_ITEMS'; itemIds: string[]; expectedTotal?: number }
  | { type: 'TRADE_UP'; itemIds: string[] }
  | { type: 'BUY_MARKET_LISTING'; listingId: string; requestId: string; listing?: NpcMarketListing; negotiatedPrice?: number; now?: number }
  | { type: 'BUY_MARKET_LISTINGS'; listings: { skinId: string; listingId: string; instanceId: string; expectedPrice: number }[]; requestId: string; now?: number }
  | { type: 'PLACE_BUY_ORDER'; orderId: string; skinId: string; quantity: number; maxPriceEach: number; wear?: WearCondition; edition?: 'normal' | 'stattrak' | 'souvenir'; patternId?: number; now?: number }
  | { type: 'CANCEL_BUY_ORDER'; orderId: string; now?: number }
  | { type: 'FILL_BUY_ORDER'; orderId: string; listingId: string; requestId: string; now?: number }
  | { type: 'NEGOTIATE_MARKET_LISTING'; listingId: string; listing?: NpcMarketListing; offer: number; now?: number }
  | { type: 'LIST_ITEM_ON_MARKET'; itemId: string; askingPrice: number; requestId: string; now?: number }
  | { type: 'LIST_ITEMS_ON_MARKET'; listings: { itemId: string; askingPrice: number }[]; requestId: string; now?: number }
  | { type: 'CANCEL_PLAYER_MARKET_LISTING'; listingId: string; requestId: string; now?: number }
  | { type: 'ACCEPT_PLAYER_MARKET_OFFER'; listingId: string; requestId: string; now?: number }
  | { type: 'DECLINE_PLAYER_MARKET_OFFER'; listingId: string; now?: number }
  | { type: 'CLAIM_ACQUISITION'; acquisitionId: string }
  | { type: 'TICK_MARKETPLACE'; now?: number; prng?: Prng }
  | { type: 'PURCHASE_AUTO_OPENER'; caseId?: string; now?: number }
  | { type: 'SET_AUTO_OPENER_CASE'; caseId: string }
  | { type: 'TOGGLE_AUTO_OPENER'; isEnabled?: boolean; now?: number }
  | { type: 'PURCHASE_AUTOMATION_MODULE'; moduleId: AutomationModuleId; now?: number }
  | { type: 'TOGGLE_AUTOMATION_MODULE'; moduleId: AutomationModuleId; isEnabled?: boolean; now?: number }
  | { type: 'PURCHASE_UPGRADE'; upgradeId: UpgradeId; now?: number }
  | { type: 'PURCHASE_CAREER_UPGRADE'; upgradeId: string; now?: number }
  | { type: 'PRESTIGE'; requestId?: string; sourceRunId?: string; vaultItemIds?: string[]; backupProof?: string; now?: number }
  | { type: 'PURCHASE_PRESTIGE_BONUS'; bonusId: PrestigeBonusId; now?: number }
  | { type: 'PURCHASE_PRESTIGE_PERK'; perkId: PrestigePerkId; now?: number }
  | { type: 'LEARN_SKILL_NODE'; nodeId: SkillNodeId; now?: number }
  | { type: 'ASSIGN_TROPHY_ITEM'; slotId: string; itemId: string; now?: number }
  | { type: 'REMOVE_TROPHY_ITEM'; slotId: string }
  | { type: 'CLAIM_DAILY_REWARD'; now?: number }
  | { type: 'CLAIM_DAILY_CHALLENGE'; challengeId: string; now?: number }
  | { type: 'REROLL_DAILY_CHALLENGE'; challengeId: string; now?: number }
  | { type: 'REFRESH_DAILY_REWARDS'; now?: number }
  | { type: 'TICK_AUTOMATION'; now?: number; prng?: Prng }
  | { type: 'HIRE_EMPLOYEE'; roleId: EmployeeRoleId; requestId: string; now?: number }
  | { type: 'TRAIN_EMPLOYEE'; roleId: EmployeeRoleId; requestId: string; now?: number }
  | { type: 'TOGGLE_EMPLOYEE'; roleId: EmployeeRoleId; isEnabled?: boolean; now?: number }
  | { type: 'UPDATE_EMPLOYEE_SETTINGS'; roleId: EmployeeRoleId; settings: Record<string, unknown>; now?: number }
  | { type: 'ALLOCATE_EMPLOYEE_BUDGET'; roleId: EmployeeRoleId; amount: number; requestId: string; now?: number }
  | { type: 'RELEASE_EMPLOYEE_BUDGET'; roleId: EmployeeRoleId; amount?: number; requestId: string; now?: number }
  | { type: 'TICK_BUSINESS'; now?: number; prng?: Prng; maxOperations?: number }
  | { type: 'CREATE_SCOUT_WATCHLIST'; watchlist: ScoutWatchlist; requestId: string; now?: number }
  | { type: 'UPDATE_SCOUT_WATCHLIST'; watchlistId: string; watchlist: Partial<ScoutWatchlist>; now?: number }
  | { type: 'REMOVE_SCOUT_WATCHLIST'; watchlistId: string; requestId: string; now?: number }
  | { type: 'SET_SCOUT_ALERT_STATUS'; alertId: string; status: 'reviewed' | 'dismissed'; now?: number }
  | { type: 'CONFIRM_BUSINESS_TRADE_UP'; approvalId: string; requestId: string; now?: number }
  | { type: 'PURCHASE_AUCTION_DEAL'; dealId: string; now?: number }
  | { type: 'CLAIM_ACHIEVEMENT_REWARD'; achievementId: string; now?: number }
  | { type: 'CLAIM_ALL_ACHIEVEMENT_REWARDS'; now?: number }
  | { type: 'TRACK_QUEST'; questId: string }
  | { type: 'CLAIM_QUEST_STAGE'; questId: string; requestId: string; now?: number }
  | { type: 'DELIVER_QUEST_ITEM'; questId: string; itemId: string; requestId: string; now?: number }
  | { type: 'MARK_NPC_DIALOGUE_SEEN'; npcId: string; dialogueId: string; message?: string; now?: number }
  | { type: 'UNLOCK_CASE'; caseId: string }
  | { type: 'PURCHASE_CASE_LICENSE'; caseId: string; licenseCost?: number; now?: number }
  | { type: 'TOGGLE_CASE_FAVORITE'; caseId: string }
  | {
      type: 'OPEN_CASE'
      payload: {
        caseId: string
        quantity?: number
        openingEventId?: string
        now?: number
      }
    }
  | { type: 'UPDATE_MARKET_VALUE'; skinId: string; value: number }
  | { type: 'APPLY_EXTERNAL_SKIN_PRICES'; marketValues: Record<string, number>; now?: number }
  | { type: 'TICK_EVENTS'; now?: number; prng?: Prng; scheduleTicks?: number }
  | { type: 'TRIGGER_GAME_EVENT'; eventType: GameEventType; now?: number; durationMs?: number }
  | { type: 'TICK_MARKET'; now?: number; prng?: Prng; recordHistory?: boolean }
  | { type: 'APPLY_MARKET_TICK'; tick: MarketTickResult }
  | { type: 'APPLY_OFFLINE_PROGRESS'; state: GameState }
  | { type: 'UPDATE_SETTINGS'; settings: Partial<GameSettings> }
  | { type: 'SAVE_SELL_PROGRAM'; rule: AutoSellRule; enable: boolean }
  | { type: 'ADD_AUTO_SELL_RULE'; rule: AutoSellRule }
  | { type: 'UPDATE_AUTO_SELL_RULE'; ruleId: string; rule: Partial<AutoSellRule> }
  | { type: 'REMOVE_AUTO_SELL_RULE'; ruleId: string }
  | { type: 'REORDER_AUTO_SELL_RULES'; ruleIds: string[] }
  | { type: 'UPDATE_INVENTORY_VIEW_STATE'; inventory: Partial<InventoryViewUiState> }
  | { type: 'UPDATE_ONBOARDING_STATE'; onboarding: Partial<OnboardingUiState> }
  | { type: 'UPDATE_FEATURE_UNLOCK_STATE'; featureUnlocks: Partial<FeatureUnlockUiState> }
  | { type: 'UPDATE_NOTIFICATION_STATE'; notifications: Partial<NotificationUiState> }
  | { type: 'COLLECT_AVAILABLE_REWARDS'; now: number }
  | { type: 'MARK_BACKUP_CREATED'; now?: number }
  | { type: 'REPLACE_GAME_STATE'; state: GameState }
  | { type: 'CLEAR_GAME_ERROR' }
  | { type: 'CLEAR_UI_EVENTS' }
  | { type: 'DISMISS_UI_EVENT'; eventId: string }
  | { type: 'DISMISS_UI_EVENTS'; eventIds: string[] }
  | { type: 'RESET_GAME' }

export const defaultDropsByRarity: DropRarityCounts = {
  [Rarity.Consumer]: 0,
  [Rarity.Industrial]: 0,
  [Rarity.MilSpec]: 0,
  [Rarity.Restricted]: 0,
  [Rarity.Classified]: 0,
  [Rarity.Covert]: 0,
  [Rarity.SpecialItem]: 0,
  [Rarity.Contraband]: 0,
}

export const defaultGameState: GameState = {
  stickerBook: emptyStickerBook,
  money: 100,
  inventory: [],
  inventoryValue: 0,
  inventoryValueHistory: [],
  casesUnlocked: ['starter_case', 'fracture_style_case'],
  favoriteCaseIds: [],
  specialEventCaseIds: [],
  autoSellRules: [],
  marketplace: createDefaultMarketplaceState(),
  automation: defaultAutomationState,
  upgrades: createDefaultUpgradeLevels(),
  trophyAssignments: createDefaultTrophyAssignments(),
  dailyRewards: createDefaultDailyRewardsState(),
  collectionBook: [],
  currentRunCollectionBook: [],
  collectionRewards: [],
  recentDrops: [],
  lastOpenedItems: [],
  hasUsedFirstCaseHook: false,
  lastPoopCleaningAt: 0,
  workMiniGameCooldowns: {},
  uiEvents: [],
  prestigeLevel: 0,
  prestigePoints: 0,
  prestigeBonuses: createDefaultPrestigeBonusLevels(),
  prestigeSystem: createDefaultPrestigeSystem(),
  upgradePoints: 0,
  skillPoints: 0,
  learnedSkillNodeIds: createDefaultLearnedSkillNodeIds(),
  achievements: [],
  marketValues: createInitialMarketValues(),
  marketHistory: createInitialMarketHistory(),
  marketTrends: createInitialMarketTrends(),
  activeEvents: [],
  upcomingEvents: [],
  eventHistory: [],
  activeMarketEvents: [],
  upcomingMarketEvents: [],
  marketEventHistory: [],
  lastMarketTick: 0,
  lastEventTick: 0,
  statistics: {
    auctionPurchases: 0,
    auctionSavings: 0,
    casesOpened: 0,
    moneySpent: 0,
    moneyEarned: 0,
    itemSaleRevenue: 0,
    itemsSold: 0,
    marketPurchases: 0,
    marketSales: 0,
    tradeUpsCompleted: 0,
    drops: 0,
    rareDrops: 0,
    patternDrops: 0,
    exceptionalPatternDrops: 0,
    workJobsCompleted: 0,
    bestPrecisionScore: 0,
    bestMemoryScore: 0,
    priceQuizBest: 0,
    priceQuizGames: 0,
    priceQuizCorrect: 0,
    musicQuizBest: 0,
    musicQuizGames: 0,
    musicQuizCorrect: 0,
    dropsByRarity: defaultDropsByRarity,
  },
  achievementLifetime: { casesOpened: 0, moneySpent: 0, tradeUpsCompleted: 0, auctionPurchases: 0, dropsByRarity: { ...defaultDropsByRarity } },
  economyLedger: createEconomyLedger({ now: 0, runId: 'initial-run' }),
  career: createCareerState({ now: 0, runId: 'initial-run' }),
  careerUpgrades: createDefaultCareerUpgradeState(0),
  business: createDefaultBusinessState(0),
  quests: createDefaultQuestSystem(0),
  dropJournal: createDefaultDropJournal(),
  settings: {
    animationSpeed: typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'skip' : 'normal',
    animationsEnabled: true,
    autosaveEnabled: true,
    autoSellNotificationsEnabled: true,
    autoSellEnabled: true,
    backupPromptEnabled: true,
    debugMode: false,
    highContrastMode: false,
    language: 'en',
    largeText: false,
    marketSimulationEnabled: true,
    marketEventBannersEnabled: true,
    musicEnabled: true,
    rarityColors: defaultRarityColors,
    recentDropFeedAnimationsEnabled: true,
    simplifiedAnimations: false,
    soundEnabled: true,
    soundVolume: 0.85,
    theme: 'dark',
  },
  ui: {
    inventory: defaultInventoryViewUiState,
    notifications: defaultNotificationUiState,
    onboarding: defaultOnboardingUiState,
    featureUnlocks: { unlockedIds: [], acknowledgedIds: [], presentedIds: [], introducedIds: [] },
    tradeUpHistory: [],
  },
  lastBackupAt: 0,
  lastSaved: 0,
}
