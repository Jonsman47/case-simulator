import { existsSync } from 'node:fs'
import { stickerBadgeSvg } from '../src/stickers/fallbackArt.ts'
import type { Plugin, PreviewServer, ViteDevServer } from 'vite'
import catalog from '../src/stickers/catalog.generated.json' with { type: 'json' }

// Keep development texture reads on the same origin.
// Only serve the supplied catalog IDs. No request-derived path, host, headers,
// credentials or query values are forwarded upstream.
export function stickerArtwork(): Plugin {
  return {
    name: 'sticker-artwork',
    // Only use PNGs actually supplied with this build. No client-side CDN probe,
    // extra requests, or large data URLs in saves. Development has an allowlisted proxy.
    config(_config, { command }) {
      if (command !== 'build') return
      const supplied = catalog.capsules.flatMap(c => [c, ...c.stickers])
        .map(item => item.id)
        .filter(id => existsSync(new URL('../public/sticker-art/' + id + '.png', import.meta.url)))
      return { define: { __LOCAL_STICKER_ART__: JSON.stringify(supplied) } }
    },
    configureServer: registerArtwork,
    configurePreviewServer: registerArtwork,
  }
}

function registerArtwork(server: ViteDevServer | PreviewServer) {
  const images = new Map(
    catalog.capsules.flatMap(capsule => [capsule, ...capsule.stickers])
      .map(item => [`/${item.id}.png`, catalog.imagePrefix + item.image]),
  )
  server.middlewares.use(`${server.config.base}sticker-art`, async (request, response) => {
    const url = images.get(request.url?.split('?')[0] ?? '')
    if (!url || (request.method !== 'GET' && request.method !== 'HEAD')) {
      response.writeHead(404).end()
      return
    }
    // An unavailable CDN must not break collections or the local inspection canvas.
    const unavailable = () => {
      const badge = stickerBadgeSvg(request.url?.split('?')[0].slice(1,-4) ?? '')
      response.writeHead(200, {
        'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store',
        'Content-Security-Policy': "default-src 'none'", 'X-Content-Type-Options': 'nosniff',
      }).end(request.method === 'HEAD' ? undefined : badge)
    }
    try {
      const upstream = await fetch(url, {
        method: request.method,
        signal: AbortSignal.timeout(15000),
        redirect: 'error',
      })
      if (!upstream.ok || upstream.headers.get('content-type') !== 'image/png') {
        await upstream.body?.cancel()
        unavailable()
        return
      }
      const bytes = new Uint8Array(await upstream.arrayBuffer())
      response.writeHead(200, {
        'Content-Type': 'image/png',
        'Content-Length': request.method === 'HEAD' ? upstream.headers.get('content-length') ?? 0 : bytes.length,
        'Cache-Control': 'public, max-age=604800',
        'X-Content-Type-Options': 'nosniff',
      }).end(bytes)
    } catch {
      unavailable()
    }
  })
}
