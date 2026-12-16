import {useEffect, useState, type FormEvent} from 'react'
import {Activity, Search, ShieldCheck} from 'lucide-react'
import {Ledger} from '../online/Pieces'
import {cents,date,money,type Collectible,type Command,type Entry,type Query,type SeasonEvent} from '../online/client'

type RecordRow={id:string;name:string;banned:number;xp:number;seen:number}
type Inspection=RecordRow & {
  balance:number;created:number;jobs:number;sold:number;opened:number;vip:number;public:number
  sessions:number;revision:number;activity:Entry[];items:{id:string;name:string;state:string}[]
}
type Overview={
  stats:Record<string,number>;health:Record<string,number|string>;accounts:RecordRow[];events:SeasonEvent[]
  flows:{kind:string;n:number;delta:number}[]
  signals:{seq:number;player:string;reason:string;created:number}[]
  audit:{seq:number;actor:string;action:string;target:string;reason:string;detail:string;created:number}[]
}
type Draft={action:string;value:string|number;label:string;target?:string;targetRevision?:number;start?:number;end?:number}
type Props={serverTime:number;query:Query;refresh:()=>Promise<void>;maintenance:number}

function Metrics({values}:{values:Record<string,string|number>}) {
  return <div className="on-trio">{Object.entries(values).map(([k,v])=><div key={k} className="on-metric"><small>{k}</small><strong>{v??0}</strong></div>)}</div>
}
export function AdminPanel({serverTime,query,refresh,maintenance}:Props) {
  const [report,setReport]=useState<Overview>()
  const [p,setPlayer]=useState<Inspection>()
  const [term,setTerm]=useState('')
  const [error,setError]=useState('')
  const [message,setMessage]=useState('')
  const [queue,setQueue]=useState<Draft>()
  const [catalog,setCatalog]=useState<Collectible[]>([])
  const [busy,setBusy]=useState(false)
  const [tab,setTab]=useState('Players')
  useEffect(()=>{
    let current=true
    void query<Overview>({op:'overview'}).then(v=>{if(current)setReport(v)}).catch(e=>{if(current)setError(e.message)})
    return ()=>{current=false}
  },[query])
  async function load<T>(d:Command,set:(v:T)=>void) {
    setError('');setBusy(true)
    try {set(await query<T>(d))}
    catch(e){setError((e as Error).message)}
    finally {setBusy(false)}
  }
  function inspect(id:string,serial?:string) {
    setCatalog([])
    void load<Inspection>({op:'inspect',target:id,serial},setPlayer)
  }
  function plan(action:string,value:string|number,label:string) {
    if(p) setQueue({action,value,label:p.name+' · '+label,target:p.id,targetRevision:p.revision})
  }
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if(!queue || busy)return
    const form=new FormData(e.currentTarget)
    setBusy(true);setError('');setMessage('')
    try {
      const result=await query<{recovery?:string}>({op:'admin',...queue,reason:form.get('reason'),key:form.get('key'),confirm:form.get('confirm')})
      setMessage(result.recovery?'Single-use recovery code · 15 min · '+result.recovery:'Change recorded')
      setQueue(undefined)
      await refresh()
      if(p)setPlayer(await query({op:'inspect',target:p.id}))
      setReport(await query({op:'overview',query:term}))
    } catch(e){setError((e as Error).message)}
    finally {setBusy(false)}
  }
  const metrics=report?.stats
  return <div className="on-stack">
    <div className="on-bar"><ShieldCheck/><h2>Administration</h2>
      <button className="push" disabled={busy} onClick={()=>void load<Overview>({op:'overview',query:term},setReport)}>Refresh</button></div>
    {error && <p role="alert">{error}</p>}
    {message && <div className="on-line" role="status"><span translate="no">{message}</span><button onClick={()=>setMessage('')}>Dismiss</button></div>}
    {queue ? <form className="on-card" onSubmit={submit} autoComplete="off">
      <h2>Confirm change</h2><strong translate="no">{queue.label}</strong>
      <p translate="no">{queue.action} · {queue.value} {queue.start && date(queue.start)} {queue.end && date(queue.end)}</p>
      <label>Reason<input name="reason" required minLength={5} maxLength={240}/></label>
      <label>Type <b translate="no">{queue.action}</b> to confirm<input name="confirm" required/></label>
      <label>Admin key<input type="password" autoComplete="off" name="key" required/></label>
      <div className="on-bar"><button type="button" onClick={()=>setQueue(undefined)}>Cancel</button><button disabled={busy} className="danger">Confirm change</button></div>
    </form>:report && metrics && <fieldset className="on-stack" disabled={busy}>
      <nav className="on-bar">{['Players','Operations','Analytics','Activity log'].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</nav>
      {tab==='Players' && <div className="on-admin">
        <section className="on-card">
          <form className="on-bar" onSubmit={e=>{e.preventDefault();void load<Overview>({op:'overview',query:term},setReport)}}>
            <input placeholder="Player name or ID" value={term} onChange={e=>setTerm(e.target.value)}/><button aria-label="Search"><Search size={16}/></button>
          </form>
          <div className="on-scroll">{report.accounts.map(row=><button key={row.id} className="on-line" aria-pressed={p?.id===row.id} onClick={()=>inspect(row.id)}><b translate="no">{row.name}</b><span>{row.xp} XP</span></button>)}</div>
        </section>
        {p?<div className="on-stack" key={p.id+p.revision}>
          <div className="on-card">
            <h2 translate="no">{p.name}</h2><small translate="no">{p.id}</small>
            <p>Joined · {date(p.created)} · Last active · {date(p.seen)}</p>
            <Metrics values={{Balance:money(p.balance),XP:p.xp,Opened:p.opened,Sold:p.sold,Shifts:p.jobs,Sessions:p.sessions}}/>
            <p>{p.banned>serverTime?(p.banned>=8640000000000000?'Permanent ban':'Suspended until '+date(p.banned)):'No suspension'} · {p.vip>serverTime?'VIP until '+date(p.vip):'Standard'}</p>
          </div>
          <details className="on-card"><summary>Balance and progression</summary>
            {(['balance','xp','opened','sold','jobs'] as const).map(k=><form key={k} className="on-bar" onSubmit={e=>{
              e.preventDefault()
              const v=String(new FormData(e.currentTarget).get('amount'))
              const n=k==='balance'?cents(v):Number(v)
              if(Number.isSafeInteger(n))plan(k,n,k+' → '+(k==='balance'?money(n):n))
            }}><label>{k}<input name="amount" type="number" step={k==='balance'?'.01':'1'} min="0" required defaultValue={k==='balance'?p[k]/100:p[k]}/></label><button>Set</button></form>)}
          </details>
          <details className="on-card"><summary>Moderation and recovery</summary>
            <form className="on-bar" onSubmit={e=>{e.preventDefault();plan('warn',String(new FormData(e.currentTarget).get('warning')),'Warning')}}>
              <input name="warning" placeholder="Warning" maxLength={240} required/><button>Warn</button>
            </form>
            <div className="on-bar">
              <button onClick={()=>plan('ban',8640000000000000,'Permanent ban')}>Ban</button>
              <button onClick={()=>plan('unban',0,'Unban')}>Unban</button>
              <button onClick={()=>plan('revoke',0,'End sessions')}>End sessions</button>
              <button onClick={()=>plan('recover',0,'Replace recovery code and sign out all devices')}>Replace recovery code</button>
              <button onClick={()=>plan('vip',0,'End supporter membership')}>Revoke VIP</button>
            </div>
            {['ban','vip'].map(a=><form className="on-bar" key={a} onSubmit={e=>{
              e.preventDefault();const until=Date.parse(String(new FormData(e.currentTarget).get('until')))
              plan(a,until,a+' → '+date(until))
            }}><label>{a==='ban'?'Suspend until':'VIP until'}<input type="datetime-local" name="until" required/></label><button>Set</button></form>)}
          </details>
          <details className="on-card"><summary>Inventory and restoration</summary>
            <form className="on-bar" onSubmit={e=>{e.preventDefault();void load<Collectible[]>({op:'catalog',query:new FormData(e.currentTarget).get('item')},setCatalog)}}>
              <input name="item" required placeholder="Search catalog"/><button>Search</button>
            </form>
            {catalog.map(i=><button key={i.key} onClick={()=>plan('grant',i.key,i.name)}>Grant item · {i.name}</button>)}
            <p>Restoring a sale debits the original proceeds.</p>
            <form className="on-bar" onSubmit={e=>{e.preventDefault();inspect(p.id,String(new FormData(e.currentTarget).get('serial')).trim())}}>
              <label>Item ID<input name="serial" maxLength={120}/></label>
              <button>Find item</button><button type="reset" onClick={()=>inspect(p.id)}>Show all</button>
            </form>
            {!p.items.length && <p>No matching items</p>}
            <div className="on-scroll">{p.items.map(i=><div className="on-line" key={i.id}>
              <div>{i.name}<p>{i.state} · {i.id}</p></div><button onClick={()=>plan(i.state==='held'?'remove':'restore',i.id,i.name)}>{i.state==='held'?'Remove':'Restore'}</button>
            </div>)}</div>
          </details>
          <details className="on-card"><summary>Transaction history</summary>
            <Ledger entries={p.activity}/>
          </details>
        </div>:<p>Select a player to inspect their account.</p>}
      </div>}
      {tab==='Operations'&&<section className="on-card">
        <button onClick={()=>setQueue({action:'maintenance',value:maintenance?0:1,label:maintenance?'Resume service':'Pause gameplay'})}>{maintenance?'Resume service':'Start maintenance'}</button>
        <form className="on-bar" onSubmit={e=>{e.preventDefault();setQueue({action:'announcement',value:String(new FormData(e.currentTarget).get('text')),label:'Global announcement'})}}>
          <input name="text" maxLength={240} placeholder="Global announcement"/><button>Publish or clear</button>
        </form>
        <h3>Case opening contest</h3>
        <form className="on-bar" onSubmit={e=>{
          e.preventDefault();const fd=new FormData(e.currentTarget)
          setQueue({action:'event',value:String(fd.get('name')),label:'Schedule event',start:Date.parse(String(fd.get('start'))),end:Date.parse(String(fd.get('end')))})
        }}>
          <input required name="name" placeholder="Event name" maxLength={80}/><label>Start<input required name="start" type="datetime-local"/></label>
          <label>End<input required name="end" type="datetime-local"/></label><button>Schedule</button>
        </form>
        {report.events.map(e=><div key={e.id} className="on-line">{e.name} · {date(e.start)} → {date(e.end)}
          {e.cancelled?'Cancelled':<button onClick={()=>setQueue({action:'cancel-event',value:e.id,label:e.name})}>Cancel</button>}</div>)}
      </section>}
      {tab==='Analytics'&&<>
        <h3>Economy</h3><Metrics values={{...metrics,money:money(metrics.money)}}/>
        <section className="on-card"><h3>Last 24 hours</h3>{report.flows.map(row=><div className="on-line" key={row.kind}>{row.kind} × {row.n}<b>{money(row.delta)}</b></div>)}</section>
        <h3>Server health · bytes and seconds</h3><Metrics values={report.health}/>
      </>}
      {tab==='Activity log'&&<div className="on-pair">
        <section className="on-card"><h3>Admin actions</h3>{report.audit.map(a=><details key={a.seq}><summary>{a.action} · {date(a.created)}</summary><p>{a.actor} → {a.target}</p>{a.reason}<p translate="no">{a.detail}</p></details>)}</section>
        <section className="on-card"><h3><Activity/> Rejected requests</h3>{report.signals.map(a=><div key={a.seq}><strong>{a.reason}</strong><p>{a.player} · {date(a.created)}</p></div>)}</section>
      </div>}
    </fieldset>}
  </div>
}
