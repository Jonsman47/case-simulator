import type { Plugin, PreviewServer, ViteDevServer } from 'vite'
import catalog from '../src/stickers/catalog.generated.json' with { type: 'json' }

// Steam allows normal image display but does not send WebGL CORS headers.
// Only serve the supplied catalog IDs. No request-derived path, host, headers,
// credentials or query values are forwarded upstream.
export function stickerArtwork(): Plugin {
  return {
    name: 'sticker-artwork',
    apply: 'serve',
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
    try {
      const upstream = await fetch(url, {
        method: request.method,
        signal: AbortSignal.timeout(15000),
        redirect: 'error',
      })
      if (!upstream.ok || upstream.headers.get('content-type') !== 'image/png') {
        await upstream.body?.cancel()
        response.writeHead(502).end()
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
      response.writeHead(502).end()
    }
  })
}
