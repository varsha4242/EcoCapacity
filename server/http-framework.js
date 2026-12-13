import { createRequire, registerHooks } from 'node:module'
import { pathToFileURL } from 'node:url'

const require = createRequire(import.meta.url)
function loadExpress() {
  if (process.platform !== 'win32') return require('express')
  const fromExpress = createRequire(require.resolve('express'))
  if (fromExpress('router/package.json').version !== '2.3.0') return require('express')

  // On the affected Windows checkout, even stat of router/lib/symbols.js stalls.
  // Resolve only the two known imports to the same verified module. Keep all
  // other Node resolution intact and unregister before handling any requests.
  const entry = pathToFileURL(fromExpress.resolve('router')).href
  const layer = new URL('./lib/layer.js', entry).href
  const alternate = new URL('./router-symbols.cjs', import.meta.url).href
  const hook = registerHooks({
    resolve(name, context, next) {
      if ((context.parentURL === layer && name === './symbols') ||
          (context.parentURL === entry && name === './lib/symbols')) {
        return { url: alternate, format: 'commonjs', shortCircuit: true }
      }
      return next(name, context)
    }
  })
  try {
    return require('express')
  } finally {
    hook.deregister()
  }
}

const express = loadExpress()
export const Router = express.Router
export default express
