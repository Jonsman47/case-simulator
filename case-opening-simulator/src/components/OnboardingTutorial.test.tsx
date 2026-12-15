/** @vitest-environment jsdom */
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { defaultGameState, type GameState } from '../data/gameState'
import { GameContext, type GameContextValue } from './GameContext'
import { OnboardingTutorial } from './OnboardingTutorial'

afterEach(cleanup)

function makeState(overrides: Partial<GameState> = {}): GameState {
  const { statistics, ui, ...rest } = overrides
  return {
    ...defaultGameState,
    ...rest,
    statistics: { ...defaultGameState.statistics, ...statistics },
    ui: {
      ...defaultGameState.ui,
      ...ui,
      notifications: { ...defaultGameState.ui.notifications, ...ui?.notifications },
      onboarding: { ...defaultGameState.ui.onboarding, ...ui?.onboarding },
      tradeUpHistory: ui?.tradeUpHistory ?? defaultGameState.ui.tradeUpHistory,
    },
  }
}

function renderTutorial(stateOverrides: Partial<GameState> = {}, path = '/') {
  const updateOnboardingState = vi.fn()
  const dispatch = vi.fn()
  const value = { state: makeState(stateOverrides), updateOnboardingState, dispatch } as unknown as GameContextValue
  render(<GameContext.Provider value={value}><MemoryRouter initialEntries={[path]}><div data-onboarding-target="nav-cases">Cases</div><OnboardingTutorial /></MemoryRouter></GameContext.Provider>)
  return { updateOnboardingState, dispatch }
}

describe('OnboardingTutorial', () => {
  it('starts with a centered welcome and can be skipped', () => {
    const { updateOnboardingState } = renderTutorial()
    expect(screen.getByTestId('onboarding-tutorial')).toHaveTextContent('Welcome to the Case Simulator')
    expect(screen.getByTestId('onboarding-tutorial')).toHaveClass('left-1/2')
    fireEvent.click(screen.getByRole('button', { name: 'Skip beginner tutorial' }))
    expect(updateOnboardingState).toHaveBeenCalledWith({ isDismissed: true, isPaused: false, isReviewing: false })
  })

  it('persists progress and the opening baseline', () => {
    const { updateOnboardingState } = renderTutorial({ statistics: { ...defaultGameState.statistics, casesOpened: 4 } })
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }))
    expect(updateOnboardingState).toHaveBeenCalledWith(expect.objectContaining({ activeStepId: 'cash', caseOpenBaseline: 4, completedStepIds: ['welcome'] }))
  })

  it('pauses and resumes without dismissing progress', () => {
    const { updateOnboardingState } = renderTutorial()
    fireEvent.click(screen.getByRole('button', { name: /Pause/i }))
    expect(updateOnboardingState).toHaveBeenCalledWith({ isPaused: true, isReviewing: false })
  })

  it('stays hidden after completion or dismissal', () => {
    renderTutorial({ ui: { ...defaultGameState.ui, onboarding: { ...defaultGameState.ui.onboarding, isDismissed: true } } })
    expect(screen.queryByTestId('onboarding-tutorial')).not.toBeInTheDocument()
  })

  it('acknowledges a genuine unlock once', async () => {
    const { dispatch } = renderTutorial({ ui: { ...defaultGameState.ui, onboarding: { ...defaultGameState.ui.onboarding, isDismissed: true }, featureUnlocks: { unlockedIds: ['quests'], acknowledgedIds: [], introducedIds: [] } } })
    expect(await screen.findByText('Quests Unlocked!')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Maybe later' }))
    expect(dispatch).toHaveBeenCalledWith({ type: 'UPDATE_FEATURE_UNLOCK_STATE', featureUnlocks: { acknowledgedIds: ['quests'] } })
  })

  it('records a route hint just once while keeping the guide replayable', () => {
    const ui = { ...defaultGameState.ui, onboarding: { ...defaultGameState.ui.onboarding, isDismissed: true },
      featureUnlocks: { unlockedIds: ['market' as const], acknowledgedIds: [], introducedIds: [] } }
    const { dispatch } = renderTutorial({ui}, '/market')
    expect(screen.getByText('Show me around')).toBeInTheDocument()
    expect(dispatch).toHaveBeenCalledWith({type:'UPDATE_FEATURE_UNLOCK_STATE',featureUnlocks:{presentedIds:['market']}})
    cleanup()
    const seen = { ...ui, featureUnlocks: {...ui.featureUnlocks, presentedIds:['market' as const]} }
    renderTutorial({ui:seen}, '/market')
    expect(screen.queryByText('Show me around')).toBeNull()
    cleanup()
    renderTutorial({ui:seen}, '/market?guide=1')
    expect(screen.getByTestId('feature-walkthrough')).toBeInTheDocument()
  })

  it('resumes an optional page walkthrough at the URL step and allows back or skip without gameplay', () => {
    const dismissed = { ...defaultGameState.ui, onboarding: { ...defaultGameState.ui.onboarding, isDismissed: true } }
    const { dispatch } = renderTutorial({ ui: dismissed }, '/work?guide=1&step=1')
    expect(screen.getByTestId('feature-walkthrough')).toHaveTextContent('Check pay and cooldown')
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByTestId('feature-walkthrough')).toHaveTextContent('Choose a job')
    fireEvent.click(screen.getByRole('button', { name: 'Skip guide' }))
    expect(screen.queryByTestId('feature-walkthrough')).not.toBeInTheDocument()
    expect(dispatch).not.toHaveBeenCalled()
  })
})

it('moves from a real price search to reading a result without buying anything', async () => {
  const ui = { ...defaultGameState.ui, onboarding: { ...defaultGameState.ui.onboarding, isDismissed: true },
    featureUnlocks: { unlockedIds: ['market' as const], acknowledgedIds: [], introducedIds: [] } }
  const { dispatch } = renderTutorial({ ui }, '/market?guide=1')
  const search = document.createElement('input')
  search.placeholder = 'Rechercher'
  search.dataset.uiPlaceholder = 'Search skins, stickers or rarity'
  document.body.append(search)
  try {
    fireEvent.input(search, { target: { value: 'Sticker' } })
    expect(await screen.findByText('Look inside one price', {}, {timeout: 2000})).toBeInTheDocument()
    expect(dispatch).not.toHaveBeenCalled()
  } finally { search.remove() }
})
