import {useEffect, useRef, useState} from 'react'
import {BookOpen, Crown, Lock, Trophy} from 'lucide-react'
import {AssetImage} from '../components/AssetImage'
import {cases,items} from './catalog'
import {date,money,rarityName,type Account,type Item,type Run} from './client'
import {Banner, Grid, PlayerStats, Tile} from './Pieces'

function Shift({me,run,now}:{me:Account;run:Run;now:number}) {
  const [picked,setPicked]=useState<number[]>([])
  const c=me.challenge
  const working=c && c.start+120000>now
  return <section className="on-card">
    <div className="on-bar"><h2>Work</h2><strong className="push">+{money(500)} · 10 XP</strong></div>
    {working?<>
      <div className="on-bar">
        <p>{c.descending?'Sort the tickets from high to low.':'Sort the tickets from low to high.'}</p>
        <span className="push" role="timer">{Math.ceil((c.start+120000-now)/1000)} s</span>
      </div>
      <div className="on-bar">{c.codes.map(n=><button key={n} disabled={picked.includes(n)} onClick={()=>setPicked([...picked,n])}>{n}</button>)}</div>
      <strong role="status">{picked.join(' → ')}</strong>
      <div className="on-bar">
        <button disabled={!picked.length} onClick={()=>setPicked(p=>p.slice(0,-1))}>Undo</button>
        <button disabled={!picked.length} onClick={()=>setPicked([])}>Reset</button>
        <button className="accent" disabled={picked.length!==c.codes.length||now<c.start+1500} onClick={()=>void run({op:'finish',codes:picked})}>Finish shift</button></div>
    </>:<><p>Earn virtual cash for cases and stickers.</p>
      <button className="accent" disabled={me.work>now} onClick={()=>void run({op:'start'})}>{me.work>now?Math.ceil((me.work-now)/1000)+' s':'Start shift'}</button>
    </>}
    {me.jobs>0 && <button disabled={me.daily>now} onClick={()=>void run({op:'daily'})}>Daily reward · {me.daily>now?date(me.daily):'+'+money(300)}</button>}
  </section>
}

export function Play({me,run,serverTime,receivedAt}:{me:Account;run:Run;serverTime:number;receivedAt:number}) {
  // Use elapsed monotonic time so changing the device clock cannot freeze a shift.
  const [tick,setTick]=useState(()=>performance.now())
  const now=serverTime+Math.max(0,tick-receivedAt)
  const [initialLevel]=useState(me.level)
  const unlocked=cases.filter(c=>c.level>initialLevel && c.level<=me.level)
  const reveal=useRef<HTMLElement>(null)
  const [filter,setFilter]=useState('Cases')
  const [opened,setOpened]=useState<Item>()
  const [selection,setSelection]=useState<Record<string,string>>({})
  const id=selection[filter]
  useEffect(()=>{
    const timer=setInterval(()=>setTick(performance.now()),250)
    return ()=>clearInterval(timer)
  },[])
  useEffect(()=>{
    if(opened)reveal.current?.scrollIntoView({block:'nearest'})
  },[opened])
  const boxes=cases.filter(c=>c.sticker===(filter==='Sticker Capsules')&&c.level<=me.level+Number(me.opened>0))
  const box=boxes.find(c=>c.id===id)??boxes[0]
  const total=box?.table.reduce((v,d)=>v+d.weight,0)
  if(!me.jobs && !me.balance && !me.opened && !me.inventory.length) return <div className="on-pair">
    <section className="on-card">
      <h2>Your first shift</h2>
      <p>Sort five tickets to earn your first $5 in virtual cash.</p>
      <progress value={me.challenge ? 1 : 0} max={2}/>
      <p>Complete a shift to start collecting and unlock daily rewards.</p>
    </section>
    <Shift key={me.challenge?.start} me={me} run={run} now={now}/>
  </div>
  return <div className="on-stack">
    <div className="on-pair">
      <Shift key={me.challenge?.start} me={me} run={run} now={now}/>
      <section className="on-card"><h2>Level {me.level}</h2>
        {!!unlocked.length && <strong role="status" className="on-unlock"><span>New cases and capsules</span> · {unlocked.length}</strong>}
        <p>{me.xp} / {50*me.level**2} XP</p>
        <progress value={me.xp-50*(me.level-1)**2} max={50*(2*me.level-1)}/>
        <p>{!me.jobs?'Complete a shift to start collecting and unlock daily rewards.':'Open cases or work to unlock more designs.'}</p>
        <PlayerStats player={me}/>
      </section>
    </div>
    {opened && me.inventory.some(i=>i.id===opened.id) && <section className="on-inspect on-reveal" ref={reveal} key={opened.id} role="status">
      <AssetImage src={opened.image} alt=""/><div><span className="eyebrow">Saved in Inventory</span><h2 translate="no">{opened.name}</h2><p>{rarityName(opened.rarity)} · {money(opened.value)}</p></div>
      <button onClick={()=>setOpened(undefined)}>Close</button>
    </section>}
    <section className="on-card">
      <div className="on-bar">{['Cases','Sticker Capsules'].map(f=><button key={f} onClick={()=>setFilter(f)} aria-pressed={filter===f}>{f}</button>)}</div>
      <div className="on-grid">{boxes.map(c=><button key={c.id} className="on-tile" disabled={me.level<c.level} aria-pressed={box.id===c.id} onClick={()=>setSelection({...selection,[filter]:c.id})}>
        <AssetImage src={c.image} alt=""/><span translate="no">{c.name}</span>
        {me.level<c.level?<small><Lock size={12}/> Level {c.level}</small>:<strong>{money(c.cost)}</strong>}
      </button>)}</div>
      {box && <>
        <div className="on-bar"><h3 translate="no">{box.name}</h3><span>+{box.xp} XP</span>
          <button className="accent push" disabled={me.balance<box.cost || me.level<box.level || me.inventory.length>=500} onClick={async()=>{
            const changed=await run({op:'open',box:box.id})
            if(changed?.me) setOpened(changed.me.inventory[0])
          }}>Open 1 · {money(box.cost)}</button>
        </div>
        {me.inventory.length>=500 && <p role="status">Inventory full</p>}
        <p>Each case gives you one random design. It may be worth less than you spend.</p>
        <details><summary>Drop odds</summary>
          {box.table.map((d,i)=><div className="on-line" key={i}><span translate="no">{items.get(d.skinId)?.name}</span><b>{(100*d.weight/total).toFixed(4)}%</b></div>)}
        </details>
      </>}
    </section>
  </div>
}

