import { useEffect, useRef, useState } from 'react'
import { Check, Crosshair, Hand, Minus, Plus, RotateCcw, Sticker, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getSkinRarityColor } from '../data/rarities'
import type { AppliedSticker, SkinInstance } from '../data/models'
import { useGame } from '../hooks/useGame'
import { getCurrentItemMarketValue } from '../utils/inventory'
import { appliedArt } from '../utils/stickerArt'
import { formatCurrency as cash } from '../utils/format'
import { getWearLabel } from '../utils/itemLabels'
import { SkinArtwork } from '../components/SkinArtwork'
import { Dialog } from './Dialog'
import { modelUrl } from './modelView'
import { canCraft, craftPremium, stickerById, stickerColor, stickerQuote } from './economy'
import { npcSlots } from './npcSlots'
import type { createScene, Position } from './localScene'
import './inspector.css'

type Viewer = NonNullable<Awaited<ReturnType<typeof createScene>>>

function LocalCanvas({ item, preview, move, placing, setPlacing }: {
  item: SkinInstance; preview?: AppliedSticker; move: (p:Position)=>void
  placing:boolean; setPlacing:(b:boolean)=>void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [scene,setScene] = useState<Viewer>()
  const [error,setError] = useState('')
  const [fallbackFace,setFace] = useState<'front'|'back'>('front')
  const original = useRef(item)
  const [onMove] = useState(() => move)
  useEffect(() => {
    const controller = new AbortController()
    import('./localScene').then(m => {
      if (canvas.current && !controller.signal.aborted) {
        return m.createScene(canvas.current,original.current,onMove,setError,controller.signal)
      }
    }).then(api => {
      if (!api || controller.signal.aborted) return
      const art = original.current.appliedStickers ?? []
      if (art.filter(s=>s.side==='back').length > art.length/2) api.view('back')
      setScene(api)
    }).catch(() => { if (!controller.signal.aborted) setError('WebGL unavailable. Showing the catalog view.') })
    return () => controller.abort()
  },[onMove])
  useEffect(() => {
    const existing = item.appliedStickers ?? []
    scene?.paint(preview ? [...existing,preview] : existing)
  },[scene,preview,item.appliedStickers])
  useEffect(() => {scene?.place(placing)},[scene,placing])

  useEffect(() => {
    if (preview?.side) scene?.view(preview.side)
  }, [scene,preview?.side])

  function side(face:'front'|'back') {
    scene?.view(face)
    setFace(face)
    if (preview) move({x:preview.x,y:preview.y,side:face})
  }

  return <>
    <canvas aria-label="Interactive 3D skin" ref={canvas} hidden={!!error}/>
    {!scene && !error && <span className="ins-loading">Preparing finish…</span>}
    {error && <div className="ins-flat">
      <SkinArtwork side={preview?.side ?? fallbackFace} item={{...item,appliedStickers:[...(item.appliedStickers ?? []),...(preview?[preview]:[])]}}/>
    </div>}
    <div className="ins-controls">
      <button onClick={()=>side('front')}>Front</button>
      <button onClick={()=>side('back')}>Back</button>
      {!error && <>
        <button aria-label="Zoom out" onClick={()=>scene?.zoom(.8)}><Minus size={16}/></button>
        <button aria-label="Zoom in" onClick={()=>scene?.zoom(1.25)}><Plus size={16}/></button>
        <button aria-label="Reset camera" onClick={()=>{scene?.zoom(0);scene?.view(preview?.side ?? 'front')}}><RotateCcw size={15}/></button>
      </>}
      {preview && !error && <button className="ins-mode" onClick={()=>setPlacing(!placing)}>{placing ? <><Hand size={14}/> Rotate view</> : <><Crosshair size={14}/> Move sticker</>}</button>}
    </div>
    <p className="ins-hint">{error || (placing ? 'Drag on the surface to place · Flip sides with Front or Back' : 'Drag to rotate · Scroll or pinch to zoom · Right-drag to pan')}</p>
  </>
}

export default function Inspector({item: source, editable, close}: {item:SkinInstance; editable:boolean; close:()=>void}) {
  const {state,dispatch} = useGame()
  const owned = editable && state.inventory.find(i=>i.instanceId===source.instanceId)
  const item = owned || source
  const allowed = !!owned && !item.isLocked && canCraft(item)
  const book = state.stickerBook
  const ownedIds = Object.keys(book.counts)
  const art = appliedArt(item)
  const value = getCurrentItemMarketValue(item,state.marketValues)
  const fee = craftPremium(item)
  const [preview,setPreview] = useState<AppliedSticker>()
  const [placing,setPlacing] = useState(false)
  const [search,setSearch] = useState('')
  const [notice,setNotice] = useState('')
  const src = modelUrl(item)
  const [detailPreview, setDetailPreview] = useState<string>()
  const [online,setOnline] = useState(!!src && navigator.onLine && !art.length && !(allowed && ownedIds.length))
  const candidates = ownedIds.map(id=>stickerById.get(id)!).filter(s=>s.name.toLowerCase().includes(search.toLowerCase()))
  const sticker = preview && stickerById.get(preview.stickerId)
  const slots = npcSlots(item.weapon)
  const total = preview ? craftPremium({...item,appliedStickers:[...(item.appliedStickers ?? []),preview]}) : fee

  function choose(id: string) {
    const target = slots.find(p=>art.every(({placement:a})=>Math.hypot(a.x-p.x,a.y-p.y)>.07)) ?? slots[0]
    setOnline(false)
    setDetailPreview(undefined)
    setNotice('')
    setPreview({stickerId:id,...target,side:'front',rotation:0})
    setPlacing(true)
  }
  function apply() {
    if (!preview || !sticker || !allowed || art.length>=5 || !book.counts[preview.stickerId]) return
    dispatch({type:'APPLY_STICKER', instanceId:item.instanceId, placement:preview, revision:book.revision})
    setDetailPreview(undefined)
    setNotice(sticker.name + ' applied')
    setPreview(undefined)
    setPlacing(false)
  }
  return <Dialog label="3D inspection" className="ins-dialog" close={close}>
    <div className="ins-head">
      <div>
        <p className="st-label" style={{color:getSkinRarityColor(item)}}>{item.statTrak ? 'StatTrak™ · ' : item.souvenir ? 'Souvenir · ' : ''}{item.weapon}</p>
        <h2>{item.finish}</h2>
      </div>
      <div className="ins-facts"><span>{getWearLabel(item.wear)} · {item.floatValue.toFixed(6)}</span>
        <span>Pattern {item.paintSeed == null ? 'unrecorded' : '#'+item.paintSeed}</span>
        <strong>{cash(value)}</strong>
      </div>
    </div>
    <div className="ins-layout">
      <div className="ins-left">
        <div className="ins-stage">
          {online && src ? <iframe key={detailPreview ?? src} src={detailPreview ?? src} title="Detailed 3D model by reskins.gg" allow="fullscreen" sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-popups" referrerPolicy="no-referrer"/> :
            <LocalCanvas item={item} preview={preview} placing={placing} setPlacing={setPlacing}
              move={point=>setPreview(p=>p && {...p,...point})}/>}
        </div>
        <div className="ins-foot">
          <div className="st-tabs">
            {src && <button aria-pressed={online} disabled={preview?.side === 'back'} onClick={()=>{
              setDetailPreview(preview ? modelUrl({...item,appliedStickers:[...(item.appliedStickers ?? []),preview]}) : undefined)
              setOnline(true)
            }}>3D model</button>}
            <button aria-pressed={!online} onClick={()=>{setOnline(false);setDetailPreview(undefined)}}>Sticker studio</button>
          </div>
          <p>{online ? <>Model by <a href="https://reskins.gg/" target="_blank" rel="noreferrer">reskins.gg</a> · {art.length || detailPreview ? 'Front sticker positions are approximate. See both sides in the studio.' : 'Requires internet. Switch to the studio for local inspection.'}</> :
            'Local reconstruction from catalog art. The reverse, paint pattern and wear are approximations.'}</p>
        </div>
      </div>
      <aside className="ins-drawer">
        {canCraft(item) ? <>
          <div className="st-between"><h3>Applied stickers</h3><span>{art.length} / 5</span></div>
          <div className="ins-slots">{Array.from({length:5},(_,i) => {
            const a=art[i]
            return <div key={i} title={a ? a.sticker.name+' · '+a.placement.side+' · '+a.placement.rotation+'°' : 'Empty'}>
              {a ? <img src={a.sticker.image} alt={a.sticker.name}/> : <span>{i+1}</span>}
            </div>
          })}</div>
          {art.length > 0 && <div className="ins-list">{art.map(({sticker:s,placement:p},i) =>
            <div className="st-between" key={i}><span style={{color:stickerColor(s)}}>{s.name}</span><small>{p.side}</small></div>)}
            <div className="st-between"><b>Craft premium</b><strong>+{cash(fee)}</strong></div>
          </div>}
          {notice && <p role="status" className="ins-success"><Check size={14}/> {notice}</p>}
          {preview && sticker ? <div className="ins-preview">
            <div className="st-between"><h3>Preview</h3><button aria-label="Cancel sticker" onClick={()=>{setPreview(undefined);setPlacing(false);setDetailPreview(undefined)}}><X size={18}/></button></div>
            <div className="ins-choice"><img src={sticker.image} alt=""/><span>{sticker.name}<small>{preview.side} · {cash(stickerQuote(sticker,state.lastMarketTick))} loose</small></span></div>
            {online ? <button className="st-secondary" onClick={()=>{setOnline(false);setDetailPreview(undefined)}}>Adjust in sticker studio</button> : <>
            <div className="ins-presets">{slots.map((p,i)=><button key={i} aria-label={'Position '+(i+1)} onClick={()=>setPreview({...preview,...p})}>{i+1}</button>)}</div>
            <label className="st-between" htmlFor="decal-rotation">Rotation <b>{preview.rotation}°</b></label>
            <input id="decal-rotation" type="range" min="-180" max="180" value={preview.rotation} onChange={e=>setPreview({...preview,rotation:Number(e.target.value)})}/>
            </>}
            <div className="st-between"><span>New estimate</span><strong>{cash(value-fee+total)}</strong></div>
            <p>Applying uses one copy permanently. Matching designs and clear placement can raise collector offers.</p>
            <button className="st-primary w-full" disabled={!allowed || !book.counts[sticker.id]} onClick={apply}><Check size={17}/>Apply sticker</button>
          </div> : !allowed ? <p>{owned ? 'Unlock this skin to apply stickers.' : 'View only · Stickers stay with this exact skin when sold.'}</p> :
          art.length===5 ? <p>All five slots are filled.</p> : <>
            <h3 className="mt-4">My stickers</h3>
            {ownedIds.length>5 && <input type="search" value={search} className="st-search w-full" placeholder="Find a design" aria-label="Find a design" onChange={e=>setSearch(e.target.value)}/>}
            <div className="ins-owned">{candidates.map(s=>
              <button key={s.id} className="ins-choice" onClick={()=>choose(s.id)}>
                <img src={s.image} loading="lazy" alt=""/><span>{s.name}<small>{cash(stickerQuote(s,state.lastMarketTick))} · {s.rarity}</small></span><b>×{book.counts[s.id]}</b>
              </button>)}</div>
            {!ownedIds.length && <p>Open a capsule or buy a loose sticker, then select it here to preview your craft.</p>}
            <Link className="st-secondary" to="/stickers"><Sticker size={15}/> Sticker Capsules</Link>
          </>}
        </> : <><h3>Finish details</h3><p>This collectible cannot take stickers.</p><p>{item.pattern?.description ?? item.pattern?.name}</p></>}
      </aside>
    </div>
  </Dialog>
}
