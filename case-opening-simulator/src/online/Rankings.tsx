import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Search } from 'lucide-react'
import { Banner, Name, PlayerStats } from './Pieces'
import type { Player, Query } from './client'

export function Rankings({query,selected,serverTime}:{query:Query;selected?:string;serverTime:number}) {
  const navigate=useNavigate()
  const {state}=useLocation()
  const search:string=typeof state?.term==='string'?state.term:''
  const [term,setTerm]=useState(search)
  function setSearch(value:string) {
    navigate('/leaderboards',{replace:true,state:{term:value}})
  }
  const [rows,setRows]=useState<Player[]>()
  const [profile,setProfile]=useState<Player>()
  const [error,setError]=useState('')
  const [refresh,setRefresh]=useState(0)
  const searchBar=useRef<HTMLInputElement>(null)
  useEffect(()=>{
    let current=true
    const load=async()=>{
      try {
        if(selected){
          const player=await query<Player>({op:'profile',target:selected})
          if(current)setProfile(player)
        } else {
          const players=await query<Player[]>(search?{op:'search',query:search}:{op:'leaders'})
          if(current)setRows(players)
        }
        if(current)setError('')
      } catch(e) {if(current)setError((e as Error).message)}
    }
    void load()
    return ()=>{current=false}
  },[selected,search,query,refresh,serverTime])
  function show(id?:string) {
    if(id)navigate('/profile/'+encodeURIComponent(id),{state:{term:search,fromRanking:true}})
    else if(state?.fromRanking)navigate(-1)
    else navigate('/leaderboards',{replace:true})
  }
  if(selected)return <section className="on-card">
    <div className="on-bar"><button aria-label="Back to rankings" onClick={()=>show()}><ArrowLeft size={16}/> Leaderboards</button></div>
    {error?<p role="alert">{error}</p>:!profile?<p>Loading</p>:<>
      <Banner player={profile}/>
      <PlayerStats player={profile}/>
    </>}
  </section>
  return <section className="on-card">
    <h2>Global leaderboard</h2>
    <p>Only XP earned in online play counts. Solo saves never affect rankings.</p>
    <form className="on-bar" onSubmit={e=>{e.preventDefault();setSearch(term.trim());setRefresh(n=>n+1);setRows(undefined)}}>
      <input ref={searchBar} type="search" aria-label="Player name" maxLength={24} placeholder="Player name" value={term} onChange={e=>setTerm(e.target.value)}/>
      <button><Search size={16}/> Search</button>
      {search && <button type="button" onClick={()=>{setSearch('');setRows(undefined);setTerm('');searchBar.current?.focus()}}>Clear</button>}
    </form>
    {error?<p role="alert">{error}</p>:!rows?<p>Loading</p>:<>
      {rows.length===0 && <p>No players found</p>}
      {rows.map((p,index)=><button key={p.id} className="on-line on-standing" onClick={()=>show(p.id)}>
        {!search && <span className="eyebrow">#{index+1}</span>}
        <Name player={p}/><strong className="push">{p.xp} XP</strong><small>Level {p.level}</small>
      </button>)}
    </>}
  </section>
}
