import { describe, expect, it } from 'vitest'
import { calculateMiningPerformance, canMineBlock, generateMiningGrid, type MiningBlock, type MiningResource } from '../utils/workExpansion'
import { getWorkBaseReward } from '../utils/workMinigames'

const orePriority: Record<MiningResource, number> = { dirt: 0, stone: 0, coal: 2, iron: 4, gold: 8, diamond: 18 }

function simulate(seed: number, sideways: boolean) {
  const grid = generateMiningGrid(seed)
  const mined = new Set<string>()
  const hits = new Map<string, number>()
  const resources: Partial<Record<MiningResource, number>> = {}
  let deepest = 0
  let swings = 0
  while (swings < 18) {
    const reachable = grid.filter((block) => !mined.has(block.id) && (sideways
      ? canMineBlock(block, mined)
      : block.row === 0 || mined.has(`mine-${block.row - 1}-${block.column}`)))
    if (reachable.length === 0) break
    const priority = (block: MiningBlock) => block.row * 3 + orePriority[block.resource] / block.hardness - (hits.get(block.id) ?? 0) * 0.1
    reachable.sort((a, b) => priority(b) - priority(a) || a.column - b.column)
    const block = reachable[0]
    const hit = (hits.get(block.id) ?? 0) + 1
    hits.set(block.id, hit)
    if (hit >= block.hardness) {
      mined.add(block.id)
      resources[block.resource] = (resources[block.resource] ?? 0) + 1
      deepest = Math.max(deepest, block.row)
    }
    swings += 1
  }
  return { reward: getWorkBaseReward('diamondMiner', calculateMiningPerformance(resources, deepest)), swings, deepest, ore: (resources.gold ?? 0) + (resources.diamond ?? 0) }
}

describe('Diamond Miner seeded balance', () => {
  it('compares the same 1,000 grids before and after sideways reachability', () => {
    const old = Array.from({ length: 1_000 }, (_, index) => simulate(index + 1, false))
    const next = Array.from({ length: 1_000 }, (_, index) => simulate(index + 1, true))
    const summarize = (runs: typeof old) => {
      const sorted = runs.map((run) => run.reward).sort((a, b) => a - b)
      return { average: runs.reduce((sum, run) => sum + run.reward, 0) / runs.length, median: sorted[500], max: sorted.at(-1), averageSwings: runs.reduce((sum, run) => sum + run.swings, 0) / runs.length, oreRuns: runs.filter((run) => run.ore > 0).length, deadEnds: runs.filter((run) => run.swings < 18).length }
    }
    const before = summarize(old)
    const after = summarize(next)
    console.info('Diamond Miner seeded route comparison', { before, after })
    expect(before.deadEnds).toBe(0)
    expect(after.deadEnds).toBe(0)
    expect(after.average).toBeLessThan(before.average * 1.5)
  })
})
