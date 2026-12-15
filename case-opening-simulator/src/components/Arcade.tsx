import { getWorkPayMultiplier } from '../career/careerProgress'
import { arcadeArt } from './arcadeArt'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Wallet, Pause, Play, Flag } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useGame } from '../hooks/useGame'
import { getClickIncomeMultiplier } from '../data/upgrades'
import { getSkillMinigameRewardMultiplier } from '../data/skills'
import { getWorkBaseReward, getWorkMiniGameCooldownRemaining } from '../utils/workMinigames'
import { formatCurrency } from '../utils/format'

export function WarehouseRushJob() { return <Arcade flight={false} /> }
export function PackageDeliveryJob() { return <Arcade flight /> }

type Phase = 'ready' | 'running' | 'retry' | 'paid' | 'paused'
function Arcade({flight}: {flight: boolean}) {
  const {state, dispatch} = useGame()
  const id = flight ? 'packageDelivery' : 'warehouseRush'
  const canvas = useRef<HTMLCanvasElement>(null)
  const input = useRef((key: string) => { void key })
  const [phase, setPhase] = useState<Phase>('ready')
  const [score, setScore] = useState(0)
  const [day] = useState(()=>Math.floor(Date.now()/86400000))
  const course = id + '-' + day
  const [practice] = useState(()=>getWorkMiniGameCooldownRemaining(id, Date.now(),state.workMiniGameCooldowns)>0)
  const [best, setBest] = useState(state.stickerBook.bestScores?.[id] ?? 0)
  const [replay,setReplay] = useState(practice)
  const cash = phase === 'paid' && state.workSettlement?.id === id ? state.workSettlement.paid : getWorkBaseReward(id, 1, score) * getWorkPayMultiplier(state.career) * getClickIncomeMultiplier(state.upgrades) * getSkillMinigameRewardMultiplier(state.learnedSkillNodeIds)

  const {soundEnabled,soundVolume,simplifiedAnimations}=state.settings
  const touch=useRef<[number,number]>([0,0])
  useEffect(() => {
    const c = canvas.current?.getContext('2d')
    if (!c) return
    c.setTransform(2,0,0,2,0,0)
    const art=arcadeArt(c)
    const reduced=simplifiedAnimations || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let audio:AudioContext|undefined
    const chime=(hz:number,end:number)=>{
      if(!audio || !soundVolume) return
      const node=audio.createOscillator(),gain=audio.createGain(),start=audio.currentTime
      node.frequency.value=hz
      node.frequency.exponentialRampToValueAtTime(end,start+.11)
      gain.gain.value=.055*soundVolume
      gain.gain.exponentialRampToValueAtTime(.0001,start+.18)
      node.connect(gain);gain.connect(audio.destination);node.start();node.stop(start+.2)
    }
    let previousX=180,previousRow=0,queued='',clock=0
    let paid=practice
    let mode: Phase = 'ready'
    let points = 0, row = 0, x = 180, y = 160, vy = 0, time = 0, offset = 0, hop = 0
    const seed = (day * 7919 % 1009) / 10
    const change = (next: Phase) => { mode = next; setPhase(next) }
    const earn = () => { points++; setScore(points);  chime(440+points%5*60,points%4===0?1320:880) }
    function finish() {
      if (mode !== 'running') return
      chime(points?540:210,points?1040:80)
      if (!points) { change('retry'); return }
      setBest(value=>Math.max(value,points))
      dispatch({type:'RECORD_SCORE',game:id,score:points})
      dispatch({type:'RECORD_SCORE',game:course,score:points})
      change('paid')
      if(paid)return
      paid=true
      dispatch({type:'COMPLETE_WORK_MINIGAME', gameId:id, distance:points, performance:Math.min(1,points/(flight?8:16)), now:Date.now()})
    }
    input.current = key => {
      if (mode === 'paid') {
        if(key!=='replay') return
        setReplay(true);setScore(0)
        points=0;x=180;row=0;y=160;vy=0;offset=0;hop=0;queued=''
        time=0;previousRow=0;previousX=180
        change('ready')
        cancelAnimationFrame(frame)
        last=performance.now()
        frame=requestAnimationFrame(draw)
        return
      }
      if(soundEnabled && !audio && typeof AudioContext!=='undefined'){
        try { audio=new AudioContext() } catch { /* Audio is optional. */ }
      }
      if (key === 'bank') return finish()
      if (key === 'pause') return change(mode === 'paused' ? 'running' : 'paused')
      if (mode === 'paused') return
      if (mode === 'retry') {
        time=0;previousRow=0;previousX=180
        x=180; row=0; time=0; offset=0; y=160; hop=0; queued=''
      }
      change('running')
      if (flight) { vy = -188; chime(410,625) }
      else if (hop <= 0) {
        previousX=x;previousRow=row
        chime(230,440)
        hop = 0.15
        if (key === 'ArrowLeft') x=Math.max(20,x-40)
        else if (key === 'ArrowRight') x=Math.min(340,x+40)
        else if (key === 'ArrowDown') row=Math.max(0,row-1)
        else row++
      } else queued=key
    }
    const keydown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target instanceof HTMLButtonElement && !!e.target.closest('.arcade-hud')) return
      const key=({KeyW:'ArrowUp',KeyS:'ArrowDown',KeyA:'ArrowLeft',KeyD:'ArrowRight'} as Record<string,string>)[e.code]??e.code
      if(key==='KeyP' && !e.repeat && (mode==='running'||mode==='paused')) return input.current('pause')
      if (!['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key)) return
      e.preventDefault()
      if (!e.repeat) input.current(key)
    }
    const hide = () => { if (document.hidden && mode === 'running') change('paused') }
    window.addEventListener('keydown',keydown)
    document.addEventListener('visibilitychange',hide)
    let frame = 0, last = performance.now()
    function draw(now:number) {
      const elapsed = Math.max(0, Math.min((now-last)/1000, 0.04))
      const dt = mode === 'running' ? elapsed : 0
      last=now
      time += dt
      if(mode==='paused'){frame=requestAnimationFrame(draw);return}
      clock+=elapsed
      hop=Math.max(0,hop-dt)
      
      const ease=reduced?0:(hop/.15)**2 * (3-2*hop/.15)
      if (flight) {
        vy+=510*dt
        y+=vy*dt
        offset+=dt*Math.min(152,92+points*2)
        art.sky(offset)
        const gap=Math.max(48,66-points*.65)
        for(let i=Math.max(0,Math.floor(offset/185)-1);i<=Math.floor(offset/185)+2;i++){
          const a=300+i*185-offset
          const b=160+Math.sin(i*1.52+seed)*55
          if(a<370 && a>-43)art.gate(a,b,gap)
          if(a<98 && a+34>70 && Math.abs(y-b)>gap-11) finish()
          if(mode==='running' && a+34<=70 && i===points) earn()
        }
        if(y<12 || y>308) finish()
        art.finch(y+(mode==='ready'&&!reduced?Math.sin(clock*3)*4:0),vy,clock)
      } else {
        for(let j=-2;j<9;j++){
          const lane=row+j, top=240-j*40+(previousRow-row)*40*ease
          const safe=lane<=0||lane%4===0
          art.street(lane,top,safe)
          if(safe)continue
          const dir=lane%2?1:-1
          const speed=62+lane*23%36+Math.min(65,lane*1.5)
          // The first crossing always starts with a clear path from the center.
          const phaseOffset = lane===1 ? 40 : seed*30+lane*91
          const shift=((phaseOffset+dir*time*speed)%220+220)%220
          for(let a=shift-220;a<360;a+=220){
            if(a>-68)art.car(a,top,dir,lane)
            const playerX=x+(previousX-x)*ease
            if(Math.abs(top+20-256)<19 && playerX>a-9 && playerX<a+68)finish()
          }
        }
        if(mode==='running' && row>points && hop<.07) earn()
        art.runner(x+(previousX-x)*ease,256-(reduced?0:Math.sin(hop/.15*Math.PI)*12))
      }
      if (queued && !hop && mode==='running'){const move=queued;queued='';input.current(move)}
      if (mode!=='paid') frame=requestAnimationFrame(draw)
    }
    draw(last)
    return () => {
      void audio?.close()
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown',keydown)
      document.removeEventListener('visibilitychange',hide)
    }
  },[dispatch,flight,id,simplifiedAnimations,soundEnabled,soundVolume,day,course,practice])

  return <section data-testid={id+'-game'} className="arcade-shell">
    <button type="button" aria-label={flight?'Boost':'Hop forward'} disabled={phase==='paid' || phase==='paused'} className="arcade-screen" onClick={e=>{if(!e.detail) input.current('go')}} onPointerDown={e=>{
      e.preventDefault()
      if(flight)input.current('go')
      else {touch.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId)}
    }} onPointerUp={e=>{
      if(flight)return
      const dx=e.clientX-touch.current[0],dy=e.clientY-touch.current[1]
      input.current(Math.max(Math.abs(dx),Math.abs(dy))<14?'go':Math.abs(dx)>Math.abs(dy)?dx<0?'ArrowLeft':'ArrowRight':dy>0?'ArrowDown':'ArrowUp')
    }}>
      <canvas className="block w-full" width="720" height="640" ref={canvas}/>
      {phase!=='running' && <span className="arcade-banner">{phase==='paid'?replay?'Run complete':'Run complete · Cash added':phase==='paused'?'Paused':phase==='retry'?replay?'Try again':'Try again · No cooldown':flight?'Tap to launch':'Tap to hop'}</span>}
    </button>
    <div className="arcade-hud">
      <p className="text-sm text-cs-muted">Daily course · {state.stickerBook.bestScores?.[course]??0} today · Best {best}</p><strong><Flag size={17}/>{flight?'Gates':'Best row'} · {score}</strong>
      {replay ? <strong className="text-cs-green">Best · {best}</strong> : <strong className="text-cs-green"><Wallet size={17}/>{phase==='paid'?'Paid':'Run'} {formatCurrency(cash)}</strong>}
      {phase==='paid' && <button onClick={()=>input.current('replay')}>Play again · Score only</button>}
      {replay && phase!=='paid' && <span className="text-sm text-cs-muted">Score only · No cash</span>}
      {!flight && phase!=='paid' && <div className="flex gap-1">{[ArrowLeft,ArrowUp,ArrowDown,ArrowRight].map((Icon,i)=>{
        const dir=['Left','Up','Down','Right'][i]
        return <button type="button" key={dir} aria-label={'Move '+dir} className="flex-1" onClick={()=>input.current('Arrow'+dir)}><Icon size={20}/></button>
      })}</div>}
      {(phase==='running'||phase==='paused') && <div className="flex gap-2"><button onClick={()=>input.current('pause')}>{phase==='paused'?<><Play size={14}/>Resume</>:<><Pause size={14}/>Pause</>}</button><button disabled={!score || phase==='paused'} className="flex-1 text-cs-green disabled:opacity-40" onClick={()=>input.current('bank')}>{replay?'End run':'Bank earnings'}</button></div>}
      <p className="text-sm leading-5 text-cs-muted">{phase==='paid'?'Your paid shift is over. Keep playing for a personal best during cooldown.':flight?'Tap or press Space to rise. Fly between the amber edges.':'Tap to hop. Swipe or use WASD or arrows to steer. Rest on teal medians.'}</p>
      {phase!=='paid' && !replay && <p className="text-xs leading-5 text-cs-muted">Score pay is capped at $24 before bonuses. Crashes bank your run. Bank before closing.</p>}
    </div>
  </section>
}
