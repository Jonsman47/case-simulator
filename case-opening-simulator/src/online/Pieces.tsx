import { useState } from 'react'
import { Crown } from 'lucide-react'
import { AssetImage } from '../components/AssetImage'
import { date, money, rarityName, type Collectible, type Entry, type Item, type Player } from './client'

export function Name({player}:{player:Player}) {
  return <strong className="on-name" data-style={player.style}><span translate="no">{player.name}</span>{player.vip && <Crown size={16} aria-label="Supporter"/>}</strong>
}
export function Banner({player}:{player:Player}) {
  return <div className="on-banner" data-style={player.style}>
    <span className="on-monogram" translate="no">{player.name[0].toUpperCase()}</span>
    <div><Name player={player}/><div className="eyebrow">{player.style==='aurora'?'Northern light':player.style==='solar'?'Sunseeker':player.vip?'Supporter':'Player'}</div></div>
    <div className="push"><strong>Level {player.level}</strong><p>{player.xp} XP</p></div>
  </div>
}
export function PlayerStats({player}:{player:Player}) {
  const values = [['Cases Opened',player.opened],['Items sold',player.sold],['Shifts',player.jobs]] as const
  return <div className="on-trio on-profile-stats">
    {values.map(([label,value])=><div className="on-metric" key={label}>
      <small>{label}</small>
      <strong>{value}</strong>
    </div>)}
  </div>
}
export function Tile({item}:{item:Collectible}) {
  return <><AssetImage src={item.image} alt=""/><span translate="no">{item.name}</span><small>{rarityName(item.rarity)} · {money(item.value)}</small>
    {'id' in item && <small className="mono" translate="no">#{String(item.id).slice(0,8)}</small>}</>
}
export function Grid({items,selected=[],toggle}:{items:Item[];selected?:string[];toggle?:(i:Item)=>void}) {
  const [filter,setFilter]=useState('')
  const [limit,setLimit]=useState(24)
  const filtered=items.filter(i=>i.name.toLowerCase().includes(filter.toLowerCase()))
  return <>
    {(items.length>12 || filter) && <input type="search" aria-label="Search inventory" placeholder="Search inventory" value={filter} onChange={e=>{setFilter(e.target.value);setLimit(24)}}/>}
    {!filtered.length && <p>{filter?'No matching items':'No items yet'}</p>}
    <div className="on-grid">{filtered.slice(0,limit).map(i=>toggle?
      <button key={i.id} type="button" className="on-tile" onClick={()=>toggle(i)} aria-pressed={selected.includes(i.id)}><Tile item={i}/></button>:
      <div key={i.id} className="on-tile"><Tile item={i}/></div>)}</div>
    {filtered.length>limit && <button type="button" onClick={()=>setLimit(limit+48)}>Show more</button>}
  </>
}
const activityNames:Record<string,string>={open:'Case opening',sell:'Sale proceeds',daily:'Daily reward',work:'Job pay'}
export function Ledger({entries}:{entries:Entry[]}) {
  return <div>{entries.map(e=><div className="on-line" key={e.seq}>
    <div><strong>{activityNames[e.kind]??e.kind}</strong><p>{date(e.created)}</p><small translate="no">{e.detail}</small></div>
    <div className="push"><strong>{e.delta>0?'+':''}{money(e.delta)}</strong><p>{money(e.balance)}</p></div>
  </div>)}</div>
}
