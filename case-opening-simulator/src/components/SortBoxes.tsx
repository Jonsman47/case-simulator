import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { ArrowDown, Check, CheckCheck } from 'lucide-react'
import { useGame } from '../hooks/useGame'
import { formatCurrency } from '../utils/format'
import { shuffle } from '../utils/musicQuiz'
import { studioSound } from '../utils/studioSound'
import './sortBoxes.css'

const palette = {
  red: ['#ff6e55','#973321','Red','M0 -12L13 10H-13Z'],
  blue: ['#65bdff','#286699','Blue','M0 -13L13 0 0 13 -13 0Z'],
  green: ['#56d9a1','#18755a','Green','M-10 -10H10V10H-10Z'],
  yellow:['#ffce61','#a96a19','Yellow','M-11 0a11 11 0 1 1 22 0a11 11 0 1 1 -22 0'],
} as const
type Color = keyof typeof palette
const colors = Object.keys(palette) as Color[]
const paint = (color:Color)=>({'--cargo':palette[color][0]} as CSSProperties)

export function Crate({color}:{color:Color}) {
  const [ink,shade,,symbol] = palette[color]
  return <svg className="cargo-box" aria-hidden="true" viewBox="0 0 140 120" fill="none">
    <path d="M7 25L24 8H116L133 25V103L125 112H15L7 103Z" fill="#121923" stroke="#101720" strokeWidth="4" strokeLinejoin="round"/>
    <path d="M10 26L26 10H114L130 26" fill={ink}/>
    <path d="M14 25L29 13H111L126 25Z" fill={shade}/>
    <path d="M32 23L40 14H100L108 23Z" fill={ink}/>
    <path d="M10 28H130V103L124 109H16L10 103Z" fill={shade}/>
    <path d="M11 29H129V48H11ZM17 55H123V97H17Z" fill={ink}/>
    <path d="M12 30H128M17 56H123M20 101H120" stroke="#fff" opacity=".48" strokeWidth="2"/>
    <path d="M10 49H130" stroke="#181d25" strokeWidth="5"/>
    {[29,40,100,111].map(x=><path key={x} d={'M'+x+' 62v28'} stroke={shade} strokeWidth="6" strokeLinecap="round"/>)}
    {[0,1].map(n=><g key={n} transform={n?'translate(140 0) scale(-1 1)':undefined}>
      <path d="M8 26H21V95H32V111H16L8 103ZM23 10H37L23 26H8Z" fill="#253340"/>
      <path d="M11 36H18M11 41H18M11 77H18M11 82H18M12 99H27" stroke="#728394" strokeWidth="2"/>
      <path d="M26 34H43V58H26Z" fill="#101c29" stroke="#0f131c" strokeWidth="2"/>
      <path d="M28 37H41V50H28Z" fill="#8c9aaa"/>
      <path d="M28 37H41" stroke="#e0e5e9" strokeWidth="3"/>
      <circle cx="18" cy="104" r="2" fill="#b5bfc9"/>
    </g>)}
    <rect x="51" y="58" width="38" height="36" rx="4" fill="#14202c" stroke="#eee" strokeOpacity=".35"/>
    <path d={symbol} transform="translate(70 76)" fill={ink}/>
    <path d="M54 38H86" stroke="#31343b" strokeDasharray="1 2 4 2 2 1" strokeWidth="9"/>
  </svg>
}

