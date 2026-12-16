import { eventManager } from '../events/eventManager'
import { parseGameSaveText, serializeGameState } from '../utils/save'
import { priceHistoryForSkin } from '../market/marketSimulation'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AUCTION_INSTANT_RESALE_COOLDOWN_MS, gameReducer, playerReducer } from './gameReducer'
import { defaultDropsByRarity, defaultGameState, type GameState, type GameUiEvent } from './gameState'
import {
  AutomationModuleId,
  AutoSellRuleType,
  DailyChallengeType,
  PrestigeBonusId,
  Rarity,
  SkillNodeId,
  UpgradeId,
  WearCondition,
  type DailyChallenge,
  type SkinInstance,
} from './models'
import {
  createDefaultDailyRewardsState,
  getLocalDayKey,
  getPreviousLocalDayKey,
} from '../rewards/dailyRewards'
import { MAX_CURRENCY_VALUE } from '../utils/safeNumbers'
import { AUTO_OPENER_MAX_LEVEL, AUTOMATION_MODULE_DEFINITIONS } from '../utils/automation'
import { getCumulativeXpForLevel } from '../career/careerProgress'
import { createPrestigeRecoveryProof } from '../prestige/prestigeSystem'

function makeState(overrides: Partial<GameState> = {}): GameState {
  return {
    ...defaultGameState,
    inventory: [],
    collectionBook: [],
    recentDrops: [],
    lastOpenedItems: [],
    hasUsedFirstCaseHook: true,
    uiEvents: [],
    dailyRewards: { ...createDefaultDailyRewardsState(Date.now()), challenges: [] },
    casesUnlocked: ['starter_case', 'fracture_style_case'],
    specialEventCaseIds: [],
    statistics: {
      ...defaultGameState.statistics,
      dropsByRarity: { ...defaultDropsByRarity },
    },
    // Keep legacy reducer coverage available while v36 production saves use
    // the authoritative Business scheduler instead.
    business: { ...defaultGameState.business, authoritative: false },
    ...overrides,
  }
}

it('applies a crash once, keeps the graph through a save, and removes only the event effect on expiry', () => {
  const now = Date.now()
  const crash = eventManager.createEvent({ type: 'MarketCrash', startTime: now, durationMs: 60_000 })
  const state = makeState({ upcomingEvents: [crash] })
  const [id] = Object.keys(state.marketValues)
  state.marketValues = { ...state.marketValues, [id]: 100 }
  const started = gameReducer(state, {type: 'TICK_EVENTS', now})
  expect(started.marketValues[id]).toBe(92)
  expect(started.marketHistory[id].slice(-2).map(p => p.value)).toEqual([100, 92])
  const loaded = parseGameSaveText(serializeGameState(started))
  const ongoing = gameReducer(loaded, {type: 'TICK_EVENTS', now: now + 10_000})
  expect(ongoing.activeMarketEvents).toHaveLength(1)
  expect(ongoing.marketValues[id]).toBe(92)
  const chart = priceHistoryForSkin(id, {...ongoing, marketHistory: {}})
  expect(chart[id].map(p => p.value)).toEqual([100, 92])
  const moved = { ...ongoing, marketValues: {...ongoing.marketValues, [id]: 101.2} }
  const ended = gameReducer(moved, {type: 'TICK_EVENTS', now: now + 60_000})
  expect(ended.marketValues[id]).toBe(110)
  expect(ended.marketHistory[id].slice(-2).map(p => p.value)).toEqual([101.2, 110])
  expect(ended.activeMarketEvents).toHaveLength(0)
})

function makePrestigeEligible(overrides: Partial<GameState> = {}): GameState {
  const state = makeState(overrides)
  return {
    ...state,
    career: {
      ...state.career,
      currentRunXp: getCumulativeXpForLevel(25),
      lifetimeXp: Math.max(state.career.lifetimeXp, getCumulativeXpForLevel(25)),
      currentRunDiscoveryKeys: Array.from({ length: 100 }, (_, index) => `run-discovery-${index}`),
    },
    economyLedger: {
      ...state.economyLedger,
      currentRun: { ...state.economyLedger.currentRun, tradeUpOutputValue: 6_000 },
    },
  }
}

function prestigeAction(state: GameState, now = Date.now()) {
  const sourceRunId = state.economyLedger.currentRunId
  return { type: 'PRESTIGE' as const, requestId: `test-prestige:${sourceRunId}`, sourceRunId, backupProof: createPrestigeRecoveryProof(state), now }
}

function makeItem(overrides: Partial<SkinInstance> = {}): SkinInstance {
  return {
    id: 'test_skin',
    weapon: 'AK-47',
    finish: 'Test Pattern',
    rarity: Rarity.Classified,
    baseValue: 100,
    caseIds: ['starter_case'],
    image: '/assets/placeholder.png',
    instanceId: 'item-1',
    wear: WearCondition.FactoryNew,
    floatValue: 0,
    marketValue: 10,
    isLocked: false,
    isFavorited: false,
    discoveredAt: Date.now(),
    ...overrides,
  }
}

function makeTradeUpItems(overrides: Partial<SkinInstance> = {}) {
  return Array.from({ length: 10 }, (_, index) =>
    makeItem({
      id: 'p250_sand_dune',
      weapon: 'P250',
      finish: 'Sand Dune',
      rarity: Rarity.Consumer,
      baseValue: 0.03,
      caseIds: ['starter_case'],
      instanceId: `trade-up-item-${index}`,
      ...overrides,
    }),
  )
}

function makeDailyChallenge(overrides: Partial<DailyChallenge> = {}): DailyChallenge {
  return {
    id: 'daily-challenge-1',
    type: DailyChallengeType.OpenCases,
    title: 'Open cases',
    description: 'Open cases today.',
    target: 1,
    progress: 0,
    reward: { money: 5 },
    isClaimed: false,
    generatedAt: Date.now(),
    ...overrides,
  }
}

function nonAchievementEventTypes(state: GameState) {
  return state.uiEvents
    .filter((event) => event.type !== 'achievement_unlocked' && event.type !== 'collection_reward_unlocked' && event.type !== 'quest_stage_ready')
    .map((event) => event.type)
}

function findUiEvent<TEventType extends GameUiEvent['type']>(
  state: GameState,
  type: TEventType,
) {
  return state.uiEvents.find((event): event is Extract<GameUiEvent, { type: TEventType }> => (
    event.type === type
  ))
}

describe('routine reward collection', () => {
  it('collects a newly completed fixed challenge once through its claim ledger', () => {
    const now = Date.now()
    const challenge = makeDailyChallenge({ id: 'auto-fixed', generatedAt: now, reward: { money: 5 } })
    const state = makeState({ money: 10, dailyRewards: { ...createDefaultDailyRewardsState(now), challenges: [challenge] } })
    const action = { type: 'OPEN_CASE' as const, payload: { caseId: 'starter_case', now, openingEventId: 'auto-fixed-open' } }
    const opened = gameReducer(state, action)
    expect(opened.dailyRewards.challenges[0].isClaimed).toBe(true)
    expect(opened.money).toBe(14.8)
    expect(findUiEvent(opened, 'daily_challenge_claimed')).toBeDefined()
    expect(gameReducer(opened, action)).toEqual(opened)
  })

  it('collects legacy unclaimed achievement rewards without replaying them', () => {
    const opened = gameReducer(makeState({ money: 10 }), { type: 'OPEN_CASE', payload: { caseId: 'starter_case', openingEventId: 'legacy-reward-open', now: Date.now() } })
    const oldClaimableCount = opened.achievements.filter((entry) => !entry.isClaimed).length
    expect(oldClaimableCount).toBeGreaterThan(0)
    const collected = gameReducer(opened, { type: 'COLLECT_AVAILABLE_REWARDS', now: Date.now() })
    expect(collected.achievements.filter((entry) => !entry.isClaimed)).toHaveLength(0)
    expect(collected.money).toBeGreaterThan(opened.money)
    expect(gameReducer(collected, { type: 'COLLECT_AVAILABLE_REWARDS', now: Date.now() })).toEqual(collected)
  })
})

