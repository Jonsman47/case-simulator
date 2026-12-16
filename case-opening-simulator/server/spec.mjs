import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import {mkdtempSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'
import {createGame} from './api.mjs'
import {connect} from './store.mjs'
import {economy} from './economy.mjs'
import {administration} from './admin.mjs'
import * as catalog from '../dist-ssr/catalog.mjs'

test('advanced collection, full inventory and all case prices',t=>{
  const store=connect(':memory:')
  t.after(()=>store.db.close())
  const game=economy(store,catalog)
  const id=randomUUID(),now=Date.now()
  store.run("INSERT INTO players(id,name,password,recovery,created,seen,xp,jobs,public) VALUES(?, 'Advanced','disabled','disabled',?,?,100000000,1000,1)",id,now,now)
  game.ledger(id,'fixture',10000000000,'',now)
  const play=d=>store.atomic(()=>game.play(game.player(id),d,now))
  const prices=catalog.cases.map(box=>{
    assert(box.table.length>0)
    const total=box.table.reduce((sum,d)=>sum+d.weight,0)
    const expected=box.table.reduce((sum,d)=>{
      const item=catalog.items.get(d.skinId)
      assert(item && Number.isSafeInteger(item.value) && item.value>=1 && d.weight>0)
      return sum+Math.round(item.value*.85)*d.weight/total
    },0)
    assert(expected<=box.cost+1e-6)
    return box.cost
  })
  for(const box of catalog.cases) play({op:'open',box:box.id})
  assert.equal(game.player(id).balance,10000000000-prices.reduce((a,b)=>a+b,0))
  const first=catalog.cases[0]
  for(let n=catalog.cases.length;n<500;n++) play({op:'open',box:first.id})
  const full=game.player(id)
  const items=game.inventory(id)
  assert.equal(new Set(items.map(item=>item.id)).size,500)
  assert.equal(full.xp,100000000)
  assert.throws(()=>play({op:'open',box:first.id}),/Inventory full/)
  assert.deepEqual(game.player(id),full)
  play({op:'sell',item:items[0].id})
  assert.throws(()=>play({op:'sell',item:items[0].id}),/Item unavailable/)
  assert.equal(game.player(id).balance,full.balance+Math.round(items[0].value*.85))
  assert.equal(game.player(id).balance,store.get('SELECT sum(delta) total FROM activity WHERE player=?',id).total)
  t.diagnostic(catalog.cases.length+' case and capsule tables, '+catalog.items.size+' definitions, 500 unique draws')
})

test('long histories keep held items visible and serial lookups scoped to the inspected account',t=>{
  const store=connect(':memory:')
  t.after(()=>store.db.close())
  const game=economy(store,catalog)
  const id=randomUUID(),adminId=randomUUID(),now=Date.now()
  const actor={id:adminId}
  const panel=administration(store,game,catalog,{adminId,adminKey:randomUUID()})
  store.atomic(()=>{
    for(const uuid of [id,adminId])store.run('INSERT INTO players(id,name,password,recovery,created,seen) VALUES(?,?,?,?,?,?)',uuid,uuid,'disabled','disabled',now,now)
    for(let i=0;i<1010;i++)store.run('INSERT INTO inventory VALUES(?,?,?,?,?)','item-'+i,id,'{"name":"Sample"}',i?'removed':'held',now+i)
  })
  const inspect={op:'inspect',target:id}
  assert.equal(panel.manage(actor,inspect,now).items[0].id,'item-0')
  assert.equal(panel.manage(actor,{...inspect,serial:'item-1'},now).items[0].id,'item-1')
  assert.equal(panel.manage(actor,{...inspect,target:adminId,serial:'item-1'},now).items.length,0)
  assert.throws(()=>panel.manage({id},inspect,now),/Access denied/)
})

test('shift rules survive refresh, alternate direction and reject duplicate and expired submissions',t=>{
  const store=connect(':memory:')
  t.after(()=>store.db.close())
  const game=economy(store,catalog)
  const id=randomUUID(),start=Date.now()
  store.run("INSERT INTO players(id,name,password,recovery,created,seen) VALUES(?, 'Shifts','disabled','disabled',?,?)",id,start,start)
  const play=(d,ms)=>store.atomic(()=>game.play(game.player(id),d,start+ms))
  for(let turn=0;turn<3;turn++) {
    const ms=turn*62000
    play({op:'start'},ms)
    const {codes,descending}=game.snapshot(game.player(id),start+ms).challenge
    assert.equal(descending,turn===1)
    const order=codes.sort((a,b)=>descending?b-a:a-b)
    const finish={op:'finish',codes:order}
    assert.throws(()=>play({...finish,codes:order.toReversed()},ms+1500),/Sort from/)
    assert.throws(()=>play({...finish,codes:order.map(String)},ms+1500),/Sort from/)
    play(finish,ms+1500)
    assert.throws(()=>play(finish,ms+1600),/Shift unavailable/)
  }
  play({op:'start'},186000)
  assert.throws(()=>play({op:'finish',codes:[]},306000),/Shift unavailable/)
  play({op:'start'},306000)
  assert.equal(game.player(id).balance,1500)
  assert.equal(game.player(id).xp,30)
})

test('independent HTTP clients and durable server',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'sim-release-'))
  let api
  const http=createServer((req,res)=>api.handler(req,res))
  await new Promise(resolve=>http.listen(0,'127.0.0.1',resolve))
  const origin='http://127.0.0.1:'+http.address().port
  const config={path:join(dir,'test.sqlite'),origin,adminKey:randomUUID()}
  api=createGame(config,catalog)
  t.after(()=>{http.close();api.store.db.close()})
  function client(name) {
    const password=randomUUID()
    let cookie='',me,recovery
    async function send(op,args={},expect=200,headers={}) {
      const res=await fetch(origin+'/api/game',{method:'POST',headers:{origin,'x-simulator':'1','content-type':'application/json',cookie,...headers},
        body:JSON.stringify({op,actor:me?.id,revision:me?.revision,...args})})
      const data=await res.json()
      assert.equal(res.status,expect,op+' '+data.error)
      if(res.headers.has('set-cookie')) {
        const c=res.headers.get('set-cookie')
        assert.match(c,/HttpOnly; SameSite=Strict/)
        cookie=c.split(';')[0]
      }
      if(data.me)me=data.me
      if(data.recovery)recovery=data.recovery
      return data
    }
    return {send,register:()=>send('register',{name,password}),get me(){return me},get recovery(){return recovery},name,password}
  }
  const a=client('Jonsman'),b=client('Collector'),c=client('Moderator'),second=client('mobile')
  const sync=async()=>Promise.all([a,b,c].map(x=>x.send('sync')))
  const settings={public:true,style:'classic',credits:false}
  const admin=async(action,target,value,extra={},status=200)=>{
    await sync()
    return c.send('admin',{action,target:target.me.id,targetRevision:(await c.send('inspect',{target:target.me.id})).revision,reason:'Support case 501',confirm:action,key:config.adminKey,value,...extra},status)
  }
  await t.test('server session, origin isolation, no browser save or screen name elevation',async()=>{
    for(const x of [a,b,c])await x.register()
    const {version}=await a.send('sync')
    const noChange=await a.send('sync',{version})
    assert(noChange.unchanged && !noChange.me)
    assert.equal((await b.send('sync',{version})).me.id,b.me.id)
    config.adminId=c.me.id
    await a.send('overview',{},403)
    await b.send('logout',{actor:a.me.id},401)
    assert.equal((await b.send('sync')).me.id,b.me.id)
    await b.send('sync',{},403,{origin:'https://example.invalid'})
    await second.send('daily',{actor:a.me.id},401)
    await a.send('ADD_MONEY',{amount:999999},400)
    await a.send('settings',{...settings,style:'solar'},400)
    await a.send('settings',{...settings,balance:9999,xp:50000,inventory:[{id:'forged'}]})
    assert.equal(a.me.balance,0)
    assert.equal(a.me.xp,0)
    await a.send('profile',{target:b.me.id},404)
    await b.send('settings',settings)
    await a.send('daily',{},409)
    await a.send('finish',{codes:[1]},409)
    await a.send('start')
    await b.send('start')
    await a.send('start',{},409)
    await a.send('finish',{codes:a.me.challenge.codes,now:1e15},409)
    await delay(1550)
    for(const x of [a,b]) {
      await x.send('finish',{codes:x.me.challenge.codes.sort((a,b)=>a-b),reward:9999})
      assert.equal(x.me.balance,500)
      await x.send('start',{},409)
      await x.send('daily')
      await x.send('daily',{now:Date.now()+1e10},409)
      for(const sticker of [true,false,true]) await x.send('open',{box:catalog.cases.find(box=>box.sticker===sticker).id})
      assert.equal(x.me.inventory.length,3)
    }
    const p=await a.send('profile',{target:b.me.id})
    assert.equal(p.balance,undefined)
    assert.equal(p.recovery,undefined)
    assert.equal(p.inventory,undefined)
    assert.equal(p.requests,undefined)
    assert.equal((await a.send('leaders')).length,2)
    assert.equal((await b.send('search',{query:'jon'}))[0].id,a.me.id)
  })
  await t.test('edited solo progress cannot affect public XP, achievements, wealth or rankings',async()=>{
    const leaders=await b.send('leaders')
    const {revision}=await a.send('solo-info')
    const envelope={version:43,savedAt:Date.now(),state:{money:999999,xp:999999,level:9999,statistics:{casesOpened:50000},inventory:[{instanceId:'test'}]}}
    const props={envelope,slotRevision:revision},hdr={'x-private-solo':'1'}
    const updated=await a.send('solo-save',props,200,hdr)
    await a.send('solo-save',props,409,hdr)
    await a.send('solo-resume',{slotRevision:updated.revision,previous:true},404)
    for(const version of [999999,42.5])await a.send('solo-save',{slotRevision:updated.revision,envelope:{...envelope,version}},400,hdr)
    await b.send('solo-resume',{actor:a.me.id,slotRevision:updated.revision},401)
    await b.send('solo-resume',{slotRevision:0},404)
    assert.deepEqual((await a.send('solo-resume',{slotRevision:updated.revision})).envelope,envelope)
    const next=await a.send('solo-save',{slotRevision:updated.revision,envelope:{...envelope,savedAt:envelope.savedAt+1}},200,hdr)
    assert.equal(next.hasPrevious,1)
    assert.deepEqual((await a.send('solo-resume',{slotRevision:next.revision,previous:true})).envelope,envelope)
    await b.send('solo-resume',{actor:a.me.id,slotRevision:next.revision,previous:true},401)
    const online=a.me
    await a.send('sync')
    assert.deepEqual(a.me,online)
    assert.deepEqual(await b.send('leaders'),leaders)
  })
  await t.test('removed player transfer operations cannot change either account',async()=>{
    await sync()
    const before=[a.me,b.me]
    for(const op of ['offer','accept','cancel','decline','counter','gift','transfer','block','unblock','grant']) {
      await a.send(op,{target:b.me.id,amount:500,item:a.me.inventory[0].id},400)
    }
    await a.send('sell',{item:b.me.inventory[0].id},409)
    await a.send('admin',{action:'grant',target:b.me.id},403)
    await sync()
    assert.deepEqual([a.me,b.me],before)
    assert(!('offers' in a.me) && !('blocks' in a.me) && !('restricted' in a.me))
  })
  await t.test('two devices can only sell an owned item once and admin restoration unwinds the proceeds',async()=>{
    await admin('balance',a,1,{key:'invalid'},403)
    await admin('balance',a,1,{confirm:''},403)
    await admin('balance',a,1,{targetRevision:-1},409)
    const item=a.me.inventory[0],balance=a.me.balance,sold=a.me.sold
    await second.send('login',{name:a.name,password:a.password})
    const race=async x=>{
      try {await x.send('sell',{item:item.id});return true}
      catch(e) {assert.equal(e.actual,409);return false}
    }
    assert.equal((await Promise.all([race(a),race(second)])).filter(Boolean).length,1)
    await sync()
    assert.equal(a.me.balance,balance+Math.round(item.value*.85))
    assert.equal(a.me.sold,sold+1)
    await admin('restore',a,item.id)
    await admin('restore',a,item.id,{},400)
    assert.equal(a.me.balance,balance)
    assert.equal(a.me.sold,sold)
    assert.equal((await b.send('profile',{target:a.me.id})).sold,sold)
    await admin('remove',a,item.id)
    await admin('restore',a,item.id)
    await admin('grant',a,item.key)
    await sync()
    assert.equal(a.me.inventory.length,4)
  })
  await t.test('opt-in names only, expiry, maintenance, suspension, recovery, audit',async()=>{
    const preVip=a.me.balance
    api.store.db.close()
    api=createGame(config,catalog)
    await admin('vip',a,Date.now()+100000)
    assert.deepEqual(await a.send('credits'),[])
    await sync()
    await a.send('settings',{...settings,credits:true,style:'aurora'})
    assert.deepEqual(await a.send('credits'),[a.name])
    assert.equal(a.me.balance,preVip)
    await a.send('settings',settings)
    assert.deepEqual(await a.send('credits'),[])
    await admin('vip',a,1)
    const schedule={start:Date.now()-1,end:Date.now()+3600000}
    await admin('event',a,'Opening hour',schedule)
    const {revision}=await a.send('solo-info')
    const {envelope}=await a.send('solo-resume',{slotRevision:revision})
    envelope.state.statistics.casesOpened+=1000
    await a.send('solo-save',{slotRevision:revision,envelope},200,{'x-private-solo':'1'})
    const event=(await a.send('sync')).events[0]
    assert.equal(event.name,'Opening hour')
    assert.deepEqual(event.leaders,[],'the imported opening count never reaches the event')
    await admin('cancel-event',a,event.id)
    assert.equal((await a.send('sync')).events.length,0)
    await admin('announcement',a,'Brief maintenance')
    assert.equal((await a.send('sync')).announcement,'Brief maintenance')
    await admin('maintenance',a,1)
    await a.send('start',{},503)
    await admin('maintenance',a,0)
    await admin('ban',a,Date.now()+60000)
    await a.send('start',{},401)
    assert.deepEqual((await b.send('leaders')).map(r=>r.id),[b.me.id])
    await b.send('profile',{target:a.me.id},404)
    await admin('unban',a,0)
    const old=a.recovery
    await a.send('recover',{name:a.name,password:randomUUID(),code:old})
    await second.send('recover',{name:a.name,password:randomUUID(),code:old},401)
    assert.equal((await second.send('sync')).me,undefined)
    const report=await c.send('overview')
    assert(report.audit.length>5 && report.signals.length>5)
    assert(!JSON.stringify(report).includes(config.adminKey))
  })
  await t.test('authenticated password change rotates credentials and invalidates the other device',async()=>{
    await second.send('login',{name:b.name,password:b.password})
    const update={name:b.name,password:randomUUID(),current:b.password}
    await b.send('secure',{...update,current:randomUUID()},401)
    const first=b.recovery
    await b.send('secure',update)
    assert.notEqual(b.recovery,first)
    assert.equal((await second.send('sync')).me,undefined)
    await second.send('login',{name:b.name,password:b.password},401)
    await second.send('login',{name:b.name,password:update.password})
  })
  await t.test('WAL backup, restore to a fresh path, account data survives with invalidated sessions',async()=>{
    execFileSync(process.execPath,['server/storage.mjs','scheduled'],{env:{...process.env,GAME_DB:config.path}})
    assert.equal(readdirSync(join(dir,'snapshots')).length,1)
    const copy=join(dir,'copy.sqlite'),restored=join(dir,'restored.sqlite')
    for(const args of [['backup',config.path,copy],['restore',copy,restored]]) execFileSync(process.execPath,['server/storage.mjs',...args])
    const check=connect(restored)
    assert.equal(check.get('SELECT count(*) n FROM players').n,3)
    assert.equal(check.get('SELECT count(*) n FROM sessions').n,0)
    assert.equal(check.get('SELECT count(*) n FROM solo').n,1)
    assert.equal(check.get('SELECT maintenance FROM controls').maintenance,1)
    assert.equal(check.get("SELECT count(*) n FROM inventory WHERE state='held'").n,7)
    check.db.close()
  })
})

