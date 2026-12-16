import { afterEach, describe, expect, it, vi } from 'vitest'
import { getCumulativeXpForLevel, getWorkPayMultiplier } from '../career/careerProgress'
import { parseGameSaveText, serializeGameState } from '../utils/save'
import { getWorkBaseReward } from '../utils/workMinigames'
import { defaultGameState, type GameState } from './gameState'
import { gameReducer, playerReducer } from './gameReducer'
import { CASE_DEFINITIONS } from './cases'

const now = 1_800_000_000_000
const starter = CASE_DEFINITIONS[0]
const roundTrip = (s: GameState) => parseGameSaveText(serializeGameState(s))
function atLevel(level: number) {
  const xp = getCumulativeXpForLevel(level)
  return { ...defaultGameState, career: { ...defaultGameState.career, currentRunXp: xp, lifetimeXp: xp } }
}

describe('Player experience regression checks', () => {
  afterEach(() => vi.restoreAllMocks())

  it('keeps every live order through history rollover and refunds the remaining reserve just once', () => {
    const skinId = starter.dropTable[0].skinId
    let s = atLevel(15)
    const place = (orderId:string, price:number) => {
      s = gameReducer(s,{type:'PLACE_BUY_ORDER', orderId, skinId, quantity:1, maxPriceEach:price, now})
      expect(s.lastError).toBeFalsy()
    }
    const cancel = (orderId:string) => {s = gameReducer(s,{type:'CANCEL_BUY_ORDER',orderId,now})}
    place('held',50)
    for (let i=0;i<215;i++) {
      place('recent-'+i,.01)
      cancel('recent-'+i)
    }
    s = roundTrip(s)
    expect(s.money).toBe(defaultGameState.money-50)
    expect(s.marketplace.buyOrders.filter(o=>o.status==='open').map(o=>o.id)).toEqual(['held'])
    cancel('held')
    cancel('held')
    expect(s.money).toBe(defaultGameState.money)
  })

  it('stops at the first new pin, debits one, shows the bonus and blocks bulk sale', () => {
    vi.spyOn(Math,'random').mockReturnValue(0.3)
    const payload = { caseId:starter.id, quantity:1, now, openingEventId:'probe' }
    const probe = gameReducer(defaultGameState,{type:'OPEN_CASE',payload})
    const id = probe.inventory[0].id
    const pinned = playerReducer(defaultGameState,{type:'SET_PAGE',ids:[id]})
    const s = playerReducer({...pinned,stickerBook:{...pinned.stickerBook,stopOnTarget:true}},
      {type:'OPEN_CASE',payload:{...payload,quantity:10}})
    expect(s.statistics.casesOpened).toBe(1)
    expect(s.inventory).toHaveLength(1)
    expect(s.openingReceipt).toMatchObject({balance:s.money,cash:starter.cost,funds:0,instanceId:s.inventory[0].instanceId})
    expect(s.money).toBeCloseTo(pinned.money-starter.cost+s.openingReceipt!.bonus)
    expect(s.achievements.filter(a=>a.rewardCash && !a.isClaimed)).toHaveLength(0)
    const reloaded = roundTrip(s)
    expect(reloaded.stickerBook.page).toEqual([id])
    expect(reloaded.openingReceipt).toEqual(s.openingReceipt)
    expect(reloaded.money).toBe(s.money)
    for (const change of [{instanceId:'another-copy'}, {cash:-1}, {balance:Infinity}]) {
      const altered = roundTrip({...s, openingReceipt:{...s.openingReceipt!, ...change}})
      expect(altered.openingReceipt).toBeUndefined()
      expect(altered.money).toBe(s.money)
    }
    expect(playerReducer(reloaded,{type:'SELL_ITEMS', itemIds:[s.inventory[0].instanceId]}).inventory).toHaveLength(1)
  })

  it('settles the level-crossing puzzle with the multiplier at the start', () => {
    const s = atLevel(9)
    s.career.currentRunXp = s.career.lifetimeXp = getCumulativeXpForLevel(10)-1
    const expected = getWorkBaseReward('musicQuiz',.8)*getWorkPayMultiplier(s.career)
    const done = playerReducer(s,{type:'COMPLETE_WORK_MINIGAME', gameId:'musicQuiz',performance:.8,now})
    expect(done.career.currentRunXp).toBeGreaterThanOrEqual(getCumulativeXpForLevel(10))
    expect(done.receipt?.base).toBeCloseTo(expected)
    expect(done.workSettlement?.paid).toBe(done.receipt?.base)
    expect(done.money).toBeCloseTo(s.money+done.receipt!.base+done.receipt!.extras)
  })

  it('preserves personal bests without paying for practice', () => {
    const a=playerReducer(defaultGameState,{type:'RECORD_SCORE',game:'packageDelivery',score:23})
    const b=roundTrip(playerReducer(a,{type:'RECORD_SCORE',game:'packageDelivery',score:1}))
    expect(b.stickerBook.bestScores?.packageDelivery).toBe(23)
    expect(b.money).toBe(defaultGameState.money)
    expect(b.workMiniGameCooldowns).toEqual(defaultGameState.workMiniGameCooldowns)
  })
})