export function Inventory({me,run}:{me:Account;run:Run}) {
  const [id,setId]=useState('')
  const [review,setReview]=useState(false)
  const item=me.inventory.find(i=>i.id===id)
  const top=[...me.inventory].sort((a,b)=>b.value-a.value).slice(0,3)
  return <div className="on-stack">
    <div className="on-card"><h2>Inventory · {me.inventory.length}/500</h2>
      {item && <section className="on-inspect"><AssetImage alt="" src={item.image}/><div>
        <h3 translate="no">{item.name}</h3><p>{rarityName(item.rarity)} · {money(item.value)}</p><small translate="no">{item.id}</small>
        <div className="on-bar">{review?<button className="accent" onClick={()=>void run({op:'sell',item:id})}>Confirm Sale · {money(Math.round(item.value*.85))}</button>:
          <button onClick={()=>setReview(true)}>Preview sale</button>}
          <button onClick={()=>{setId('');setReview(false)}}>Cancel</button></div></div></section>}
      <Grid items={me.inventory} selected={[id]} toggle={i=>{setId(i.id);setReview(false)}}/>
    </div>
    <section className="on-card on-trophies"><h2><Trophy/> Trophy Room</h2><p>Your three most valuable items appear here automatically.</p><div className="on-grid">{top.map(i=><div className="on-tile" key={i.id}><Tile item={i}/></div>)}</div></section>
    <details className="on-card"><summary className="on-cover"><BookOpen/> Collection Book · {me.book.length}</summary>
      <div className="on-grid">{me.book.map(i=><div className="on-tile" key={i.key}><Tile item={i}/></div>)}</div>
    </details>
  </div>
}
export function Settings({me,run}:{me:Account;run:Run}) {
  const update=(patch:Record<string,string|boolean>)=>void run({op:'settings',public:me.public,credits:me.credits,style:me.style,...patch})
  return <div className="on-stack">
    <Banner player={me}/>
    <div className="on-card">
      <h2>Privacy</h2>
      <p>Account ID · <span translate="no">{me.id}</span></p>
      <label><input type="checkbox" checked={me.public} onChange={e=>update({public:e.target.checked})}/> Public profile and rankings</label>
      <p>Only XP earned in online play counts. Solo saves never affect rankings.</p>
    </div>
    <details className="on-card">
      <summary>Account security</summary>
      <form className="on-stack" onSubmit={async e=>{
        e.preventDefault()
        const fd=new FormData(e.currentTarget)
        await run({op:'secure',name:me.name,current:fd.get('current'),password:fd.get('new')})
      }}>
        <p>Changing your password signs out other devices and replaces your recovery code.</p>
        <label>Current password<input name="current" type="password" autoComplete="current-password" minLength={12} maxLength={128} required/></label>
        <label>New password<input name="new" type="password" autoComplete="new-password" minLength={12} maxLength={128} required/></label>
        <button>Change password</button>
      </form>
    </details>
    {me.vip && <div className="on-card">
      <h2><Crown/> Supporter</h2><p>Expires · {date(me.expires)}</p>
      <p>Choose a look for your profile, case reveals, inspection room and collection.</p>
      <div className="on-trio">{['classic','aurora','solar'].map(style=><button className="on-swatch" key={style} data-style={style} aria-pressed={me.style===style} onClick={()=>update({style})}>{style==='solar'?'Sunseeker':style==='aurora'?'Northern light':'Classic'}</button>)}</div>
      <label><input type="checkbox" checked={me.credits} onChange={e=>update({credits:e.target.checked})}/> Show my username in the public credits</label>
      <a href="/credits">Credits →</a>
    </div>}
  </div>
}
