import { open } from 'node:fs/promises'
import { join } from 'node:path'
import { loadEnv, type Plugin } from 'vite'
import { openMusicLibrary } from '../src/utils/musicVpk.ts'

// Optional personal playback on an explicitly configured local development
// server. Never include a path, a recording or a cover in the build.
export function localMusic(): Plugin {
  return {
    name: 'local-cs2-music',
    apply: 'serve',
    configureServer(server) {
      const root=loadEnv(server.config.mode,server.config.root,'CS2_GAME_DIR').CS2_GAME_DIR
      if (!root || server.config.mode==='test') return
      let library: ReturnType<typeof openMusicLibrary> | undefined
      server.middlewares.use('/__local_music', async (req,res)=>{
        res.setHeader('Cache-Control','private, no-store')
        res.setHeader('Cross-Origin-Resource-Policy','same-origin')
        const host=req.headers.host
        const local=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress??'')
        if(!local || !host || !/^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(host)
          || req.method!=='POST' || req.headers.origin!=='http://'+host
          || req.headers['sec-fetch-site']!=='same-origin') {
          res.writeHead(403).end()
          return
        }
        try {
          library??=openMusicLibrary(async (file,offset,length)=>{
            if (!/^pak01_(dir|\d+)\.vpk$/.test(file)) throw Error()
            const handle=await open(join(root,file),'r')
            try {
              const data=new Uint8Array(length)
              const {bytesRead}=await handle.read(data,0,length,offset)
              if (bytesRead!==length) throw Error()
              return data.buffer
            } finally { await handle.close() }
          })
          const {kits,read}=await library
          if(req.url==='/catalogue') {
            res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(kits))
            return
          }
          const match=req.url?.match(/^\/(clip|alternate|cover)\/(\w+)$/)
          if(!match || !kits.some(k=>k.id===match[2])) {
            res.writeHead(404).end()
            return
          }
          const kind=match[1]==='cover'?'cover':match[1]==='alternate'?'alternate':'clip'
          const data=await read(match[2],kind)
          res.writeHead(200,{'Content-Type':kind==='cover'?'image/png':'audio/mpeg'}).end(new Uint8Array(data))
        } catch {
          library=undefined
          res.writeHead(404).end()
        }
      })
    },
  }
}
