import {randomUUID, randomInt} from 'node:crypto'
import {check, integer, word} from './store.mjs'

const day = 86400000
const limit = 500
const level = xp => 1 + Math.floor(Math.sqrt(xp / 50))
const unpack = row => ({...JSON.parse(row.item), id:row.id})
function draw(box) {
  let needle=randomInt(2**40)/2**40 * box.table.reduce((sum,d)=>sum+d.weight,0)
  return (box.table.find(d => (needle -= d.weight)<0) ?? box.table.at(-1)).skinId
}

export function economy(store, catalog) {
  const {get,all,run}=store
  const player=id=>check(get('SELECT * FROM players WHERE id=?',word(id)),'Player unavailable',404)
  const inventory=id=>all("SELECT * FROM inventory WHERE owner=? AND state='held' ORDER BY created DESC,rowid DESC",id).map(unpack)
  const checkCapacity=id=>check(get("SELECT count(*) n FROM inventory WHERE owner=? AND state='held'",id).n<limit,'Inventory full')
  const notify=(id,text,now)=>run('INSERT INTO notices(player,text,created) VALUES(?,?,?)',id,text,now)
  function card(p,now) {
    const vip=p.vip>now
    return {id:p.id,name:p.name,level:level(p.xp),xp:p.xp,opened:p.opened,sold:p.sold,jobs:p.jobs,
      vip,style:vip?p.style:'classic'}
  }
  function ledger(id,kind,delta,detail,now) {
    const balance=integer(player(id).balance+delta)
    run('UPDATE players SET balance=?,revision=revision+1 WHERE id=?',balance,id)
    run('INSERT INTO activity(player,kind,delta,balance,detail,created) VALUES(?,?,?,?,?,?)',id,kind,delta,balance,detail,now)
  }
  function mint(id,key,now) {
    const def=check(catalog.items.get(key),'Unknown collectible')
    checkCapacity(id)
    const serial=randomUUID()
    run("INSERT INTO inventory(id,owner,item,state,created) VALUES(?,?,?,'held',?)",serial,id,JSON.stringify(def),now)
    run('INSERT OR IGNORE INTO discoveries VALUES(?,?)',id,key)
    return serial
  }
  function play(p,d,now) {
    const id=p.id
    switch(d.op) {
      case 'start': {
        check(p.work<=now,'Work is cooling down',409)
        const previous=JSON.parse(p.challenge)
        check(!previous || previous.start+120000<=now,'Shift in progress',409)
        const codes=new Set()
        while(codes.size<5) codes.add(randomInt(10,100))
        run('UPDATE players SET challenge=? WHERE id=?',JSON.stringify({codes:[...codes],start:now,descending:p.jobs%2===1}),id)
        break
      }
      case 'finish': {
        const c=JSON.parse(p.challenge)
        check(c && p.work<=now && c.start+1500<=now && now<c.start+120000,'Shift unavailable',409)
        const order=c.codes.sort((a,b)=>c.descending?b-a:a-b)
        check(Array.isArray(d.codes) && order.length===d.codes.length && order.every((n,i)=>n===d.codes[i]),
          c.descending?'Sort from high to low':'Sort from low to high')
        run('UPDATE players SET work=?,challenge=NULL,xp=min(100000000,xp+10),jobs=jobs+1 WHERE id=?',now+60000,id)
        ledger(id,'work',500,'',now)
        return
      }
      case 'daily':
        check(p.jobs && p.daily<=now,'Reward unavailable',409)
        run('UPDATE players SET daily=? WHERE id=?',now+day,id)
        ledger(id,'daily',300,'',now)
        return
      case 'open': {
        const box=check(catalog.cases.find(c=>c.id===d.box),'Unknown case')
        check(box.level<=level(p.xp) && p.balance>=box.cost,'Case unavailable',409)
        const serial=mint(id,draw(box),now)
        run('UPDATE players SET opened=opened+1,xp=min(100000000,xp+?) WHERE id=?',box.xp,id)
        ledger(id,'open',-box.cost,serial,now)
        return
      }
      case 'sell': {
        const row=check(get("UPDATE inventory SET state='sold' WHERE id=? AND owner=? AND state='held' RETURNING id,item",word(d.item),id),'Item unavailable',409)
        const item=unpack(row)
        run('UPDATE players SET sold=sold+1 WHERE id=?',id)
        ledger(id,'sell',Math.round(item.value*.85),item.id,now)
        return
      }
      case 'settings':
        for(const v of [d.public,d.credits]) check(typeof v==='boolean')
        check(!d.credits || p.vip>now,'Membership inactive')
        check(['classic','aurora','solar'].includes(d.style) && (p.vip>now || d.style==='classic'))
        run('UPDATE players SET public=?,credits=?,style=? WHERE id=?',+d.public,+d.credits,d.style,id)
        break
      case 'read': run('UPDATE players SET readAt=MAX(readAt,?) WHERE id=?',integer(d.seq,Number.MAX_SAFE_INTEGER),id); break
      default: check(false,'Unsupported command')
    }
    run('UPDATE players SET revision=revision+1 WHERE id=?',id)
  }
  function snapshot(p,now) {
    const id=p.id
    const notes=all('SELECT * FROM notices WHERE player=? ORDER BY seq DESC LIMIT 50',id)
    return {...card(p,now),balance:p.balance,revision:p.revision,public:!!p.public,credits:p.vip>now && !!p.credits,
      daily:p.daily,work:p.work,challenge:JSON.parse(p.challenge),expires:p.vip,
      readAt:p.readAt,notes,
      inventory:inventory(id),book:all('SELECT item FROM discoveries WHERE player=?',id).map(r=>catalog.items.get(r.item)).filter(Boolean),
      activity:all('SELECT * FROM activity WHERE player=? ORDER BY seq DESC LIMIT 60',id)}
  }
  // Public views are projected exclusively from account rows. Solo payloads are never joined.
  function social(d,now) {
    if(d.op==='profile') {
      const q=player(d.target)
      check(q.public && q.banned<=now,'Private profile',404)
      return card(q,now)
    }
    const query=d.op==='search'?word(d.query,24).toLowerCase():''
    return all('SELECT id,name,xp,opened,sold,jobs,vip,style FROM players WHERE public=1 AND banned<=? AND instr(lower(name),?)>0 ORDER BY xp DESC,opened DESC,name LIMIT 50',now,query).map(q=>card(q,now))
  }
  return {player,inventory,checkCapacity,ledger,notify,mint,play,snapshot,social}
}
