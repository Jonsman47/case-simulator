import { build } from 'vite'
await build({configFile:false, publicDir:false, build:{
  ssr:'src/online/catalog.ts', outDir:'dist-ssr', rollupOptions:{output:{entryFileNames:'catalog.mjs'}}
}})
