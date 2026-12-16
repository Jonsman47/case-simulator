import {lazy, Suspense, useCallback, useEffect, useRef, useState} from 'react'
import {useLocation,useNavigate,useParams} from 'react-router-dom'
import {CircleCheck, CloudOff, Earth, RefreshCw, Shield, Sparkles} from 'lucide-react'
import {LanguagePicker} from '../i18n/LanguagePicker'
import {useLanguage} from '../i18n/language'
import {date,money,request,type Command,type Query,type Run,type Snapshot} from './client'
import {Ledger, Name} from './Pieces'
import {Inventory,Play,Settings} from './Play'
import {Rankings} from './Rankings'
import './online.css'

const Admin=lazy(()=>import('../views/AdminPanel').then(m=>({default:m.AdminPanel})))

function Access({run}:{run:Run}) {
  const [mode,setMode]=useState('login')
  return <section className="on-access">
    <div><div className="eyebrow"><Earth size={16}/> Online play</div>
      <h1>Build your online collection</h1>
      <p>Start a new online collection. Your solo progress stays separate.</p>
      <p>Virtual items and currency only. No cash value or Steam connection.</p>
    </div>
    <form className="on-card" onSubmit={async e=>{
      e.preventDefault()
      const fd=new FormData(e.currentTarget)
      await run({op:mode,name:fd.get('name'),password:fd.get('password'),code:fd.get('code')})
    }}>
      <div className="on-bar">{['login','register','recover'].map(t=><button type="button" key={t} aria-pressed={t===mode} onClick={()=>setMode(t)}>{t==='login'?'Sign in':t==='register'?'Create account':'Recover'}</button>)}</div>
      <label>Player name<input name="name" autoComplete="username" required pattern="[A-Za-z0-9_]{3,24}" maxLength={24}/></label>
      {mode==='register' && <small>Use 3–24 letters, numbers or underscores</small>}
      {mode==='recover' && <label>Recovery code<input name="code" autoComplete="off" type="password" required/></label>}
      <label>{mode==='recover'?'New password':'Password'}<input name="password" type="password" required minLength={12} maxLength={128} autoComplete={mode==='login'?'current-password':'new-password'}/></label>
      {mode!=='login' && <small>Use 12 to 128 characters</small>}
      <button className="accent">{mode==='register'?'Start online':mode==='recover'?'Reset password':'Continue'}</button>
    </form>
  </section>
}

const routes:Record<string,string>={
  Play:'/online', Inventory:'/online/inventory', Leaderboards:'/leaderboards',
  Notifications:'/online/notifications', 'My Profile':'/profile', Administration:'/admin',
}

