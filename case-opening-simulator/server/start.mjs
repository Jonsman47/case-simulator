import {createServer} from 'node:http'
import {isAbsolute} from 'node:path'
import {statSync} from 'node:fs'
import {createGame} from './api.mjs'
import * as catalog from '../dist-ssr/catalog.mjs'

const {GAME_ORIGIN:origin,GAME_DB:path,GAME_ADMIN_ID:adminId,GAME_ADMIN_KEY:adminKey}=process.env
if(!origin?.startsWith('https://') || new URL(origin).origin!==origin || !isAbsolute(path??'') || !statSync(path,{throwIfNoEntry:false})?.size) throw Error('Set an HTTPS origin and initialize an absolute GAME_DB first')
if(Boolean(adminId)!==Boolean(adminKey) || (adminKey && adminKey.length<32)) throw Error('Invalid admin configuration')
if(adminId && !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(adminId))throw Error('Use an account UUID')
const game=createGame({origin,path,adminId,adminKey,proxy:true},catalog)
if(adminId && !game.store.get('SELECT 1 FROM players WHERE id=?',adminId)) throw Error('Administrator missing from this database')
const server=createServer({requestTimeout:10000,headersTimeout:8000},(req,res)=>{
  if(req.url==='/api/game') return game.handler(req,res)
  if(req.url==='/health' && req.method==='GET') {
    try {
      const {maintenance}=game.store.get('SELECT maintenance FROM controls')
      res.writeHead(maintenance?503:200,{'Cache-Control':'no-store'})
      return res.end(maintenance?'maintenance':'ok')
    } catch {res.writeHead(503);return res.end('unavailable')}
  }
  res.writeHead(404);res.end()
})
server.listen(Number(process.env.GAME_PORT||5180),'127.0.0.1',()=>process.send?.(server.address()))
for(const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>server.close(()=>game.store.db.close()))
