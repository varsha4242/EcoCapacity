import { stage } from './startup.js'
import { once } from 'node:events'

let disconnect
let server
try {
  const db = await stage('database modules', () => import('./db.js'), 30000)
  disconnect = db.disconnect
  const { app } = await stage('Express and routes', () => import('./app.js'), 30000)
  await db.connect()
  await stage('HTTP 127.0.0.1:3000', async () => {
    server = app.listen(3000, '127.0.0.1')
    await once(server, 'listening')
  }, 5000)
  console.info('EcoCapacity API listening on http://127.0.0.1:3000')
} catch {
  server?.close()
  const deadline = setTimeout(() => process.exit(1), 3000)
  deadline.unref()
  try { await disconnect?.() } catch { console.error('[startup] Database disconnect failed') }
  process.exitCode = 1
  // Do not allow the Vite launcher to continue after an API startup failure.
  throw Error('EcoCapacity API startup failed. See the preceding stage diagnostic.')
}
export { server }
