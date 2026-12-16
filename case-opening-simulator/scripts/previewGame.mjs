// Exercise the exact dist/ client together with the compiled account catalog.
// Never read the persistent database, production origin or operator credentials.
import { preview } from 'vite'
import { createGame } from '../server/api.mjs'
import * as catalog from '../dist-ssr/catalog.mjs'

export async function previewGame(port) {
  if (port === 5173) throw Error('Use an isolated browser test port')
  const origin = 'http://127.0.0.1:' + port
  const config = { origin, path: ':memory:' }
  const api = createGame(config, catalog)
  let server
  try {
    server = await preview({
      configFile: false,
      plugins: [{
        name: 'test-account-service',
        configurePreviewServer(site) {
          site.middlewares.use('/api/game', api.handler)
        },
      }],
      preview: { host: '127.0.0.1', port, strictPort: true },
    })
  } catch (error) {
    api.store.db.close()
    throw error
  }
  return {
    origin, config,
    async close() {
      try { await server.close() } finally { api.store.db.close() }
    },
  }
}
