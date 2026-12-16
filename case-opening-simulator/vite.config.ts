import { localOnline } from './scripts/localOnline.ts'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { pwaOptions } from './pwa.config.ts'
import { localMusic } from './scripts/localMusic.ts'
import { stickerArtwork } from './scripts/stickerArtwork.ts'

// https://vite.dev/config/
// Test servers can optimize different dependencies while the local game stays open.
const testPort = process.env.PLAYWRIGHT_PORT
export default defineConfig({
  cacheDir: testPort && /^\d{1,5}$/.test(testPort) ? `node_modules/.vite-playwright-${testPort}` : undefined,
  base: process.env.VITE_BASE_PATH || '/',
  // The inspect serializer imports the browser-compatible buffer package.
  resolve: { alias: { buffer: 'buffer/' } },
  // Prebundle lazy viewers to avoid reloading a live session on first inspection.
  optimizeDeps: { include: ['three', 'three/addons/controls/TrackballControls.js', '@csfloat/cs2-inspect-serializer'] },
  build: {
    manifest: true,
    rollupOptions: {
      output: {
        assetFileNames: 'assets/[name]-[hash][extname]',
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        manualChunks(id) {
          if (id.includes('/src/data/generated/skins.generated')) return 'catalog-skins'
          if (id.includes('/src/data/generated/skinPrices.generated')) return 'catalog-prices'
          if (id.includes('/src/stickers/catalog.generated')) return 'catalog-stickers'
          if (id.includes('/src/data/generated/patternPercentages.generated')) return 'pattern-lookups'
          if (!id.includes('/node_modules/')) return undefined
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) return 'vendor-react'
          if (id.includes('/node_modules/lucide-react/')) return 'vendor-icons'
          if (id.includes('/node_modules/react-window/')) return 'vendor-virtual'
          if (id.includes('/node_modules/workbox-')) return 'vendor-pwa'
          return undefined
        },
      },
    },
  },
  server: {fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/.case-data/**','**/*.sqlite*','**/server/**']}},
  plugins: [
    localOnline(),
    react({jsxImportSource:'/src/i18n'}),
    stickerArtwork(),
    localMusic(),
    VitePWA(pwaOptions),
  ],
  test: {
    exclude: ['e2e/**', 'node_modules/**'],
  },
})
