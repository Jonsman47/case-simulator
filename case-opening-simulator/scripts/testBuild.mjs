import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { previewGame } from './previewGame.mjs'

const port = 4290
const site = await previewGame(port)
try {
  const cli = fileURLToPath(import.meta.resolve('@playwright/test/cli'))
  const task = spawn(process.execPath, [cli, 'test', '--trace', 'off', ...process.argv.slice(2)], {
    env: {
      ...process.env,
      PLAYWRIGHT_PORT: String(port),
      PLAYWRIGHT_BASE_URL: site.origin,
      PLAYWRIGHT_EXTERNAL_SERVER: '1',
    },
    stdio: 'inherit',
    windowsHide: true,
  })
  const [code] = await once(task, 'exit')
  process.exitCode = code ?? 1
} finally {
  await site.close()
}
