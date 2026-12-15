/** @vitest-environment jsdom */
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { getWorkBaseReward } from '../utils/workMinigames'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DiamondMinerJob } from './WorkExpansionGames'

const dispatch = vi.hoisted(() => vi.fn())
vi.mock('../hooks/useGame', () => ({ useGame: () => ({ dispatch, state: { career: {currentRunXp:0}, upgrades: {}, learnedSkillNodeIds: [] } }) }))

describe('Work expansion input', () => {
  afterEach(cleanup)
  it('pays for progress beyond the old cap and pays nothing for a missed start', () => {
    for (const id of ['packageDelivery','warehouseRush'] as const) {
      expect(getWorkBaseReward(id,1,0)).toEqual(0)
      expect(getWorkBaseReward(id,1,200)).toBeGreaterThan(getWorkBaseReward(id,1,100))
    }
  })
  it('keeps Diamond Miner mechanics intact with concise, accurate instructions', () => {
    render(<DiamondMinerJob />)
    expect(screen.getByText(/You can dig downward or sideways/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Start mining' }))
    fireEvent.click(screen.getAllByRole('button', { name: /block at depth 1/ })[0])
    expect(screen.getByText('Swings Left: 17')).toBeInTheDocument()
  })
})
