import { expect, it, vi } from 'vitest'
import { CASE_DEFINITIONS } from '../../data/cases'
import { defaultGameState } from '../../data/gameState'
import { gameReducer } from '../../data/gameReducer'
import { SKIN_DEFINITIONS } from '../../data/skins'
import { createDefaultDailyRewardsState, getOpeningCreditQuote } from '../../rewards/dailyRewards'
import { getCareerLevelFromXp } from '../../career/careerProgress'
import { createSimulationRandom } from './seededRandom'
import { simulatePatternAwareCaseEconomy } from './caseEconomySimulation'

const fullCatalog = import.meta.env.MODE === 'simulation'
const starters = CASE_DEFINITIONS.filter(c=>!c.caseLicenseCost).sort((a,b)=>a.cost-b.cost).slice(0,2)

it('plays a new collection through sales and work without injecting cash or XP', () => {
  const traces = []
  for (const seed of [47, 408, 2026]) {
    const mock = vi.spyOn(Math, 'random').mockImplementation(createSimulationRandom(seed).next)
    try {
      let now = new Date(2026, 11, 14, 12).getTime()
      let state = { ...defaultGameState, dailyRewards: createDefaultDailyRewardsState(now) }
      const trace = []
      const goal = fullCatalog ? 3000 : 50
      let attempts = 0
      for (let n=0; n<goal;) {
        if (++attempts > goal * 2) throw new Error("Could not recover opening costs")
        const quantity = n < 10 ? 1 : 10
        const caseDef = starters[n%2 || Math.floor(n/10)%2]
        now += 20_000
        if (state.money < getOpeningCreditQuote(caseDef.cost, state.dailyRewards.openingCredits, quantity).cashCost) {
          now += 1_200_000
          state = gameReducer(state,{type:'COMPLETE_WORK_MINIGAME', gameId:'sortBoxes', now, performance:.75})
          expect(state.lastError).toBeUndefined()
          continue
        }
        state = gameReducer(state,{type:'OPEN_CASE',payload:{caseId:caseDef.id,quantity,now,openingEventId:'trial-'+n}})
        n+=quantity
        expect(state.statistics.casesOpened).toBe(n)
        if (n === 10) expect(state.ui.featureUnlocks.unlockedIds).toContain('cswear')
        if (n === 200) expect(state.ui.featureUnlocks.unlockedIds).toContain('business')
        if (n === 3000) expect(getCareerLevelFromXp(state.career.currentRunXp)).toBeGreaterThanOrEqual(55)
        if ([1,3,5,10,20,50,100,200,400,700,1000,1500,2000,2500,3000].includes(n)) {
          trace.push([n, getCareerLevelFromXp(state.career.currentRunXp), state.career.currentRunXp, Math.round(state.money), state.statistics.workJobsCompleted])
        }
        if (state.inventory.length >= 20) state=gameReducer(state,{type:'SELL_ITEMS',itemIds:state.inventory.slice(10).map(i=>i.instanceId)})
        expect(state.money).toBeGreaterThanOrEqual(0)
      }
      traces.push(trace)
    } finally { mock.mockRestore() }
  }
  if (fullCatalog) process.stdout.write(JSON.stringify(['Opens, level, XP, cash, jobs', traces])+'\n')
},240000)

it('samples starter fees against the actual condition and pattern tables',()=>{
  for (const caseDef of starters) {
    const result = simulatePatternAwareCaseEconomy({caseDef,iterations:10000, marketValues:defaultGameState.marketValues,seed:47, skins:SKIN_DEFINITIONS})
    if (fullCatalog) process.stdout.write(JSON.stringify([caseDef.name,caseDef.cost,result.meanReward,result.medianReward])+'\n')
    expect(result.medianReward).toBeLessThan(caseDef.cost)
  }
},30000)
