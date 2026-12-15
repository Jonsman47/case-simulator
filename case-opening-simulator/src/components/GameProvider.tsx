import { playCue } from '../utils/collectibleSound'
import { useLanguage } from '../i18n/language'
import { Fragment } from 'react'
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useReducer,
  useState,
} from 'react'
import { nanoid } from 'nanoid'
import {
  CASE_DEFINITIONS,
  getAvailableCases,
  retireCasesByDate,
  unlockCasesForProgress,
} from '../data/cases'
import { getCaseLicenseCost } from '../data/casePricing'
import { calculateDropOdds } from '../data/dropLogic'
import { SKIN_DEFINITIONS } from '../data/skins'
import { capsuleCases, marketCatalog } from '../stickers/items'
import {
  type GameSettings,
  type GameState,
  type InventoryItem,
} from '../data/gameState'
import {
  AutomationModuleId,
  type AutoSellRule,
  type NpcMarketListing,
  type PrestigeBonusId,
  type SkillNodeId,
  type UpgradeId,
} from '../data/models'
import { playerReducer } from '../data/gameReducer'
import { MARKET_TICK_MS } from '../market/marketSimulation'
import { MARKETPLACE_SUPPLY_TICK_MS } from '../marketplace/marketplace'
import {
  GAME_EVENT_TICK_MS,
  applyGameEventEffectsToCases,
  getGameEventCollectionRewardMultiplier,
  type GameEventType,
} from '../events/eventManager'
import { exportGameStateToFile, loadGameStateOrDefault, saveGame, SAVE_STORAGE_KEY } from '../utils/save'
import { writeAndVerifyPrestigeRecovery } from '../utils/prestigeRecovery'
import type { PrestigePerkId } from '../prestige/prestigeSystem'
import {
  calculateOfflineProgress,
  type OfflineProgressResult,
} from '../utils/offlineProgress'
import { applyCollectionRewardsToCases } from '../utils/collectionRewards'
import { applyPrestigeEffectsToCases } from '../data/prestige'
import { applyUpgradeEffectsToCases } from '../data/upgrades'
import { getCareerOpeningAnimationSpeedBonus } from '../career/careerUpgrades'
import { getStatsSessionBaseline } from '../utils/statsDashboard'
import { applyDailyRewardsToCases } from '../rewards/dailyRewards'
import {
  getLatestCaseOpeningSummary,
  type LatestCaseOpeningSummary,
} from '../utils/caseOpeningSummary'
import type { InventoryViewUiState } from '../utils/inventoryFilters'
import { getSelectedItemsValue as calculateSelectedItemsValue } from '../utils/inventoryBulk'
import {
  getPotentialSkinOptions,
  selectOpeningAnimationItem,
  shouldPlayOpeningAnimation,
} from '../utils/openingAnimation'
import {
  createCloudBackend,
  createPublicPlayerSummary,
  createCloudSaveEnvelope,
  CloudRevisionConflictError,
  haveSameCloudState,
  isOfflineError,
  LocalCloudBackend,
  loadAccountSave,
  loadGuestSave,
  parseCloudSaveEnvelope,
  storeAccountSave,
  storeCloudConflictBackup,
  storeGuestSave,
  type CloudBackend,
  type CloudConflict,
  type CloudConflictResolution,
  type CloudProfile,
  type CloudSession,
  type CloudSyncStatus,
  type LeaderboardMetric,
} from '../cloud/cloudSave'
import { GameContext } from './GameContext'
import { OfflineProgressModal } from './OfflineProgressModal'
import { CaseOpeningAnimation } from './CaseOpeningAnimation'
import { BatchOpenSummaryModal } from './BatchOpenSummaryModal'
import { isFeatureUnlocked } from '../progression/featureUnlocks'

const skinDefinitionsById = new Map(marketCatalog.map((skin) => [skin.id, skin]))
const cloudBackend: CloudBackend = createCloudBackend()
const cloudSyncDebounceMs = 2_500

interface OpeningUiSession {
  previousStickers?: string[]
  id: string
  skipAnimations: boolean
  items?: InventoryItem[]
  summary?: LatestCaseOpeningSummary
  shouldAnimate?: boolean
  soundEnabled?: boolean
  startSkipped?: boolean
  completedEventId?: string
}

const pendingBatchKey = 'case-opening:pending-batch'

function cacheBatch(value?: unknown) {
  try {
    if (value) sessionStorage.setItem(pendingBatchKey, JSON.stringify(value))
    else sessionStorage.removeItem(pendingBatchKey)
  } catch { /* Optional result recovery must never interrupt a purchase or a dismissal. */ }
}

function recoverBatchSession(state: GameState): OpeningUiSession | undefined {
  try {
    const saved = JSON.parse(sessionStorage.getItem(pendingBatchKey) ?? 'null') as { id?: string; skipAnimations?: boolean; summary?: LatestCaseOpeningSummary; previousStickers?: string[]; itemIds?: string[] } | null
    if (!saved?.id) return undefined
    const sameItems = saved.itemIds?.length === state.lastOpenedItems.length && saved.itemIds?.every((id, index) => state.lastOpenedItems[index]?.instanceId === id)
    const summary = getLatestCaseOpeningSummary(state, saved.id) ?? (sameItems ? saved.summary : undefined)
    if (!summary || summary.startedEvent.quantity <= 1) return undefined
    return { id: saved.id, previousStickers: Array.isArray(saved.previousStickers)?saved.previousStickers:undefined, skipAnimations: Boolean(saved.skipAnimations), items: state.lastOpenedItems, summary, shouldAnimate: false, completedEventId: saved.id }
  } catch { return undefined }
}

