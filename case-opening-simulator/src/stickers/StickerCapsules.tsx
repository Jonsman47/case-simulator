import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { BadgeCheck, LockKeyhole, Search, Album, PackageOpen, Store, ArrowUpRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSound } from '../hooks/useSound'
import { useGame } from '../hooks/useGame'
import { formatCurrency as cash } from '../utils/format'
import { getInstantProceeds } from '../marketplace/sellingFees'
import { capsules, stickers, type StickerCapsule, type Sticker } from './catalog'
import { stickerAsk, stickerQuote, stickerColor, stickerById, capsuleTiers, stickerGrades, stickerColors, licenseCost, openingCost, rollSticker } from './economy'
import { Dialog } from './Dialog'

const tabs = ['Capsules', 'My stickers', 'Market'] as const
const icons = [PackageOpen, Album, Store]
const byCost = [...capsules].sort((a,b) => openingCost(a) - openingCost(b))
const accent = (sticker: Sticker) => ({ '--ink': stickerColor(sticker) } as CSSProperties)

function StickerTile({ sticker, select }: { sticker: Sticker; select: (s: Sticker) => void }) {
  const { state } = useGame()
  const owned = state.stickerBook.counts[sticker.id]
  return <button type="button" className="st-tile" onClick={() => select(sticker)} style={accent(sticker)}>
    {owned ? <span className="st-owned">×{owned}</span> : null}
    <img alt="" src={sticker.image} loading="lazy" decoding="async" />
    <strong>{sticker.name}</strong>
    <span className="st-between"><small>{sticker.rarity}</small><b>{cash(stickerQuote(sticker, state.lastMarketTick))}</b></span>
  </button>
}

function quoteHistory(sticker: Sticker, tick: number) {
  const history = Array.from({length: 49}, (_, i) => stickerQuote(sticker, tick ? tick - (48-i) * 60000 : 0))
  const low = Math.min(...history), high = Math.max(...history)
  return history.map((price, i) => [i * 8, high === low ? 24 : 44 - (price-low) * 40 / (high-low)].join(',')).join(' ')
}

function StickerDetail({ sticker, close }: { sticker: Sticker; close: () => void }) {
  const { state, dispatch } = useGame()
  const { counts, revision } = state.stickerBook
  const tick = state.lastMarketTick
  const value = stickerQuote(sticker, tick)
  const ask = stickerAsk(sticker, tick)
  const sell = getInstantProceeds(value)
  const qty = counts[sticker.id] ?? 0
  const [notice, setNotice] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [zoom, setZoom] = useState(false)
  return <Dialog label="Sticker details" close={close} className="st-small">
    <article style={accent(sticker)}>
      <button type="button" className="st-portrait" aria-label="Zoom sticker" aria-pressed={zoom} onClick={() => setZoom(!zoom)}
        onPointerMove={e => {
          const box = e.currentTarget.getBoundingClientRect()
          e.currentTarget.style.setProperty('--tilt', String((e.clientX - box.left) / box.width * 38 - 19) + 'deg')
        }} onPointerLeave={e => e.currentTarget.style.removeProperty('--tilt')}>
        <img src={sticker.image} alt={sticker.name} />
      </button>
      <div className="st-pad">
        <p className="st-label" style={{ color: 'var(--ink)' }}>{sticker.rarity} · {qty} owned</p>
        <h2>{sticker.name}</h2>
        <p>{capsules.find(c => c.id === sticker.capsuleId)?.name}</p>
        <div className="st-between mt-4"><span>Market estimate</span><strong>{cash(value)}</strong></div>
        <svg viewBox="0 0 384 48" className="my-2 w-full" aria-label="Simulated market trend, last 48 minutes" role="img">
          <polyline fill="none" stroke="var(--ink)" strokeWidth="2" points={quoteHistory(sticker, tick)} />
        </svg>
        <p>48-minute trend · Instant Sell deducts 15%. Buy prices include a dealer spread.</p>
        <div className="grid gap-2 mt-4 sm:grid-cols-2">
          <button type="button" className="st-primary" disabled={ask > state.money} onClick={() => {
            dispatch({ type:'BUY_STICKER', revision, stickerId: sticker.id, quote: ask })
            setConfirm(false); setNotice('Bought one for ' + cash(ask))
          }}>Buy one · {cash(ask)}</button>
          <button type="button" className="st-secondary" disabled={!qty} onClick={() => {
            if (!confirm) return setConfirm(true)
            dispatch({ type:'SELL_STICKER', revision, stickerId: sticker.id, quote: sell })
            setConfirm(false); setNotice('Sold one for ' + cash(sell))
          }}>{confirm ? 'Confirm sale' : 'Sell instantly'} · {cash(sell)}</button>
        </div>
        <div className="st-between mt-3"><p role="status">{confirm ? 'Sell one copy permanently?' : notice || 'Cash available · ' + cash(state.money)}</p>
          {confirm ? <button onClick={() => setConfirm(false)}>Cancel</button> : qty > 0 && <Link to="/inventory">Customize a skin <ArrowUpRight size={14} className="inline"/></Link>}
        </div>
      </div>
    </article>
  </Dialog>
}