type Grip = {pointer:number; color:Color; x:number; y:number; lifted:boolean}
export function SortBoxes({onClose}:{onClose:()=>void}) {
  const {state,dispatch} = useGame()
  const {settings} = state
  const [crates] = useState(()=>shuffle(colors))
  const [docks] = useState(()=>{
    const order=shuffle(colors)
    if(order.every((c,i)=>crates[i]===c)) order.push(order.shift()!)
    return order
  })
  const [held,setHeld] = useState<Color>()
  const [hover,setHover] = useState<Color>()
  const [loaded,setLoaded] = useState<Color[]>([])
  const [notice,setNotice] = useState('')
  const grip=useRef<Grip>(undefined)
  const ignoreClick=useRef(false)
  const complete=useRef(false)
  const board=useRef<HTMLDivElement>(null)
  const motion=settings.animationsEnabled && !settings.simplifiedAnimations && settings.animationSpeed!=='skip' &&
    !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const paid=state.workSettlement?.id==='sortBoxes' ? state.workSettlement.paid : undefined
  function select(color:Color) {
    if (loaded.includes(color)) return
    setHeld(color)
    setNotice('')
    studioSound(settings,'lift')
  }
  function place(color:Color,target:Color,origin?:DOMRect) {
    if(complete.current || loaded.includes(color)) return
    setHeld(undefined)
    setHover(undefined)
    if(color!==target) {
      setNotice('Match the symbol or color.')
      studioSound(settings,'reject')
      if(motion) board.current?.querySelector('[data-dock="'+target+'"]')?.animate?.(
        [{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'none'}],{duration:160})
      return
    }
    const next=[...loaded,color]
    const last=next.length===colors.length
    if(last) {
      complete.current=true
      try { dispatch({type:'COMPLETE_WORK_MINIGAME',gameId:'sortBoxes'}) }
      catch {complete.current=false;setNotice('Sort Boxes hit a problem. No reward or cooldown was applied.');return}
    }
    const start=origin ?? board.current?.querySelector('[data-crate="'+color+'"] svg')?.getBoundingClientRect()
    setNotice('')
    setLoaded(next)
    studioSound(settings,last?'dispatch':'seat',loaded.length)
    requestAnimationFrame(()=>{
      const end=board.current?.querySelector('[data-dock="'+target+'"] .cargo-box')
      if (motion && start && end) {
        const to=end.getBoundingClientRect()
        const x=start.x-to.x+(start.width-to.width)/2, y=start.y-to.y+(start.height-to.height)/2
        end.animate?.([{transform:'translate('+x+'px,'+y+'px) scale(1.05)'},{transform:'scale(.94)',offset:.8},{transform:'none'}],
          {duration:origin?210:330,easing:'cubic-bezier(.18,.67,.26,1)'})
      }
      if (!origin) board.current?.querySelector<HTMLButtonElement>(last?'footer button':'[data-crate]:enabled')?.focus({preventScroll:true})
    })
  }
  function dockAt(e:PointerEvent) {
    return document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-dock]')?.dataset.dock as Color | undefined
  }
  function move(e:PointerEvent<HTMLButtonElement>) {
    const g=grip.current
    if(!g || g.pointer!==e.pointerId) return
    const x=e.clientX-g.x, y=e.clientY-g.y
    if(!g.lifted && Math.hypot(x,y)<5) return
    if(!g.lifted) {
      g.lifted=true
      select(g.color)
      e.currentTarget.dataset.dragging='true'
    }
    e.currentTarget.style.transform='translate3d('+x+'px,'+y+'px,0)'
    setHover(dockAt(e))
  }
  function release(e:PointerEvent<HTMLButtonElement>,cancel=false) {
    const g=grip.current
    if(!g || g.pointer!==e.pointerId) return
    grip.current=undefined
    if(!g.lifted) return
    ignoreClick.current=true
    const origin=e.currentTarget.querySelector('svg')?.getBoundingClientRect()
    const dock=cancel?undefined:dockAt(e)
    delete e.currentTarget.dataset.dragging
    e.currentTarget.style.transform=''
    setHover(undefined)
    if(dock) place(g.color,dock,origin)
    else setHeld(undefined)
  }
  return <div ref={board} className="sort-floor" data-testid="sortBoxes-game" data-motion={motion}>
    <header>
      <span>{loaded.length===4?<CheckCheck/>:<ArrowDown/>}<span>Sorted</span> {loaded.length}/4</span>
      <div>{colors.map((c,i)=><i key={c} data-on={i<loaded.length}/>)}</div>
    </header>
    <div className="sort-rack">
      {crates.map((c,i)=><button key={c} style={paint(c)} data-crate={c} data-position-key={'box-'+i}
        aria-label={palette[c][2]+' box'} aria-pressed={held===c} disabled={loaded.includes(c)}
        onPointerDown={e=>{
          if(e.button!==0 || !e.isPrimary || grip.current) return
          ignoreClick.current=false
          e.currentTarget.setPointerCapture(e.pointerId)
          grip.current={pointer:e.pointerId,x:e.clientX,y:e.clientY,color:c,lifted:false}
        }}
        onPointerMove={move} onPointerUp={e=>release(e)} onPointerCancel={e=>release(e,true)}
        onLostPointerCapture={e=>release(e,true)}
        onClick={e=>{
          if(ignoreClick.current && e.detail){ignoreClick.current=false;return}
          if(held===c) setHeld(undefined)
          else select(c)
        }}>
        {loaded.includes(c)?<Check/>:<Crate color={c}/>}
      </button>)}
    </div>
    <div className="sort-aisle" aria-hidden="true"><i/><ArrowDown/><i/></div>
    <div className="sort-bays">
      {docks.map((c,i)=><button key={c} data-position-key={'container-'+i} style={paint(c)}
        data-dock={c} data-over={hover===c} data-loaded={loaded.includes(c)}
        disabled={loaded.includes(c)} aria-label={palette[c][2]+' container'}
        onClick={()=>{if(held)place(held,c)}}>
        {loaded.includes(c)?<Crate color={c}/>:<svg className="sort-mark" aria-hidden="true" viewBox="-16 -16 32 32"><path d={palette[c][3]}/></svg>}
        <span>{palette[c][2]}</span>
      </button>)}
    </div>
    <footer role="status">{notice ? <span className="sort-error">{notice}</span> : loaded.length===4 ?
      <><strong><span>All four boxes sorted.</span> {paid!==undefined && '+'+formatCurrency(paid).replace(/\.00$/,'')}</strong><button onClick={onClose}>Finish</button></> :
      <span>Drag or tap a crate, then its dock.</span>}</footer>
  </div>
}
