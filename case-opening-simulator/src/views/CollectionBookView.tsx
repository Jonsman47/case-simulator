import { priceHistoryForSkin } from '../market/marketSimulation'
import { lazy, Suspense, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { BookOpen, Bookmark, ChevronLeft, ChevronRight, Layers, ScanSearch, Sticker } from 'lucide-react'
import { useGame } from '../hooks/useGame'
import { useLanguage } from '../i18n/language'
import { getRarityLabel } from '../utils/itemLabels'
import { playCue } from '../utils/collectibleSound'
import { catalog, designs, indexCopies, sources, type AlbumCard } from '../utils/album'
import { rarityCollectionOrder } from '../utils/collectionBook'
import { CraftMemories, PersonalPage } from './Album'
import { AlbumRewards } from './AlbumRewards'
import { InspectCard, Sleeve } from './AlbumCard'
import './collectionBook.css'

const ItemDetailModal = lazy(() => import('../components/ItemDetailModal').then(m=>({default:m.ItemDetailModal})))
const narrow = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 760px)')
function subscribe(listener: () => void) {
  if (!narrow) return () => {}
  narrow.addEventListener('change', listener)
  return () => narrow.removeEventListener('change', listener)
}
const tabs = [
  {id:'skins', name:'Skins', icon:Layers},
  {id:'stickers', name:'Stickers', icon:Sticker},
  {id:'pins', name:'My page', icon:Bookmark},
] as const
const emptyFilter = { status:'', source:'', query:'', grade:'' }
type Tab = typeof tabs[number]['id']

