import {randomUUID, randomBytes, createHash, timingSafeEqual} from 'node:crypto'
import {check, integer, word} from './store.mjs'

export const digest=value=>createHash('sha256').update(value).digest('hex')
export const secret=()=>randomBytes(24).toString('base64url')
export const equal=(a,b)=>timingSafeEqual(Buffer.from(digest(a)),Buffer.from(digest(b)))

export function administration(store,game,catalog,config) {
  const {all,get,run}=store
  const allowed=p=>p.id===config.adminId && config.adminKey?.length>=32
  function manage(actor,d,now) {
    check(allowed(actor),'Access denied',403)
    const audit=(action,target,reason,detail)=>run('INSERT INTO audit(actor,action,target,reason,detail,created) VALUES(?,?,?,?,?,?)',
      actor.id,action,target,reason,JSON.stringify(detail),now)
    if(d.op==='overview') {
      const term=typeof d.query==='string'?d.query.slice(0,40).toLowerCase():''
      return {
        accounts:all('SELECT id,name,banned,xp,seen FROM players WHERE instr(lower(name),?) OR id=? ORDER BY seen DESC LIMIT 50',term,term),
        stats:get('SELECT count(*) players,coalesce(sum(balance),0) money,sum(seen>?) active,sum(vip>?) supporters,sum(banned>?) banned,sum(opened) opened FROM players',now-86400000,now,now),
        flows:all('SELECT kind,count(*) n,sum(delta) delta FROM activity WHERE created>? GROUP BY kind',now-86400000),
        events:all('SELECT * FROM events ORDER BY start DESC LIMIT 50'),
        health:{uptime:Math.round(process.uptime()),memory:process.memoryUsage().rss,
          bytes:get('PRAGMA page_size').page_size*get('PRAGMA page_count').page_count,
          schema:get('PRAGMA user_version').user_version,sqlite:get('SELECT sqlite_version() v').v},
        audit:all('SELECT * FROM audit ORDER BY seq DESC LIMIT 50'),
        signals:all('SELECT * FROM signals ORDER BY seq DESC LIMIT 50')
      }
    }
    if(d.op==='catalog') return [...catalog.items.values()].filter(i=>i.name.toLowerCase().includes(word(d.query,48).toLowerCase())).slice(0,20)
    if(d.op==='inspect') {
      const p=game.player(d.target)
      const serial=d.serial?word(d.serial):''
      audit('inspect',p.id,'Account inspection',{serial})
      return {id:p.id,name:p.name,revision:p.revision,balance:p.balance,xp:p.xp,jobs:p.jobs,opened:p.opened,sold:p.sold,
        seen:p.seen,created:p.created,banned:p.banned,vip:p.vip,public:p.public,
        sessions:get('SELECT count(*) n FROM sessions WHERE player=? AND expires>?',p.id,now).n,
        items:all("SELECT id,state,json_extract(item,'$.name') name FROM inventory WHERE owner=? AND (?='' OR id=?) ORDER BY state='held' DESC,created DESC LIMIT 1000",p.id,serial,serial),
        activity:all('SELECT * FROM activity WHERE player=? ORDER BY seq DESC LIMIT 100',p.id)}
    }
    const a=word(d.action,32),reason=word(d.reason,240)
    check(reason.length>=5 && d.confirm===a && typeof d.key==='string' && equal(d.key,config.adminKey),'Confirmation required',403)
    const v=d.value
    if(['maintenance','announcement','event','cancel-event'].includes(a)) {
      if(a==='maintenance') run('UPDATE controls SET maintenance=?',integer(v,1))
      if(a==='announcement') run('UPDATE controls SET announcement=?',v===''?'':word(v,240))
      if(a==='event') {
        check(integer(d.end,8640000000000000)>integer(d.start,8640000000000000) && d.end>now)
        run('INSERT INTO events VALUES(?,?,?,?,0)',randomUUID(),word(v,80),d.start,d.end)
      }
      if(a==='cancel-event') check(run('UPDATE events SET cancelled=1 WHERE id=? AND cancelled=0',word(v)).changes===1)
      audit(a,null,reason,{value:v,start:d.start,end:d.end})
      return {}
    }
    const p=game.player(d.target),id=p.id
    check(p.revision===d.targetRevision,'Account changed. Inspect again.',409)
    let delta=0,detail='',recovery
    const before={balance:p.balance,xp:p.xp,jobs:p.jobs,opened:p.opened,sold:p.sold,banned:p.banned,vip:p.vip}
    switch(a) {
      case 'balance': delta=integer(v)-p.balance; break
      case 'xp': case 'opened': case 'sold': case 'jobs':
        // Column names come exclusively from these four literal cases.
        run('UPDATE players SET '+a+'=? WHERE id=?',integer(v,99999999),id)
        break
      case 'grant': detail=game.mint(id,word(v),now); break
      case 'remove':
        check(run("UPDATE inventory SET state='removed' WHERE id=? AND owner=? AND state='held'",word(v),id).changes===1,'Item unavailable')
        detail=v
        break
      case 'restore': {
        const row=check(get("SELECT * FROM inventory WHERE owner=? AND id=? AND state IN ('removed','sold')",id,word(v)),'Cannot restore')
        game.checkCapacity(id)
        if(row.state==='sold') {
          delta=-check(get("SELECT delta FROM activity WHERE player=? AND kind='sell' AND detail=? ORDER BY seq DESC LIMIT 1",id,v),'Sale missing').delta
          run('UPDATE players SET sold=max(0,sold-1) WHERE id=?',id)
        }
        run("UPDATE inventory SET state='held' WHERE id=?",v)
        detail=v
        break
      }
      case 'ban':
        check(id!==actor.id && integer(v,Number.MAX_SAFE_INTEGER)>now)
        run('UPDATE players SET banned=? WHERE id=?',v,id)
        run('DELETE FROM sessions WHERE player=?',id)
        break
      case 'unban': run('UPDATE players SET banned=0 WHERE id=?',id); break
      case 'warn': detail=word(v,240); break
      case 'vip': {
        const until=integer(v,8640000000000000)
        if(until<=now || p.vip<=now) run("UPDATE players SET credits=0,style='classic' WHERE id=?",id)
        run('UPDATE players SET vip=? WHERE id=?',until,id)
        break
      }
      case 'revoke': run('DELETE FROM sessions WHERE player=?',id); break
      case 'recover':
        check(id!==actor.id)
        recovery=secret()
        run('UPDATE players SET recovery=? WHERE id=?',digest(recovery)+'.'+(now+900000),id)
        run('DELETE FROM sessions WHERE player=?',id)
        break
      default: check(false,'Unknown action')
    }
    game.ledger(id,'admin · '+a,delta,detail,now)
    game.notify(id,a==='warn'?'Warning · '+detail:'Account update · '+a,now)
    audit(a,id,reason,{before,value:v,detail})
    return {recovery}
  }
  return {manage,allowed}
}
