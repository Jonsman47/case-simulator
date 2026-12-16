import { AssetImage } from '../components/AssetImage'
import { stickerBadgeUrl } from './fallbackArt'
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
import { canCraft, craftPremium, stickerById, stickerColor } from './economy'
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
  const [usingBadge,setUsingBadge] = useState(false)
  const [fallbackFace,setFace] = useState<'front'|'back'>('front')
  const original = useRef(item)
  const [onMove] = useState(() => move)
  useEffect(() => {
    const controller = new AbortController()
    import('./localScene').then(m => {
      if (canvas.current && !controller.signal.aborted) {
        return m.createScene(canvas.current,original.current,onMove,setError,controller.signal,setUsingBadge)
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
    <p className="ins-hint">{error || (usingBadge ? 'Sticker art is offline. Numbered badges show placement.' : placing ? 'Drag on the surface to place · Flip sides with Front or Back' : 'Drag to rotate · Scroll or pinch to zoom · Right-drag to pan')}</p>
  </>
}

function suggested(item: SkinInstance, id: string): AppliedSticker {
  const slots = npcSlots(item.weapon)
  const target = slots.find(p=>item.appliedStickers?.every(a=>a.side !== 'front' || Math.hypot(a.x-p.x,a.y-p.y)>.07) ?? true) ?? slots[0]
  return {stickerId:id,...target,side:'front',rotation:0}
}

export default function Inspector({item: source, editable, close, compose, initialCopy, changeSkin, onCrafted}: {
  onCrafted?:(skin:SkinInstance)=>void
  item:SkinInstance; editable:boolean; close:()=>void; compose?:boolean; initialCopy?:SkinInstance; changeSkin?:()=>void
}) {
  const {state,dispatch} = useGame()
  const owned = editable && state.inventory.find(i=>i.instanceId===source.instanceId)
  const item = owned || source
  const allowed = !!owned && !item.isLocked && canCraft(item)
  const book = state.stickerBook
  const available = state.inventory.filter(i=>i.stickerGrade && !i.isLocked && !i.isFavorited &&
    !Object.values(state.trophyAssignments).some(t=>t?.itemId===i.instanceId))
  const ownedIds = [...new Set(available.map(i=>i.id))]
  const [flat, setFlat] = useState(!!compose)
  const [confirm, setConfirm] = useState(false)
  const [copyId, setCopyId] = useState(initialCopy?.instanceId)
  const art = appliedArt(item)
  const value = getCurrentItemMarketValue(item,state.marketValues)
  const fee = craftPremium(item)
  const [preview,setPreview] = useState<AppliedSticker | undefined>(()=>initialCopy ? suggested(item,initialCopy.id) : undefined)
  const [placing,setPlacing] = useState(false)
  const [search,setSearch] = useState('')
  const [notice,setNotice] = useState('')
  const src = modelUrl(item)
  const [detailPreview, setDetailPreview] = useState<string>()
  const [online,setOnline] = useState(!compose && !!src && navigator.onLine && !art.length && !(allowed && ownedIds.length))
  const candidates = ownedIds.map(id=>stickerById.get(id)!).filter(s=>s.name.toLowerCase().includes(search.toLowerCase()))
  const sticker = preview && stickerById.get(preview.stickerId)
  const copy = available.find(i=>i.instanceId===copyId && i.id===preview?.stickerId)
  const slots = npcSlots(item.weapon)
  const total = preview ? craftPremium({...item,appliedStickers:[...(item.appliedStickers ?? []),preview]}) : fee

  function choose(id: string) {
    setCopyId(available.find(i=>i.id===id)?.instanceId)
    setConfirm(false)
    setOnline(false)
    setDetailPreview(undefined)
    setNotice('')
    setPreview(suggested(item,id))
    setPlacing(true)
  }
  function apply() {
    if (!preview || !sticker || !allowed || art.length>=5 || !copy) return
    if (!confirm) return setConfirm(true)
    setConfirm(false)
    dispatch({type:'APPLY_STICKER', stickerInstanceId:copy.instanceId, instanceId:item.instanceId, placement:preview, revision:book.revision})
    onCrafted?.(item)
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
          {flat ? <>
            <div className="ins-board">
              <SkinArtwork item={{...item, appliedStickers:[...(item.appliedStickers ?? []), ...(preview ? [preview] : [])]}}
                side={preview?.side} overlay={preview && !confirm && slots.map((slot,i) => {
                  const active = slot.x===preview.x && slot.y===preview.y
                  return <button key={i} className="ins-point" aria-label={'Place at position '+(i+1)} aria-pressed={active}
                    style={{left:slot.x*100+'%',top:slot.y*100+'%'}} onClick={()=>setPreview({...preview,...slot})}>
                    <span>{active ? '' : i+1}</span></button>
                })}/>
            </div>
            <div className="ins-controls">{preview && !confirm && <>
              {(['front','back'] as const).map(side=><button key={side} aria-pressed={preview.side===side} onClick={()=>setPreview({...preview,side})}>{side==='front'?'Front':'Back'}</button>)}
              <button onClick={()=>{setFlat(false);setPlacing(true)}}>Fine-tune in 3D</button>
            </>}</div>
            <p className="ins-hint">{confirm ? 'Preview only · Check the placement before applying' : preview ? 'Tap a numbered spot or fine-tune by dragging in 3D' : 'Choose a design from Inventory'}</p>
          </> : online && src ? <iframe key={detailPreview ?? src} src={detailPreview ?? src} title="Detailed 3D model by reskins.gg" allow="fullscreen" sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-popups" referrerPolicy="no-referrer"/> :
            <LocalCanvas item={item} preview={preview} placing={placing && !confirm} setPlacing={setPlacing}
              move={point=>setPreview(p=>p && {...p,...point})}/>}
        </div>
        <div className="ins-foot">
          <div className="st-tabs">
            {src && <button aria-pressed={online} disabled={preview?.side === 'back'} onClick={()=>{
              setDetailPreview(preview ? modelUrl({...item,appliedStickers:[...(item.appliedStickers ?? []),preview]}) : undefined)
              setFlat(false)
              setOnline(true)
            }}>3D model</button>}
            <button aria-pressed={!online && !flat} onClick={()=>{setOnline(false);setFlat(false);setDetailPreview(undefined);setPlacing(!!preview)}}>3D studio</button>
            {allowed && <button aria-pressed={flat} onClick={()=>{setOnline(false);setFlat(true)}}>Quick placement</button>}
          </div>
          {flat ? <p>Try any position for free. Only confirmation uses a copy.</p> : <p>{online ? <>Model by <a href="https://reskins.gg/" target="_blank" rel="noreferrer">reskins.gg</a> · {art.length || detailPreview ? 'Front sticker positions are approximate. See both sides in the studio.' : 'Requires internet. Switch to the studio for local inspection.'}</> :
            'Local reconstruction from catalog art. The reverse, paint pattern and wear are approximations.'}</p>}
        </div>
      </div>
      <aside className="ins-drawer">
        {canCraft(item) ? <>
          {changeSkin && <button className="st-secondary mb-3 w-full" onClick={changeSkin}>Choose another skin</button>}
          <div className="st-between"><h3>Applied stickers</h3><span>{art.length} / 5</span></div>
          <div className="ins-slots">{Array.from({length:5},(_,i) => {
            const a=art[i]
            return <div key={i} title={a ? a.sticker.name+' · '+a.placement.side+' · '+a.placement.rotation+'°' : 'Empty'}>
              {a ? <AssetImage src={a.sticker.image} fallbackSrc={stickerBadgeUrl(a.sticker.id)} alt={a.sticker.name}/> : <span>{i+1}</span>}
            </div>
          })}</div>
          {art.length > 0 && <div className="ins-list">{art.map(({sticker:s,placement:p},i) =>
            <div className="st-between" key={i}><span style={{color:stickerColor(s)}}>{s.name}</span><small>{p.side}</small></div>)}
            <div className="st-between"><b>Craft premium</b><strong>+{cash(fee)}</strong></div>
          </div>}
          {notice && <p role="status" className="ins-success"><Check size={14}/> {notice}</p>}
          {preview && sticker ? <div className="ins-preview">
            <div className="st-between"><h3>Preview</h3><button aria-label="Cancel sticker" onClick={()=>{setPreview(undefined);setConfirm(false);setPlacing(false);setDetailPreview(undefined)}}><X size={18}/></button></div>
            <div className="ins-choice"><AssetImage src={sticker.image} fallbackSrc={stickerBadgeUrl(sticker.id)} alt=""/><span>{sticker.name}<small>{preview.side} · {cash(state.marketValues[sticker.id] ?? sticker.price)} loose</small></span></div>
            {confirm ? <button className="st-secondary" onClick={()=>setConfirm(false)}>Edit placement</button> : online ? <button className="st-secondary" onClick={()=>{setOnline(false);setDetailPreview(undefined)}}>Adjust in sticker studio</button> : <>
            <div className="ins-presets">{slots.map((p,i)=><button key={i} aria-pressed={preview.x===p.x && preview.y===p.y} aria-label={'Position '+(i+1)} onClick={()=>setPreview({...preview,...p})}>{i+1}</button>)}</div>
            <label className="st-between" htmlFor="decal-rotation">Rotation <b>{preview.rotation}°</b></label>
            <input id="decal-rotation" type="range" min="-180" max="180" value={preview.rotation} onChange={e=>setPreview({...preview,rotation:Number(e.target.value)})}/>
            </>}
            <div className="st-between"><span>Skin estimate</span><strong>{cash(value)} → {cash(value-fee+total)}</strong></div>
            {art.some(({placement:p})=>p.side===preview.side && Math.hypot(p.x-preview.x,(p.y-preview.y)*.45)<.078) &&
              <p role="status">These stickers overlap. Try another position to keep both designs visible.</p>}
            <p>Applying uses one copy permanently. Matching designs and clear placement can raise collector offers.</p>
            <button className="st-primary w-full" disabled={!allowed || !copy} onClick={apply}><Check size={17}/>{confirm ? "Confirm application" : "Apply sticker"}</button>
          </div> : !allowed ? <p>{owned ? 'Unlock this skin to apply stickers.' : 'View only · Stickers stay with this exact skin when sold.'}</p> :
          art.length===5 ? <p>All five slots are filled.</p> : <>
            <h3 className="mt-4">Choose from Inventory</h3>
            {ownedIds.length>5 && <input type="search" value={search} className="st-search w-full" placeholder="Find a design" aria-label="Find a design" onChange={e=>setSearch(e.target.value)}/>}
            <div className="ins-owned">{candidates.map(s=>
              <button key={s.id} className="ins-choice" onClick={()=>choose(s.id)}>
                <AssetImage src={s.image} fallbackSrc={stickerBadgeUrl(s.id)} loading="lazy" alt=""/><span>{s.name}<small>{cash(state.marketValues[s.id] ?? s.price)} · {s.rarity}</small></span><b>×{available.filter(i=>i.id===s.id).length}</b>
              </button>)}</div>
            {!ownedIds.length && <p>No available stickers. Open a capsule or trade on CSWEAR. Locked and favorite copies stay protected.</p>}
            <Link className="st-secondary" to="/stickers"><Sticker size={15}/> Sticker Capsules</Link>
          </>}
        </> : <><h3>Finish details</h3><p>This collectible cannot take stickers.</p><p>{item.pattern?.description ?? item.pattern?.name}</p></>}
      </aside>
    </div>
  </Dialog>
}
