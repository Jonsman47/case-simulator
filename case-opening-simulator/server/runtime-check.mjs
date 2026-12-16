// Node test runner only. Exercise the real executable with generated identities and a throwaway database.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fork, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('private HTTPS proxy configuration, production health, cookie flags and route isolation', {timeout:30000}, async t=>{
  const path=join(mkdtempSync(join(tmpdir(),'sim-runtime-')),'db.sqlite')
  for(const step of ['init','migrate','verify'])execFileSync(process.execPath,['server/storage.mjs',step,path])
  const origin='https://game.invalid'
  const api=fork('server/start.mjs',[],{
    windowsHide:true,
    env:{...process.env,GAME_ADMIN_KEY:'',GAME_ADMIN_ID:'',GAME_DB:path,GAME_PORT:'0',GAME_ORIGIN:origin}
  })
  t.after(()=>{if(api.exitCode===null)api.kill()})
  const [ready]=await once(api,'message',{signal:AbortSignal.timeout(15000)})
  assert.equal(ready.address,'127.0.0.1')
  const call=(endpoint,data,extra={})=>new Promise((resolve,reject)=>{
    const req=request({
      hostname:ready.address,port:ready.port,path:endpoint,method:data?'POST':'GET',
      headers:{host:'game.invalid',origin,'x-real-ip':'127.0.0.1','x-simulator':'1','content-type':'application/json',...extra}
    },res=>{
      let body=''
      res.on('data',d=>body+=d)
      res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body}))
    })
    req.on('error',reject)
    req.end(data?JSON.stringify(data):undefined)
  })
  const health=await call('/health')
  assert.equal(health.status,200)
  assert.equal(health.body,'ok')
  const created=await call('/api/game',{op:'register',name:'Temporary',password:randomUUID()})
  assert.equal(created.status,200)
  assert.match(created.headers['set-cookie'][0],/^__Host-simulator=.*HttpOnly.*SameSite=Strict.*Secure$/)
  assert.equal(created.headers['cache-control'],'private, no-store')
  assert.equal((await call('/api/game',{op:'sync'},{origin:'https://different.invalid'})).status,403)
  assert.equal((await call('/api/game',{op:'sync'},{'x-real-ip':'invalid'})).status,400)
  assert.equal((await call('/server/001.sql')).status,404)
  assert.equal((await call('/api/checkout',{op:'checkout'})).status,404)
})
