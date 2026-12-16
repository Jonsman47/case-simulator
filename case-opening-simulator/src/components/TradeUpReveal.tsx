import { Check, FastForward, Layers3, X } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Rarity, type AcquisitionReveal, type SkinInstance } from '../data/models'
import type { GameState } from '../data/gameState'
import { getSkinRarityColor } from '../data/rarities'
import { useDialogFocus } from '../hooks/useDialogFocus'
import { getSkinRarityLabel, getWearLabel } from '../utils/itemLabels'
import { formatCurrency } from '../utils/format'
import { studioSound } from '../utils/studioSound'
import { AssetImage } from './AssetImage'
import { ItemEditionBadge } from './ItemEditionBadge'
import { PatternDetails } from './PatternInfo'
import './tradeUpReveal.css'

export interface RevealProps {
  acquisition: AcquisitionReveal
  onClaim: (id:string)=>void
  inputs?: SkinInstance[]
  settings?: GameState['settings']
  reducedMotion?: boolean
  tradeUpResult?: { inputValue:number; outputValue:number; profit:number }
}

export function TradeUpReveal({acquisition,inputs=[],settings,onClaim,reducedMotion,tradeUpResult:result}:RevealProps) {
  const {item,id} = acquisition
  const tier = item.rarity===Rarity.SpecialItem || item.rarity===Rarity.Contraband ? 4 :
    item.rarity===Rarity.Covert ? 3 : item.rarity===Rarity.Classified ? 2 : item.rarity===Rarity.Restricted ? 1 : 0
  const accent = getSkinRarityColor(item)
  const instant = reducedMotion || settings?.simplifiedAnimations || settings?.animationsEnabled===false ||
    settings?.animationSpeed==='skip' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  // Only live trades have the exact inputs. Restored saves go straight to their committed result.
  const resume = !!settings && !inputs.length
  const duration = settings?.animationSpeed==='fast' ? .74 : 1.36 + .105*tier
  const [phase,setPhase] = useState<'intro'|'result'|'skipped'>(instant || resume ? 'skipped':'intro')
  const done = phase!=='intro'
  const dialog = useRef<HTMLElement>(null)
  const primary = useRef<HTMLButtonElement>(null)
  const claimed = useRef(false)
  const soundEnabled = !!settings?.soundEnabled, soundVolume=settings?.soundVolume ?? 0

  function accept() {
    if (!done) { setPhase('skipped'); return }
    if (claimed.current) return
    claimed.current = true
    onClaim(id)
  }
  useDialogFocus({containerRef:dialog,initialFocusRef:primary,onEscape:accept})
  useEffect(()=>{
    if (phase!=='intro') return
    const handle=window.setTimeout(()=>setPhase(instant?'skipped':'result'),instant?0:duration*1000)
    return ()=>window.clearTimeout(handle)
  },[duration,phase,instant])
  useEffect(()=>{
    if (resume) return
    return studioSound({soundEnabled,soundVolume},phase==='intro'?'combine':'reveal',tier,duration)
  },[phase,tier,duration,soundEnabled,soundVolume,resume])

  return createPortal(<div className="exchange-shade">
    <section className="exchange" aria-modal="true" role="dialog" aria-label="Trade-Up reveal" ref={dialog}
      data-phase={phase} data-tier={tier} style={{'--accent':accent,'--duration':duration+'s'} as CSSProperties}>
      <header>
        <span><Layers3 size={17}/>{done?'Contract Result':'Contract sealed'}</span>
        {done ? <button aria-label="Claim and close" onClick={accept}><X size={20}/></button> :
          <small>{inputs.length || ''} <span>Inputs consumed</span></small>}
      </header>
      <div className="exchange-stage">
        <div className="exchange-lines" aria-hidden="true"/>
        {!done && <div className="exchange-stack" data-rows={inputs.length>5?2:1} aria-hidden="true">
          {inputs.map((input,i)=>{
            const x=i%5-2, y=inputs.length>5 ? i<5?-.55:.55 : 0
            return <div key={input.instanceId} style={{'--x':x,'--y':y,'--i':i%5,'--tint':getSkinRarityColor(input)} as CSSProperties}>
              <small>{String(i+1).padStart(2,'0')}</small>
              <AssetImage src={input.image} alt="" loading="eager"/>
            </div>
          })}
          <i/>
        </div>}
        <div className="exchange-output" aria-hidden={!done}>
          <div className="exchange-halo" aria-hidden="true"/>
          {tier>=2 && <div className="exchange-rays" aria-hidden="true">{Array.from({length:6+tier*4},(_,i)=>
            <i key={i} style={{transform:'rotate('+(i*360/(6+tier*4))+'deg)'}}/>)}</div>}
          <AssetImage loading="eager" src={item.image} alt="" />
        </div>
      </div>
      <div className="exchange-report" aria-live="polite">
        {done ? <>
          <div className="exchange-grade"><span>{getSkinRarityLabel(item)}</span><ItemEditionBadge item={item} compact/></div>
          <h2 translate="no">{item.weapon} <span>|</span> {item.finish}</h2>
          <div className="exchange-wear">
            <span>{getWearLabel(item.wear)}</span><span>{item.floatValue.toFixed(6)}</span>
            {item.paintSeed!=null && <span>#{item.paintSeed}</span>}
          </div>
          <div className="exchange-values">
            {result && <div><small>Inputs consumed</small><b>{formatCurrency(result.inputValue)}</b></div>}
            <div><small>Trade-up output</small><b>{formatCurrency(result?.outputValue??item.marketValue)}</b></div>
            {result && <div><small>Value change</small><b style={{color:result.profit>=0?'#84e9bf':'#ffb796'}}>{result.profit>0?'+':''}{formatCurrency(result.profit)}</b></div>}
          </div>
          {item.pattern && item.pattern.premiumMultiplier>1 && <details><summary>Pattern</summary><PatternDetails item={item}/></details>}
        </> : <div className="exchange-wait"><div/><p>Exchanging skins</p></div>}
      </div>
      <footer><button ref={primary} onClick={accept}>{done?<><Check size={18}/>Claim</>:<><FastForward size={17}/>Skip reveal</>}</button></footer>
    </section>
  </div>,document.body)
}
