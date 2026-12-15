import { useState } from 'react'
import { SkinArtwork } from '../components/SkinArtwork'
import { useGame } from '../hooks/useGame'
import { CASE_DEFINITIONS } from '../data/cases'
import { capsules } from '../stickers/catalog'
import { stickerItems } from '../stickers/items'
import { designs } from '../utils/album'
import { useLanguage } from '../i18n/language'

const starters = [...CASE_DEFINITIONS].sort((a,b)=>a.cost-b.cost).slice(0,2)
const paris = capsules.find(c=>c.id==='crate-4890') ?? capsules[0]
const sets = [...starters.map(c=>({name:c.name,ids:c.dropTable.slice().sort((a,b)=>b.weight-a.weight).slice(0,3).map(d=>d.skinId)})),
  {name:paris.name,ids:paris.stickers.slice().sort((a,b)=>a.price-b.price).slice(0,4).map(s=>s.id)}]

export function PersonalPage() {
  const {state,dispatch} = useGame()
  const book = state.stickerBook
  return <section className="folio-personal">
    {book.page?.length ? <>
      <label><input type="checkbox" checked={!!book.stopOnTarget} onChange={e=>dispatch({type:'PAGE_OPTIONS',stopOnTarget:e.target.checked})}/> Stop a manual batch on a new pin</label>
      <button onClick={()=>dispatch({type:'SET_PAGE', ids:[]})}>Clear pins</button>
    </> : <>
      <p>Pick a starter set or open any card to pin up to five designs.</p>
      {sets.map(set=><button key={set.name} onClick={()=>dispatch({type:'SET_PAGE',ids:set.ids})}>{set.name} · {set.ids.length}</button>)}
    </>}
    <label><input type="checkbox" checked={!!book.protectFirst} onChange={e=>dispatch({type:'PAGE_OPTIONS',protectFirst:e.target.checked})}/> Keep the first copy from Auto-Sell</label>
  </section>
}

export function CraftMemories() {
  const {state,dispatch} = useGame()
  const language = useLanguage()
  const [side,flip] = useState(false)
  const [limit,show] = useState(9)
  const memories = state.stickerBook.memories ?? []
  if (!memories.length) return <p>Apply a sticker in Inventory to save a permanent design here.</p>
  return <>
    <button className="my-2" onClick={()=>flip(!side)}>{side?'View front':'View back'}</button>
    <div className="grid gap-3 sm:grid-cols-3">{memories.slice(0,limit).map(memory=>{
      const item = designs.get(memory.skinId)?.item
      if (!item) return null
      return <article className="min-w-0 border border-cs-border p-3" key={memory.id}>
        <div className="h-28"><SkinArtwork side={side?'back':'front'} item={{...item, appliedStickers:memory.placements}}/></div>
        <input className="w-full bg-cs-surface p-2" aria-label="Design name" maxLength={48} defaultValue={memory.name} onBlur={e=>dispatch({type:'NAME_MEMORY',id:memory.id,name:e.target.value})}/>
        <p className="mt-2 text-xs text-cs-muted" translate="no">{new Date(memory.at).toLocaleDateString(language)} · {memory.placements.map(p=>stickerItems.get(p.stickerId)?.finish).join(' / ')}</p>
      </article>
    })}</div>
    {memories.length>limit && <button onClick={()=>show(limit+9)}>Show more</button>}
  </>
}