export function CollectionBookView({personal = false}: {personal?:boolean}) {
  const { state, sellItem, toggleItemFavorite, toggleItemLock, assignTrophyItem } = useGame()
  const lang = useLanguage()
  const single = useSyncExternalStore(subscribe, () => !!narrow && narrow.matches)
  const perSpread = single ? 4 : 8
  const [target] = useState(() => designs.get(new URLSearchParams(location.search).get('card') ?? ''))
  const [tab, setTab] = useState<Tab>(target ? target.item.stickerGrade ? 'stickers' : 'skins' : new URLSearchParams(location.search).has('stickers') ? 'stickers' : personal ? 'pins' : 'skins')
  const [run,setRun] = useState(false)
  const [sort,setSort] = useState('recent')
  const [filters,setFilters] = useState(emptyFilter)
  const [searchOpen,setSearchOpen] = useState(false)
  const [offset,setOffset] = useState<number>()
  const [turn,setTurn] = useState<{from:number; forward:boolean}>()
  const [selected,setSelected] = useState<string>()
  const [instance,setInstance] = useState<string>()
  const [memories,setMemories] = useState(false)
  const [rewards,setRewards] = useState(false)
  const binding = useRef<HTMLDivElement>(null)
  const touch = useRef<{x:number;y:number}>(undefined)
  const { stickerBook:book } = state
  const pins = book.page ?? []
  const volume = tab==='pins' && !pins.length ? 'skins' : tab
  const activeRun = run && tab === 'skins'
  const entries = activeRun ? state.currentRunCollectionBook : state.collectionBook
  const copies = useMemo(()=>indexCopies(activeRun ? state.inventory.filter(i=>i.discoveredAt>=state.career.runStartedAt) : state.inventory),
    [state.inventory, activeRun, state.career.runStartedAt])
  const all = useMemo(() => {
    const records = new Map(entries.map(entry=>[entry.skinId,entry]))
    const stickers = new Map(book.seen?.map((id,i)=>[id,i+1]))
    const applied = new Set(book.memories?.flatMap(m=>m.placements.map(p=>p.stickerId)))
    const pinned = new Set(book.page)
    return catalog.filter(({item})=>volume==='pins' ? pinned.has(item.id) : !!item.stickerGrade === (volume==='stickers'))
      .map<AlbumCard>(design=>{
        const { item, wears } = design
        const entry = records.get(item.id)
        const held = copies.get(item.id)
        return {...design, entry, seen:item.stickerGrade ? stickers.has(item.id) : !!entry,
          recent:entry?.firstFoundAt ?? stickers.get(item.id) ?? 0,
          complete:!!entry && !!wears.length && wears.every(wear=>entry.foundWearConditions.includes(wear)),
          held:held?.count ?? 0, bestCopy:held?.best, applied:applied.has(item.id),
          price:state.marketValues[item.id] ?? item.baseValue}
      })
  },[entries,book.seen,book.memories,book.page,volume,copies,state.marketValues])
  const missingBySource = useMemo(() => {
    const counts = new Map<string, number>()
    for (const card of all) {
      if (!card.seen) for (const id of card.sources) counts.set(id, (counts.get(id) ?? 0) + 1)
    }
    return counts
  }, [all])
  const {query,source,status,grade} = filters
  const subset = useMemo(()=>{
    const term = query.trim().toLowerCase()
    return all.filter(c=>(!term || c.search.includes(term)) && (!source || c.sources.includes(source)) &&
      (!grade || (c.item.stickerGrade ?? c.item.rarity)===grade))
  },[all,query,source,grade])
  const cards = useMemo(()=>{
    const found = subset.filter(c=>!status || (status==='seen' ? c.seen : status==='missing' ? !c.seen :
      status==='held' ? c.held>0 : status==='complete' ? c.complete : c.applied))
    if (volume==='pins') return found.sort((a,b)=>(book.page?.indexOf(a.item.id)??0)-(book.page?.indexOf(b.item.id)??0))
    if (sort==='recent') found.sort((a,b)=>b.recent-a.recent)
    if (sort==='price') found.sort((a,b)=>b.price-a.price)
    if (sort==='valueDesc') found.sort((a,b)=>(b.entry?.highestValue??0)-(a.entry?.highestValue??0))
    if (sort==='rarity') found.sort((a,b)=>b.rarity-a.rarity)
    if (sort==='name') found.sort((a,b)=>a.item.finish.localeCompare(b.item.finish))
    return found
  },[subset,status,volume,book.page,sort])
  const found = useMemo(()=>subset.reduce((n,c)=>n+Number(c.seen),0),[subset])
  const percent = subset.length ? Number((100*found/subset.length).toFixed(2)) : 0
  const pages = Math.max(1,Math.ceil(cards.length/perSpread))
  const start = offset ?? (target ? Math.max(0,cards.findIndex(c=>c.item.id===target.item.id)) : 0)
  const page = Math.min(pages-1,Math.floor(start/perSpread))
  const first = page * perSpread
  const active = selected ? cards.findIndex(c=>c.item.id===selected) : -1
  const item = instance ? state.inventory.find(i=>i.instanceId===instance) : undefined
  const skip = state.settings.animationSpeed==='skip' || !state.settings.animationsEnabled || state.settings.simplifiedAnimations
  const tabName = tabs.find(t=>t.id===volume)!.name
  const numberOfFilters = Object.values(filters).filter(Boolean).length
  const grades = useMemo(()=>tab==='stickers' ? [...new Set(all.map(c=>c.item.stickerGrade!))] : rarityCollectionOrder,[all,tab])
  const stats = useMemo(()=>{
    const totals = new Map<string,{count:number; total:number}>()
    let completed = 0
    for(const card of all) {
      const key = card.item.stickerGrade ?? card.item.rarity
      const group = totals.get(key) ?? {count:0, total:0}
      group.total++
      if (card.seen) group.count++
      if (card.complete) completed++
      totals.set(key, group)
    }
    return { totals, completed }
  },[all])
  function closeInspection() {
    setSelected(undefined)
    // The trigger may have left the DOM after paging within the dialog.
    requestAnimationFrame(()=>binding.current?.querySelectorAll<HTMLButtonElement>('.folio-sleeves button')[active % perSpread]?.focus())
  }
  function reset(next = emptyFilter) {
    setFilters(next)
    setOffset(0)
    setTurn(undefined)
  }
  function changePage(next:number) {
    if (next<0 || next>=pages || next===page || !Number.isInteger(next)) return
    playCue(state.settings,'turn')
    if (!skip && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setTurn({from:first,forward:next>page})
    }
    setOffset(next*perSpread)
  }
  function inspect(index:number) {
    const card = cards[index]
    if(!card) return
    playCue(state.settings,card.seen ? 'new':'open')
    setSelected(card.item.id)
    setOffset(index)
  }
  function leaf(from:number, side:'left'|'right', ghost=false) {
    const group = cards.slice(from, from+4)
    return <article className={'folio-leaf '+side}>
      <div className="folio-top"><span>{tabName}</span><i/><span>◆</span><i/><span>{String(from/4+1).padStart(2,'0')}</span></div>
      <div className="folio-sleeves">{Array.from({length:4},(_,i)=>{
        const card = group[i]
        if (!card) return <div key={i} className="folio-blank" aria-hidden="true"><BookOpen size={24}/></div>
        const fresh = card.item.id===target?.item.id && offset===undefined
        return <button key={card.item.id} data-testid={ghost?undefined:'collection-card'} data-fresh={fresh}
          tabIndex={ghost?-1:0} onClick={()=>inspect(from+i)}>
          <Sleeve card={card} fresh={fresh} pinned={pins.includes(card.item.id)}/>
        </button>
      })}</div>
      <div className="folio-foot"><i/>{group.length ? <span>{group.filter(c=>c.seen).length} / {group.length}</span> : <BookOpen size={14}/>}<i/></div>
    </article>
  }

  return <section className="folio" data-onboarding-target="collection-book" data-skip={skip}>
    <header className="folio-heading">
      <h1><BookOpen/>Collection Book</h1>
      <div className="folio-progress" aria-live="polite">
        <strong>{found} / {subset.length} · {percent.toLocaleString(lang)}%</strong><span>{subset.length - found} undiscovered</span>
        <progress title={tabName} value={found} max={subset.length||1} aria-label="Overall Completion"/>
      </div>
    </header>
    <div className="folio-toolbar" data-guide-target="folio-tabs">
      <div className="folio-tabs">{tabs.map(t=><button key={t.id} aria-pressed={tab===t.id}
        onClick={()=>{setTab(t.id);setSort('recent');setSearchOpen(false);reset();playCue(state.settings,'open')}}>
        <t.icon size={16}/>{t.name}</button>)}</div>
      {tab!=='pins' && <div className="folio-tools">
        <select aria-label="Sort" value={sort} onChange={e=>{setSort(e.target.value);reset(filters)}}>
          <option value="recent">Newest discoveries</option><option value="catalog">Catalog Order</option>
          <option value="price">Market price</option>{tab==='skins' && <option value="valueDesc">Highest Value</option>}
          <option value="rarity">Rarest first</option><option value="name">Name A to Z</option>
        </select>
        <button aria-expanded={searchOpen} onClick={()=>setSearchOpen(!searchOpen)}><ScanSearch size={17}/>Filters {numberOfFilters||''}</button>
      </div>}
    </div>
    {searchOpen && <div className="folio-filters">
      <input type="search" aria-label="Find design" placeholder="Find design" value={query} onChange={e=>reset({...filters,query:e.target.value})}/>
      <select aria-label="Album source" value={source} onChange={e=>reset({...filters,source:e.target.value})}>
        <option value="">All sources</option>
        {sources.filter(c=>('stickers' in c)===(tab==='stickers')).map(c=><option translate="no" key={c.id} value={c.id}>{c.name} · {missingBySource.get(c.id) ?? 0} undiscovered</option>)}
      </select>
      <select aria-label="Rarity" value={grade} onChange={e=>reset({...filters,grade:e.target.value})}>
        <option value="">All rarities</option>
        {grades.map(g=><option key={g} value={g}>{tab==='skins'?getRarityLabel(g as typeof rarityCollectionOrder[number]):g}</option>)}
      </select>
      <select aria-label="Album progress" value={status} onChange={e=>reset({...filters,status:e.target.value})}>
        <option value="">Any status</option><option value="seen">Discovered</option><option value="missing">Missing</option>
        <option value="held">Owned</option>{tab==='skins'?<option value="complete">Completed Sets</option>:<option value="applied">Applied</option>}
      </select>
      <button onClick={()=>reset()}>Reset Filters</button>
    </div>}
    {tab==='pins' && <PersonalPage/>}
    {cards.length>0 ? <>
      <div ref={binding} className="folio-binding" data-swipe-ignore="true" data-single={single}
        onKeyDown={e=>{
          if(e.key==='ArrowRight' || e.key==='ArrowLeft') {
            e.preventDefault()
            changePage(page+(e.key==='ArrowLeft'?-1:1))
            e.currentTarget.focus({preventScroll:true})
          }
        }} tabIndex={0} role="group" aria-label="Collection Book"
        onTouchStart={e=>{touch.current={x:e.touches[0].clientX,y:e.touches[0].clientY}}}
        onTouchEnd={e=>{
          if(!touch.current) return
          const dx=e.changedTouches[0].clientX-touch.current.x
          const dy=e.changedTouches[0].clientY-touch.current.y
          touch.current=undefined
          if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.6) changePage(page+(dx<0?1:-1))
        }}>
        <div className="folio-spread">
          {leaf(first,'left')}{!single && leaf(first+4,'right')}
          {turn && <div aria-hidden="true" inert className="folio-turn" key={first} data-forward={turn.forward} onAnimationEnd={e=>{if(e.target===e.currentTarget)setTurn(undefined)}}>
            {leaf(turn.from+(turn.forward && !single?4:0),turn.forward?'right':'left',true)}
            {leaf(first+(!turn.forward && !single?4:0),turn.forward?'left':'right',true)}
          </div>}
          {!single && <div className="folio-rings" aria-hidden="true"><i/><i/><i/><i/></div>}
        </div>
      </div>
      <div className="folio-nav" data-pages={pages>1}>
        <button aria-label="Previous collection page" disabled={!page} onClick={()=>changePage(page-1)}><ChevronLeft/></button>
        <label>{single ? 'Page' : 'Spread'}
          <input key={page} type="number" aria-label="Collection page" defaultValue={page+1} min={1} max={pages}
            onKeyDown={e=>{if(e.key==='Enter') e.currentTarget.blur()}}
            onBlur={e=>{const p=Math.max(1,Math.min(pages,Math.floor(Number(e.target.value)||1))); e.target.value=String(p); changePage(p-1)}}/>
          <span aria-live="polite"><span className="sr-only">{page+1}</span> / {pages}</span>
        </label>
        <button aria-label="Next collection page" disabled={page+1>=pages} onClick={()=>changePage(page+1)}><ChevronRight/></button>
      </div>
    </> : tab!=='pins' && <div className="folio-empty"><p>No collection entries match</p><button onClick={()=>reset()}>Reset Filters</button></div>}
    {tab==='skins' && <div className="folio-scopes">
      <button aria-pressed={!run} onClick={()=>{setRun(false);reset(filters)}}>All Time</button>
      <button aria-pressed={run} onClick={()=>{setRun(true);reset(filters)}}>Current Run</button>
      <span>{stats.completed} · <span>Completed Sets</span></span>
      {run && <p>Pre-v38 discoveries could not be assigned reliably and remain visible only under All Time.</p>}
    </div>}
    {tab!=='pins' && <details><summary>Collection progress</summary>
      <div className="folio-totals">{grades.map(g=>{
        const group = stats.totals.get(g)
        if (!group) return null
        const {count,total} = group
        return <button key={g} onClick={()=>{reset({...emptyFilter,grade:g});setSearchOpen(true);document.querySelector('.folio-toolbar')?.scrollIntoView({block:'start'})}}>
          <span>{tab==='skins'?getRarityLabel(g as typeof rarityCollectionOrder[number]):g}</span><b>{count} / {total}</b>
          <progress aria-label={tab==='skins'?getRarityLabel(g as typeof rarityCollectionOrder[number]):g} value={count} max={total}/>
        </button>
      })}</div>
    </details>}
    <details onToggle={e=>setMemories(e.currentTarget.open)}>
      <summary>Craft memories · {book.memories?.length??0}</summary>{memories && <CraftMemories/>}
    </details>
    <details onToggle={e=>setRewards(e.currentTarget.open)}>
      <summary>Collection Rewards</summary>{rewards && <AlbumRewards/>}
    </details>
    {active>=0 && <InspectCard card={cards[active]} close={closeInspection}
      showItem={id=>{setSelected(undefined);setInstance(id)}}
      previous={active>0?()=>inspect(active-1):undefined} next={active+1<cards.length?()=>inspect(active+1):undefined}/>}
    {item && <Suspense fallback={null}><ItemDetailModal item={item} items={state.inventory}
      onClose={()=>setInstance(undefined)} onItemChange={i=>setInstance(i.instanceId)}
      onAddToTrophyRoom={(id,slot)=>assignTrophyItem(slot,id)} onSell={sellItem}
      onToggleFavorite={toggleItemFavorite} onToggleLock={toggleItemLock}
      marketHistory={priceHistoryForSkin(item.id, state)} marketValues={state.marketValues}/></Suspense>}
  </section>
}