test('retiring the old account schema preserves owners, balances, notices and solo saves',()=>{
  const path=join(mkdtempSync(join(tmpdir(),'retirement-')),'prior.sqlite')
  const s=connect(path)
  s.db.exec(`
    ALTER TABLE players ADD COLUMN restricted INTEGER DEFAULT 0;
    ALTER TABLE players ADD COLUMN requests INTEGER DEFAULT 1;
    ALTER TABLE inventory ADD COLUMN generation INTEGER DEFAULT 0;
    CREATE TABLE blocks(player TEXT, blocked TEXT);
    CREATE TABLE offers(id TEXT PRIMARY KEY, parent TEXT REFERENCES offers);
    INSERT INTO offers VALUES('one',null),('two','one');
    INSERT INTO players(id,name,password,recovery,created,seen,balance,xp) VALUES('a','Sample','disabled','disabled',1,1,700,400);
    INSERT INTO activity(player,kind,delta,balance,detail,created) VALUES('a','work',700,700,'',1);
    INSERT INTO inventory(id,owner,item,state,created) VALUES('serial','a','{}','held',1);
    INSERT INTO solo VALUES('a',1,1,'{}',null);
    INSERT INTO notices(player,text,created) VALUES('a','Test · New offer',1),('a','Warning · test',1);
    PRAGMA user_version=2;
  `)
  s.db.close()
  const migrated=connect(path)
  try {
    assert.equal(migrated.get('PRAGMA user_version').user_version,3)
    assert(!migrated.get("SELECT 1 FROM sqlite_master WHERE name IN ('blocks','offers')"))
    const player=migrated.get('SELECT * FROM players')
    assert.equal(player.balance,700)
    assert.equal(player.xp,400)
    assert(!('restricted' in player) && !('requests' in player))
    assert.equal(migrated.get('SELECT owner FROM inventory').owner,'a')
    assert.equal(migrated.get('SELECT player FROM solo').player,'a')
    assert.deepEqual(migrated.all('SELECT text FROM notices').map(n=>n.text),['Warning · test'])
  } finally {migrated.db.close()}
})
