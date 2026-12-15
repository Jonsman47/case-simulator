import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultDropsByRarity, defaultGameState, type GameState } from './gameState'
import { gameReducer } from './gameReducer'
import { AutomationModuleId } from './models'

function makeState(overrides: Partial<GameState> = {}): GameState {
  return {
    ...defaultGameState,
    inventory: [],
    collectionBook: [],
    recentDrops: [],
    lastOpenedItems: [],
    uiEvents: [],
    money: 100_000,
    casesUnlocked: ['starter_case', 'fracture_style_case'],
    statistics: {
      ...defaultGameState.statistics,
      dropsByRarity: { ...defaultDropsByRarity },
    },
    ...overrides,
  }
}

describe('case opening performance', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('opens 100 cases in legal batches without blocking the reducer budget', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)

    const state = makeState()
    const start = performance.now()
    let nextState = state
    for (let count=0; count<100; count+=10) {
      nextState = gameReducer(nextState, {type:'OPEN_CASE', payload:{caseId:'starter_case',quantity:10}})
    }
    const duration = performance.now() - start

    expect(nextState.inventory).toHaveLength(100)
    expect(nextState.statistics.casesOpened).toBe(100)
    expect(duration).toBeLessThan(750)
  })

  it('handles 1000 cases in legal batches without dropping count or going negative', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)

    const state = makeState({
      money: 100_000,
      automation: {
        ...defaultGameState.automation,
        modules: {
          ...defaultGameState.automation.modules,
          [AutomationModuleId.WarehouseSystem]: {
            ...defaultGameState.automation.modules[AutomationModuleId.WarehouseSystem],
            level: 3,
          },
        },
      },
    })
    const start = performance.now()
    let nextState = state
    for (let count=0; count<1_000; count+=10) {
      nextState = gameReducer(nextState, {type:'OPEN_CASE', payload:{caseId:'starter_case',quantity:10}})
    }
    const duration = performance.now() - start

    expect(nextState.inventory).toHaveLength(1_000)
    expect(nextState.statistics.casesOpened).toBe(1_000)
    expect(nextState.money).toBeGreaterThanOrEqual(0)
    expect(duration).toBeLessThan(4_000)
  })
})
