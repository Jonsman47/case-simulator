import { describe, expect, it } from 'vitest'
import { defaultGameState } from '../data/gameState'
import { playerReducer } from '../data/gameReducer'
import { parseGameSaveText, serializeGameState } from './save'
import { chooseAnthems, dealMusicGame, type Kit } from './musicQuiz'
import { getWorkMiniGameCooldownRemaining } from './workMinigames'
import { kitDefinitions, openMusicLibrary } from './musicVpk'

const kits: Kit[] = [
  {number:1,id:'valve_cs2_01',artist:'Valve',title:'Counter-Strike 2'},
  {number:2,id:'valve_02',artist:'Valve',title:'CS:GO'},
  {number:3,id:'danielsadowski_01',artist:'Daniel Sadowski',title:'Crimson Assault'},
  {number:41,id:'scarlxrd_01',artist:'Scarlxrd',title:'King, Scar'},
  {number:42,id:'hlalyx_01',artist:'Half-Life: Alyx',title:'Anti-Citizen'},
  {number:58,id:'laurashigihara_01',artist:'Laura Shigihara',title:'Work Hard, Play Hard'},
  {number:70,id:'valve_01',artist:'Valve',title:'CS:GO'},
]

describe('Guess the Music Kit',()=>{
  it('deals five different recordings and four unique choices per round without repeated titles',()=>{
    for(const n of [0,.17,.42,.999]){
      const rounds = dealMusicGame(kits,()=>n)
      expect(rounds).toHaveLength(5)
      expect(new Set(rounds.map(r=>r.answer.title)).size).toBe(5)
      for (const r of rounds) {
        expect(r.choices).toHaveLength(4)
        expect(new Set(r.choices.map(k=>k.title)).size).toBe(4)
        expect(r.choices).toContain(r.answer)
      }
    }
    expect(dealMusicGame(kits,()=>0)).not.toEqual(dealMusicGame(kits,()=>.9))
  })

  it('selects only the verified alternate MVP cues at their in-game probabilities',()=>{
    const catalogue=[...kits,
      {number:98,id:'alrt_01',artist:'ALRT',title:'DOPAMINE HIT',alternateChance:.2},
      {number:109,id:'noisestorm_01',artist:'Noisestorm',title:'Crab Rave',alternateChance:.5},
    ]
    expect([...chooseAnthems(catalogue,()=>.19)]).toEqual(['alrt_01','noisestorm_01'])
    expect([...chooseAnthems(catalogue,()=>.2)]).toEqual(['noisestorm_01'])
    expect(chooseAnthems(catalogue,()=>.5).size).toBe(0)
  })

  it('joins CS2 credits by key, handles punctuation and never invents missing titles', async()=>{
    const rows = kits.map(({number,id})=>'"'+number+'"\n{\n"name" "'+id+'"\n"loc_name" "#musickit_'+id.replace('valve_0','valve_csgo_0')+'"\n"image_inventory" "econ/music_kits/'+id+'"\n}').join('\n')
    const schema='"music_definitions"\n{\n'+rows+'\n}'
    const english=kits.filter(k=>k.number!==2).reverse().map(k=>'"musickit_'+k.id.replace('valve_0','valve_csgo_0')+'" "'+k.artist+([41,58].includes(k.number)?': ':', ')+k.title+'"').join('\n')
    expect(kitDefinitions(schema,english)).toEqual(kits)
    expect(kitDefinitions(schema,'')).toEqual([])
    expect(()=>dealMusicGame(kits.slice(0,4))).toThrow()
    await expect(openMusicLibrary(async()=>new ArrayBuffer(28))).rejects.toThrow()
  })

  it('transfers the repair cooldown and pays once, including a perfect-game unlock',()=>{
    const now=1_800_000_000_000
    const old = JSON.parse(serializeGameState(defaultGameState))
    old.state.workMiniGameCooldowns={circuitRepair:now}
    old.state.statistics.workJobsCompleted=8
    for(const key of ['musicQuizBest','musicQuizGames','musicQuizCorrect']) delete old.state.statistics[key]
    const restored=parseGameSaveText(JSON.stringify(old))
    expect(getWorkMiniGameCooldownRemaining('musicQuiz',now+50,restored.workMiniGameCooldowns)).toBe(1_079_950)
    const win={type:'COMPLETE_WORK_MINIGAME',gameId:'musicQuiz',performance:1,now:now+1_080_000} as const
    expect(playerReducer(restored,{...win,now:now+50}).statistics.musicQuizGames).toBe(0)
    const perfect = playerReducer(restored,win)
    expect(perfect.workSettlement?.paid).toBe(20)
    expect(perfect.achievements.find(a=>a.id==='music_quiz_perfect')?.isClaimed).toBe(true)
    const again = playerReducer(perfect,win)
    expect(again.money).toBe(perfect.money)
    const saved=parseGameSaveText(serializeGameState(again))
    expect(saved.statistics).toMatchObject({workJobsCompleted:9,musicQuizGames:1,musicQuizCorrect:5,musicQuizBest:5})
    const second=playerReducer(saved,{...win,performance:.4,now:win.now+1_080_000})
    expect(second.statistics).toMatchObject({workJobsCompleted:10,musicQuizGames:2,musicQuizCorrect:7,musicQuizBest:5})
    expect(second.workSettlement!.paid).toBeLessThan(20)
    expect(playerReducer(restored,{...win,performance:0}).workSettlement?.paid).toBeCloseTo(10.4)
  })
})
