import { describe, expect, it, vi } from 'vitest'
import { defaultGameState } from '../data/gameState'
import { playerReducer } from '../data/gameReducer'
import { dealPair, difficulty } from './priceQuiz'
import { parseGameSaveText, serializeGameState } from './save'
import { getWorkMiniGameCooldownRemaining } from './workMinigames'

vi.mock('../data/skins', async importOriginal => ({
  ...await importOriginal<typeof import('../data/skins')>(),
  SKIN_DEFINITIONS: (await import('../data/skinPrices')).applyExternalSkinPrices((await import('../data/generated/skins.generated')).SKIN_DEFINITIONS),
}))

describe('five market comparisons', () => {
  it('uses the live quote, a clear gap and ten distinct finishes even with deterministic randomness', () => {
    const prices = Object.fromEntries(Object.entries(defaultGameState.marketValues).map(([k,v])=>[k,v*1.41]))
    const used = new Set<string>()
    for(const random of [() => 0, () => .999, () => .42]) {
      for (const [i,mode] of difficulty.entries()) {
        const [a,b] = dealPair(prices,i,used,random)!
        expect(a.skin.weapon).toBe(b.skin.weapon)
        expect(a.skin.finish).not.toBe(b.skin.finish)
        const gap = Math.abs(a.cents-b.cents)
        expect(gap).toBeGreaterThanOrEqual(5)
        const ratio = gap/Math.min(a.cents,b.cents)
        expect(ratio).toBeGreaterThanOrEqual(mode==='wide'?2:.15)
        if(mode==='close') expect(ratio).toBeLessThanOrEqual(.65)
        for(const c of [a,b]) {
          expect(used.has(c.skin.id)).toBe(false)
          used.add(c.skin.id)
          expect(c.cents).toBe(Math.round(prices[c.skin.id]*100))
          prices[c.skin.id] = 0
          expect(c.cents).toBeGreaterThan(0)
        }
      }
    }
    expect(used.size).toBe(30)
  })

  it('cannot award a point for missing or equal quotes',()=>{
    expect(dealPair({},0,new Set())).toBeUndefined()
    const pair = dealPair(defaultGameState.marketValues,0,new Set())!
    const nearTie = { [pair[0].skin.id]: 1.004, [pair[1].skin.id]: .999 }
    expect(dealPair(nearTie,0,new Set())).toBeUndefined()
  })

  it('carries forward the old cooldown and history without crediting a quiz win',()=>{
    const now=1_800_000_000_000
    const old = JSON.parse(serializeGameState(defaultGameState))
    old.state.workMiniGameCooldowns = {memoryCircuit:now}
    Object.assign(old.state.statistics,{bestMemoryScore:1,workJobsCompleted:7})
    delete old.state.statistics.priceQuizBest
    delete old.state.statistics.priceQuizGames
    delete old.state.statistics.priceQuizCorrect
    const restored = parseGameSaveText(JSON.stringify(old))
    expect(getWorkMiniGameCooldownRemaining('priceQuiz',now+700,restored.workMiniGameCooldowns)).toBe(899300)
    expect(restored.statistics).toMatchObject({bestMemoryScore:1,workJobsCompleted:7,priceQuizBest:0,priceQuizGames:0})
    const action = {type:'COMPLETE_WORK_MINIGAME', gameId:'priceQuiz', performance:1, now:now+900000} as const
    const won=playerReducer(restored,action)
    expect(won.workSettlement?.paid).toBeCloseTo(23.4)
    expect(won.achievements.find(a=>a.id==='price_quiz_perfect')?.isClaimed).toBe(true)
    const duplicate=playerReducer(won,action)
    expect(duplicate.money).toBe(won.money)
    const saved=parseGameSaveText(serializeGameState(won))
    expect(saved.statistics).toMatchObject({bestMemoryScore:1,workJobsCompleted:8,priceQuizBest:5,priceQuizCorrect:5,priceQuizGames:1})
    expect(saved.workMiniGameCooldowns.priceQuiz).toBe(action.now)
    const partial=playerReducer(saved,{...action,performance:.4,now:action.now+900000})
    expect(partial.statistics).toMatchObject({priceQuizBest:5,priceQuizGames:2,priceQuizCorrect:7})
    expect(partial.workSettlement!.paid).toBeLessThan(won.workSettlement!.paid)
  })
})
