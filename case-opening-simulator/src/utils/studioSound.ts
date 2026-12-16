import type { GameState } from '../data/gameState'

let context: AudioContext | undefined
type Settings = Pick<GameState['settings'],'soundEnabled'|'soundVolume'>
type Action = 'lift' | 'reject' | 'seat' | 'dispatch' | 'combine' | 'reveal'

// One shared context. Each gesture owns its own bus so skipping the trade
// sequence can silence the remaining ticks without cutting off the reveal.
export function studioSound(settings: Settings | undefined, action: Action, tier=0, seconds=1.5) {
  if (!settings?.soundEnabled || !(settings.soundVolume>0) || typeof AudioContext==='undefined') return
  try {
    const ctx = context ??= new AudioContext()
    if(ctx.state==='suspended') void ctx.resume().catch(()=>{})
    const bus = ctx.createGain()
    bus.gain.value = Math.min(1,settings.soundVolume)
    bus.connect(ctx.destination)
    const start = ctx.currentTime
    function tone(delay:number,frequency:number,end:number,length:number,volume:number,type:OscillatorType='sine',attack=.005) {
      const t=start+delay, osc=ctx.createOscillator(), envelope=ctx.createGain()
      osc.type=type
      osc.frequency.setValueAtTime(frequency,t)
      osc.frequency.exponentialRampToValueAtTime(end,t+length)
      envelope.gain.setValueAtTime(0,t)
      envelope.gain.linearRampToValueAtTime(volume,t+attack)
      envelope.gain.exponentialRampToValueAtTime(.0001,t+length)
      osc.connect(envelope).connect(bus)
      osc.start(t)
      osc.stop(t+length+.01)
    }
    function click(delay:number,volume:number,frequency:number) {
      tone(delay,frequency,frequency*.32,.053,volume,'triangle',.001)
      tone(delay+.016,frequency*.56,frequency*.28,.048,volume*.52,'triangle',.001)
    }
    if(action==='combine') {
      for(let i=0;i<8;i++) click(seconds*(.14+i*.066),.064+i*.006,570+i*115)
      tone(0,51,149,seconds,.18,'sine',seconds*.57)
      tone(seconds*.38,150,596,seconds*.62,.064,'triangle',seconds*.38)
      click(seconds*.83,.23,330)
    } else if(action==='reveal') {
      tone(0,146,46,.57,.31)
      const notes=[293.66,440,587.33,739.99,880,1174.66]
      for(let i=0;i<Math.min(6,3+tier);i++){
        const f=notes[i]*(tier>=3?1.12246:1)
        tone(.052*i,f,f,.64+.1*tier,.12/(1+i*.36))
        tone(.052*i+.018,f*2.005,f*2,.46,.022)
      }
    } else if(action==='lift') {
      click(0,.17,860)
      tone(.01,174,320,.13,.115)
    } else if(action==='reject') {
      tone(0,239,130,.18,.12,'triangle')
      tone(.085,169,96,.18,.08)
    } else {
      click(.025,.19,620)
      tone(0,155,52,.24,.31)
      const note=[329.63,415.3,493.88,659.26][Math.min(tier,3)]
      tone(.065,note,note,.38,.092)
      if(action==='dispatch') {
        tone(.14,830.61,830.61,.46,.1)
        tone(.235,987.77,987.77,.57,.085)
      }
    }
    return ()=>{bus.gain.setTargetAtTime(0,ctx.currentTime,.006)}
  } catch { /* Audio availability never affects a transaction. */ }
}
