/**
 * @vitest-environment jsdom
 */
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { GameContext, type GameContextValue } from '../components/GameContext'
import { defaultGameState, type GameState } from '../data/gameState'
import { POOP_CLEANUP_LAST_COMPLETED_KEY } from '../utils/poopCleanupMinigame'
import { WorkView } from './WorkView'

const sortColors = ['Red', 'Blue', 'Green', 'Yellow'] as const

function installStorageMocks() {
  const localStore = new Map<string, string>()

  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      clear: () => localStore.clear(),
      getItem: (key: string) => localStore.get(key) ?? null,
      removeItem: (key: string) => {
        localStore.delete(key)
      },
      setItem: (key: string, value: string) => {
        localStore.set(key, value)
      },
    },
  })
}

function renderWork(stateOverrides: Partial<GameState> = {}, dispatch = vi.fn()) {
  const contextValue = {
    dispatch,
    state: {
      ...defaultGameState,
      ...stateOverrides,
    },
  } as unknown as GameContextValue

  render(
    <GameContext.Provider value={contextValue}>
      <WorkView />
    </GameContext.Provider>,
  )

  return { dispatch }
}

function createDataTransfer(value: string) {
  const data = new Map<string, string>()

  return {
    dropEffect: 'move',
    effectAllowed: 'move',
    getData: (type: string) => data.get(type) ?? value,
    setData: (type: string, nextValue: string) => data.set(type, nextValue),
  }
}

function startSortBoxes() {
  fireEvent.click(screen.getByRole('button', { name: 'Play Sort Boxes' }))
  fireEvent.click(screen.getByRole('button', { name: 'Start Sort Boxes' }))
}

function openJob(name: string) {
  fireEvent.click(screen.getByRole('button', { name: `Play ${name}` }))
}

function dragBoxToContainer(boxName: string, containerName: string) {
  const box = screen.getByRole('button', { name: `${boxName} box` })
  const container = screen.getByRole('button', { name: `${containerName} container` })
  const dataTransfer = createDataTransfer(boxName.toLowerCase())

  fireEvent.dragStart(box, { dataTransfer })
  fireEvent.dragOver(container, { dataTransfer })
  fireEvent.drop(container, { dataTransfer })
}