export function GameProvider({ children }: { children: ReactNode }) {
  const language = useLanguage()
  // The catalog already includes imported prices. Keep the saved simulation
  // intact on load, including the price of any event already in progress.
  const [state, dispatch] = useReducer(playerReducer, undefined, loadGameStateOrDefault)
  getStatsSessionBaseline(state)
  const [pendingOfflineProgress, setPendingOfflineProgress] = useState<
    OfflineProgressResult | undefined
  >(() => calculateOfflineProgress(state, Date.now()))
  const stateRef = useRef(state)
  const pendingOfflineProgressRef = useRef(pendingOfflineProgress)
  const [saveError, setSaveError] = useState('')
  const changedElsewhere = useRef(false)
  const persist = useCallback(() => {
    if (changedElsewhere.current || stateRef.current.storageBlocked || pendingOfflineProgressRef.current || !stateRef.current.settings.autosaveEnabled) return
    try {
      const at = saveGame(stateRef.current)
      window.dispatchEvent(new CustomEvent('game:saved', {detail:at}))
      setSaveError('')
    } catch {
      setSaveError('Autosave failed. Free storage space or export a backup.')
    }
  }, [])
  useEffect(() => {
    function otherTab(event: StorageEvent) {
      if ((event.key === SAVE_STORAGE_KEY || event.key === null) && event.oldValue !== event.newValue) {
        changedElsewhere.current = true
        setSaveError('Another tab changed this save. Autosave paused. Export here before reloading.')
      }
    }
    window.addEventListener('storage', otherTab)
    return () => window.removeEventListener('storage', otherTab)
  }, [])
  const saveTimerRef = useRef<number | undefined>(undefined)
  const cloudSyncTimerRef = useRef<number | undefined>(undefined)
  const cloudSyncInFlightRef = useRef(false)
  const cloudRevisionRef = useRef(0)
  const cloudBaselineStateRef = useRef<GameState | null>(null)
  const [cloudSession, setCloudSession] = useState<CloudSession | null>(null)
  const [cloudProfile, setCloudProfile] = useState<CloudProfile | null>(null)
  const [cloudConflict, setCloudConflict] = useState<CloudConflict | undefined>()
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('idle')
  const [cloudError, setCloudError] = useState<string | undefined>()
  const [lastCloudSyncedAt, setLastCloudSyncedAt] = useState<number | undefined>()
  const [leaderboardMetric, setLeaderboardMetric] = useState<LeaderboardMetric>('inventoryValue')
  const [openingSession, setOpeningSession] = useState<OpeningUiSession | undefined>(() => recoverBatchSession(state))
  const openingSessionRef = useRef<OpeningUiSession | undefined>(openingSession)

  const caseDefinitions = useMemo(() => {
    const unlockedCases = unlockCasesForProgress(
      CASE_DEFINITIONS,
      {
        casesOpened: state.statistics.casesOpened,
        prestigeLevel: state.prestigeLevel,
      },
      [...state.casesUnlocked, ...state.specialEventCaseIds],
    )
    const retiredCases = retireCasesByDate(unlockedCases)
    const rewardedCases = applyCollectionRewardsToCases(
      retiredCases,
      state.collectionRewards,
      SKIN_DEFINITIONS,
      getGameEventCollectionRewardMultiplier(state.activeEvents),
    )
    const upgradedCases = applyUpgradeEffectsToCases(rewardedCases, state.upgrades, skinDefinitionsById)
    const prestigeCases = applyPrestigeEffectsToCases(
      upgradedCases,
      state.prestigeBonuses,
      skinDefinitionsById,
    )
    const eventCases = applyGameEventEffectsToCases(
      prestigeCases,
      state.activeEvents,
      skinDefinitionsById,
    )
    const dailyRewardCases = applyDailyRewardsToCases(eventCases, state.dailyRewards)

    return dailyRewardCases
  }, [
    state.casesUnlocked,
    state.specialEventCaseIds,
    state.collectionRewards,
    state.activeEvents,
    state.dailyRewards,
    state.prestigeBonuses,
    state.upgrades,
    state.prestigeLevel,
    state.statistics.casesOpened,
  ])

  const availableCases = useMemo(() => {
    return getAvailableCases(caseDefinitions)
  }, [caseDefinitions])
  const latestOpeningSummary = openingSession
    ? getLatestCaseOpeningSummary(state, openingSession.id)
    : undefined
  const failedOpeningEvent = openingSession
    ? state.uiEvents.find((event) => (
        event.type === 'case_opening_failed' && event.id === openingSession.id
      ))
    : undefined
  const activeOpeningSummary = openingSession?.summary ?? latestOpeningSummary
  const activeOpeningItems = openingSession?.items ?? state.lastOpenedItems
  const openingDiscoveryItemIds = useMemo(() => {
    if (!activeOpeningItems.length || !openingSession) return []
    const firstFound = new Map(state.collectionBook.map(entry => [entry.skinId, entry.firstFoundAt]))
    const seen = new Set(openingSession.previousStickers)
    return activeOpeningItems.flatMap(item => {
      if (seen.has(item.id)) return []
      if (item.stickerGrade ? !openingSession.previousStickers : firstFound.get(item.id) !== item.discoveredAt) return []
      seen.add(item.id)
      return [item.instanceId]
    })
  }, [activeOpeningItems, state.collectionBook, openingSession])
  const openingCareerXp = useMemo(() => {
    if (!openingSession) return 0
    const prefix = `case-session:${openingSession.id}:`
    return state.career.recentEvents
      .filter((event) => event.id.startsWith(prefix))
      .reduce((total, event) => total + event.xp, 0)
  }, [openingSession, state.career.recentEvents])
  const summaryCase = activeOpeningSummary
    ? capsuleCases.get(activeOpeningSummary.startedEvent.caseId) ?? availableCases.find((caseDef) => caseDef.id === activeOpeningSummary.startedEvent.caseId)
    : undefined
  const shouldAnimateOpening = openingSession?.shouldAnimate ?? (
    openingSession !== undefined &&
    activeOpeningSummary !== undefined &&
    shouldPlayOpeningAnimation(
      activeOpeningItems,
      state.settings.animationsEnabled && !state.settings.simplifiedAnimations,
      openingSession.skipAnimations || state.settings.animationSpeed === 'skip',
    )
  )
  const openingAnimationItem =
    shouldAnimateOpening &&
    activeOpeningSummary &&
    activeOpeningSummary.startedEvent.id !== openingSession?.completedEventId
      ? selectOpeningAnimationItem(activeOpeningItems, openingSession?.skipAnimations ?? false)
      : undefined
  const openingAnimationItems = openingAnimationItem ? activeOpeningItems : []
  const openingPotentialSkins = useMemo(() => {
    return getPotentialSkinOptions(summaryCase, skinDefinitionsById)
  }, [summaryCase])
  const showBatchSummary =
    openingSession !== undefined &&
    activeOpeningSummary !== undefined &&
    (!shouldAnimateOpening || activeOpeningSummary.startedEvent.id === openingSession.completedEventId)

  useEffect(() => {
    openingSessionRef.current = openingSession
    if (openingSession?.summary?.startedEvent.quantity && openingSession.summary.startedEvent.quantity > 1) {
      cacheBatch({ id: openingSession.id, previousStickers: openingSession.previousStickers, skipAnimations: openingSession.skipAnimations, summary: openingSession.summary, itemIds: openingSession.items?.map((item) => item.instanceId) ?? [] })
    }
  }, [openingSession])

  useEffect(() => {
    if (!openingSession || openingSession.summary) {
      return
    }

    const sessionId = openingSession.id
    const openingItems = state.lastOpenedItems

    setOpeningSession((currentSession) => {
      if (currentSession?.id !== sessionId || currentSession.summary) {
        return currentSession
      }

      if (failedOpeningEvent) {
        openingSessionRef.current = undefined
        return undefined
      }

      if (!latestOpeningSummary) {
        return currentSession
      }

      const willAnimate = shouldPlayOpeningAnimation(
        openingItems,
        state.settings.animationsEnabled && !state.settings.simplifiedAnimations,
        currentSession.skipAnimations || state.settings.animationSpeed === 'skip',
      )

      const nextSession = {
        ...currentSession,
        items: openingItems,
        shouldAnimate: willAnimate,
        soundEnabled: state.settings.soundEnabled,
        startSkipped: currentSession.skipAnimations || state.settings.animationSpeed === 'skip',
        summary: latestOpeningSummary,
      }

      openingSessionRef.current = nextSession
      return nextSession
    })
  }, [failedOpeningEvent, latestOpeningSummary, openingSession, state.lastOpenedItems, state.settings])

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    pendingOfflineProgressRef.current = pendingOfflineProgress
  }, [pendingOfflineProgress])

  useEffect(() => {
    if (pendingOfflineProgress || !state.settings.autosaveEnabled) {
      return
    }

    // Throttle the latest state. Continuous actions cannot restart this clock.
    if (!saveTimerRef.current) saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = undefined
      persist()
    }, 650)
  }, [pendingOfflineProgress, state, persist])

  useEffect(() => {
    function persistLatestState() {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current)
        saveTimerRef.current = undefined
      }

      persist()
    }

    function persistWhenHidden() {
      if (document.visibilityState === 'hidden') {
        persistLatestState()
      }
    }

    window.addEventListener('beforeunload', persistLatestState)
    document.addEventListener('visibilitychange', persistWhenHidden)

    return () => {
      window.clearTimeout(saveTimerRef.current)
      saveTimerRef.current = undefined
      window.removeEventListener('beforeunload', persistLatestState)
      document.removeEventListener('visibilitychange', persistWhenHidden)
    }
  }, [persist])

  useEffect(() => {
    if (pendingOfflineProgress) {
      return undefined
    }

    const tickEvents = () => {
      dispatch({ type: 'TICK_EVENTS', now: Date.now() })
    }
    const intervalId = window.setInterval(tickEvents, GAME_EVENT_TICK_MS)

    tickEvents()

    return () => {
      window.clearInterval(intervalId)
    }
  }, [pendingOfflineProgress])

  // A reload can put the minute interval out of sync with a countdown.
  // Settle the boundary on time without rolling for another random event.
  useEffect(() => {
    if (pendingOfflineProgress) return
    const next = Math.min(
      ...state.activeEvents.map(event => event.endTime),
      ...state.upcomingEvents.map(event => event.startTime),
    )
    const delay = next - Date.now()
    if (delay > GAME_EVENT_TICK_MS) return
    const timer = window.setTimeout(() => {
      dispatch({ type: 'TICK_EVENTS', now: Date.now(), scheduleTicks: 0 })
    }, Math.max(0, delay))
    return () => window.clearTimeout(timer)
  }, [pendingOfflineProgress, state.activeEvents, state.upcomingEvents])

  useEffect(() => {
    if (pendingOfflineProgress) {
      return undefined
    }

    if (!state.settings.marketSimulationEnabled) {
      return undefined
    }

    const intervalId = window.setInterval(() => {
      dispatch({ type: 'TICK_MARKET', now: Date.now() })
    }, MARKET_TICK_MS)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [pendingOfflineProgress, state.settings.marketSimulationEnabled])

  useEffect(() => {
    if (pendingOfflineProgress) return undefined
    const tickMarketplace = () => dispatch({ type: 'TICK_MARKETPLACE', now: Date.now() })
    tickMarketplace()
    const intervalId = window.setInterval(tickMarketplace, MARKETPLACE_SUPPLY_TICK_MS)
    return () => window.clearInterval(intervalId)
  }, [pendingOfflineProgress])

  useEffect(() => {
    if (pendingOfflineProgress) {
      return undefined
    }

    const intervalId = window.setInterval(() => {
      dispatch({ type: 'REFRESH_DAILY_REWARDS', now: Date.now() })
    }, 60_000)

    dispatch({ type: 'REFRESH_DAILY_REWARDS', now: Date.now() })

    return () => {
      window.clearInterval(intervalId)
    }
  }, [pendingOfflineProgress])

  const hasActiveAutomation = useMemo(() => {
    return (
      state.automation.modules[AutomationModuleId.AuctionHouse].isEnabled &&
      state.automation.modules[AutomationModuleId.AuctionHouse].level > 0
    )
  }, [state.automation.modules])
  const hasActiveBusiness = useMemo(
    () => Object.values(state.business.employees).some((employee) => employee.isHired && employee.isEnabled),
    [state.business.employees],
  )

  useEffect(() => {
    if (pendingOfflineProgress) {
      return undefined
    }

    if (!hasActiveAutomation && !hasActiveBusiness) {
      return undefined
    }

    const intervalId = window.setInterval(() => {
      const now = Date.now()
      if (hasActiveBusiness) dispatch({ type: 'TICK_BUSINESS', now })
      if (hasActiveAutomation) dispatch({ type: 'TICK_AUTOMATION', now })
    }, 1_000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [hasActiveAutomation, hasActiveBusiness, pendingOfflineProgress])

  const addMoney = useCallback((amount: number) => {
    dispatch({ type: 'ADD_MONEY', amount })
  }, [])

  const spendMoney = useCallback((amount: number) => {
    dispatch({ type: 'SPEND_MONEY', amount })
  }, [])

  const addItem = useCallback((item: InventoryItem) => {
    dispatch({ type: 'ADD_ITEM', item })
  }, [])

  const removeItem = useCallback((itemId: string) => {
    dispatch({ type: 'REMOVE_ITEM', itemId })
  }, [])

  const toggleItemLock = useCallback((itemId: string) => {
    dispatch({ type: 'TOGGLE_ITEM_LOCK', itemId })
  }, [])

  const toggleItemFavorite = useCallback((itemId: string) => {
    dispatch({ type: 'TOGGLE_ITEM_FAVORITE', itemId })
  }, [])

  const sellItem = useCallback((itemId: string) => {
    dispatch({ type: 'SELL_ITEM', itemId })
  }, [])

  const sellItems = useCallback((itemIds: string[], expectedTotal?: number) => {
    dispatch({ type: 'SELL_ITEMS', itemIds, expectedTotal })
  }, [])

  const tradeUpItems = useCallback((itemIds: string[]) => {
    dispatch({ type: 'TRADE_UP', itemIds })
  }, [])

  const buyMarketListing = useCallback((listingId: string, negotiatedPrice?: number, listing?: NpcMarketListing) => {
    dispatch({ type: 'BUY_MARKET_LISTING', listingId, listing, negotiatedPrice, requestId: nanoid(), now: Date.now() })
  }, [])

  const negotiateMarketListing = useCallback((listingId: string, offer: number, listing?: NpcMarketListing) => {
    dispatch({ type: 'NEGOTIATE_MARKET_LISTING', listingId, listing, offer, now: Date.now() })
  }, [])

  const listItemOnMarket = useCallback((itemId: string, askingPrice: number) => {
    dispatch({ type: 'LIST_ITEM_ON_MARKET', itemId, askingPrice, requestId: nanoid(), now: Date.now() })
  }, [])
  const listItemsOnMarket = useCallback((listings: { itemId: string; askingPrice: number }[]) => {
    dispatch({ type: 'LIST_ITEMS_ON_MARKET', listings, requestId: nanoid(), now: Date.now() })
  }, [])

  const cancelPlayerMarketListing = useCallback((listingId: string) => {
    dispatch({ type: 'CANCEL_PLAYER_MARKET_LISTING', listingId, requestId: nanoid(), now: Date.now() })
  }, [])

  const acceptPlayerMarketOffer = useCallback((listingId: string) => {
    dispatch({ type: 'ACCEPT_PLAYER_MARKET_OFFER', listingId, requestId: nanoid(), now: Date.now() })
  }, [])

  const declinePlayerMarketOffer = useCallback((listingId: string) => {
    dispatch({ type: 'DECLINE_PLAYER_MARKET_OFFER', listingId, now: Date.now() })
  }, [])

  const claimAcquisition = useCallback((acquisitionId: string) => {
    dispatch({ type: 'CLAIM_ACQUISITION', acquisitionId })
  }, [])

  const claimAchievementReward = useCallback((achievementId: string) => {
    dispatch({ type: 'CLAIM_ACHIEVEMENT_REWARD', achievementId, now: Date.now() })
  }, [])

  const claimAllAchievementRewards = useCallback(() => {
    dispatch({ type: 'CLAIM_ALL_ACHIEVEMENT_REWARDS', now: Date.now() })
  }, [])

  const claimDailyReward = useCallback(() => {
    dispatch({ type: 'CLAIM_DAILY_REWARD', now: Date.now() })
  }, [])

  const claimDailyChallenge = useCallback((challengeId: string) => {
    dispatch({ type: 'CLAIM_DAILY_CHALLENGE', challengeId, now: Date.now() })
  }, [])

  const rerollDailyChallenge = useCallback((challengeId: string) => {
    dispatch({ type: 'REROLL_DAILY_CHALLENGE', challengeId, now: Date.now() })
  }, [])

  const refreshDailyRewards = useCallback(() => {
    dispatch({ type: 'REFRESH_DAILY_REWARDS', now: Date.now() })
  }, [])

  const purchaseAutoOpener = useCallback((caseId?: string) => {
    dispatch({ type: 'PURCHASE_AUTO_OPENER', caseId, now: Date.now() })
  }, [])

  const setAutoOpenerCase = useCallback((caseId: string) => {
    dispatch({ type: 'SET_AUTO_OPENER_CASE', caseId })
  }, [])

  const toggleAutoOpener = useCallback((isEnabled?: boolean) => {
    dispatch({ type: 'TOGGLE_AUTO_OPENER', isEnabled, now: Date.now() })
  }, [])

  const purchaseAutomationModule = useCallback((moduleId: AutomationModuleId) => {
    dispatch({ type: 'PURCHASE_AUTOMATION_MODULE', moduleId, now: Date.now() })
  }, [])

  const toggleAutomationModule = useCallback((moduleId: AutomationModuleId, isEnabled?: boolean) => {
    dispatch({ type: 'TOGGLE_AUTOMATION_MODULE', moduleId, isEnabled, now: Date.now() })
  }, [])

  const purchaseAuctionDeal = useCallback((dealId: string) => {
    dispatch({ type: 'PURCHASE_AUCTION_DEAL', dealId, now: Date.now() })
  }, [])

  const purchaseUpgrade = useCallback((upgradeId: UpgradeId) => {
    dispatch({ type: 'PURCHASE_UPGRADE', upgradeId, now: Date.now() })
  }, [])

  const prestige = useCallback((vaultItemIds: string[] = []) => {
    if (cloudConflict) return false
    const sourceRunId = stateRef.current.economyLedger.currentRunId
    const requestId = `prestige:${sourceRunId}:${nanoid(8)}`
    try {
      const recovery = writeAndVerifyPrestigeRecovery(stateRef.current)
      dispatch({ type: 'PRESTIGE', requestId, sourceRunId, vaultItemIds, backupProof: recovery.proof, now: Date.now() })
      return true
    } catch {
      return false
    }
  }, [cloudConflict])

  const purchasePrestigeBonus = useCallback((bonusId: PrestigeBonusId) => {
    dispatch({ type: 'PURCHASE_PRESTIGE_BONUS', bonusId, now: Date.now() })
  }, [])

  const purchasePrestigePerk = useCallback((perkId: PrestigePerkId) => {
    dispatch({ type: 'PURCHASE_PRESTIGE_PERK', perkId, now: Date.now() })
  }, [])

  const learnSkillNode = useCallback((nodeId: SkillNodeId) => {
    dispatch({ type: 'LEARN_SKILL_NODE', nodeId, now: Date.now() })
  }, [])

  const triggerGameEvent = useCallback((eventType: GameEventType) => {
    dispatch({ type: 'TRIGGER_GAME_EVENT', eventType, now: Date.now() })
  }, [])

  const tickEventsNow = useCallback(() => {
    dispatch({ type: 'TICK_EVENTS', now: Date.now() })
  }, [])

  const assignTrophyItem = useCallback((slotId: string, itemId: string) => {
    dispatch({ type: 'ASSIGN_TROPHY_ITEM', slotId, itemId, now: Date.now() })
  }, [])

  const removeTrophyItem = useCallback((slotId: string) => {
    dispatch({ type: 'REMOVE_TROPHY_ITEM', slotId })
  }, [])

  const getSelectedItemsValue = useCallback(
    (itemIds: string[]) => calculateSelectedItemsValue(state.inventory, state.marketValues, itemIds),
    [state.inventory, state.marketValues],
  )

  const unlockCase = useCallback((caseId: string) => {
    dispatch({ type: 'UNLOCK_CASE', caseId })
  }, [])

  const purchaseCaseLicense = useCallback((caseId: string) => {
    const caseDef = caseDefinitions.find((definition) => definition.id === caseId)

    dispatch({
      type: 'PURCHASE_CASE_LICENSE',
      caseId,
      licenseCost: caseDef ? getCaseLicenseCost(caseDef) : undefined,
      now: Date.now(),
    })
  }, [caseDefinitions])

  const toggleCaseFavorite = useCallback((caseId: string) => {
    dispatch({ type: 'TOGGLE_CASE_FAVORITE', caseId })
  }, [])

  const openCase = useCallback((caseId: string, quantity?: number, options?: { skipAnimations?: boolean }) => {
    if (openingSessionRef.current) {
      return
    }

    const sessionId = nanoid()
    const session = {
      id: sessionId,
      previousStickers: stateRef.current.stickerBook.seen ?? [],
      skipAnimations: Boolean(options?.skipAnimations),
    }

    openingSessionRef.current = session
    if ((quantity ?? 1) > 1) cacheBatch(session)
    setOpeningSession(session)
    dispatch({
      type: 'OPEN_CASE',
      payload: {
        caseId,
        quantity,
        openingEventId: sessionId,
        now: Date.now(),
      },
    })
  }, [])

  const completeOpeningAnimation = useCallback(() => {
    const currentSession = openingSessionRef.current

    if (!currentSession?.summary) {
      return
    }

    const completedEventId = currentSession.summary.startedEvent.id

    setOpeningSession((session) => {
      if (session?.id !== currentSession.id) {
        return session
      }

      const nextSession = {
        ...session,
        completedEventId,
      }

      openingSessionRef.current = nextSession
      return nextSession
    })
  }, [])

  const dismissOpeningSummary = useCallback(() => {
    cacheBatch()
    openingSessionRef.current = undefined
    setOpeningSession(undefined)
  }, [])

  const repeatOpening = useCallback(() => {
    const currentSession = openingSessionRef.current
    if (!currentSession?.summary) return
    const { caseId, quantity } = currentSession.summary.startedEvent
    try {
      const limit = JSON.parse(sessionStorage.getItem('cases:payment-limit') ?? '""')
      const price = availableCases.find(c=>c.id===caseId)?.cost ?? (currentSession.summary.startedEvent.fullCost ?? currentSession.summary.startedEvent.cashCost ?? 0)/quantity
      if (limit !== '' && Math.round(price*quantity*100) > Math.round(Number(limit)*100)) {
        dismissOpeningSummary()
        return
      }
    } catch { /* Optional session preferences unavailable */ }
    const skipAnimations = currentSession.skipAnimations
    cacheBatch()
    openingSessionRef.current = undefined
    setOpeningSession(undefined)
    openCase(caseId, quantity, { skipAnimations })
  }, [openCase, availableCases, dismissOpeningSummary])

  const updateMarketValue = useCallback((skinId: string, value: number) => {
    dispatch({ type: 'UPDATE_MARKET_VALUE', skinId, value })
  }, [])

  const tickMarketNow = useCallback(() => {
    dispatch({ type: 'TICK_MARKET', now: Date.now() })
  }, [])

  const updateSettings = useCallback((settings: Partial<GameSettings>) => {
    dispatch({ type: 'UPDATE_SETTINGS', settings })
  }, [])

  const addAutoSellRule = useCallback((rule: AutoSellRule) => {
    dispatch({ type: 'ADD_AUTO_SELL_RULE', rule })
  }, [])

  const updateAutoSellRule = useCallback((ruleId: string, rule: Partial<AutoSellRule>) => {
    dispatch({ type: 'UPDATE_AUTO_SELL_RULE', ruleId, rule })
  }, [])

  const removeAutoSellRule = useCallback((ruleId: string) => {
    dispatch({ type: 'REMOVE_AUTO_SELL_RULE', ruleId })
  }, [])

  const reorderAutoSellRules = useCallback((ruleIds: string[]) => {
    dispatch({ type: 'REORDER_AUTO_SELL_RULES', ruleIds })
  }, [])

  const updateInventoryViewState = useCallback((inventory: Partial<InventoryViewUiState>) => {
    dispatch({ type: 'UPDATE_INVENTORY_VIEW_STATE', inventory })
  }, [])

  const updateOnboardingState = useCallback((onboarding: Partial<GameState['ui']['onboarding']>) => {
    dispatch({ type: 'UPDATE_ONBOARDING_STATE', onboarding })
  }, [])

  const markBackupCreated = useCallback((now?: number) => {
    dispatch({ type: 'MARK_BACKUP_CREATED', now })
  }, [])

  const replaceGameState = useCallback((nextState: GameState) => {
    dispatch({ type: 'REPLACE_GAME_STATE', state: nextState })
  }, [])

  const getDropOddsForCase = useCallback((caseId: string) => {
    const caseDef = caseDefinitions.find((definition) => definition.id === caseId)

    if (!caseDef) {
      return undefined
    }

    return calculateDropOdds(
      caseId,
      caseDef.dropTable,
      skinDefinitionsById,
    )
  }, [caseDefinitions])

  const resetGame = useCallback(() => {
    dispatch({ type: 'RESET_GAME' })
  }, [])

  const clearGameError = useCallback(() => {
    dispatch({ type: 'CLEAR_GAME_ERROR' })
  }, [])

  const clearUiEvents = useCallback(() => {
    dispatch({ type: 'CLEAR_UI_EVENTS' })
  }, [])

  const syncCloudNow = useCallback(async (sessionOverride?: CloudSession | null) => {
    const activeSession = sessionOverride ?? cloudSession

    if (!activeSession) {
      setCloudStatus('idle')
      return
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setCloudStatus('offline')
      setCloudError(undefined)
      return
    }

    if (cloudSyncInFlightRef.current) {
      return
    }

    if (cloudConflict) {
      setCloudStatus('conflict')
      return
    }

    cloudSyncInFlightRef.current = true
    setCloudStatus('syncing')
    setCloudError(undefined)

    try {
      const remoteRecord = await cloudBackend.loadSave(activeSession)
      const localState = stateRef.current

      if (remoteRecord) {
        const remoteState = parseCloudSaveEnvelope(remoteRecord.envelope)
        const hasUnknownBase = cloudRevisionRef.current === 0
        const remoteChanged = !hasUnknownBase && remoteRecord.revision !== cloudRevisionRef.current

        if ((hasUnknownBase || remoteChanged) && !haveSameCloudState(localState, remoteState)) {
          setCloudConflict({ localState, remoteRecord, remoteState })
          setCloudStatus('conflict')
          setCloudError('Cloud and local progress differ. Choose a version; neither will be combined automatically.')
          return
        }

        cloudRevisionRef.current = remoteRecord.revision
        if (hasUnknownBase || remoteChanged) {
          cloudBaselineStateRef.current = remoteState
          storeAccountSave(activeSession.user.id, remoteState)
          setLastCloudSyncedAt(remoteRecord.updatedAt)
          setCloudStatus('synced')
          return
        }

        if (cloudBaselineStateRef.current && haveSameCloudState(localState, cloudBaselineStateRef.current)) {
          setLastCloudSyncedAt(remoteRecord.updatedAt)
          setCloudStatus('synced')
          return
        }
      }

      const savedRecord = await cloudBackend.saveSave(
        activeSession,
        createCloudSaveEnvelope(localState),
        remoteRecord?.revision ?? 0,
      )

      cloudRevisionRef.current = savedRecord.revision
      cloudBaselineStateRef.current = localState
      storeAccountSave(activeSession.user.id, localState)
      if (cloudProfile) {
        await cloudBackend.publishPlayerSummary(activeSession, createPublicPlayerSummary(localState, cloudProfile))
      }
      setLastCloudSyncedAt(savedRecord.updatedAt)
      setCloudStatus('synced')
    } catch (error) {
      if (error instanceof CloudRevisionConflictError && error.remoteRecord) {
        const remoteState = parseCloudSaveEnvelope(error.remoteRecord.envelope)

        setCloudConflict({ localState: stateRef.current, remoteRecord: error.remoteRecord, remoteState })
        setCloudStatus('conflict')
        setCloudError(error.message)
        return
      }

      setCloudStatus(isOfflineError(error) ? 'offline' : 'error')
      setCloudError(error instanceof Error ? error.message : 'Cloud sync failed.')
    } finally {
      cloudSyncInFlightRef.current = false
    }
  }, [cloudConflict, cloudProfile, cloudSession])

  const signUpCloud = useCallback(async (email: string, password: string, username?: string) => {
    setCloudStatus('syncing')
    setCloudError(undefined)

    try {
      storeGuestSave(stateRef.current)
      const session = await cloudBackend.signUp(email, password, username)
      const profile = await cloudBackend.getProfile(session)

      cloudRevisionRef.current = 0
      cloudBaselineStateRef.current = null
      setCloudSession(session)
      setCloudProfile(profile)
      setCloudConflict(undefined)
      await syncCloudNow(session)
    } catch (error) {
      setCloudStatus(isOfflineError(error) ? 'offline' : 'error')
      setCloudError(error instanceof Error ? error.message : 'Could not create account.')
    }
  }, [syncCloudNow])

  const loginCloud = useCallback(async (email: string, password: string) => {
    setCloudStatus('syncing')
    setCloudError(undefined)

    try {
      storeGuestSave(stateRef.current)
      const session = await cloudBackend.login(email, password)
      const profile = await cloudBackend.getProfile(session)
      const accountState = loadAccountSave(session.user.id)

      cloudRevisionRef.current = 0
      cloudBaselineStateRef.current = null
      setCloudSession(session)
      setCloudProfile(profile)
      setCloudConflict(undefined)
      if (accountState) {
        stateRef.current = accountState
        dispatch({ type: 'REPLACE_GAME_STATE', state: accountState })
      }
      await syncCloudNow(session)
    } catch (error) {
      setCloudStatus(isOfflineError(error) ? 'offline' : 'error')
      setCloudError(error instanceof Error ? error.message : 'Could not log in.')
    }
  }, [syncCloudNow])

  const logoutCloud = useCallback(async () => {
    if (!cloudSession) {
      return
    }

    storeAccountSave(cloudSession.user.id, stateRef.current)

    try {
      await cloudBackend.logout(cloudSession)
    } finally {
      const guestState = loadGuestSave()

      if (guestState) {
        stateRef.current = guestState
        dispatch({ type: 'REPLACE_GAME_STATE', state: guestState })
      }
      cloudRevisionRef.current = 0
      cloudBaselineStateRef.current = null
      setCloudConflict(undefined)
      setCloudProfile(null)
      setCloudSession(null)
      setCloudStatus('idle')
      setCloudError(undefined)
    }
  }, [cloudSession])

  const resolveCloudConflict = useCallback(async (resolution: CloudConflictResolution) => {
    if (!cloudSession || !cloudConflict) {
      return
    }

    setCloudStatus('syncing')
    setCloudError(undefined)

    try {
      if (resolution === 'use-cloud') {
        storeCloudConflictBackup(cloudSession.user.id, 'local', cloudConflict.localState)
        stateRef.current = cloudConflict.remoteState
        dispatch({ type: 'REPLACE_GAME_STATE', state: cloudConflict.remoteState })
        storeAccountSave(cloudSession.user.id, cloudConflict.remoteState)
        cloudRevisionRef.current = cloudConflict.remoteRecord.revision
        cloudBaselineStateRef.current = cloudConflict.remoteState
        setLastCloudSyncedAt(cloudConflict.remoteRecord.updatedAt)
      } else {
        storeCloudConflictBackup(cloudSession.user.id, 'remote', cloudConflict.remoteState)
        const latestRemote = await cloudBackend.loadSave(cloudSession)
        const expectedRevision = latestRemote?.revision ?? 0
        const savedRecord = await cloudBackend.saveSave(
          cloudSession,
          createCloudSaveEnvelope(cloudConflict.localState),
          expectedRevision,
        )

        cloudRevisionRef.current = savedRecord.revision
        cloudBaselineStateRef.current = cloudConflict.localState
        storeAccountSave(cloudSession.user.id, cloudConflict.localState)
        setLastCloudSyncedAt(savedRecord.updatedAt)
        if (cloudProfile) {
          await cloudBackend.publishPlayerSummary(
            cloudSession,
            createPublicPlayerSummary(cloudConflict.localState, cloudProfile),
          )
        }
      }

      setCloudConflict(undefined)
      setCloudStatus('synced')
    } catch (error) {
      if (error instanceof CloudRevisionConflictError && error.remoteRecord) {
        setCloudConflict({
          localState: cloudConflict.localState,
          remoteRecord: error.remoteRecord,
          remoteState: parseCloudSaveEnvelope(error.remoteRecord.envelope),
        })
        setCloudStatus('conflict')
        setCloudError('The cloud version changed again. Review the updated conflict before choosing.')
        return
      }

      setCloudStatus(isOfflineError(error) ? 'offline' : 'error')
      setCloudError(error instanceof Error ? error.message : 'Conflict resolution failed.')
    }
  }, [cloudConflict, cloudProfile, cloudSession])

  const updateCloudProfile = useCallback(async (
    profile: Pick<CloudProfile, 'avatarKey' | 'displayName' | 'isProfilePublic' | 'isTrophyShowcasePublic'>,
  ) => {
    if (!cloudSession) {
      throw new Error('Sign in before updating your public profile.')
    }

    setCloudStatus('syncing')
    setCloudError(undefined)

    try {
      const nextProfile = await cloudBackend.updateProfile(cloudSession, profile)
      const nextSession = {
        ...cloudSession,
        user: { ...cloudSession.user, username: nextProfile.displayName },
      }

      setCloudProfile(nextProfile)
      setCloudSession(nextSession)
      await cloudBackend.publishPlayerSummary(nextSession, createPublicPlayerSummary(stateRef.current, nextProfile))
      setCloudStatus('synced')
    } catch (error) {
      setCloudStatus(isOfflineError(error) ? 'offline' : 'error')
      setCloudError(error instanceof Error ? error.message : 'Profile update failed.')
      throw error
    }
  }, [cloudSession])

  const getPublicProfile = useCallback(async (userId: string) => {
    return cloudBackend.getPublicProfile(userId, cloudSession)
  }, [cloudSession])

  const requestCloudPasswordReset = useCallback(async (email: string) => {
    setCloudStatus('syncing')
    setCloudError(undefined)

    try {
      await cloudBackend.requestPasswordReset(email)
      setCloudStatus(cloudSession ? 'synced' : 'idle')
    } catch (error) {
      setCloudStatus(isOfflineError(error) ? 'offline' : 'error')
      setCloudError(error instanceof Error ? error.message : 'Could not send password reset.')
    }
  }, [cloudSession])

  useEffect(() => {
    let isCancelled = false

    void cloudBackend.getSession().then(async (session) => {
      if (isCancelled || !session) {
        if (!isCancelled) {
          setCloudStatus('idle')
        }
        return
      }

      const profile = await cloudBackend.getProfile(session)
      const accountState = loadAccountSave(session.user.id)

      if (!isCancelled) {
        if (accountState) {
          stateRef.current = accountState
          dispatch({ type: 'REPLACE_GAME_STATE', state: accountState })
        }
        setCloudProfile(profile)
        setCloudSession(session)
        setCloudStatus('idle')
      }
    }).catch((error) => {
      if (!isCancelled) {
        setCloudStatus(isOfflineError(error) ? 'offline' : 'error')
        setCloudError(error instanceof Error ? error.message : 'Cloud session could not be restored.')
      }
    })

    return () => {
      isCancelled = true
    }
  }, [])

  useEffect(() => {
    if (!cloudSession || pendingOfflineProgress) {
      return undefined
    }

    if (cloudSyncTimerRef.current) {
      window.clearTimeout(cloudSyncTimerRef.current)
    }

    cloudSyncTimerRef.current = window.setTimeout(() => {
      void syncCloudNow()
    }, cloudSyncDebounceMs)

    return () => {
      if (cloudSyncTimerRef.current) {
        window.clearTimeout(cloudSyncTimerRef.current)
      }
    }
  }, [cloudSession, pendingOfflineProgress, state, syncCloudNow])

  useEffect(() => {
    function syncWhenOnline() {
      if (cloudSession) {
        void syncCloudNow()
      }
    }

    window.addEventListener('online', syncWhenOnline)

    return () => {
      window.removeEventListener('online', syncWhenOnline)
    }
  }, [cloudSession, syncCloudNow])

  const applyOfflineProgress = useCallback(() => {
    if (!pendingOfflineProgress) {
      return
    }

    dispatch({ type: 'APPLY_OFFLINE_PROGRESS', state: pendingOfflineProgress.state })
    setPendingOfflineProgress(undefined)
  }, [pendingOfflineProgress])

  const dismissOfflineProgress = useCallback(() => {
    setPendingOfflineProgress(undefined)
  }, [])

  const value = useMemo(
    () => ({
      state,
      caseDefinitions,
      availableCases,
      dispatch,
      addMoney,
      spendMoney,
      addItem,
      removeItem,
      toggleItemLock,
      toggleItemFavorite,
      sellItem,
      sellItems,
      tradeUpItems,
      buyMarketListing,
      negotiateMarketListing,
      listItemOnMarket,
      listItemsOnMarket,
      cancelPlayerMarketListing,
      acceptPlayerMarketOffer,
      declinePlayerMarketOffer,
      claimAcquisition,
      claimAchievementReward,
      claimAllAchievementRewards,
      claimDailyReward,
      claimDailyChallenge,
      rerollDailyChallenge,
      refreshDailyRewards,
      purchaseAutoOpener,
      setAutoOpenerCase,
      toggleAutoOpener,
      purchaseAutomationModule,
      purchaseAuctionDeal,
      toggleAutomationModule,
      purchaseUpgrade,
      prestige,
      purchasePrestigeBonus,
      purchasePrestigePerk,
      learnSkillNode,
      triggerGameEvent,
      tickEventsNow,
      assignTrophyItem,
      removeTrophyItem,
      getSelectedItemsValue,
      unlockCase,
      purchaseCaseLicense,
      toggleCaseFavorite,
      openCase,
      updateMarketValue,
      tickMarketNow,
      updateSettings,
      addAutoSellRule,
      updateAutoSellRule,
      removeAutoSellRule,
      reorderAutoSellRules,
      updateInventoryViewState,
      updateOnboardingState,
      markBackupCreated,
      replaceGameState,
      getDropOddsForCase,
      clearGameError,
      clearUiEvents,
      resetGame,
      cloud: {
        conflict: cloudConflict,
        error: cloudError,
        forceSync: syncCloudNow,
        getPublicProfile,
        isConfigured: cloudBackend instanceof LocalCloudBackend === false,
        lastSyncedAt: lastCloudSyncedAt,
        login: loginCloud,
        logout: logoutCloud,
        metric: leaderboardMetric,
        profile: cloudProfile,
        requestPasswordReset: requestCloudPasswordReset,
        resolveConflict: resolveCloudConflict,
        session: cloudSession,
        setMetric: setLeaderboardMetric,
        signUp: signUpCloud,
        status: cloudStatus,
        updateProfile: updateCloudProfile,
      },
    }),
    [
      addItem,
      addMoney,
      addAutoSellRule,
      assignTrophyItem,
      availableCases,
      caseDefinitions,
      claimAchievementReward,
      claimAllAchievementRewards,
      claimDailyChallenge,
      claimDailyReward,
      clearGameError,
      clearUiEvents,
      cloudError,
      cloudConflict,
      cloudProfile,
      cloudSession,
      cloudStatus,
      getDropOddsForCase,
      getPublicProfile,
      getSelectedItemsValue,
      learnSkillNode,
      lastCloudSyncedAt,
      leaderboardMetric,
      loginCloud,
      logoutCloud,
      markBackupCreated,
      openCase,
      prestige,
      purchaseAutoOpener,
      purchaseAutomationModule,
      purchaseAuctionDeal,
      purchaseCaseLicense,
      purchasePrestigeBonus,
      purchasePrestigePerk,
      purchaseUpgrade,
      requestCloudPasswordReset,
      resolveCloudConflict,
      replaceGameState,
      removeItem,
      removeAutoSellRule,
      removeTrophyItem,
      rerollDailyChallenge,
      reorderAutoSellRules,
      resetGame,
      refreshDailyRewards,
      sellItem,
      sellItems,
      setAutoOpenerCase,
      signUpCloud,
      syncCloudNow,
      tradeUpItems,
      buyMarketListing,
      negotiateMarketListing,
      listItemOnMarket,
      listItemsOnMarket,
      cancelPlayerMarketListing,
      acceptPlayerMarketOffer,
      declinePlayerMarketOffer,
      claimAcquisition,
      spendMoney,
      state,
      tickEventsNow,
      toggleAutoOpener,
      toggleAutomationModule,
      toggleCaseFavorite,
      toggleItemFavorite,
      toggleItemLock,
      unlockCase,
      updateMarketValue,
      tickMarketNow,
      triggerGameEvent,
      updateAutoSellRule,
      updateInventoryViewState,
      updateOnboardingState,
      updateCloudProfile,
      updateSettings,
    ],
  )

  return (
    <GameContext.Provider value={value}>
      {(saveError || state.storageBlocked) && <div role="alert" className="fixed inset-x-2 top-2 z-[200] mx-auto max-w-xl border border-red-400 bg-cs-panel p-3 text-sm text-cs-text">
        {saveError || 'Local save unavailable. Automatic writes blocked to protect your original.'}
        <button className="ml-3 underline" onClick={()=>exportGameStateToFile(state)}>Export backup</button>
      </div>}
      <Fragment key={language}>{children}</Fragment>
      {openingAnimationItem && activeOpeningSummary && openingSession ? (
        <CaseOpeningAnimation
          caseImage={summaryCase?.image}
          caseName={summaryCase?.name ?? activeOpeningSummary.startedEvent.caseId}
          finalItem={openingAnimationItem}
          finalItems={openingAnimationItems}
          holdResultOpen={activeOpeningSummary.startedEvent.quantity === 1 && (!state.ui.onboarding.isDismissed || state.ui.onboarding.isReviewing) && !state.ui.onboarding.isPaused}
          firstRareItemIds={state.dropJournal.entries.filter((entry) => entry.isFirstRare).map((entry) => entry.instanceId)}
          careerXpEarned={openingCareerXp}
          newDiscoveryItemIds={openingDiscoveryItemIds}
          key={`${openingSession.id}:${activeOpeningSummary.startedEvent.id}`}
          onComplete={completeOpeningAnimation}
          potentialSkins={openingPotentialSkins}
          personalBestItemIds={state.dropJournal.entries.filter((entry) => entry.isPersonalBest).map((entry) => entry.instanceId)}
          soundEnabled={openingSession.soundEnabled ?? state.settings.soundEnabled}
          speed={state.settings.animationSpeed}
          speedBonus={getCareerOpeningAnimationSpeedBonus(state.careerUpgrades)}
          startSkipped={openingSession.startSkipped ?? (openingSession.skipAnimations || state.settings.animationSpeed === 'skip')}
        />
      ) : null}
      {showBatchSummary && activeOpeningSummary && openingSession ? (
        <BatchOpenSummaryModal
          autoSoldItems={activeOpeningSummary.autoSoldEvent?.items ?? []}
          caseName={summaryCase?.name ?? activeOpeningSummary.startedEvent.caseId}
          items={activeOpeningItems}
          inventory={state.inventory}
          marketValues={state.marketValues}
          transactions={state.marketplace.transactions}
          getSelectedItemsValue={getSelectedItemsValue}
          onSellSelected={sellItems}
          onToggleFavorite={toggleItemFavorite}
          onToggleLock={toggleItemLock}
          lastError={state.lastError}
          careerXpEarned={openingCareerXp}
          newDiscoveryItemIds={openingDiscoveryItemIds}
          onDiscover={()=>playCue(state.settings,'new')}
          onClose={dismissOpeningSummary}
          onOpenAgain={repeatOpening}
          openedCount={activeOpeningSummary.startedEvent.quantity}
          openingCost={activeOpeningSummary.startedEvent.fullCost ?? activeOpeningSummary.startedEvent.cashCost}
          openingFundsUsed={activeOpeningSummary.startedEvent.openingFundsUsed}
          protectedIds={state.inventory.filter(i=>state.stickerBook.page?.includes(i.id) || Object.values(state.trophyAssignments).some(slot=>slot?.itemId===i.instanceId)).map(i=>i.instanceId)}
          settlement={state.openingReceipt?.id===activeOpeningSummary.startedEvent.id?state.openingReceipt:undefined}
          cashSpent={activeOpeningSummary.startedEvent.cashCost}
          saleValue={activeOpeningSummary.autoSoldEvent?.salePrice ?? 0}
          skipAnimations={openingSession.skipAnimations || state.settings.animationSpeed==='skip' || !state.settings.animationsEnabled || state.settings.simplifiedAnimations}
          canListOnMarket={isFeatureUnlocked(state, 'cswear')}
        />
      ) : null}
      {pendingOfflineProgress ? (
        <OfflineProgressModal
          onApply={applyOfflineProgress}
          onDismiss={dismissOfflineProgress}
          summary={pendingOfflineProgress.summary}
        />
      ) : null}
    </GameContext.Provider>
  )
}
