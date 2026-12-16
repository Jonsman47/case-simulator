import type { Plugin } from 'vite'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'

// Local-only process. The Vite frontend never receives production credentials.
export function localOnline():Plugin {
  return {
    name:'local-online', apply:'serve',
    configureServer(server) {
      type Game={handler:(req:IncomingMessage,res:ServerResponse)=>Promise<void>,store:{db:{close:()=>void}}}
      let instance:Promise<Game>|undefined
      async function start(port:number) {
        const {createGame}=await server.ssrLoadModule('/server/api.mjs')
        const catalog=await server.ssrLoadModule('/src/online/catalog.ts')
        // Isolated browser tests must not inherit the owner's database or operator credentials.
        const origin='http://127.0.0.1:'+port
        if(port!==5173) return createGame({origin,path:':memory:'},catalog)
        const dir=resolve('../.case-data')
        mkdirSync(dir,{recursive:true})
        return createGame({
          origin,
          path:resolve(dir,'local.sqlite'),
          adminId:process.env.LOCAL_ADMIN_ID,
          adminKey:process.env.LOCAL_ADMIN_KEY,
        },catalog)
      }
      server.httpServer?.once('close',()=>void instance?.then(game=>game.store.db.close()).catch(()=>{}))
      server.middlewares.use('/api/game',async(req,res)=>{
        try {
          const port=req.socket.localPort
          if(!port || req.headers.host!=='127.0.0.1:'+port) {res.writeHead(403);res.end();return}
          instance??=start(port)
          await (await instance).handler(req,res)
        } catch(e) {
          server.config.logger.error(String(e))
          instance=undefined
          res.writeHead(503);res.end()
        }
      })
    },
  }
}
