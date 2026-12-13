// Report stage, duration and safe error codes only. Mongo errors can contain data.
export async function stage(name, run, timeoutMs = 15000) {
  const started = Date.now()
  console.info('[startup]', name, 'starting')
  let timer
  try {
    const result = await Promise.race([
      Promise.resolve().then(run),
      new Promise((_,reject) => {
        timer = setTimeout(() => reject(Object.assign(Error('Startup deadline exceeded'),
          { code:'ETIMEDOUT' })), timeoutMs)
      })
    ])
    console.info('[startup]', name, 'ready', Date.now()-started, 'ms')
    return result
  } catch (error) {
    const code = error.code ?? error.name
    const hint = { EADDRINUSE:'Port already in use', ETIMEDOUT:'Deadline exceeded',
      85:'Index options conflict', 86:'Index keys conflict', 11000:'Unique index conflict',
      MongooseServerSelectionError:'Check local MongoDB availability' }
    console.error('[startup]', name, 'failed', code, hint[code] || 'Check configuration and dependencies')
    throw error
  } finally {
    clearTimeout(timer)
  }
}
