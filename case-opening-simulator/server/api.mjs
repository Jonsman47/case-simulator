import {randomUUID, scrypt} from 'node:crypto'
import {promisify} from 'node:util'
import {isIP} from 'node:net'
import {connect, check, Failure, word} from './store.mjs'
import {privateSlot} from './solo.mjs'
import {economy} from './economy.mjs'
import {administration, digest, secret, equal} from './admin.mjs'

const derive=promisify(scrypt)
const sessionSeconds=7*86400
async function hash(password,salt=secret()) {
  check(typeof password==='string' && password.length>=12 && password.length<=128,'Use 12 to 128 characters')
  const result=await derive(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})
  return salt+'.'+result.toString('hex')
}
async function body(req,max) {
  const chunks=[]
  let size=0
  for await(const part of req) {
    size+=part.length
    check(size<=max,'Request too large',413)
    chunks.push(part)
  }
  let d
  try { d=JSON.parse(Buffer.concat(chunks).toString()) } catch {throw new Failure('Invalid JSON')}
  check(d && d.constructor===Object && typeof d.op==='string')
  return d
}
export function createGame(config,catalog) {
  const origin=new URL(config.origin)
  const secure=origin.protocol==='https:'
  check(secure || ['127.0.0.1','localhost'].includes(origin.hostname),'HTTPS required')
  const cookie=secure?'__Host-simulator':'simulator_'+origin.port
  const store=connect(config.path)
  const {run,get,all,atomic}=store
  const game=economy(store,catalog)
  const admin=administration(store,game,catalog,config)
  const counters=new Map()
  let busy=0,nextClean=0
  function limit(key,max,now,duration=60000) {
    const prev=counters.get(key)
    if(!prev || prev.until<=now) counters.set(key,{n:1,until:now+duration})
    else check(++prev.n<=max,'Too many requests. Try again later.',429)
  }
  function status(now) {
    return {...get('SELECT maintenance,announcement FROM controls'),now,
      events:all('SELECT * FROM events WHERE cancelled=0 AND end>? ORDER BY start LIMIT 10',now).map(e=>({...e,
        leaders:e.start<=now?all("SELECT p.name,count(*) score FROM activity a JOIN players p ON p.id=a.player WHERE a.kind='open' AND a.created>=? AND a.created<? AND p.public=1 AND p.banned<=? GROUP BY p.id ORDER BY score DESC,p.name LIMIT 5",e.start,e.end,now):[]}))}
  }
  const viewer=(token,now)=>get('SELECT p.* FROM players p JOIN sessions s ON p.id=s.player WHERE s.token=? AND s.expires>? AND p.banned<=?',digest(token),now,now)
  // A new notice can change an inbox without touching the recipient's wallet revision.
  function respond(p,now,extra={},known) {
    if(!p) return status(now)
    const adminAccess=!!admin.allowed(p)
    const seq=get('SELECT max(seq) last FROM notices WHERE player=?',p.id).last
    const version=[p.id,p.revision,seq,p.vip>now,adminAccess].join('.')
    if(version===known) return {...status(now),version,unchanged:true,admin:adminAccess}
    return {...status(now),me:game.snapshot(p,now),version,admin:adminAccess,...extra}
  }
  async function authenticate(d,ip,session,now) {
    const name=word(d.name,24)
    check(/^[A-Za-z0-9_]{3,24}$/.test(name),'Use 3–24 letters, numbers or underscores')
    limit('auth:'+ip,15,now)
    limit('user:'+name.toLowerCase(),8,now,300000)
    if(d.op==='register') limit('register:'+ip,6,now,3600000)
    const old=get('SELECT * FROM players WHERE name=?',name)
    const changing=d.op==='secure'
    if(changing) check(old && old.id===d.actor && viewer(session,now)?.id===old.id,'Sign in again',401)
    check(busy<4,'Try again later',429)
    busy++
    let password
    try {
      if(changing) check(equal(await hash(d.current,old.password.split('.')[0]),old.password),'Invalid credentials',401)
      password=await hash(d.password,d.op==='login'?old?.password.split('.')[0]:undefined)
    }
    finally {busy--}
    return atomic(()=>{
      now=Date.now()
      const latest=get('SELECT * FROM players WHERE name=?',name)
      let recovery,id
      if(d.op==='register') {
        check(!latest,'Name already taken',409)
        id=randomUUID()
        recovery=secret()
        run('INSERT INTO players(id,name,password,recovery,created,seen) VALUES(?,?,?,?,?,?)',id,name,password,digest(recovery),now,now)
      } else {
        check(latest && latest.password===old?.password,'Invalid credentials',401)
        id=latest.id
        if(d.op==='recover' || changing) {
          if(changing) check(viewer(session,now)?.id===id,'Sign in again',401)
          else {
            const [signature,expiry]=latest.recovery.split('.')
            check(typeof d.code==='string' && equal(signature,digest(d.code)) && (!expiry || Number(expiry)>now),'Invalid credentials',401)
          }
          recovery=secret()
          run('UPDATE players SET password=?, recovery=? WHERE id=?',password,digest(recovery),id)
          run('DELETE FROM sessions WHERE player=?',id)
          game.notify(id,'Password changed',now)
        } else check(equal(password,latest.password),'Invalid credentials',401)
        check(latest.banned<=now,'Account suspended',403)
      }
      check(!get('SELECT maintenance FROM controls').maintenance || admin.allowed({id}),'Maintenance',503)
      const token=secret()
      run('DELETE FROM sessions WHERE token=?',digest(session))
      run('INSERT INTO sessions VALUES(?,?,?)',digest(token),id,now+sessionSeconds*1000)
      return {data:respond(game.player(id),now,{recovery}),token}
    })
  }
  async function handler(req,res) {
    res.setHeader('Content-Type','application/json; charset=utf-8')
    res.setHeader('Cache-Control','private, no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    let actor
    try {
      check(req.headers.host===origin.host && req.headers.origin===origin.origin,'Wrong origin',403)
      check(req.method==='POST' && req.headers['content-type']==='application/json' && req.headers['x-simulator']==='1','Invalid request',415)
      const ip=config.proxy?req.headers['x-real-ip']:req.socket.remoteAddress
      check(typeof ip==='string' && isIP(ip))
      const now=Date.now()
      if(now>=nextClean) {
        nextClean=now+60000
        for(const [k,c] of counters) if(c.until<=now) counters.delete(k)
        run('DELETE FROM sessions WHERE expires<=?',now)
        run('DELETE FROM signals WHERE created<?',now-30*86400000)
      }
      limit(ip,240,now)
      const session=(req.headers.cookie??'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)??''
      const saving=req.headers['x-private-solo']==='1'
      if(saving) {
        const owner=check(viewer(session,Date.now()),'Sign in again',401)
        limit('slot:'+owner.id,6,now)
      }
      const d=await body(req,saving?4202496:16384)
      check(saving===(d.op==='solo-save'))
      const setCookie=value=>res.setHeader('Set-Cookie',cookie+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(value?sessionSeconds:0)+(secure?'; Secure':''))
      let result
      if(['login','register','recover','secure'].includes(d.op)) {
        const {data,token}=await authenticate(d,ip,session,Date.now())
        setCookie(token)
        result=data
      } else result=atomic(()=>{
        const time=Date.now()
        if(d.op==='credits') return all('SELECT name FROM players WHERE vip>? AND credits=1 AND banned<=? ORDER BY name',time,time).map(p=>p.name)
        const p=viewer(session,time)
        actor=p?.id
        if(d.op==='logout') {
          check(!p || d.actor===p.id,'Sign in again',401)
          run('DELETE FROM sessions WHERE token=?',digest(session))
          setCookie('')
          return status(time)
        }
        if(p && p.seen<time-60000) run('UPDATE players SET seen=? WHERE id=?',time,p.id)
        if(d.op==='sync') return respond(p,time,{},d.version)
        if(d.op==='badge') return {count:p?get('SELECT count(*) n FROM notices WHERE player=? AND seq>?',p.id,p.readAt).n:0}
        if(d.op==='solo-info' && p) return privateSlot(store,p,d,time)
        check(p && d.actor===p.id,'Sign in again',401)
        limit('id:'+p.id,120,time)
        if(['admin','overview','inspect','catalog'].includes(d.op)) {
          limit('admin:'+p.id,40,time)
          if(d.op==='admin') {
            limit('change:'+p.id,12,time)
            check(p.revision===d.revision,'Refresh before changing this account',409)
            const data=admin.manage(p,d,time)
            run('UPDATE players SET revision=revision+1 WHERE id=?',p.id)
            return data
          }
          return admin.manage(p,d,time)
        }
        check(!get('SELECT maintenance FROM controls').maintenance,'Maintenance',503)
        if(['solo-resume','solo-save'].includes(d.op)) return privateSlot(store,p,d,time,catalog.CURRENT_SAVE_VERSION)
        if(['profile','search','leaders'].includes(d.op)) return game.social(d,time)
        check(p.revision===d.revision,'Progress changed. Review and retry.',409)
        if(d.op==='read') check(typeof d.seq==='number' && get('SELECT 1 FROM notices WHERE player=? AND seq=?',p.id,d.seq))
        game.play(p,d,time)
        return respond(game.player(p.id),time)
      })
      res.end(JSON.stringify(result))
    } catch(error) {
      const expected=error instanceof Failure
      res.statusCode=expected?error.status:500
      if(!expected) console.error('Simulator error',error.code??error.name)
      if(actor && res.statusCode!==429) {
        try {run('INSERT INTO signals(player,reason,created) VALUES(?,?,?)',actor,expected?error.message:'Storage error',Date.now())} catch { /* Fail closed even when disk space is exhausted. */ }
      }
      res.end(JSON.stringify({error:expected?error.message:'Service unavailable'}))
    }
  }
  return {handler,store}
}