export default function Online() {
  useLanguage()
  const {pathname,state}=useLocation()
  const navigate=useNavigate()
  const {userId}=useParams()
  const view=userId?'Leaderboards':Object.keys(routes).find(key=>routes[key]===pathname.replace(/\/$/,''))??'Play'
  const [disconnected,setDisconnected]=useState(false)
  const [data,setData]=useState<Snapshot & {receivedAt:number}>()
  const [message,setMessage]=useState('')
  const [code,setCode]=useState<{id:string;value:string}>()
  const [busy,setBusy]=useState(false)
  const lock=useRef(false)
  const generation=useRef(0)
  const cached=useRef<Snapshot|undefined>(undefined)
  const me=data?.me
  const actor=me?.id
  const revision=me?.revision
  const query:Query=useCallback(<T,>(d:Command)=>request<T>({...d,actor,revision}),[actor,revision])
  const sync=useCallback(async()=>{
    if(lock.current)return
    const n=++generation.current
    try {
      const previous=cached.current
      const result=await request<Snapshot>({op:'sync',version:previous?.version})
      if(n===generation.current){
        const current=result.unchanged?{...result,me:previous?.me}:result
        cached.current=current
        setData({...current,receivedAt:performance.now()})
        setCode(c=>c?.id===current.me?.id?c:undefined)
        setDisconnected(false)
      }
    } catch {if(n===generation.current)setDisconnected(true)}
  },[])
  useEffect(()=>{
    const refresh=()=>{if(!document.hidden)void sync()}
    const start=setTimeout(refresh,0)
    const timer=setInterval(refresh,12000)
    window.addEventListener('focus',refresh)
    return ()=>{clearTimeout(start);clearInterval(timer);window.removeEventListener('focus',refresh)}
  },[sync])
  const run:Run=async d=>{
    if(lock.current)return
    lock.current=true;setBusy(true);setMessage('')
    const n=++generation.current
    try {
      const result=await query<Snapshot>(d)
      if(n!==generation.current)return
      const {recovery,...safe}=result
      cached.current=safe
      setData({...safe,receivedAt:performance.now()})
      setDisconnected(false)
      if(recovery && result.me)setCode({id:result.me.id,value:recovery})
      if(!result.me){setCode(undefined);navigate('/online',{replace:true})}
      return safe
    } catch(e) {
      const failure=(e as Error).message
      if(failure!=='Online service unavailable')setMessage(failure)
      else setDisconnected(true)
      lock.current=false
      await sync()
    } finally {lock.current=false;setBusy(false)}
  }
  const unread=me?.notes.filter(n=>n.seq>me.readAt).length??0
  const fresh=me && !me.jobs && !me.opened && !me.balance && !me.inventory.length
  const tabs=['Play',...(fresh?[]:['Inventory']),'Leaderboards',
    ...(!fresh || me?.notes.length?['Notifications']:[]),'My Profile',...(data?.admin?['Administration']:[])]
  return <main className="online app-content" data-style={me?.style??'classic'}>
    <div className="on-wrap">
      <header className="on-bar">
        <a href="/">← Solo play</a>
        <div className="push"><LanguagePicker/></div>
        <button aria-label="Refresh" onClick={()=>void sync()}><RefreshCw size={16}/></button>
        {me&&<button disabled={busy||disconnected} onClick={()=>void run({op:'logout'})}>Sign out</button>}
      </header>
      {disconnected ? <div role="alert" className="on-bar on-status on-offline"><CloudOff size={16}/> <span>Online service unavailable</span>
        <button className="push" onClick={()=>void sync()}>Try again</button>
      </div> : data && <div className="on-bar on-status"><CircleCheck size={14}/><span>{data.maintenance?'Maintenance':'Online'}</span>{me && !data.maintenance && <> · <span>Cloud save</span></>}
        {me && <><Name player={me}/><strong className="push">{money(me.balance)}</strong></>}
      </div>}
      {message && <div className="on-line" role="alert">{message}<button onClick={()=>setMessage('')}>Dismiss</button></div>}
      {data?.announcement && <div className="on-line" translate="no">{data.announcement}</div>}
      {!disconnected && !data && !message && <p>Loading</p>}
      <fieldset disabled={busy||disconnected}>
        {data && !me && <Access run={run}/>}
        {me && code?.id===me.id && <section className="on-card">
          <h2><Shield size={20}/> Recovery code</h2>
          <p>Keep this code somewhere private. It is shown only once and can reset your password.</p>
          <code translate="no">{code.value}</code><button className="accent" onClick={()=>setCode(undefined)}>I saved my code</button>
        </section>}
        {me && !code && <div className="on-stack" key={me.id}>
          <nav className="on-bar">{tabs.map(t=><button key={t} aria-pressed={t===view} onClick={()=>{if(pathname!==routes[t] || state?.term)navigate(routes[t]);setMessage('')}}>{t}{t==='Notifications'&&unread>0&&<b>{unread}</b>}</button>)}</nav>
          {data.maintenance && view!=='Administration'?<h2>Maintenance</h2>:<>
            {view==='Play' && <>
              {data.events.map(event=><details className="on-card" key={event.id}><summary><Sparkles size={16}/> <span translate="no">{event.name}</span> · {date(event.start)} → {date(event.end)}</summary>
                <p>Most cases opened during this event</p>{event.leaders.map(r=><p key={r.name} translate="no">{r.name} · {r.score}</p>)}</details>)}
              <Play run={run} me={me} serverTime={data.now} receivedAt={data.receivedAt}/>
            </>}
            {view==='Inventory' && <Inventory me={me} run={run}/>}
            {view==='My Profile' && <Settings me={me} run={run}/>}
            {view==='Administration' && (data.admin?<Suspense fallback={<p>Loading</p>}><Admin serverTime={data.now} query={query} refresh={sync} maintenance={data.maintenance}/></Suspense>:<p>Access denied</p>)}
            {view==='Leaderboards'&&<Rankings key={userId??('board:'+state?.term)} selected={userId} query={query} serverTime={data.now}/>}
            {view==='Notifications'&&<>
              <section className="on-card">
                <div className="on-bar"><h2>Notifications</h2>{!!unread&&<button className="push" onClick={()=>void run({op:'read',seq:me.notes[0].seq})}>Mark all read</button>}</div>
                {!me.notes.length&&<p>No notifications</p>}
                {me.notes.map(n=><div className="on-line" key={n.seq}><strong translate="no">{n.text}</strong><p>{date(n.created)}</p></div>)}
              </section>
              <section className="on-card"><h2>Transaction history</h2><Ledger entries={me.activity}/></section>
            </>}
          </>}
        </div>}
      </fieldset>
    </div>
  </main>
}