function CapsuleDetail({ capsule, select, close }: { capsule: StickerCapsule; select: (s: Sticker) => void; close: () => void }) {
  const { state, dispatch } = useGame()
  const { play } = useSound()
  const { licenses, revision } = state.stickerBook
  const unlocked = licenses.includes(capsule.id)
  const opening = openingCost(capsule)
  const license = licenseCost(capsule)
  const [confirm, setConfirm] = useState(false)
  const [reel, setReel] = useState<Sticker[]>([])
  const [rolling, setRolling] = useState(false)
  const reward = reel[26]
  const collected = capsule.stickers.filter(s => state.stickerBook.counts[s.id]).length
  const duration = state.settings.animationSpeed === 'fast' ? 1400 : 3600
  useEffect(() => {
    if (!rolling) return
    // Position ticks at the center line crossings of the reel's easing curve.
    const timings = Array.from({length:24}, (_,i) => {
      const t = 1 - Math.pow(1 - (i+.5)/24, 1/3)
      return window.setTimeout(() => play('uiClick',{volume:.13+.12*t}), duration*t)
    })
    const id = window.setTimeout(() => {
      setRolling(false)
      play('tradeUpResult',{volume:.42,hapticMs:18})
    }, duration + 40)
    return () => {
      clearTimeout(id)
      timings.forEach(clearTimeout)
    }
  }, [rolling, duration, play])

  function open() {
    if (!unlocked || rolling || state.money < opening) return
    const roll = crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296
    const strip = Array.from({length:31}, () => rollSticker(capsule, Math.random()))
    strip[26] = rollSticker(capsule, roll)
    play('itemLock',{volume:.3})
    dispatch({ type:'OPEN_CAPSULE', revision, capsuleId:capsule.id, roll })
    setReel(strip)
    setRolling(state.settings.animationsEnabled && state.settings.animationSpeed !== 'skip' &&
      !state.settings.simplifiedAnimations && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }

  return <Dialog close={close} label="Capsule contents">
    <div className="st-cap-head">
      <img src={capsule.image} alt="" />
      <div>
        <p className="st-label">{unlocked ? 'Licensed' : 'License required'} · {capsule.stickers.length} designs{!rolling && collected ? ' · ' + collected + ' collected' : ''}</p>
        <h2>{capsule.name}</h2>
        <p>Open for {cash(opening)}{opening > capsule.price ? ' · Includes ' + cash(opening-capsule.price) + ' simulator opening fee' : ''}</p>
        {!unlocked && <p>One license covers unlimited openings this run. Each opening is charged separately.</p>}
        <div className="flex flex-wrap gap-2 items-center mt-3">
          {unlocked ? <button className="st-primary" disabled={rolling || state.money < opening} onClick={open}>
            <PackageOpen size={17}/> {rolling ? 'Opening…' : reward ? 'Open again' : 'Open capsule'} · {cash(opening)}
          </button> : <button className="st-primary" disabled={state.money < license} onClick={() => {
            if (!confirm) return setConfirm(true)
            dispatch({type:'LICENSE_CAPSULE', capsuleId:capsule.id, revision})
          }}>{confirm ? 'Confirm license' : 'Buy license'} · {cash(license)}</button>}
          {confirm && !unlocked && <button className="st-secondary" onClick={()=>setConfirm(false)}>Cancel</button>}
          {rolling && <button className="st-secondary" onClick={() => {setRolling(false);play('tradeUpResult',{volume:.42})}}>Skip</button>}
          {state.money < (unlocked ? opening : license) && <p>Need {cash((unlocked ? opening : license) - state.money)} more</p>}
        </div>
      </div>
    </div>
    {rolling ? <div className="st-reel" role="status" aria-label="Opening capsule">
      <div aria-hidden="true" style={{ animationDuration: duration+'ms' }}>{reel.map((s,i) =>
        <div key={i} style={accent(s)}><img alt="" src={s.image}/></div>)}</div>
    </div> : reward && <button className="st-win" style={accent(reward)} onClick={() => select(reward)}>
      <img src={reward.image} alt="" /><span><small><Check size={14} className="inline"/> Added to collection · {reward.rarity}</small>
        <strong>{reward.name}</strong>Inspect sticker <ArrowUpRight className="inline" size={16} /></span>
      <b>{cash(stickerQuote(reward,state.lastMarketTick))}</b>
    </button>}
    <div className="st-pad">
      <div className="st-odds">{capsuleTiers(capsule).map(t => <span key={t.rank} style={{ color: stickerColors[t.rank] }}>{stickerGrades[t.rank]} · {(t.chance*100).toFixed(2)}%</span>)}</div>
      {!rolling && <div className="st-grid">{capsule.stickers.map(s => <StickerTile key={s.id} sticker={s} select={select} />)}</div>}
    </div>
  </Dialog>
}

export default function StickerCapsules() {
  const { state } = useGame()
  const { counts, licenses, opened } = state.stickerBook
  const [tab, setTab] = useState<typeof tabs[number]>('Capsules')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [sort, setSort] = useState('')
  const [page, setPage] = useState(0)
  const [capsule, setCapsule] = useState<StickerCapsule>()
  const [selected, select] = useState<Sticker>()
  const count = Object.values(counts).reduce((a,b) => a+b, 0)
  const tick = state.lastMarketTick
  const worth = Object.entries(counts).reduce((sum, [id,n]) => sum + stickerQuote(stickerById.get(id)!, tick) * n, 0)
  const isCapsules = tab === tabs[0]
  const q = query.trim().toLowerCase()
  const sets = useMemo(() => byCost.filter(c => (!filter || licenses.includes(c.id) === (filter === 'Licensed')) &&
    (!q || c.name.toLowerCase().includes(q) || c.stickers.some(s => s.name.toLowerCase().includes(q)))), [q, licenses, filter])
  const entries = useMemo(() => isCapsules ? [] : stickers.filter(s =>
    (tab === 'Market' || counts[s.id]) && (!filter || s.rarity === filter) && (!q || s.name.toLowerCase().includes(q)))
    .sort((a,b) => sort === 'name' ? a.name.localeCompare(b.name) : (sort === 'asc' ? 1 : -1) * (stickerQuote(a,tick)-stickerQuote(b,tick))),
  [tab, isCapsules, counts, filter, q, sort, tick])
  const last = Math.max(0, Math.ceil(entries.length / 36) - 1)
  const current = Math.min(page, last)
  return <section className="st-page">
    <div className="st-between st-heading">
      <div><h2>Sticker Capsules</h2><p>{licenses.length} of {capsules.length} licensed · {opened} opened</p></div>
      <div className="text-right"><strong>{cash(worth)}</strong><p>{count} loose {count === 1 ? 'sticker' : 'stickers'}</p></div>
    </div>
    <div className="st-toolbar">
      <div className="st-tabs">{tabs.map((t, i) => {
        const Icon = icons[i]
        return <button key={t} aria-pressed={tab === t} onClick={() => {setTab(t); setQuery(''); setFilter(''); setPage(0)}}><Icon size={16}/>{t}</button>
      })}</div>
      <label><Search size={16}/><input aria-label="Search sticker catalog" placeholder={isCapsules ? 'Find a capsule or sticker' : 'Search stickers'} value={query} onChange={e => {setQuery(e.target.value); setPage(0)}}/></label>
      <select aria-label="Filter catalog" value={filter} onChange={e => {setFilter(e.target.value); setPage(0)}}>
        <option value="">{isCapsules ? 'All licenses' : 'All grades'}</option>
        {(isCapsules ? ['Licensed','Locked'] : stickerGrades.slice(0,4)).map(r => <option key={r}>{r}</option>)}
      </select>
      {!isCapsules && <select value={sort} aria-label="Sort stickers" onChange={e => {setSort(e.target.value); setPage(0)}}>
        <option value="">Highest value</option><option value="asc">Lowest value</option><option value="name">Name</option>
      </select>}
    </div>
    {isCapsules ? <div className="st-grid st-cap-grid">{sets.map(c => {
      const owned = licenses.includes(c.id)
      return <button className="st-tile" type="button" key={c.id} onClick={() => setCapsule(c)}>
        <span className={'st-license ' + (owned ? 'is-owned' : '')}>{owned ? <BadgeCheck size={14}/> : <LockKeyhole size={13}/>}{owned ? 'Licensed' : cash(licenseCost(c))}</span>
        <img src={c.image} alt="" decoding="async" loading="lazy"/>
        <strong>{c.name}</strong><span className="st-between"><small>{c.stickers.length} stickers</small><b>{cash(openingCost(c))} / open</b></span>
      </button>
    })}</div> : <>
      <div className="st-between mb-3"><p>{entries.length} {entries.length === 1 ? 'design' : 'designs'} · {tab === 'Market' ? 'Select a sticker to inspect or trade' : 'Apply stickers from 3D inspection in Inventory'}</p>
        {last > 0 && <div className="flex gap-2 items-center"><button aria-label="Previous page" className="st-secondary" disabled={!current} onClick={() => setPage(current-1)}>‹</button>{current+1}/{last+1}<button aria-label="Next page" className="st-secondary" disabled={current === last} onClick={() => setPage(current+1)}>›</button></div>}
      </div>
      <div className="st-grid">{entries.slice(current*36,current*36+36).map(s => <StickerTile key={s.id} sticker={s} select={select} />)}</div>
    </>}
    {!(isCapsules ? sets : entries).length && <div className="st-empty">{tab === 'My stickers' && !count ? 'Open a licensed capsule or buy your first sticker on the market.' : 'No matches. Try a broader search.'}</div>}
    {capsule && <CapsuleDetail capsule={capsule} select={select} close={() => setCapsule(undefined)}/>}
    {selected && <StickerDetail sticker={selected} close={() => select(undefined)}/>}
  </section>
}