describe('gameReducer OPEN_CASE', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-06-22T12:00:00.000Z'))
    vi.spyOn(Math, 'random').mockReturnValue(0)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('deducts money, adds an item, updates stats, and records collection progress', () => {
    const state = makeState({ money: 10 })
    const nextState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })

    expect(nextState.money).toBe(9.8)
    expect(nextState.inventory).toHaveLength(1)
    expect(nextState.inventory[0]).toMatchObject({
      id: 'p250_sand_dune',
      weapon: 'P250',
      finish: 'Sand Dune',
      rarity: Rarity.Consumer,
      marketValue: 0.03,
      baseMarketValue: 0.03,
      paintSeed: 0,
      pattern: {
        family: 'standard',
        name: 'Standard pattern',
        premiumMultiplier: 1,
        referenceConfidence: 'neutral',
        tier: 'standard',
      },
      patternPremium: 0,
      isLocked: false,
      isFavorited: false,
      discoveredAt: Date.now(),
    })
    expect(nextState.inventory[0]?.instanceId).toEqual(expect.any(String))
    expect(nextState.statistics).toMatchObject({
      casesOpened: 1,
      drops: 1,
      moneySpent: 0.2,
    })
    expect(nextState.statistics.dropsByRarity[Rarity.Consumer]).toBe(1)
    expect(nextState.collectionBook).toEqual([
      {
        skinId: 'p250_sand_dune',
        foundWearConditions: ['FactoryNew'],
        bestFloat: 0,
        highestValue: 0.03,
        timesFound: 1,
        firstFoundAt: Date.now(),
      },
    ])
    expect(nextState.recentDrops).toHaveLength(1)
    expect(nextState.lastOpenedItems).toHaveLength(1)
    expect(nonAchievementEventTypes(nextState)).toEqual([
      'quest_reward_claimed',
      'case_opening_started',
      'drop_revealed',
    ])
  })

  it('does not add a fabricated Gold near-miss to a first opening', () => {
    const state = makeState({ hasUsedFirstCaseHook: false, money: 10 })
    const nextState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })
    const startedEvent = nextState.uiEvents.find((event) => event.type === 'case_opening_started')

    expect(nextState.hasUsedFirstCaseHook).toBe(true)
    expect(startedEvent).not.toHaveProperty('firstCaseHook')
    expect(nextState.inventory).toHaveLength(1)
  })

  it('keeps first-opening selection deterministic with the same random roll', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0)
    const state = makeState({ hasUsedFirstCaseHook: false, money: 10 })
    const lowHookState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })
    const highHookState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })

    expect(highHookState.lastOpenedItems[0].id).toBe(lowHookState.lastOpenedItems[0].id)
    expect(highHookState.lastOpenedItems[0].rarity).toBe(lowHookState.lastOpenedItems[0].rarity)
    random.mockRestore()
  })

  it('does not add a presentation hook to an Open 10 batch', () => {
    const state = makeState({ hasUsedFirstCaseHook: false, money: 10 })
    const nextState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: {
        caseId: 'starter_case',
        quantity: 10,
      },
    })

    expect(nextState.hasUsedFirstCaseHook).toBe(true)
    expect(nextState.inventory).toHaveLength(10)
    expect(nextState.uiEvents.find((event) => event.type === 'case_opening_started')).not.toHaveProperty('firstCaseHook')
  })

  it('unlocks achievements once when their conditions are met', () => {
    const state = makeState({ money: 10 })
    const firstOpenState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })
    const secondOpenState = gameReducer(firstOpenState, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })
    const achievementEvent = findUiEvent(firstOpenState, 'achievement_unlocked')

    expect(firstOpenState.achievements).toContainEqual(expect.objectContaining({
      id: 'first_case_opened',
      isClaimed: false,
      unlockedAt: Date.now(),
      scope: 'lifetime',
    }))
    expect(achievementEvent).toMatchObject({
      achievementId: 'first_case_opened',
      name: 'First Crack',
    })
    expect(
      secondOpenState.achievements.filter((achievement) => achievement.id === 'first_case_opened'),
    ).toHaveLength(1)
    expect(
      secondOpenState.uiEvents.filter((event) => (
        event.type === 'achievement_unlocked' && event.achievementId === 'first_case_opened'
      )),
    ).toHaveLength(1)
  })

  it('unlocks collection rewards once when a collection set is completed', () => {
    const state = makeState({ money: 10 })
    const firstOpenState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })
    const secondOpenState = gameReducer(firstOpenState, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })
    const rewardEvent = findUiEvent(firstOpenState, 'collection_reward_unlocked')

    expect(firstOpenState.collectionRewards).toContainEqual(
      expect.objectContaining({
        id: 'weapon:p250',
        type: 'WeaponSellBonus',
        targetId: 'P250',
      }),
    )
    expect(rewardEvent).toMatchObject({
      title: 'P250 Specialist',
      effectLabel: '+1% CSWEAR buyer interest',
    })
    expect(
      secondOpenState.collectionRewards.filter((reward) => reward.id === 'weapon:p250'),
    ).toHaveLength(1)
  })

  it('claims achievement rewards once and blocks repeat claims', () => {
    const state = makeState({
      money: 10,
      upgradePoints: 0,
      achievements: [
        {
          id: 'first_case_opened',
          isClaimed: false,
          unlockedAt: Date.now(),
        },
        {
          id: 'cases_opened_100',
          isClaimed: false,
          unlockedAt: Date.now(),
        },
      ],
    })
    const moneyClaimedState = gameReducer(state, {
      type: 'CLAIM_ACHIEVEMENT_REWARD',
      achievementId: 'first_case_opened',
      now: Date.now(),
    })
    const pointsClaimedState = gameReducer(moneyClaimedState, {
      type: 'CLAIM_ACHIEVEMENT_REWARD',
      achievementId: 'cases_opened_100',
      now: Date.now(),
    })
    const repeatClaimState = gameReducer(pointsClaimedState, {
      type: 'CLAIM_ACHIEVEMENT_REWARD',
      achievementId: 'first_case_opened',
      now: Date.now(),
    })

    expect(moneyClaimedState.money).toBe(20)
    expect(pointsClaimedState.money).toBe(170)
    expect(pointsClaimedState.upgradePoints).toBe(0)
    expect(pointsClaimedState.skillPoints).toBe(0)
    expect(repeatClaimState.money).toBe(170)
    expect(repeatClaimState.upgradePoints).toBe(0)
    expect(repeatClaimState.skillPoints).toBe(0)
    expect(repeatClaimState.lastError).toBe('Achievement reward already claimed.')
    expect(
      repeatClaimState.achievements.find((achievement) => achievement.id === 'first_case_opened'),
    ).toMatchObject({ isClaimed: true })
  })

  it('claims all available achievement rewards atomically and cannot repeat them', () => {
    const state = makeState({
      money: 10,
      achievements: [
        { id: 'first_case_opened', isClaimed: false, unlockedAt: 1 },
        { id: 'cases_opened_100', isClaimed: false, unlockedAt: 2 },
      ],
    })
    const claimed = gameReducer(state, { type: 'CLAIM_ALL_ACHIEVEMENT_REWARDS', now: 3 })
    const repeated = gameReducer(claimed, { type: 'CLAIM_ALL_ACHIEVEMENT_REWARDS', now: 4 })

    expect(claimed.money).toBe(170)
    expect(claimed.upgradePoints).toBe(0)
    expect(claimed.skillPoints).toBe(0)
    expect(claimed.achievements.every((entry) => entry.isClaimed)).toBe(true)
    expect(repeated.money).toBe(170)
    expect(repeated.lastError).toBe('No achievement rewards are ready to claim.')
  })

  it('caps multi-open quantities to the number of cases the player can afford', () => {
    const state = makeState({ money: 0.5 })
    const nextState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case', quantity: 5 },
    })

    expect(nextState.money).toBe(0.1)
    expect(nextState.inventory).toHaveLength(2)
    expect(nextState.statistics.casesOpened).toBe(2)
    expect(nextState.statistics.moneySpent).toBe(0.4)
    expect(nextState.lastError).toBe('Opened 2 of 5 requested cases.')
  })

  it('deducts the full multi-open cost and yields the requested number of drops', () => {
    const state = makeState({ money: 10 })
    const nextState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case', quantity: 10 },
    })

    expect(nextState.money).toBe(8)
    expect(nextState.inventory).toHaveLength(10)
    expect(nextState.lastOpenedItems).toHaveLength(10)
    expect(nextState.statistics.casesOpened).toBe(10)
    expect(nextState.statistics.drops).toBe(10)
    expect(nextState.statistics.moneySpent).toBe(2)
    expect(nextState.statistics.dropsByRarity[Rarity.Consumer]).toBe(10)
  })

  it('prevents opening when no cases can be afforded', () => {
    const state = makeState({ money: 0 })
    const nextState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })

    expect(nextState.money).toBe(0)
    expect(nextState.inventory).toHaveLength(0)
    expect(nextState.statistics.casesOpened).toBe(0)
    expect(nextState.lastError).toBe('Not enough money to open this case.')
    expect(nextState.uiEvents[0]?.type).toBe('case_opening_failed')
  })

  it('keeps collection entries immutable while updating repeat drops', () => {
    const state = makeState({ money: 10 })
    const firstOpen = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })
    const secondOpen = gameReducer(firstOpen, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })

    expect(firstOpen.collectionBook[0]?.timesFound).toBe(1)
    expect(secondOpen.collectionBook[0]?.timesFound).toBe(2)
    expect(secondOpen.collectionBook[0]?.bestFloat).toBe(0)
    expect(secondOpen.collectionBook[0]?.highestValue).toBe(0.03)
  })

  it('adds newly found wear conditions when repeat drops expand a collection entry', () => {
    vi.mocked(Math.random)
      .mockReset()
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.1)
      .mockReturnValueOnce(0.5)
    const state = makeState({ money: 10 })
    const firstOpen = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })
    const secondOpen = gameReducer(firstOpen, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })

    expect(secondOpen.collectionBook[0]?.skinId).toBe('p250_sand_dune')
    expect(secondOpen.collectionBook[0]?.foundWearConditions).toEqual([
      WearCondition.FactoryNew,
      WearCondition.MinimalWear,
    ])
    expect(secondOpen.collectionBook[0]?.timesFound).toBe(2)
  })

  it('auto-sells matching drops during case opening', () => {
    const state = makeState({
      money: 10,
      autoSellRules: [
        {
          enabled: true,
          id: 'low-value',
          type: AutoSellRuleType.MinValue,
          valueThreshold: 1,
        },
      ],
    })
    const nextState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })

    expect(nextState.money).toBe(9.83)
    expect(nextState.inventory).toHaveLength(0)
    expect(nextState.recentDrops).toHaveLength(1)
    expect(nextState.collectionBook[0]?.skinId).toBe('p250_sand_dune')
    expect(nextState.statistics.moneyEarned).toBe(0.03)
    expect(nextState.statistics.itemsSold).toBe(1)
    expect(nonAchievementEventTypes(nextState)).toEqual([
      'quest_reward_claimed',
      'case_opening_started',
      'drop_revealed',
      'items_auto_sold',
    ])
  })

  it('accumulates auto-sold items during multi-open batches', () => {
    const state = makeState({
      money: 10,
      autoSellRules: [
        {
          enabled: true,
          id: 'low-value',
          type: AutoSellRuleType.MinValue,
          valueThreshold: 1,
        },
      ],
    })
    const nextState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case', quantity: 10 },
    })
    const autoSoldEvent = nextState.uiEvents.find((event) => event.type === 'items_auto_sold')

    expect(nextState.money).toBe(8.3)
    expect(nextState.inventory).toHaveLength(0)
    expect(nextState.lastOpenedItems).toHaveLength(10)
    expect(nextState.statistics.moneySpent).toBe(2)
    expect(nextState.statistics.moneyEarned).toBe(0.3)
    expect(nextState.statistics.itemsSold).toBe(10)
    expect(autoSoldEvent).toMatchObject({
      itemCount: 10,
      salePrice: 0.3,
    })
    expect(nextState.marketplace.transactions.filter((transaction) => transaction.source === 'auto-sell')).toHaveLength(10)
  })

  it('keeps matching drops when Auto-Sell is turned off', () => {
    const state = makeState({
      money: 10,
      settings: { ...defaultGameState.settings, autoSellEnabled: false },
      autoSellRules: [{ enabled: true, id: 'low-value', type: AutoSellRuleType.MinValue, valueThreshold: 1 }],
    })
    const nextState = gameReducer(state, { type: 'OPEN_CASE', payload: { caseId: 'starter_case' } })
    expect(nextState.inventory).toHaveLength(1)
    expect(nextState.marketplace.transactions.filter((transaction) => transaction.source === 'auto-sell')).toHaveLength(0)
    expect(nextState.settings.autoSellEnabled).toBe(false)
  })

  it('does not auto-sell when matching rules are disabled', () => {
    const state = makeState({
      money: 10,
      autoSellRules: [
        {
          enabled: false,
          id: 'low-value',
          type: AutoSellRuleType.MinValue,
          valueThreshold: 1,
        },
      ],
    })
    const nextState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })

    expect(nextState.money).toBe(9.8)
    expect(nextState.inventory).toHaveLength(1)
    expect(nextState.statistics.itemsSold).toBe(0)
    expect(nonAchievementEventTypes(nextState)).toEqual([
      'quest_reward_claimed',
      'case_opening_started',
      'drop_revealed',
    ])
  })

  it('allows retired cases if the player already owns access', () => {
    const state = makeState({
      money: 100,
      casesUnlocked: ['starter_case', 'ultra_legacy_case'],
    })
    const nextState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'ultra_legacy_case' },
    })

    expect(nextState.money).toBe(50)
    expect(nextState.inventory).toHaveLength(1)
    expect(nextState.lastError).toBeUndefined()
  })

  it('blocks retired cases without prior access or special event access', () => {
    const state = makeState({ money: 100 })
    const nextState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'ultra_legacy_case' },
    })

    expect(nextState.money).toBe(100)
    expect(nextState.inventory).toHaveLength(0)
    expect(nextState.lastError).toBe('Case is locked or unavailable.')
  })

  it('toggles inventory lock and favorite flags immutably', () => {
    const openedState = gameReducer(makeState({ money: 10 }), {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })
    const itemId = openedState.inventory[0]?.instanceId ?? ''
    const lockedState = gameReducer(openedState, { type: 'TOGGLE_ITEM_LOCK', itemId })
    const favoritedState = gameReducer(lockedState, { type: 'TOGGLE_ITEM_FAVORITE', itemId })

    expect(openedState.inventory[0]?.isLocked).toBe(false)
    expect(lockedState.inventory[0]?.isLocked).toBe(true)
    expect(favoritedState.inventory[0]?.isFavorited).toBe(true)
  })

  it('assigns and removes trophy room items by slot', () => {
    const item = makeItem()
    const state = makeState({ inventory: [item] })
    const assignedState = gameReducer(state, {
      type: 'ASSIGN_TROPHY_ITEM',
      slotId: 'showcase_1',
      itemId: item.instanceId,
      now: Date.now(),
    })
    const removedState = gameReducer(assignedState, {
      type: 'REMOVE_TROPHY_ITEM',
      slotId: 'showcase_1',
    })

    expect(assignedState.trophyAssignments.showcase_1).toEqual({
      slotId: 'showcase_1',
      itemId: item.instanceId,
      assignedAt: Date.now(),
    })
    expect(state.trophyAssignments.showcase_1).toBeUndefined()
    expect(removedState.trophyAssignments.showcase_1).toBeUndefined()
  })

  it('moves a trophy instance between slots without creating another item', () => {
    const item = makeItem()
    const state = makeState({ inventory: [item] })
    const first = gameReducer(state, { type: 'ASSIGN_TROPHY_ITEM', slotId: 'showcase_1', itemId: item.instanceId, now: 1 })
    const moved = gameReducer(first, { type: 'ASSIGN_TROPHY_ITEM', slotId: 'showcase_2', itemId: item.instanceId, now: 2 })
    expect(moved.trophyAssignments.showcase_1).toBeUndefined()
    expect(moved.trophyAssignments.showcase_2?.itemId).toBe(item.instanceId)
    expect(moved.inventory).toEqual(state.inventory)
  })

  it('keeps trophy references without restoring displayed items that leave the inventory', () => {
    const item = makeItem()
    const state = makeState({
      money: 50,
      inventory: [item],
      trophyAssignments: {
        showcase_1: {
          slotId: 'showcase_1',
          itemId: item.instanceId,
          assignedAt: Date.now(),
        },
      },
      marketValues: {
        ...defaultGameState.marketValues,
        [item.id]: 200,
      },
    })
    const soldState = gameReducer(state, { type: 'SELL_ITEM', itemId: item.instanceId })

    expect(soldState.inventory).toEqual([])
    expect(soldState.trophyAssignments.showcase_1?.itemId).toBe(item.instanceId)
  })

  it('keeps trophy slot upgrades gated by Career collecting tiers', () => {
    const item = makeItem()
    const lockedState = gameReducer(makeState({ inventory: [item] }), {
      type: 'ASSIGN_TROPHY_ITEM',
      slotId: 'showcase_16',
      itemId: item.instanceId,
      now: Date.now(),
    })
    const upgradedState = gameReducer(makeState({
      inventory: [item],
      careerUpgrades: {
        ...defaultGameState.careerUpgrades,
        levels: { 'collecting.trophy-expansion': 4 },
      },
    }), {
      type: 'ASSIGN_TROPHY_ITEM',
      slotId: 'showcase_16',
      itemId: item.instanceId,
      now: Date.now(),
    })

    expect(lockedState.trophyAssignments.showcase_16).toBeUndefined()
    expect(lockedState.lastError).toBe('Trophy slot not found.')
    expect(upgradedState.trophyAssignments.showcase_16?.itemId).toBe(item.instanceId)
  })

  it('adds, updates, and removes auto-sell rules', () => {
    const rule = {
      enabled: true,
      id: 'rule-1',
      type: AutoSellRuleType.MinValue,
      valueThreshold: 1,
    }
    const addedState = gameReducer(makeState(), {
      type: 'ADD_AUTO_SELL_RULE',
      rule,
    })
    const updatedState = gameReducer(addedState, {
      type: 'UPDATE_AUTO_SELL_RULE',
      ruleId: rule.id,
      rule: { enabled: false, valueThreshold: 2 },
    })
    const removedState = gameReducer(updatedState, {
      type: 'REMOVE_AUTO_SELL_RULE',
      ruleId: rule.id,
    })

    expect(addedState.autoSellRules).toEqual([rule])
    expect(addedState.settings.autoSellEnabled).toBe(false)
    expect(updatedState.autoSellRules[0]).toMatchObject({
      enabled: false,
      id: rule.id,
      valueThreshold: 2,
    })
    expect(removedState.autoSellRules).toEqual([])
  })

  it('reorders auto-sell rules by id order', () => {
    const firstRule = {
      enabled: true,
      id: 'rule-1',
      type: AutoSellRuleType.MinValue,
      valueThreshold: 1,
    }
    const secondRule = {
      enabled: true,
      id: 'rule-2',
      type: AutoSellRuleType.KeepFactoryNew,
    }
    const state = makeState({
      autoSellRules: [firstRule, secondRule],
    })
    const nextState = gameReducer(state, {
      type: 'REORDER_AUTO_SELL_RULES',
      ruleIds: [secondRule.id, firstRule.id],
    })

    expect(nextState.autoSellRules.map((rule) => rule.id)).toEqual(['rule-2', 'rule-1'])
  })

  it('sells an unlocked item using the latest market value', () => {
    const item = makeItem()
    const state = makeState({
      money: 50,
      inventory: [item],
      collectionBook: [
        {
          skinId: item.id,
          foundWearConditions: [item.wear],
          bestFloat: item.floatValue,
          highestValue: item.marketValue,
          timesFound: 2,
          firstFoundAt: item.discoveredAt,
        },
      ],
      marketValues: {
        ...defaultGameState.marketValues,
        [item.id]: 200,
      },
    })
    const nextState = gameReducer(state, { type: 'SELL_ITEM', itemId: item.instanceId })

    expect(nextState.money).toBe(228.5)
    expect(nextState.inventory).toHaveLength(0)
    expect(nextState.statistics.moneyEarned).toBe(178.5)
    expect(nextState.statistics.itemSaleRevenue).toBe(178.5)
    expect(nextState.statistics.itemsSold).toBe(1)
    expect(nextState.collectionBook[0]?.timesFound).toBe(2)
    expect(findUiEvent(nextState, 'item_sold')).toMatchObject({
      type: 'item_sold',
      salePrice: 178.5,
    })
  })

  it('keeps Instant Sell at 85% with a completed collection', () => {
    const item = makeItem()
    const state = makeState({
      money: 50,
      inventory: [item],
      collectionRewards: [
        {
          id: 'weapon:ak_47',
          type: 'WeaponSellBonus',
          targetId: 'AK-47',
          bonus: 0.01,
          unlockedAt: Date.now(),
        },
      ],
      marketValues: {
        ...defaultGameState.marketValues,
        [item.id]: 200,
      },
    })
    const nextState = gameReducer(state, { type: 'SELL_ITEM', itemId: item.instanceId })

    expect(nextState.money).toBe(228.5)
    expect(nextState.statistics.moneyEarned).toBe(178.5)
  })

  it('applies collection case discounts when opening cases', () => {
    const state = makeState({
      money: 10,
      collectionRewards: [
        {
          id: 'case:starter_case',
          type: 'CaseDiscount',
          targetId: 'starter_case',
          bonus: 0.05,
          unlockedAt: Date.now(),
        },
      ],
    })
    const nextState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })

    expect(nextState.money).toBe(9.81)
    expect(nextState.statistics.moneySpent).toBe(0.19)
  })

  it('applies active event case discounts when opening cases', () => {
    const now = Date.now()
    const winterCases: GameState['activeEvents'][number] = {
      id: `WinterCases-${now}`,
      type: 'WinterCases',
      name: 'Winter Cases',
      description: 'Legacy event from an old save.',
      startTime: now,
      endTime: now + 60_000,
      effectSummary: 'Legacy event summary.',
      effects: {
        caseCostMultiplier: 0.9,
      },
      priority: 1,
    }
    const state = makeState({
      activeEvents: [winterCases],
      money: 10,
    })
    const nextState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })

    expect(nextState.money).toBe(9.82)
    expect(nextState.statistics.moneySpent).toBe(0.18)
    expect(nextState.activeEvents).toEqual([winterCases])
  })

  it('prevents duplicate manual events without clearing active state', () => {
    const now = Date.now()
    const nextState = gameReducer(makeState({
      activeEvents: [
        {
          id: `RetiredCaseWeek-${now}`,
          type: 'RetiredCaseWeek',
          name: 'Retired Case Week',
          description: 'Legacy event from an old save.',
          startTime: now,
          endTime: now + 60_000,
          effectSummary: 'Legacy event summary.',
          effects: {
            specialEventCaseIds: ['ultra_legacy_case'],
          },
          priority: 1,
        },
      ],
      specialEventCaseIds: ['ultra_legacy_case'],
    }), {
      type: 'TRIGGER_GAME_EVENT',
      eventType: 'RetiredCaseWeek',
      now,
    })

    expect(nextState.activeEvents).toHaveLength(1)
    expect(nextState.upcomingEvents).toEqual([])
    expect(nextState.eventHistory).toEqual([])
    expect(nextState.specialEventCaseIds).toEqual(['ultra_legacy_case'])
    expect(findUiEvent(nextState, 'game_event_started')).toBeUndefined()
    expect(nextState.lastError).toBe('That event is already active or scheduled.')
  })

  it('expires gameplay events into history and emits a notification', () => {
    const now = Date.now()
    const event: GameState['activeEvents'][number] = {
      id: `KnifeWeekend-${now}`,
      type: 'KnifeWeekend',
      name: 'Knife Weekend',
      description: 'Legacy event from an old save.',
      startTime: now,
      endTime: now + 1_000,
      effectSummary: 'Legacy event summary.',
      effects: {},
      priority: 1,
    }
    const state = makeState({ activeEvents: [event] })
    const nextState = gameReducer(state, {
      type: 'TICK_EVENTS',
      now: now + 1_000,
    })

    expect(nextState.activeEvents).toEqual([])
    expect(nextState.eventHistory[0]?.id).toBe(event.id)
    expect(findUiEvent(nextState, 'game_event_ended')).toBeDefined()
  })

  it('blocks locked item sales until the item is unlocked', () => {
    const item = makeItem({ isLocked: true })
    const state = makeState({
      money: 50,
      inventory: [item],
      marketValues: {
        ...defaultGameState.marketValues,
        [item.id]: 200,
      },
    })
    const blockedState = gameReducer(state, { type: 'SELL_ITEM', itemId: item.instanceId })

    expect(blockedState.money).toBe(50)
    expect(blockedState.inventory).toHaveLength(1)
    expect(blockedState.statistics.moneyEarned).toBe(0)
    expect(blockedState.statistics.itemsSold).toBe(0)
    expect(blockedState.lastError).toBe('Locked items cannot be sold unless unlocked.')
    expect(blockedState.uiEvents[0]?.type).toBe('item_sale_failed')

    const unlockedState = gameReducer(blockedState, {
      type: 'TOGGLE_ITEM_LOCK',
      itemId: item.instanceId,
    })
    const soldState = gameReducer(unlockedState, { type: 'SELL_ITEM', itemId: item.instanceId })

    expect(soldState.money).toBe(228.5)
    expect(soldState.inventory).toHaveLength(0)
    expect(soldState.statistics.itemsSold).toBe(1)
  })

  it('keeps collection history when an item is sold', () => {
    const item = makeItem()
    const collectionEntry = {
      skinId: item.id,
      foundWearConditions: [item.wear],
      bestFloat: item.floatValue,
      highestValue: item.marketValue,
      timesFound: 1,
      firstFoundAt: item.discoveredAt,
    }
    const state = makeState({
      money: 50,
      inventory: [item],
      collectionBook: [collectionEntry],
      marketValues: {
        ...defaultGameState.marketValues,
        [item.id]: 200,
      },
    })
    const nextState = gameReducer(state, { type: 'SELL_ITEM', itemId: item.instanceId })

    expect(nextState.inventory).toHaveLength(0)
    expect(nextState.collectionBook).toEqual([collectionEntry])
  })

  it('bulk sells only unlocked selected items and skips locked items', () => {
    const item = makeItem({ instanceId: 'item-1', id: 'test_skin' })
    const lockedItem = makeItem({
      id: 'locked_skin',
      instanceId: 'item-2',
      isLocked: true,
    })
    const cheapItem = makeItem({
      id: 'cheap_skin',
      instanceId: 'item-3',
    })
    const collectionEntry = {
      skinId: item.id,
      foundWearConditions: [item.wear],
      bestFloat: item.floatValue,
      highestValue: item.marketValue,
      timesFound: 2,
      firstFoundAt: item.discoveredAt,
    }
    const state = makeState({
      money: 50,
      inventory: [item, lockedItem, cheapItem],
      collectionBook: [collectionEntry],
      marketValues: {
        ...defaultGameState.marketValues,
        [item.id]: 200,
        [lockedItem.id]: 300,
        [cheapItem.id]: 10,
      },
    })
    const nextState = gameReducer(state, {
      type: 'SELL_ITEMS',
      itemIds: [item.instanceId, lockedItem.instanceId, cheapItem.instanceId],
    })

    expect(nextState.money).toBe(237.43)
    expect(nextState.inventory.map((inventoryItem) => inventoryItem.instanceId)).toEqual([
      lockedItem.instanceId,
    ])
    expect(nextState.statistics.moneyEarned).toBe(187.43)
    expect(nextState.statistics.itemsSold).toBe(2)
    expect(nextState.collectionBook).toEqual([collectionEntry])
    expect(nextState.lastError).toBe('1 locked item skipped.')
    expect(findUiEvent(nextState, 'items_sold')).toMatchObject({
      type: 'items_sold',
      itemCount: 2,
      salePrice: 187.43,
      skippedLockedCount: 1,
    })
  })

  it('does not bulk sell when every selected item is locked', () => {
    const lockedItem = makeItem({ isLocked: true })
    const state = makeState({
      money: 50,
      inventory: [lockedItem],
      marketValues: {
        ...defaultGameState.marketValues,
        [lockedItem.id]: 200,
      },
    })
    const nextState = gameReducer(state, {
      type: 'SELL_ITEMS',
      itemIds: [lockedItem.instanceId],
    })

    expect(nextState.money).toBe(50)
    expect(nextState.inventory).toEqual([lockedItem])
    expect(nextState.statistics.itemsSold).toBe(0)
    expect(nextState.lastError).toBe('Selected items are locked and cannot be sold.')
    expect(nextState.uiEvents[0]?.type).toBe('item_sale_failed')
  })

  it('requires a new confirmation when a bulk quote changes', () => {
    const item = makeItem({ instanceId: 'quoted-item' })
    const state = makeState({ money: 50, inventory: [item] })
    const nextState = gameReducer(state, { type: 'SELL_ITEMS', itemIds: [item.instanceId], expectedTotal: 0.01 })
    expect(nextState.money).toBe(50)
    expect(nextState.inventory).toHaveLength(1)
    expect(nextState.lastError).toContain('Instant Sale Total changed')
  })

  it('stores inventory value and history when an item is added', () => {
    const item = makeItem()
    const state = makeState({
      marketValues: {
        ...defaultGameState.marketValues,
        [item.id]: 200,
      },
    })
    const nextState = gameReducer(state, { type: 'ADD_ITEM', item })

    expect(nextState.inventoryValue).toBe(210)
    expect(nextState.inventoryValueHistory).toEqual([
      {
        timestamp: item.discoveredAt,
        value: 210,
      },
    ])
  })

  it('updates inventory value immediately when an item is sold', () => {
    const item = makeItem()
    const state = makeState({
      money: 50,
      inventory: [item],
      inventoryValue: 210,
      inventoryValueHistory: [
        {
          timestamp: Date.now() - 1_000,
          value: 210,
        },
      ],
      marketValues: {
        ...defaultGameState.marketValues,
        [item.id]: 200,
      },
    })
    const nextState = gameReducer(state, { type: 'SELL_ITEM', itemId: item.instanceId })

    expect(nextState.inventoryValue).toBe(0)
    expect(nextState.inventoryValueHistory[nextState.inventoryValueHistory.length - 1]).toEqual({
      timestamp: Date.now(),
      value: 0,
    })
  })

  it('updates inventory value when market prices change', () => {
    const item = makeItem()
    const state = makeState({
      inventory: [item],
      inventoryValue: 105,
      inventoryValueHistory: [
        {
          timestamp: Date.now() - 1_000,
          value: 105,
        },
      ],
      marketValues: {
        ...defaultGameState.marketValues,
        [item.id]: 100,
      },
    })
    const nextState = gameReducer(state, {
      type: 'UPDATE_MARKET_VALUE',
      skinId: item.id,
      value: 200,
    })

    expect(nextState.inventoryValue).toBe(210)
    expect(nextState.inventoryValueHistory[nextState.inventoryValueHistory.length - 1]).toEqual({
      timestamp: Date.now(),
      value: 210,
    })
  })

  it('trades 10 same-rarity unlocked skins into the next rarity', () => {
    const inputItems = makeTradeUpItems()
    const state = makeState({
      inventory: inputItems,
      collectionBook: [],
    })
    const nextState = gameReducer(state, {
      type: 'TRADE_UP',
      itemIds: inputItems.map((item) => item.instanceId),
    })
    const resultItem = nextState.inventory[0]

    expect(nextState.inventory).toHaveLength(1)
    expect(resultItem?.rarity).toBe(Rarity.Industrial)
    expect(resultItem?.caseIds).toContain('starter_case')
    expect(resultItem?.paintSeed).toBeGreaterThanOrEqual(0)
    expect(resultItem?.paintSeed).toBeLessThanOrEqual(1000)
    expect(resultItem?.pattern).toBeDefined()
    expect(nextState.collectionBook[0]).toMatchObject({
      skinId: resultItem?.id,
      timesFound: 1,
    })
    expect(nextState.statistics.tradeUpsCompleted).toBe(1)
    expect(nextState.career.specializations.tradeUps.currentRunXp).toBeGreaterThan(0)
    expect(nextState.career.recentEvents.filter((event) => event.type === 'trade-up')).toHaveLength(1)
    expect(findUiEvent(nextState, 'trade_up_completed')).toMatchObject({
      type: 'trade_up_completed',
      item: resultItem,
    })
    expect(nextState.inventoryValue).toBeGreaterThan(0)
    expect(nextState.ui.tradeUpHistory).toHaveLength(1)
    expect(nextState.ui.tradeUpHistory[0]).toMatchObject({
      inputItemIds: inputItems.map((item) => item.instanceId),
      outputItem: resultItem,
    })
    expect(nextState.ui.tradeUpHistory[0].profit).toBeCloseTo(
      nextState.ui.tradeUpHistory[0].outputValue - nextState.ui.tradeUpHistory[0].inputValue,
      2,
    )
  })

  it('executes a valid player contract even when its expected return is strongly negative', () => {
    const inputItems = makeTradeUpItems({ marketValue: 10_000 })
    const state = makeState({
      inventory: inputItems,
      marketValues: { ...defaultGameState.marketValues, p250_sand_dune: 10_000 },
    })
    const nextState = gameReducer(state, {
      type: 'TRADE_UP',
      itemIds: inputItems.map((item) => item.instanceId),
    })

    expect(nextState.statistics.tradeUpsCompleted).toBe(state.statistics.tradeUpsCompleted + 1)
    expect(nextState.inventory).toHaveLength(1)
    expect(nextState.ui.tradeUpHistory).toHaveLength(1)
    expect(nextState.ui.tradeUpHistory[0].profit).toBeLessThan(0)
  })

  it('maps trade-up output float from the average input float into the output range', () => {
    const inputItems = makeTradeUpItems().map((item, index) => ({
      ...item,
      floatValue: index % 2 === 0 ? 0.2 : 0.8,
      wear: index % 2 === 0 ? WearCondition.FieldTested : WearCondition.BattleScarred,
    }))
    const state = makeState({
      inventory: inputItems,
      collectionBook: [],
    })
    const nextState = gameReducer(state, {
      type: 'TRADE_UP',
      itemIds: inputItems.map((item) => item.instanceId),
    })
    const resultItem = nextState.inventory[0]

    expect(resultItem).toBeDefined()
    if (resultItem) {
      const outputMetadata = resultItem as SkinInstance & { minFloat?: number; maxFloat?: number }
      const minFloat = outputMetadata.minFloat ?? 0
      const maxFloat = outputMetadata.maxFloat ?? 1

      expect(resultItem.floatValue).toBeCloseTo(minFloat + 0.5 * (maxFloat - minFloat), 6)
    }
  })

  it('requires exactly 10 selected skins for a trade-up', () => {
    const inputItems = makeTradeUpItems().slice(0, 9)
    const state = makeState({
      inventory: inputItems,
    })
    const nextState = gameReducer(state, {
      type: 'TRADE_UP',
      itemIds: inputItems.map((item) => item.instanceId),
    })

    expect(nextState.inventory).toEqual(inputItems)
    expect(nextState.statistics.tradeUpsCompleted).toBe(0)
    expect(nextState.lastError).toBe('Select exactly 10 skins.')
  })

  it('prevents locked or favorited skins from being consumed in trade-ups', () => {
    const inputItems = makeTradeUpItems()
    const lockedItem = {
      ...inputItems[0],
      isLocked: true,
    }
    const favoritedItem = {
      ...inputItems[1],
      isFavorited: true,
    }
    const state = makeState({
      inventory: [lockedItem, favoritedItem, ...inputItems.slice(2)],
    })
    const nextState = gameReducer(state, {
      type: 'TRADE_UP',
      itemIds: state.inventory.map((item) => item.instanceId),
    })

    expect(nextState.inventory).toEqual(state.inventory)
    expect(nextState.statistics.tradeUpsCompleted).toBe(0)
    expect(nextState.lastError).toBe('Locked, favorited, or exceptional-pattern skins cannot be used in trade-ups.')
  })

  it('purchases Auto Opener and deducts the upgrade cost', () => {
    const state = makeState({ money: 500 })
    const nextState = gameReducer(state, {
      type: 'PURCHASE_AUTO_OPENER',
      caseId: 'starter_case',
      now: Date.now(),
    })

    expect(nextState.money).toBe(150)
    expect(nextState.automation.autoOpener).toMatchObject({
      caseId: 'starter_case',
      isEnabled: true,
      level: 1,
      lastOpenTime: Date.now(),
    })
    expect(nextState.statistics.moneySpent).toBe(350)
  })

  it('opens one selected case when Auto Opener reaches its interval', () => {
    const now = Date.now()
    const state = makeState({
      money: 10,
      automation: {
        ...defaultGameState.automation,
        autoOpener: {
          caseId: 'starter_case',
          intervalMs: 30_000,
          isEnabled: true,
          lastOpenTime: now - 30_000,
          level: 1,
          totalOpened: 0,
        },
      },
    })
    const nextState = gameReducer(state, { type: 'TICK_AUTOMATION', now })

    expect(nextState.money).toBe(9.8)
    expect(nextState.inventory).toHaveLength(1)
    expect(nextState.recentDrops).toHaveLength(1)
    expect(nextState.statistics.casesOpened).toBe(1)
    expect(nextState.automation.autoOpener).toMatchObject({
      isEnabled: true,
      lastOpenTime: now,
      totalOpened: 1,
    })
  })

  it('does not auto open early and pauses when the player lacks funds', () => {
    const now = Date.now()
    const activeAutomation = {
      autoOpener: {
        caseId: 'starter_case',
        intervalMs: 30_000,
        isEnabled: true,
        lastOpenTime: now - 10_000,
        level: 1,
        totalOpened: 0,
      },
    }
    const earlyState = makeState({
      money: 10,
      automation: {
        ...defaultGameState.automation,
        ...activeAutomation,
      },
    })
    const unchangedState = gameReducer(earlyState, { type: 'TICK_AUTOMATION', now })

    expect(unchangedState).toBe(earlyState)

    const brokeState = makeState({
      money: 0,
      automation: {
        ...defaultGameState.automation,
        autoOpener: {
          ...activeAutomation.autoOpener,
          lastOpenTime: now - 30_000,
        },
      },
    })
    const pausedState = gameReducer(brokeState, { type: 'TICK_AUTOMATION', now })

    expect(pausedState.statistics.casesOpened).toBe(0)
    expect(pausedState.automation.autoOpener.isEnabled).toBe(false)
    expect(pausedState.lastError).toBe('Auto Opener paused: not enough money.')
  })

  it('purchases and toggles automation modules', () => {
    const now = Date.now()
    const state = makeState({ money: 5_000 })
    const purchasedState = gameReducer(state, {
      type: 'PURCHASE_AUTOMATION_MODULE',
      moduleId: AutomationModuleId.CaseFarm,
      now,
    })
    const toggledState = gameReducer(purchasedState, {
      type: 'TOGGLE_AUTOMATION_MODULE',
      moduleId: AutomationModuleId.CaseFarm,
      now: now + 1_000,
    })

    expect(purchasedState.money).toBe(3_500)
    expect(purchasedState.statistics.moneySpent).toBe(1_500)
    expect(purchasedState.automation.modules[AutomationModuleId.CaseFarm]).toMatchObject({
      isEnabled: true,
      lastRunTime: now,
      level: 1,
    })
    expect(toggledState.automation.modules[AutomationModuleId.CaseFarm].isEnabled).toBe(false)
  })

  it('keeps newly purchased automation modules paused when every module slot is occupied', () => {
    const now = Date.now()
    const state = makeState({
      money: 100_000,
      automation: {
        ...defaultGameState.automation,
        modules: {
          ...defaultGameState.automation.modules,
          [AutomationModuleId.OpeningDesk]: {
            ...defaultGameState.automation.modules[AutomationModuleId.OpeningDesk],
            isEnabled: true,
            level: 1,
          },
          [AutomationModuleId.CaseFarm]: {
            ...defaultGameState.automation.modules[AutomationModuleId.CaseFarm],
            isEnabled: true,
            level: 1,
          },
        },
      },
    })
    const nextState = gameReducer(state, {
      type: 'PURCHASE_AUTOMATION_MODULE',
      moduleId: AutomationModuleId.MarketAnalyst,
      now,
    })

    expect(nextState.automation.modules[AutomationModuleId.MarketAnalyst]).toMatchObject({
      isEnabled: false,
      level: 1,
    })
    expect(nextState.lastError).toContain('Upgrade purchased')
  })

  it('archives legacy run-upgrade purchases without mutating saved levels', () => {
    const state = makeState({ money: 2_000 })
    const nextState = gameReducer(state, {
      type: 'PURCHASE_UPGRADE',
      upgradeId: UpgradeId.CaseContract,
      now: Date.now(),
    })

    expect(nextState.money).toBe(2_000)
    expect(nextState.upgrades[UpgradeId.CaseContract]).toBe(0)
    expect(nextState.statistics.moneySpent).toBe(0)
    expect(nextState.lastError).toContain('archived')
  })

  it('does not purchase upgrades past max level', () => {
    const state = makeState({
      money: 100_000,
      upgrades: {
        ...defaultGameState.upgrades,
        [UpgradeId.CaseContract]: 5,
      },
    })
    const nextState = gameReducer(state, {
      type: 'PURCHASE_UPGRADE',
      upgradeId: UpgradeId.CaseContract,
      now: Date.now(),
    })

    expect(nextState.money).toBe(100_000)
    expect(nextState.upgrades[UpgradeId.CaseContract]).toBe(5)
    expect(nextState.lastError).toContain('archived')
  })

  it('does not spend legacy upgrade points after the Career migration', () => {
    const lockedState = gameReducer(makeState({
      money: 100_000,
      upgradePoints: 10,
    }), {
      type: 'PURCHASE_UPGRADE',
      upgradeId: UpgradeId.RarityLuck,
      now: Date.now(),
    })
    const brokeState = gameReducer(makeState({
      money: 100_000,
      prestigeLevel: 1,
      upgradePoints: 0,
    }), {
      type: 'PURCHASE_UPGRADE',
      upgradeId: UpgradeId.RarityLuck,
      now: Date.now(),
    })
    const purchasedState = gameReducer(makeState({
      money: 100_000,
      prestigeLevel: 1,
      upgradePoints: 2,
    }), {
      type: 'PURCHASE_UPGRADE',
      upgradeId: UpgradeId.RarityLuck,
      now: Date.now(),
    })

    expect(lockedState.upgrades[UpgradeId.RarityLuck]).toBe(0)
    expect(lockedState.lastError).toContain('archived')
    expect(brokeState.upgrades[UpgradeId.RarityLuck]).toBe(0)
    expect(brokeState.lastError).toContain('archived')
    expect(purchasedState.upgrades[UpgradeId.RarityLuck]).toBe(0)
    expect(purchasedState.upgradePoints).toBe(2)
  })

  it('prestiges an eligible run and resets run progress while preserving permanent progress', () => {
    const item = makeItem()
    const state = makePrestigeEligible({
      money: 123,
      inventory: [item],
      inventoryValue: 1_000_000,
      casesUnlocked: ['starter_case', 'fracture_style_case', 'revolution_style_case'],
      upgrades: {
        ...defaultGameState.upgrades,
        [UpgradeId.CaseContract]: 2,
      },
      automation: {
        ...defaultGameState.automation,
        autoOpener: {
          ...defaultGameState.automation.autoOpener,
          isEnabled: true,
          level: 2,
        },
      },
      skillPoints: 1,
      upgradePoints: 5,
      learnedSkillNodeIds: [SkillNodeId.SellSpecialist],
      collectionBook: [
        {
          skinId: item.id,
          foundWearConditions: [item.wear],
          bestFloat: item.floatValue,
          highestValue: item.marketValue,
          timesFound: 1,
          firstFoundAt: item.discoveredAt,
        },
      ],
      statistics: {
        ...defaultGameState.statistics,
        casesOpened: 25_000,
        moneyEarned: 500_000,
        moneySpent: 250_000,
        dropsByRarity: { ...defaultDropsByRarity },
      },
    })
    const stateWithAchievements = {
      ...state,
      achievements: [
        { id: 'first_case_opened', isClaimed: true, unlockedAt: 1, scope: 'lifetime' },
        { id: 'run_cases_250', isClaimed: true, unlockedAt: 2, scope: 'currentRun', runId: state.career.runId },
      ],
    } satisfies GameState
    const nextState = gameReducer(stateWithAchievements, prestigeAction(stateWithAchievements))

    expect(nextState.money).toBe(defaultGameState.money)
    expect(nextState.inventory).toEqual([])
    expect(nextState.casesUnlocked).toEqual(defaultGameState.casesUnlocked)
    expect(nextState.upgrades).toEqual(defaultGameState.upgrades)
    expect(nextState.automation).toEqual(defaultGameState.automation)
    expect(nextState.collectionBook).toHaveLength(1)
    expect(nextState.prestigeLevel).toBe(1)
    expect(nextState.achievementLifetime.casesOpened).toBe(25_000)
    expect(nextState.achievementLifetime.moneySpent).toBe(250_000)
    expect(nextState.statistics.casesOpened).toBe(0)
    expect(nextState.prestigePoints).toBeGreaterThanOrEqual(4)
    expect(nextState.skillPoints).toBe(1)
    expect(nextState.upgradePoints).toBe(0)
    expect(nextState.learnedSkillNodeIds).toEqual([SkillNodeId.SellSpecialist])
    expect(nextState.achievements).toContainEqual(expect.objectContaining({ id: 'first_case_opened', isClaimed: true }))
    expect(nextState.achievements.some((entry) => entry.id === 'run_cases_250')).toBe(false)
    expect(nextState.achievements).toContainEqual(expect.objectContaining({
      id: 'first_prestige',
      isClaimed: false,
      unlockedAt: Date.now(),
      scope: 'lifetime',
    }))
  })

  it('blocks prestige before thresholds are reached', () => {
    const state = makeState({
      inventoryValue: 1_000,
      statistics: {
        ...defaultGameState.statistics,
        moneyEarned: 1_000,
        dropsByRarity: { ...defaultDropsByRarity },
      },
    })
    const nextState = gameReducer(state, prestigeAction(state))

    expect(nextState.prestigeLevel).toBe(0)
    expect(nextState.lastError).toBe('Reach Career Level 25.')
  })

  it('blocks retired prestige bonus purchases without spending points', () => {
    const purchasedState = gameReducer(makeState({ prestigePoints: 3 }), {
      type: 'PURCHASE_PRESTIGE_BONUS',
      bonusId: PrestigeBonusId.SellValue,
      now: Date.now(),
    })

    expect(purchasedState.prestigePoints).toBe(3)
    expect(purchasedState.prestigeBonuses[PrestigeBonusId.SellValue]).toBe(0)
    expect(purchasedState.lastError).toBe(
      'Legacy Prestige bonuses were retired in save v38. Use the permanent perk tree.',
    )
  })

  it('Opening Desk opens a batch on its slower interval', () => {
    const now = Date.now()
    const state = makeState({
      money: 10,
      automation: {
        ...defaultGameState.automation,
        autoOpener: {
          ...defaultGameState.automation.autoOpener,
          caseId: 'starter_case',
        },
        modules: {
          ...defaultGameState.automation.modules,
          [AutomationModuleId.OpeningDesk]: {
            ...defaultGameState.automation.modules[AutomationModuleId.OpeningDesk],
            isEnabled: true,
            lastRunTime: now - 90_000,
            level: 1,
          },
        },
      },
    })
    const nextState = gameReducer(state, { type: 'TICK_AUTOMATION', now })

    expect(nextState.money).toBe(9.6)
    expect(nextState.inventory).toHaveLength(2)
    expect(nextState.statistics.casesOpened).toBe(2)
    expect(nextState.automation.modules[AutomationModuleId.OpeningDesk]).toMatchObject({
      isEnabled: true,
      lastRunTime: now,
      totalGenerated: 2,
      totalRuns: 1,
    })
  })

  it('Case Farm generates passive money when enabled', () => {
    const now = Date.now()
    const state = makeState({
      money: 10,
      casesUnlocked: ['starter_case', 'fracture_style_case', 'revolution_style_case'],
      automation: {
        ...defaultGameState.automation,
        modules: {
          ...defaultGameState.automation.modules,
          [AutomationModuleId.CaseFarm]: {
            ...defaultGameState.automation.modules[AutomationModuleId.CaseFarm],
            isEnabled: true,
            lastRunTime: now - 10_000,
            level: 2,
          },
        },
      },
    })
    const nextState = gameReducer(state, { type: 'TICK_AUTOMATION', now })

    expect(nextState.money).toBe(12.8)
    expect(nextState.automation.modules[AutomationModuleId.CaseFarm]).toMatchObject({
      lastRunTime: now,
      totalGenerated: 2.8,
      totalRuns: 1,
    })
  })

  it('Market Analyst does not boost Instant Sell proceeds', () => {
    const item = makeItem()
    const state = makeState({
      money: 50,
      inventory: [item],
      marketValues: {
        ...defaultGameState.marketValues,
        [item.id]: 100,
      },
      automation: {
        ...defaultGameState.automation,
        modules: {
          ...defaultGameState.automation.modules,
          [AutomationModuleId.MarketAnalyst]: {
            ...defaultGameState.automation.modules[AutomationModuleId.MarketAnalyst],
            isEnabled: true,
            level: 3,
          },
        },
      },
    })
    const soldState = gameReducer(state, { type: 'SELL_ITEM', itemId: item.instanceId })

    expect(soldState.money).toBe(139.25)
    expect(soldState.statistics.moneyEarned).toBe(89.25)
  })

  it('does not apply archived upgrade sell bonuses', () => {
    const item = makeItem()
    const state = makeState({
      money: 50,
      inventory: [item],
      marketValues: {
        ...defaultGameState.marketValues,
        [item.id]: 200,
      },
      upgrades: {
        ...defaultGameState.upgrades,
        [UpgradeId.MarketSignal]: 2,
      },
    })
    const soldState = gameReducer(state, { type: 'SELL_ITEM', itemId: item.instanceId })

    expect(soldState.money).toBe(228.5)
    expect(soldState.statistics.moneyEarned).toBe(178.5)
  })

  it('does not apply retired prestige sale bonuses', () => {
    const item = makeItem()
    const state = makeState({
      money: 50,
      inventory: [item],
      marketValues: {
        ...defaultGameState.marketValues,
        [item.id]: 200,
      },
      prestigeBonuses: {
        ...defaultGameState.prestigeBonuses,
        [PrestigeBonusId.SellValue]: 2,
      },
    })
    const soldState = gameReducer(state, { type: 'SELL_ITEM', itemId: item.instanceId })

    expect(soldState.money).toBe(228.5)
    expect(soldState.statistics.moneyEarned).toBe(178.5)
  })

  it('does not apply archived upgrade case discounts', () => {
    const state = makeState({
      money: 10,
      upgrades: {
        ...defaultGameState.upgrades,
        [UpgradeId.CaseContract]: 5,
      },
    })
    const nextState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })

    expect(nextState.money).toBe(9.8)
    expect(nextState.statistics.moneySpent).toBe(0.2)
  })

  it('neutralizes legacy case discounts and uses bounded new Prestige starting cash', () => {
    const discountedState = gameReducer(makeState({
      money: 10,
      prestigeBonuses: {
        ...defaultGameState.prestigeBonuses,
        [PrestigeBonusId.CaseDiscount]: 2,
      },
    }), {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })
    const prestigeState = makePrestigeEligible({
      inventoryValue: 1_000_000,
      prestigeBonuses: {
        ...defaultGameState.prestigeBonuses,
        [PrestigeBonusId.StartingMoney]: 2,
      },
      statistics: {
        ...defaultGameState.statistics,
        casesOpened: 25_000,
        moneyEarned: 500_000,
        moneySpent: 250_000,
        dropsByRarity: { ...defaultDropsByRarity },
      },
    })
    const prestigedState = gameReducer(prestigeState, prestigeAction(prestigeState))

    expect(discountedState.money).toBe(9.8)
    expect(discountedState.statistics.moneySpent).toBe(0.2)
    expect(prestigedState.money).toBe(100)
  })

  it('does not apply archived automation-speed upgrades', () => {
    const now = Date.now()
    const state = makeState({
      money: 10,
      upgrades: {
        ...defaultGameState.upgrades,
        [UpgradeId.AutomationServos]: 1,
      },
      automation: {
        ...defaultGameState.automation,
        autoOpener: {
          caseId: 'starter_case',
          intervalMs: 30_000,
          isEnabled: true,
          lastOpenTime: now - 28_500,
          level: 1,
          totalOpened: 0,
        },
      },
    })
    const nextState = gameReducer(state, { type: 'TICK_AUTOMATION', now })

    expect(nextState.statistics.casesOpened).toBe(0)
    expect(nextState.automation.autoOpener.totalOpened).toBe(0)
  })

  it('does not apply retired prestige automation speed bonuses', () => {
    const now = Date.now()
    const state = makeState({
      money: 10,
      prestigeBonuses: {
        ...defaultGameState.prestigeBonuses,
        [PrestigeBonusId.AutomationSpeed]: 1,
      },
      automation: {
        ...defaultGameState.automation,
        autoOpener: {
          caseId: 'starter_case',
          intervalMs: 30_000,
          isEnabled: true,
          lastOpenTime: now - 28_800,
          level: 1,
          totalOpened: 0,
        },
      },
    })
    const nextState = gameReducer(state, { type: 'TICK_AUTOMATION', now })

    expect(nextState.statistics.casesOpened).toBe(0)
    expect(nextState.automation.autoOpener.totalOpened).toBe(0)
  })

  it('archives legacy skill-tree purchases without spending points', () => {
    const rootState = gameReducer(makeState({ skillPoints: 2 }), {
      type: 'LEARN_SKILL_NODE',
      nodeId: SkillNodeId.SellSpecialist,
      now: Date.now(),
    })
    const lockedState = gameReducer(makeState({ skillPoints: 3 }), {
      type: 'LEARN_SKILL_NODE',
      nodeId: SkillNodeId.TradeUpEdge,
      now: Date.now(),
    })
    const duplicateState = gameReducer(rootState, {
      type: 'LEARN_SKILL_NODE',
      nodeId: SkillNodeId.SellSpecialist,
      now: Date.now(),
    })

    expect(rootState.skillPoints).toBe(2)
    expect(rootState.learnedSkillNodeIds).toEqual([])
    expect(rootState.lastError).toContain('archived')
    expect(lockedState.learnedSkillNodeIds).toEqual([])
    expect(lockedState.lastError).toContain('archived')
    expect(duplicateState.skillPoints).toBe(2)
    expect(duplicateState.lastError).toContain('archived')
  })

  it('does not apply archived skill sell bonuses', () => {
    const item = makeItem()
    const state = makeState({
      money: 50,
      inventory: [item],
      learnedSkillNodeIds: [SkillNodeId.SellSpecialist],
      marketValues: {
        ...defaultGameState.marketValues,
        [item.id]: 200,
      },
    })
    const soldState = gameReducer(state, { type: 'SELL_ITEM', itemId: item.instanceId })

    expect(soldState.money).toBe(228.5)
    expect(soldState.statistics.moneyEarned).toBe(178.5)
  })

  it('does not apply archived skill automation speed bonuses', () => {
    const now = Date.now()
    const state = makeState({
      money: 10,
      learnedSkillNodeIds: [SkillNodeId.BulkAutomation],
      automation: {
        ...defaultGameState.automation,
        autoOpener: {
          caseId: 'starter_case',
          intervalMs: 30_000,
          isEnabled: true,
          lastOpenTime: now - 28_500,
          level: 1,
          totalOpened: 0,
        },
      },
    })
    const nextState = gameReducer(state, { type: 'TICK_AUTOMATION', now })

    expect(nextState.statistics.casesOpened).toBe(0)
    expect(nextState.automation.autoOpener.totalOpened).toBe(0)
  })

  it('does not apply archived Prestige Scholar bonuses', () => {
    const state = makePrestigeEligible({
      inventoryValue: 1_000_000,
      learnedSkillNodeIds: [SkillNodeId.PrestigeScholar],
      statistics: {
        ...defaultGameState.statistics,
        casesOpened: 25_000,
        moneyEarned: 500_000,
        moneySpent: 250_000,
        dropsByRarity: { ...defaultDropsByRarity },
      },
    })
    const nextState = gameReducer(state, prestigeAction(state))

    expect(nextState.prestigePoints).toBeGreaterThanOrEqual(4)
    expect(nextState.skillPoints).toBe(0)
    expect(nextState.learnedSkillNodeIds).toEqual([SkillNodeId.PrestigeScholar])
  })

  it('includes cash challenges in cumulative earnings exactly once on an automatic opening claim', () => {
    const now = Date.now()
    const dailyRewards = createDefaultDailyRewardsState(now)
    dailyRewards.challenges = [makeDailyChallenge({
      id:'cash-open', type:DailyChallengeType.OpenCases, target:1, progress:0, reward:{money:2},
    })]
    const state=makeState({dailyRewards})
    const after=playerReducer(state,{type:'OPEN_CASE',payload:{caseId:'starter_case'}})
    expect(after.dailyRewards.challenges[0].isClaimed).toBe(true)
    const repeat=playerReducer(after,{type:'CLAIM_DAILY_CHALLENGE',challengeId:'cash-open',now})
    expect(repeat.money).toBe(after.money)
    expect(repeat.statistics.moneyEarned-state.statistics.moneyEarned).toBe(2)
  })

  it('claims a daily reward once per local day', () => {
    const now = Date.now()
    const state = makeState({
      money: 0,
      dailyRewards: createDefaultDailyRewardsState(now),
    })

    const claimedState = gameReducer(state, { type: 'CLAIM_DAILY_REWARD', now })
    const repeatedState = gameReducer(claimedState, { type: 'CLAIM_DAILY_REWARD', now })

    expect(claimedState.money).toBe(1)
    expect(repeatedState.statistics.moneyEarned-state.statistics.moneyEarned).toBe(1)
    expect(claimedState.dailyRewards.openingCredits).toBe(2)
    expect(claimedState.dailyRewards.streak).toBe(1)
    expect(claimedState.dailyRewards.lastClaimDayKey).toBe(getLocalDayKey(now))
    expect(findUiEvent(claimedState, 'daily_reward_claimed')).toBeDefined()
    expect(repeatedState.money).toBe(1)
    expect(repeatedState.lastError).toBe('Daily reward already claimed today.')
  })

  it('spends restricted opening funds before wallet cash without creating cash', () => {
    const now = Date.now()
    const state = makeState({
      money: 0.13,
      dailyRewards: {
        ...createDefaultDailyRewardsState(now),
        openingCredits: 1,
      },
    })

    const openedState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case', now, openingEventId: 'credit-open' },
    })

    expect(openedState.inventory).toHaveLength(1)
    expect(openedState.money).toBe(0.13)
    expect(openedState.dailyRewards.openingCredits).toBe(2.3)
    expect(openedState.statistics.moneySpent).toBe(0)
    expect(openedState.economyLedger.recentTransactions.at(-1)).toMatchObject({ moneyDelta: 0 })
  })

  it('uses remaining opening funds once across an affordable batch', () => {
    const now = Date.now()
    const state = makeState({
      money: 0.3,
      dailyRewards: { ...createDefaultDailyRewardsState(now), openingCredits: 0.25 },
    })
    const action = { type: 'OPEN_CASE' as const, payload: { caseId: 'starter_case', quantity: 3, now, openingEventId: 'funded-batch' } }
    const opened = gameReducer(state, action)

    expect(opened.inventory).toHaveLength(2)
    expect(opened.money).toBe(0.15)
    expect(opened.dailyRewards.openingCredits).toBe(1.5)
    expect(opened.statistics.moneySpent).toBe(0.15)
    const opening = opened.uiEvents.find((event) => event.type === 'case_opening_started')
    expect(opening).toMatchObject({ cashCost: 0.15, openingFundsUsed: 0.25, fullCost: 0.4 })
    expect(gameReducer(opened, action)).toEqual(opened)
  })

  it('does not convert restricted opening funds into unrestricted spending cash', () => {
    const state = makeState({ money: 0, dailyRewards: { ...createDefaultDailyRewardsState(), openingCredits: 20 } })
    const after = gameReducer(state, { type: 'SPEND_MONEY', amount: 1 })
    expect(after.dailyRewards.openingCredits).toBe(20)
    expect(after.money).toBe(0)
    expect(after.lastError).toContain('Not enough money')
  })

  it('continues daily streaks from yesterday and grants the day-two case discount', () => {
    const now = Date.now()
    const state = makeState({
      dailyRewards: {
        ...createDefaultDailyRewardsState(now),
        streak: 1,
        lastClaimDayKey: getPreviousLocalDayKey(now),
      },
    })

    const nextState = gameReducer(state, { type: 'CLAIM_DAILY_REWARD', now })

    expect(nextState.dailyRewards.streak).toBe(2)
    expect(nextState.dailyRewards.caseDiscountBuff).toMatchObject({
      percent: 0.05,
    })
  })

  it('updates open, sell, and rarity daily challenge progress from gameplay actions', () => {
    const now = Date.now()
    const dailyRewards = {
      ...createDefaultDailyRewardsState(now),
      challenges: [
        makeDailyChallenge({
          id: 'open',
          type: DailyChallengeType.OpenCases,
          target: 1,
          progress: 0,
        }),
        makeDailyChallenge({
          id: 'sell',
          type: DailyChallengeType.SellValue,
          target: 10,
          progress: 0,
        }),
        makeDailyChallenge({
          id: 'rarity',
          type: DailyChallengeType.ObtainRarity,
          rarity: Rarity.Consumer,
          target: 1,
          progress: 0,
        }),
      ],
    }
    const state = makeState({
      money: 10,
      dailyRewards,
    })

    const openedState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case' },
    })
    const itemToSell = makeItem({
      instanceId: 'daily-sell-item',
      marketValue: 10,
      discoveredAt: now,
    })
    const soldState = gameReducer({
      ...openedState,
      inventory: [itemToSell, ...openedState.inventory],
      marketValues: {
        ...openedState.marketValues,
        [itemToSell.id]: 10,
      },
    }, { type: 'SELL_ITEM', itemId: itemToSell.instanceId })

    expect(openedState.dailyRewards.challenges.find((challenge) => challenge.id === 'open')?.progress).toBe(1)
    expect(openedState.dailyRewards.challenges.find((challenge) => challenge.id === 'rarity')?.progress).toBe(1)
    expect(soldState.dailyRewards.challenges.find((challenge) => challenge.id === 'sell')?.progress).toBe(8.93)
  })

  it('claims completed daily challenge rewards and blocks repeated claims', () => {
    const now = Date.now()
    const completedChallenge = makeDailyChallenge({
      id: 'completed',
      target: 3,
      progress: 3,
      reward: { money: 12, openingCredits: 2, caseDiscountPercent: 0.05, durationMs: 60_000 },
    })
    const state = makeState({
      money: 0,
      dailyRewards: {
        ...createDefaultDailyRewardsState(now),
        challenges: [completedChallenge],
      },
    })

    const claimedState = gameReducer(state, {
      type: 'CLAIM_DAILY_CHALLENGE',
      challengeId: completedChallenge.id,
      now,
    })
    const repeatedState = gameReducer(claimedState, {
      type: 'CLAIM_DAILY_CHALLENGE',
      challengeId: completedChallenge.id,
      now,
    })

    expect(claimedState.money).toBe(12)
    expect(repeatedState.statistics.moneyEarned-state.statistics.moneyEarned).toBe(12)
    expect(claimedState.dailyRewards.openingCredits).toBe(2)
    expect(claimedState.dailyRewards.caseDiscountBuff).toMatchObject({ percent: 0.05 })
    expect(claimedState.dailyRewards.challenges[0]?.isClaimed).toBe(true)
    expect(findUiEvent(claimedState, 'daily_challenge_claimed')).toBeDefined()
    expect(repeatedState.money).toBe(12)
    expect(repeatedState.dailyRewards.openingCredits).toBe(2)
    expect(repeatedState.lastError).toBe('Daily challenge is not ready to claim.')
  })

  it('rerolls one unclaimed daily challenge for free each day', () => {
    const now = Date.now()
    const dailyRewards = createDefaultDailyRewardsState(now)
    const firstChallengeId = dailyRewards.challenges[0]?.id ?? ''
    const state = makeState({ dailyRewards })

    const rerolledState = gameReducer(state, {
      type: 'REROLL_DAILY_CHALLENGE',
      challengeId: firstChallengeId,
      now,
    })
    const blockedState = gameReducer(rerolledState, {
      type: 'REROLL_DAILY_CHALLENGE',
      challengeId: rerolledState.dailyRewards.challenges[1]?.id ?? '',
      now,
    })

    expect(rerolledState.dailyRewards.freeRerollsUsed).toBe(1)
    expect(rerolledState.dailyRewards.challenges[0]?.id).not.toBe(firstChallengeId)
    expect(findUiEvent(rerolledState, 'daily_challenge_rerolled')).toBeDefined()
    expect(blockedState.dailyRewards.freeRerollsUsed).toBe(1)
    expect(blockedState.lastError).toBe('No free daily challenge rerolls remain.')
  })

  it('updates settings without replacing untouched preferences', () => {
    const state = makeState()
    const nextState = gameReducer(state, {
      type: 'UPDATE_SETTINGS',
      settings: {
        autoSellNotificationsEnabled: false,
        theme: 'light',
      },
    })

    expect(nextState.settings.autoSellNotificationsEnabled).toBe(false)
    expect(nextState.settings.theme).toBe('light')
    expect(nextState.settings.soundEnabled).toBe(defaultGameState.settings.soundEnabled)
    expect(nextState.settings.rarityColors).toEqual(defaultGameState.settings.rarityColors)
  })

  it('prevents spend underflow and reports a friendly error', () => {
    const state = makeState({ money: 2 })
    const nextState = gameReducer(state, { type: 'SPEND_MONEY', amount: 5 })

    expect(nextState.money).toBe(2)
    expect(nextState.lastError).toBe('Not enough money.')
  })

  it('clamps money increases to the supported currency range', () => {
    const state = makeState({ money: 10 })
    const nextState = gameReducer(state, { type: 'ADD_MONEY', amount: Number.MAX_SAFE_INTEGER })
    const invalidState = gameReducer(state, { type: 'ADD_MONEY', amount: Number.POSITIVE_INFINITY })

    expect(nextState.money).toBe(MAX_CURRENCY_VALUE)
    expect(invalidState.money).toBe(10)
  })

  it('awards exactly three dollars for poop cleaning from zero money', () => {
    const state = makeState({ money: 0 })
    const nextState = gameReducer(state, {
      type: 'COMPLETE_POOP_CLEANING',
      now: 1_782_216_000_000,
    })

    expect(nextState.money).toBe(3)
    expect(nextState.lastPoopCleaningAt).toBe(1_782_216_000_000)
    expect(nextState.statistics.moneyEarned).toBe(3)
    expect(nextState.statistics.itemSaleRevenue).toBe(0)
    expect(findUiEvent(nextState, 'minigame_completed')).toMatchObject({
      name: 'Poop Cleaning',
      reward: 3,
      createdAt: 1_782_216_000_000,
    })
  })

  it('blocks repeated poop cleaning rewards during the three-minute cooldown', () => {
    const completedAt = 1_782_216_000_000
    const state = makeState({
      money: 10,
      lastPoopCleaningAt: completedAt,
      statistics: {
        ...defaultGameState.statistics,
        moneyEarned: 10,
        dropsByRarity: { ...defaultDropsByRarity },
      },
    })
    const blockedState = gameReducer(state, {
      type: 'COMPLETE_POOP_CLEANING',
      now: completedAt + 179_000,
    })
    const allowedState = gameReducer(state, {
      type: 'COMPLETE_POOP_CLEANING',
      now: completedAt + 180_000,
    })

    expect(blockedState.money).toBe(10)
    expect(blockedState.lastPoopCleaningAt).toBe(completedAt)
    expect(blockedState.lastError).toBe('Poop Cleaning is still on cooldown.')
    expect(allowedState.money).toBe(13)
    expect(allowedState.lastPoopCleaningAt).toBe(completedAt + 180_000)
  })

  it('rewards each Work mini-game through the reducer and stores separate cooldowns', () => {
    const completedAt = 1_782_216_000_000
    const afterPoop = gameReducer(makeState({ money: 0 }), {
      type: 'COMPLETE_WORK_MINIGAME',
      gameId: 'poopCleaning',
      now: completedAt,
    })
    const afterBoxes = gameReducer(afterPoop, {
      type: 'COMPLETE_WORK_MINIGAME',
      gameId: 'sortBoxes',
      now: completedAt,
    })

    expect(afterBoxes.money).toBe(23)
    expect(afterBoxes.workMiniGameCooldowns).toMatchObject({
      poopCleaning: completedAt,
      sortBoxes: completedAt,
    })
    expect(afterBoxes.lastPoopCleaningAt).toBe(completedAt)
    expect(afterBoxes.statistics.moneyEarned).toBe(23)
  })

  it('rewards each expansion game exactly once and records separate cooldowns', () => {
    const completedAt = 1_782_216_000_000
    const games = ['diamondMiner', 'packageDelivery', 'warehouseRush', 'musicQuiz'] as const
    let state = makeState({ money: 0 })

    for (const gameId of games) {
      const completed = gameReducer(state, { type: 'COMPLETE_WORK_MINIGAME', gameId, now: completedAt, performance: 1 })
      const replayed = gameReducer(completed, { type: 'COMPLETE_WORK_MINIGAME', gameId, now: completedAt + 1, performance: 1 })
      expect(replayed.money).toBe(completed.money)
      expect(replayed.workMiniGameCooldowns[gameId]).toBe(completedAt)
      state = replayed
    }

    expect(state.statistics.workJobsCompleted).toBe(4)
    expect(state.money).toBeCloseTo(85.6)
  })

  it('does not apply archived upgrade or skill modifiers to Work rewards', () => {
    const completedAt = 1_782_216_000_000
    const state = makeState({
      money: 0,
      upgrades: {
        ...defaultGameState.upgrades,
        [UpgradeId.ClickIncome]: 1,
      },
      learnedSkillNodeIds: ['minigame_1' as SkillNodeId],
    })
    const nextState = gameReducer(state, {
      type: 'COMPLETE_WORK_MINIGAME',
      gameId: 'poopCleaning',
      now: completedAt,
    })

    expect(nextState.money).toBe(3)
    expect(nextState.statistics.moneyEarned).toBe(3)
  })

  it('blocks duplicate Work mini-game rewards during their own cooldown', () => {
    const completedAt = 1_782_216_000_000
    const state = makeState({
      money: 20,
      workMiniGameCooldowns: {
        sortBoxes: completedAt,
      },
    })
    const blockedState = gameReducer(state, {
      type: 'COMPLETE_WORK_MINIGAME',
      gameId: 'sortBoxes',
      now: completedAt + 19 * 60 * 1_000,
    })
    const allowedState = gameReducer(state, {
      type: 'COMPLETE_WORK_MINIGAME',
      gameId: 'sortBoxes',
      now: completedAt + 20 * 60 * 1_000,
    })

    expect(blockedState.money).toBe(20)
    expect(blockedState.lastError).toBe('Sort Boxes is still on cooldown.')
    expect(allowedState.money).toBe(40)
  })

  it('caps skill-job performance rewards and records best scores exactly once', () => {
    const completedAt = 1_782_216_000_000
    const first = gameReducer(makeState({ money: 0 }), {
      type: 'COMPLETE_WORK_MINIGAME',
      gameId: 'precisionStrike',
      now: completedAt,
      performance: 100,
    })
    const duplicate = gameReducer(first, {
      type: 'COMPLETE_WORK_MINIGAME',
      gameId: 'precisionStrike',
      now: completedAt + 1,
      performance: 100,
    })

    expect(first.money).toBe(13.5)
    expect(first.statistics.workJobsCompleted).toBe(1)
    expect(first.statistics.bestPrecisionScore).toBe(1)
    expect(duplicate.money).toBe(13.5)
    expect(duplicate.statistics.workJobsCompleted).toBe(1)
    expect(duplicate.lastError).toBe('Precision Strike is still on cooldown.')
  })

  it('rejects duplicate inventory instance ids', () => {
    const item = makeItem({ instanceId: 'duplicate-item' })
    const state = makeState({ inventory: [item] })
    const nextState = gameReducer(state, { type: 'ADD_ITEM', item })

    expect(nextState.inventory).toHaveLength(1)
    expect(nextState.lastError).toBe('Item already exists in inventory.')
  })

  it('blocks paid case openings before charging when inventory is full', () => {
    const inventory = Array.from({ length: 250 }, (_, index) => makeItem({
      instanceId: `full-${index}`,
    }))
    const state = makeState({ inventory, money: 10 })
    const nextState = gameReducer(state, {
      type: 'OPEN_CASE',
      payload: { caseId: 'starter_case', now: 1_782_216_000_000 },
    })

    expect(nextState.money).toBe(10)
    expect(nextState.inventory).toHaveLength(250)
    expect(nextState.statistics.casesOpened).toBe(0)
    expect(nextState.lastError).toContain('Inventory is full')
  })

  it('generates and purchases Auction House deals exactly once', () => {
    const now = 1_782_216_000_000
    const state = makeState({
      money: 10_000,
      automation: {
        ...defaultGameState.automation,
        auctionHouse: {
          deals: [],
          lastRefreshTime: 0,
          nextRefreshTime: 0,
        },
        modules: {
          ...defaultGameState.automation.modules,
          [AutomationModuleId.AuctionHouse]: {
            ...defaultGameState.automation.modules[AutomationModuleId.AuctionHouse],
            isEnabled: true,
            level: 1,
          },
        },
      },
    })
    const generated = gameReducer(state, {
      type: 'TICK_AUTOMATION',
      now,
      prng: () => 0.5,
    })
    const deal = generated.automation.auctionHouse.deals[0]

    expect(deal).toBeDefined()
    expect(deal.item.paintSeed).toBeGreaterThanOrEqual(0)
    expect(deal.item.paintSeed).toBeLessThanOrEqual(1000)
    expect(deal.item.pattern).toBeDefined()

    const purchased = gameReducer(generated, {
      type: 'PURCHASE_AUCTION_DEAL',
      dealId: deal.id,
      now: now + 1,
    })
    const repeated = gameReducer(purchased, {
      type: 'PURCHASE_AUCTION_DEAL',
      dealId: deal.id,
      now: now + 2,
    })

    expect(purchased.inventory).toHaveLength(1)
    expect(purchased.money).toBe(generated.money - deal.price)
    expect(purchased.statistics.auctionPurchases).toBe(1)
    expect(repeated.inventory).toHaveLength(1)
    expect(repeated.money).toBe(purchased.money)
    expect(repeated.statistics.auctionPurchases).toBe(1)
  })

  it('does not add Auction House offer slots from archived skills', () => {
    const now = 1_782_216_000_000
    const state = makeState({
      money: 10_000,
      learnedSkillNodeIds: [SkillNodeId.BulkAutomation],
      automation: {
        ...defaultGameState.automation,
        auctionHouse: { deals: [], lastRefreshTime: 0, nextRefreshTime: 0 },
        modules: {
          ...defaultGameState.automation.modules,
          [AutomationModuleId.AuctionHouse]: {
            ...defaultGameState.automation.modules[AutomationModuleId.AuctionHouse],
            isEnabled: true,
            level: 1,
          },
        },
      },
    })
    const generated = gameReducer(state, {
      type: 'TICK_AUTOMATION',
      now,
      prng: () => 0.5,
    })

    expect(generated.automation.auctionHouse.deals).toHaveLength(1)
  })

  it('sanitizes invalid market values before storing them', () => {
    const state = makeState({
      marketValues: {
        test_skin: 10,
      },
    })
    const nextState = gameReducer(state, {
      type: 'UPDATE_MARKET_VALUE',
      skinId: 'test_skin',
      value: Number.POSITIVE_INFINITY,
    })

    expect(nextState.marketValues.test_skin).toBe(0)
  })

  it('starts fresh saves with exactly one hundred dollars', () => {
    expect(defaultGameState.money).toBe(100)
    expect(defaultGameState.hasUsedFirstCaseHook).toBe(false)
  })

  it('rejects useless Auto Opener and automation-module levels at the reducer boundary', () => {
    const autoState = makeState({
      money: 1_000_000,
      automation: {
        ...defaultGameState.automation,
        autoOpener: {
          ...defaultGameState.automation.autoOpener,
          level: AUTO_OPENER_MAX_LEVEL,
        },
      },
    })
    const blockedAuto = gameReducer(autoState, { type: 'PURCHASE_AUTO_OPENER', now: 1_000 })
    const definition = AUTOMATION_MODULE_DEFINITIONS[AutomationModuleId.MarketAnalyst]
    const moduleState = makeState({
      money: 1_000_000,
      automation: {
        ...defaultGameState.automation,
        modules: {
          ...defaultGameState.automation.modules,
          [AutomationModuleId.MarketAnalyst]: {
            ...defaultGameState.automation.modules[AutomationModuleId.MarketAnalyst],
            level: definition.maxLevel,
          },
        },
      },
    })
    const blockedModule = gameReducer(moduleState, {
      type: 'PURCHASE_AUTOMATION_MODULE',
      moduleId: AutomationModuleId.MarketAnalyst,
      now: 1_000,
    })

    expect(blockedAuto.money).toBe(autoState.money)
    expect(blockedAuto.automation.autoOpener.level).toBe(AUTO_OPENER_MAX_LEVEL)
    expect(blockedModule.money).toBe(moduleState.money)
    expect(blockedModule.automation.modules[AutomationModuleId.MarketAnalyst].level)
      .toBe(definition.maxLevel)
  })

  it('prevents immediate Auction-to-instant-sale arbitrage while preserving the item', () => {
    const now = Date.now()
    const item = makeItem({ instanceId: 'auction-held', marketValue: 100 })
    const state = makeState({
      money: 500,
      automation: {
        ...defaultGameState.automation,
        auctionHouse: {
          deals: [{
            id: 'held-deal', item, listPrice: 100, price: 80, discount: .2,
            createdAt: now, expiresAt: now + 60_000,
          }],
          lastRefreshTime: now,
          nextRefreshTime: now + 60_000,
        },
      },
    })
    const purchased = gameReducer(state, { type: 'PURCHASE_AUCTION_DEAL', dealId: 'held-deal', now })
    const blocked = gameReducer(purchased, { type: 'SELL_ITEM', itemId: item.instanceId })

    expect(purchased.inventory[0].instantSaleAvailableAt)
      .toBe(now + AUCTION_INSTANT_RESALE_COOLDOWN_MS)
    expect(blocked.inventory).toHaveLength(1)
    expect(blocked.money).toBe(420)
    expect(blocked.lastError).toContain('24 hours')
  })
})
