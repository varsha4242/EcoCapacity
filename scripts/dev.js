import { build, createServer } from 'vite'
import { mkdtemp, rmdir } from 'node:fs/promises'
import { once } from 'node:events'
import helmet from 'helmet'
import '../server/index.js'
import { app } from '../server/app.js'
import express from '../server/http-framework.js'
const frontend = 'http://127.0.0.1:5173'
async function existingFrontend() {
  try {
    const get = path => fetch(frontend + path, { signal: AbortSignal.timeout(5000), redirect: 'error' })
    const home = await get('/')
    if (!home.ok) return false
    const html = await home.text()
    if (!html.includes('EcoCapacity') || !html.includes('/client/main.jsx')) return false
    const health = await get('/api/health')
    return health.ok && (await health.json()).ready === true
  } catch {
    return false
  }
}

// Vite may report cache errors asynchronously after it starts listening.
// Probe with a new empty directory, never modify an existing cache.
async function cacheWritable() {
  try {
    const probe = await mkdtemp('node_modules/.eco-vite-check-')
    await rmdir(probe)
    return true
  } catch (error) {
    if (['EPERM','EACCES','EROFS'].includes(error.code)) return false
    throw error
  }
}

async function serveFromMemory() {
  const result = await build({configLoader:'native', build:{write:false}})
  const files = new Map(result.output.map(file=>['/'+file.fileName,file]))
  const web = express()
  web.use(helmet())
  web.use((req,res,next)=>{
    const file = files.get(req.path==='/'?'/index.html':req.path)
    if (!file || !['GET','HEAD'].includes(req.method)) return next()
    const mime = file.fileName.split('.').pop()
    res.type(mime).send(Buffer.from(file.type==='chunk'?file.code:file.source))
  })
  // The same middleware and API handlers serve both local ports.
  web.use(app)
  const listener = web.listen(5173,'127.0.0.1')
  await once(listener,'listening')
  console.info('Read-only development frontend at', frontend, '(restart after edits)')
}

if (await existingFrontend()) {
  console.info('Using existing EcoCapacity frontend at', frontend)
} else {
  if (!await cacheWritable()) {
    await serveFromMemory()
  } else {
    const vite = await createServer({ configLoader: 'native' })
    await vite.listen()
    vite.printUrls()
  }
}