describe('WorkView', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-06-29T12:00:00.000Z'))
    installStorageMocks()
    window.localStorage.removeItem(POOP_CLEANUP_LAST_COMPLETED_KEY)
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('uses the matching pad note during playback and input, and creates no audio when muted', async () => {
    const played: number[] = []
    const contexts: number[] = []
    class TestAudioContext {
      currentTime = 0
      destination = {}
      state = 'running'
      constructor() { contexts.push(1) }
      createOscillator() {
        const frequency = { value: 0 }
        return { frequency, type: 'sine', connect: () => {}, start: () => played.push(frequency.value), stop: () => {} }
      }
      createGain() { return { gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {} } }
      close() { return Promise.resolve() }
      resume() { return Promise.resolve() }
    }
    vi.stubGlobal('AudioContext', TestAudioContext)
    const random = vi.spyOn(Math, 'random').mockReturnValue(0)
    renderWork()
    openJob('Memory Circuit')
    fireEvent.click(screen.getByRole('button', { name: 'Start Memory Circuit' }))
    expect(contexts).toHaveLength(1)
    for (let count = 0; count < 3; count += 1) await act(async () => { vi.advanceTimersByTime(650) })
    expect(played[0]).toBe(392)
    for (let count = 0; count < 3; count += 1) {
      await act(async () => { vi.advanceTimersByTime(480) })
      await act(async () => { vi.advanceTimersByTime(260) })
    }
    fireEvent.click(screen.getByRole('button', { name: /Memory pad 1/i }))
    expect(played.at(-1)).toBe(392)
    cleanup()
    renderWork({ settings: { ...defaultGameState.settings, soundEnabled: false } })
    openJob('Memory Circuit')
    fireEvent.click(screen.getByRole('button', { name: 'Start Memory Circuit' }))
    expect(contexts).toHaveLength(1)
    random.mockRestore()
  })

  it('shows all eight Work games with compact visual launch cards', () => {
    renderWork()

    expect(screen.getByText('Poop Cleaning')).toBeInTheDocument()
    expect(screen.getByText('Sort Boxes')).toBeInTheDocument()
    expect(screen.getByText('Precision Strike')).toBeInTheDocument()
    expect(screen.getByText('Memory Circuit')).toBeInTheDocument()
    expect(screen.getByText('Diamond Miner')).toBeInTheDocument()
    expect(screen.getByText('Package Delivery')).toBeInTheDocument()
    expect(screen.getByText('Warehouse Rush')).toBeInTheDocument()
    expect(screen.getByText('Circuit Repair')).toBeInTheDocument()
    expect(screen.queryByText('Clean The Floor')).not.toBeInTheDocument()
    expect(screen.queryByText('Wash Skins')).not.toBeInTheDocument()
    expect(screen.getByText('+$10')).toBeInTheDocument()
    expect(screen.getByText('+$20')).toBeInTheDocument()
    expect(screen.getByText('+$9.10–$18.90')).toBeInTheDocument()
    expect(screen.getByText('+$12.60–$23.40')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Diamond Miner' })).toHaveAttribute('src', '/assets/work/ore-diamond.png')
    expect(screen.getAllByRole('button', { name: /^Play / })).toHaveLength(8)
  })

  it('keeps Poop Cleaning completing through the reducer once', async () => {
    const { dispatch } = renderWork()

    openJob('Poop Cleaning')
    for (let index = 1; index <= 3; index += 1) {
      fireEvent.click(screen.getByRole('button', { name: `Pick up poop ${index}` }))
      fireEvent.click(screen.getByRole('button', { name: 'Dispose selected poop in trash can' }))
    }
    fireEvent.click(screen.getByRole('button', { name: 'Poop 3 disposed' }))

    await act(async () => undefined)

    expect(dispatch).toHaveBeenCalledTimes(1)
    expect(dispatch).toHaveBeenCalledWith({
      type: 'COMPLETE_WORK_MINIGAME',
      gameId: 'poopCleaning',
      now: Date.now(),
    })
    expect(screen.getByText('Yard cleared. +$10')).toBeInTheDocument()
  })

  it('randomizes Sort Boxes positions each time the job starts', () => {
    const randomSpy = vi.spyOn(Math, 'random')

    renderWork()

    randomSpy.mockImplementation(() => 0)
    startSortBoxes()

    const firstBoxPosition = screen.getByRole('button', { name: 'Red box' }).getAttribute('data-position-key')
    const firstContainerPosition = screen
      .getByRole('button', { name: 'Red container' })
      .getAttribute('data-position-key')

    fireEvent.click(screen.getByRole('button', { name: 'Close Sort Boxes' }))

    randomSpy.mockImplementation(() => 0.99)
    startSortBoxes()

    expect(screen.getByRole('button', { name: 'Red box' }).getAttribute('data-position-key')).not.toBe(
      firstBoxPosition,
    )
    expect(screen.getByRole('button', { name: 'Red container' }).getAttribute('data-position-key')).not.toBe(
      firstContainerPosition,
    )

    randomSpy.mockRestore()
  })

  it('resets wrong Sort Boxes drops, locks correct drops, and rewards exactly twenty dollars', async () => {
    const { dispatch } = renderWork()

    startSortBoxes()

    dragBoxToContainer('Red', 'Blue')

    expect(screen.getByText('Wrong bin — match the color label and try again.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Red box' })).toBeInTheDocument()

    for (const color of sortColors) {
      dragBoxToContainer(color, color)
    }

    await act(async () => undefined)

    expect(dispatch).toHaveBeenCalledTimes(1)
    expect(dispatch).toHaveBeenCalledWith({
      type: 'COMPLETE_WORK_MINIGAME',
      gameId: 'sortBoxes',
      now: Date.now(),
    })
    expect(screen.getByText('Sorted 4/4')).toBeInTheDocument()
    expect(screen.getByText('All four boxes sorted. +$20')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Red box' })).toHaveClass('pointer-events-none')
  })

  it('supports click selection as a safe Sort Boxes fallback', async () => {
    const { dispatch } = renderWork()

    startSortBoxes()

    for (const color of sortColors) {
      fireEvent.click(screen.getByRole('button', { name: `${color} box` }))
      fireEvent.click(screen.getByRole('button', { name: `${color} container` }))
    }

    await act(async () => undefined)

    expect(dispatch).toHaveBeenCalledWith({
      type: 'COMPLETE_WORK_MINIGAME',
      gameId: 'sortBoxes',
      now: Date.now(),
    })
  })

  it('shows cooldown timers and disables unavailable jobs', () => {
    renderWork({
      workMiniGameCooldowns: {
        poopCleaning: Date.now(),
        sortBoxes: Date.now(),
        precisionStrike: Date.now(),
        memoryCircuit: Date.now(),
      },
    })

    expect(screen.getByText('3:00')).toBeInTheDocument()
    expect(screen.getByText('20:00')).toBeInTheDocument()
    expect(screen.getByText('8:00')).toBeInTheDocument()
    expect(screen.getByText('15:00')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'On cooldown' })).toHaveLength(4)
    for (const button of screen.getAllByRole('button', { name: 'On cooldown' })) expect(button).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Start Sort Boxes' })).not.toBeInTheDocument()
    expect(screen.queryByText('Clean The Floor')).not.toBeInTheDocument()
    expect(screen.queryByText('Wash Skins')).not.toBeInTheDocument()
  })

  it('closes Sort Boxes without leaving the page blocked', () => {
    renderWork()

    startSortBoxes()
    fireEvent.click(screen.getByRole('button', { name: 'Red box' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close Sort Boxes' }))

    expect(screen.getByRole('button', { name: 'Play Sort Boxes' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Red box' })).not.toBeInTheDocument()
  })

  it('cleans up timers when switching away from Work during Sort Boxes', () => {
    const contextValue = {
      dispatch: vi.fn(),
      state: defaultGameState,
    } as unknown as GameContextValue

    render(
      <GameContext.Provider value={contextValue}>
        <MemoryRouter initialEntries={['/work']}>
          <Link to="/inventory">Inventory</Link>
          <Routes>
            <Route path="/work" element={<WorkView />} />
            <Route path="/inventory" element={<button type="button">Inventory action</button>} />
          </Routes>
        </MemoryRouter>
      </GameContext.Provider>,
    )

    startSortBoxes()
    fireEvent.click(screen.getByRole('button', { name: 'Red box' }))
    fireEvent.click(screen.getByRole('link', { name: 'Inventory' }))
    fireEvent.click(screen.getByRole('button', { name: 'Inventory action' }))

    expect(screen.getByRole('button', { name: 'Inventory action' })).toBeInTheDocument()
    act(() => { vi.runOnlyPendingTimers() })
    expect(vi.getTimerCount()).toBe(0)
  })

  it('shows a friendly Sort Boxes error if reward dispatch fails', async () => {
    const dispatch = vi.fn(() => {
      throw new Error('dispatch failed')
    })

    renderWork({}, dispatch)
    startSortBoxes()

    for (const color of sortColors) {
      fireEvent.click(screen.getByRole('button', { name: `${color} box` }))
      fireEvent.click(screen.getByRole('button', { name: `${color} container` }))
    }

    await act(async () => undefined)

    expect(screen.getByText('Sort Boxes hit a problem. No reward or cooldown was applied.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Play Poop Cleaning' })).toBeInTheDocument()
  })

  it('starts both skill-based jobs with accessible controls', () => {
    renderWork()

    openJob('Precision Strike')
    fireEvent.click(screen.getByRole('button', { name: 'Start Precision Strike' }))
    expect(screen.getByRole('button', { name: 'Stop precision marker' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Close Precision Strike' }))
    openJob('Memory Circuit')
    fireEvent.click(screen.getByRole('button', { name: 'Start Memory Circuit' }))
    expect(screen.getByRole('button', { name: /Memory pad 1/i })).toBeDisabled()
    expect(screen.getByText('Starting in 3')).toBeInTheDocument()
  })

  it('launches all four expansion games with genuine interactive controls', () => {
    renderWork()

    openJob('Diamond Miner')
    fireEvent.click(screen.getByRole('button', { name: 'Start mining' }))
    expect(screen.getAllByRole('button', { name: /block at depth 1/i })[0]).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Close Diamond Miner' }))

    openJob('Package Delivery')
    fireEvent.click(screen.getByRole('button', { name: 'Start route' }))
    expect(screen.getByRole('button', { name: 'Drive right' })).toBeEnabled()
    const deliveryGame = screen.getByTestId('packageDelivery-game')
    expect(deliveryGame).toHaveAttribute('tabindex', '0')
    expect(screen.getAllByLabelText('Delivery target')).toHaveLength(2)
    fireEvent.keyDown(deliveryGame, { key: 'w' })
    expect(screen.getByTestId('packageDelivery-game')).toHaveAttribute('data-map-seed')
    fireEvent.keyDown(deliveryGame, { key: 'd' })
    expect(screen.getByTestId('packageDelivery-game')).toHaveAttribute('data-map-seed')
    fireEvent.click(screen.getByRole('button', { name: 'Close Package Delivery' }))

    openJob('Warehouse Rush')
    expect(screen.getByText('Pick up the box or choose a bin to begin.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Sort into ● red dock/i })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Close Warehouse Rush' }))

    openJob('Circuit Repair')
    fireEvent.click(screen.getByRole('button', { name: 'Start repair' }))
    expect(screen.getByRole('button', { name: /Rotate circuit tile row 1, column 1/ })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Hint' })).toBeEnabled()
  })

  it('separates repeated Memory Circuit flashes and rewards a completed game once', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0)
    const { dispatch } = renderWork()

    openJob('Memory Circuit')
    fireEvent.click(screen.getByRole('button', { name: 'Start Memory Circuit' }))

    const watchSequence = async (length: number) => {
      for (let count = 0; count < 3; count += 1) {
        await act(async () => { vi.advanceTimersByTime(650) })
      }
      for (let index = 0; index < length; index += 1) {
        expect(screen.getByRole('button', { name: /Memory pad 1/i })).toHaveAttribute('data-active', 'true')
        await act(async () => { vi.advanceTimersByTime(480) })
        expect(screen.getByRole('button', { name: /Memory pad 1/i })).toHaveAttribute('data-active', 'false')
        await act(async () => { vi.advanceTimersByTime(260) })
      }
    }

    await watchSequence(3)
    expect(screen.getByText('Your turn! Repeat the same order.')).toBeInTheDocument()
    for (let index = 0; index < 3; index += 1) fireEvent.click(screen.getByRole('button', { name: /Memory pad 1/i }))

    await act(async () => { vi.advanceTimersByTime(700) })
    await watchSequence(4)
    for (let index = 0; index < 4; index += 1) fireEvent.click(screen.getByRole('button', { name: /Memory pad 1/i }))

    await act(async () => { vi.advanceTimersByTime(700) })
    await watchSequence(5)
    for (let index = 0; index < 5; index += 1) fireEvent.click(screen.getByRole('button', { name: /Memory pad 1/i }))
    fireEvent.click(screen.getByRole('button', { name: /Memory pad 1/i }))

    expect(screen.getByText('Job Complete!')).toBeInTheDocument()
    expect(screen.queryByText('Correct! One more input has been added.')).not.toBeInTheDocument()
    expect(dispatch).toHaveBeenCalledTimes(1)
    expect(dispatch).toHaveBeenCalledWith({
      type: 'COMPLETE_WORK_MINIGAME',
      gameId: 'memoryCircuit',
      now: Date.now(),
      performance: 1,
    })
    expect(screen.getByText(/Score 100%/)).toBeInTheDocument()
    randomSpy.mockRestore()
  })

  it('traps focus in a focused job, closes with Escape, and restores the launch button', () => {
    renderWork()
    const launchButton = screen.getByRole('button', { name: 'Play Precision Strike' })
    launchButton.focus()
    fireEvent.click(launchButton)
    expect(screen.getByRole('dialog', { name: 'Precision Strike minigame' })).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(screen.queryByRole('dialog', { name: 'Precision Strike minigame' })).not.toBeInTheDocument()
    expect(document.activeElement).toBe(launchButton)
  })
})
