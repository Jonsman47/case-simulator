import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AssetImage } from '../components/AssetImage'
import { SkinArtwork } from '../components/SkinArtwork'
import { useGame } from '../hooks/useGame'
import { CASE_DEFINITIONS } from '../data/cases'
import { capsules } from '../stickers/catalog'
import { marketCatalog, stickerItems } from '../stickers/items'
import { getFeatureProgress } from '../progression/featureUnlocks'
import { formatCurrency } from '../utils/format'

const catalog = new Map(marketCatalog.map(i=>[i.id,i]))
const starters = [...CASE_DEFINITIONS].sort((a,b)=>a.cost-b.cost).slice(0,2)
const paris = capsules.find(c=>c.id==='crate-4890') ?? capsules[0]
const sets = [...starters.map(c=>({name:c.name,ids:c.dropTable.slice().sort((a,b)=>b.weight-a.weight).slice(0,3).map(d=>d.skinId)})),
  {name:paris.name,ids:paris.stickers.slice().sort((a,b)=>a.price-b.price).slice(0,4).map(s=>s.id)}]
const button = 'inline-flex min-h-10 items-center justify-center px-3 border border-cs-border text-sm text-cs-text hover:border-rarity-special disabled:opacity-40'
export default function Album() {
  const {state,dispatch} = useGame()
  const book = state.stickerBook
  const page = book.page ?? []
  const [source,setSource] = useState(paris.id)
  const [query,search] = useState('')
  const [status,filter] = useState('')
  const [limit,show] = useState(36)
  const [side,flip] = useState(false)
  const seen = new Set([...(book.seen ?? []), ...state.collectionBook.map(i=>i.skinId)])
  const applied = new Set(book.memories?.flatMap(m=>m.placements.map(p=>p.stickerId)))
  const counts = new Map<string,number>()
  for (const i of state.inventory) counts.set(i.id,(counts.get(i.id)??0)+1)
  const published = getFeatureProgress(state).some(f=>f.id==='cswear' && f.unlocked)
  const list = marketCatalog.filter(i=>(!source || (source==='all' ? i.stickerGrade : i.caseIds?.includes(source))) &&
    (!status || (status==='missing' ? !seen.has(i.id) : status==='used' ? applied.has(i.id) : status==='owned' ? counts.has(i.id) : seen.has(i.id))) &&
    (!query || [i.weapon,i.finish,i.stickerGrade,i.collections?.join(' ')].join(' ').toLowerCase().includes(query.trim().toLowerCase())))
  function pin(ids: string[]) {dispatch({type:'SET_PAGE', ids})}
  function tile(id:string) {
    const item = catalog.get(id)
    if (!item) return null
    const pinned = page.includes(id)
    const container = item.stickerGrade ? item.caseIds?.[0] : CASE_DEFINITIONS.find(c=>c.dropTable.some(d=>d.skinId===id))?.id
    const path = item.stickerGrade ? '/stickers?capsule=' : '/cases?case='
    return <article className={'flex min-w-0 flex-col gap-1 border bg-cs-panel p-3 '+(pinned?'border-rarity-special':'border-cs-border')} key={id}>
      <div className="flex items-center justify-between gap-1 text-xs"><b className={seen.has(id)?'text-cs-green':'text-cs-muted'}>{seen.has(id)?'Seen':'Missing'}</b>
      <span>{counts.get(id)??0} held</span></div>
      <AssetImage src={item.image} alt={item.finish} className="h-20 w-full object-contain"/>
      <b className="break-words text-sm">{item.finish}</b>
      <small className="mb-auto text-cs-muted">{item.stickerGrade ?? item.weapon} · {formatCurrency(state.marketValues[id]??item.baseValue)} {applied.has(id) && '· Applied'}</small>
      <div className="flex flex-wrap gap-3 text-xs text-rarity-special">{container && <Link className="py-2" to={path+container}>{item.stickerGrade?'Capsule':'Source case'}</Link>}
      {published && <Link className="py-2" to={'/cswear?skin='+encodeURIComponent(id)}>CSWEAR</Link>}</div>
      <button className={button} disabled={!pinned && page.length>=5} onClick={()=>pin(pinned?page.filter(k=>k!==id):[...page,id])}>{pinned?'Unpin':'Pin to Home'}</button>
    </article>
  }
  return <section className="space-y-4 text-cs-text">
    <header className="flex flex-wrap items-baseline justify-between gap-3"><h1 className="text-2xl font-semibold">My collection</h1>
      <Link to="/collection-book" className="text-sm text-rarity-special">Collection Book →</Link></header>
    <section className="space-y-3 border border-cs-border bg-cs-surface p-4">
      <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Pinned on Home · {page.filter(id=>seen.has(id)).length}/{page.length}</h2>
      {!!page.length && <button className={button} onClick={()=>pin([])}>Clear pins</button>}</div>
      {!page.length && <><p className="text-sm text-cs-muted">Pick a starter set or pin up to five designs below. Discoveries stay here after a sale.</p>
        <div className="flex flex-wrap gap-2">{sets.map(set=><button key={set.name} className={button} onClick={()=>pin(set.ids)}>{set.name} · {set.ids.length}</button>)}</div></>}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">{page.map(tile)}</div>
      <div className="flex flex-wrap gap-4 text-sm">
        <label><input type="checkbox" checked={!!book.stopOnTarget} onChange={e=>dispatch({type:'PAGE_OPTIONS',stopOnTarget:e.target.checked})}/> Stop a manual batch on a new pin</label>
        <label><input type="checkbox" checked={!!book.protectFirst} onChange={e=>dispatch({type:'PAGE_OPTIONS',protectFirst:e.target.checked})}/> Keep the first copy from Auto-Sell</label>
      </div>
      {!!page.length && <p className="text-sm text-cs-muted">Pinned designs are protected from bulk sales, Auto-Sell and trade-ups.</p>}
    </section>
    <details className="border border-cs-border bg-cs-panel p-4" open={!!book.memories?.length}>
      <summary className="cursor-pointer font-semibold">Craft memories · {book.memories?.length??0}</summary>
      {!book.memories?.length && <p className="mt-2 text-sm text-cs-muted">Apply a sticker in Inventory to save a permanent design here.</p>}
      {!!book.memories?.length && <><button className={button+' mt-2'} onClick={()=>flip(!side)}>{side?'View front':'View back'}</button>
      <div className="mt-2 grid max-h-96 gap-3 overflow-y-auto sm:grid-cols-3">{book.memories.map(memory=>{
        const item = catalog.get(memory.skinId)
        if (!item) return null
        return <article className="min-w-0 border border-cs-border p-3" key={memory.id}>
          <div className="h-28"><SkinArtwork side={side?'back':'front'} item={{...item, appliedStickers:memory.placements}}/></div>
          <input className="w-full bg-cs-surface p-2" aria-label="Design name" maxLength={48} defaultValue={memory.name} onBlur={e=>dispatch({type:'NAME_MEMORY',id:memory.id,name:e.target.value})}/>
          <p className="mt-2 text-xs text-cs-muted">{new Date(memory.at).toLocaleDateString()} · {memory.placements.map(p=>stickerItems.get(p.stickerId)?.finish).join(' / ')}</p>
        </article>})}</div></>}
    </details>
    <h2 className="text-lg font-semibold">Sticker album · {book.seen?.length??0}/{stickerItems.size}</h2>
    <div className="grid gap-2 sm:grid-cols-3">
      <select className="min-w-0 bg-cs-panel p-3" aria-label="Album source" value={source} onChange={e=>{setSource(e.target.value);show(36)}}>
        <option value="">All designs</option><option value="all">All stickers</option>
        {[...capsules,...CASE_DEFINITIONS].map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <select className="bg-cs-panel p-3" aria-label="Album progress" value={status} onChange={e=>filter(e.target.value)}>
        <option value="">Any status</option><option value="missing">Missing</option><option value="owned">Owned</option><option value="used">Applied</option><option value="seen">Seen</option>
      </select>
      <input className="min-w-0 bg-cs-panel p-3" aria-label="Find design" placeholder="Team, finish or grade" value={query} onChange={e=>search(e.target.value)}/>
    </div>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">{list.slice(0,limit).map(i=>tile(i.id))}</div>
    {!list.length && <p>No matching designs.</p>}
    {limit<list.length && <button className={button} onClick={()=>show(limit+36)}>Show more · {list.length-limit}</button>}
  </section>
}
