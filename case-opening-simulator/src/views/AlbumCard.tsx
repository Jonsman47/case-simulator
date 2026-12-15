import { useRef, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Link, useInRouterContext } from 'react-router-dom'
import { Bookmark, Check, ChevronLeft, ChevronRight, Diamond, X } from 'lucide-react'
import { AssetImage } from '../components/AssetImage'
import { useGame } from '../hooks/useGame'
import { useDialogFocus } from '../hooks/useDialogFocus'
import { getSkinRarityColor } from '../data/rarities'
import { getSkinRarityLabel, getWearLabel } from '../utils/itemLabels'
import { collectibleGrades, sourceNames, type AlbumCard } from '../utils/album'
import { wearShortLabels } from '../utils/collectionBook'
import { formatCurrency } from '../utils/format'
import { getFeatureProgress } from '../progression/featureUnlocks'
import { useLanguage } from '../i18n/language'

export function Sleeve({ card, fresh, pinned, preview = false }: { card: AlbumCard; fresh?: boolean; pinned?: boolean; preview?: boolean }) {
  const {item, seen, serial, entry} = card
  const divider = item.stickerGrade ? item.finish.lastIndexOf(' | ') : -1
  const foil = collectibleGrades.has(item.rarity) || Math.max(entry?.highestValue ?? 0,card.price) >= 100
  return <span className="folio-card" data-found={seen || preview} data-foil={foil && seen}
      style={{'--grade':getSkinRarityColor(item)} as CSSProperties}>
    <span className="folio-serial">
      <span>{serial}</span>
      {fresh && seen ? <b>New</b> : pinned ? <Bookmark fill="currentColor" size={14}/> : foil && seen ? <Diamond size={14} fill="currentColor"/> : null}
    </span>
    <span className="folio-art">
      <AssetImage src={item.image} alt="" draggable={false} loading="eager"/>
      {!seen && !preview && <span aria-hidden="true">?</span>}
    </span>
    <span className="folio-label">
      <small translate={item.stickerGrade?undefined:"no"}>{item.stickerGrade ?? item.weapon}
        {divider > 0 && <span translate="no"> · {item.finish.slice(divider + 3)}</span>}
      </small>
      <strong translate="no" title={item.finish}>{divider > 0 ? item.finish.slice(0,divider) : item.finish}</strong>
    </span>
    <span className="sr-only">{seen ? 'Discovered' : 'Undiscovered'}</span>
  </span>
}

interface InspectProps {
  card: AlbumCard
  previous?: () => void
  next?: () => void
  close: () => void
  showItem: (id: string) => void
}
export function InspectCard({card, previous, next, close, showItem}: InspectProps) {
  const {state,dispatch} = useGame()
  const lang = useLanguage()
  const inRouter = useInRouterContext()
  const dialog = useRef<HTMLElement>(null)
  useDialogFocus({ containerRef: dialog, onEscape: close })
  const {item, seen, held, entry, applied, price, bestCopy, sources} = card
  const pins = state.stickerBook.page ?? []
  const pinned = pins.includes(item.id)
  const canPin = pinned || pins.length < 5
  const published = getFeatureProgress(state).some(f=>f.id==='cswear' && f.unlocked)
  const source = sources[0]
  return createPortal(<div className="folio-shade" onClick={e=>{ if(e.target === e.currentTarget) close() }}>
    <section ref={dialog} role="dialog" aria-modal="true" aria-labelledby="folio-title" className="folio-inspect"
      data-skip={state.settings.animationSpeed === 'skip' || !state.settings.animationsEnabled || state.settings.simplifiedAnimations} onKeyDown={e=>{
        if(e.key==='ArrowLeft') previous?.()
        if(e.key==='ArrowRight') next?.()
      }}>
      <header>
        <button aria-label="Close" onClick={close}><X size={20}/></button>
        <span>{seen ? 'Discovered' : 'Undiscovered'}</span>
        <button aria-label="Previous card" disabled={!previous} onClick={previous}><ChevronLeft/></button>
        <button aria-label="Next card" disabled={!next} onClick={next}><ChevronRight/></button>
      </header>
      <div className="folio-zoom" key={item.id}>
        <Sleeve card={card} preview/>
        <div className="folio-info">
          <h2 id="folio-title" translate="no" aria-live="polite">{item.stickerGrade ? item.finish : item.weapon + ' | ' + item.finish}</h2>
          <p>{getSkinRarityLabel(item)}</p>
          <dl>
            <dt>Market price</dt><dd>{formatCurrency(price)}</dd>
            <dt>Owned</dt><dd>{held}</dd>
            {entry && <>
              <dt>First discovery</dt><dd>{new Date(entry.firstFoundAt).toLocaleDateString(lang)}</dd>
              <dt>Times found</dt><dd>{entry.timesFound}</dd>
              <dt>Best Float</dt><dd>{entry.bestFloat?.toFixed(6) ?? '—'}</dd>
              <dt>Highest Value</dt><dd>{entry.highestValue != null ? formatCurrency(entry.highestValue) : '—'}</dd>
            </>}
          </dl>
          {applied && <p>Applied</p>}
          {!!card.wears.length && <div className="folio-wears">{card.wears.map(wear=>
            <span key={wear} title={getWearLabel(wear)}>{entry?.foundWearConditions.includes(wear) && <Check size={14}/>} {wearShortLabels[wear]}</span>
          )}</div>}
          {card.complete && <p>Wear Set Complete</p>}
          {source && inRouter && <Link translate="no" to={(item.stickerGrade ? '/stickers?capsule=' : '/cases?case=')+source}>{sourceNames.get(source)} ↗</Link>}
          {inRouter && sources.length > 1 && <details>
            <summary>Other sources · {sources.length - 1}</summary>
            {sources.slice(1).map(id=><Link key={id} translate="no" to={'/cases?case='+encodeURIComponent(id)}>{sourceNames.get(id)} ↗</Link>)}
          </details>}
          {published && inRouter && <Link to={'/cswear?skin='+encodeURIComponent(item.id)}>CSWEAR ↗</Link>}
          <div className="folio-links">
            <button disabled={!canPin} onClick={()=>dispatch({type:'SET_PAGE',ids:pinned?pins.filter(id=>id!==item.id):[...pins,item.id]})}>
              <Bookmark size={15} fill={pinned?'currentColor':'none'}/>{pinned?'Unpin':canPin?'Pin to Home':'5 / 5'}
            </button>
            {bestCopy && <button onClick={()=>showItem(bestCopy.instanceId)}>Inspect owned copy</button>}
          </div>
        </div>
      </div>
    </section>
  </div>,document.body)
}
