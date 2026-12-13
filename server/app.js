import express from './http-framework.js'
import helmet from 'helmet'
import mongoose from 'mongoose'
import { fileURLToPath } from 'node:url'
export const app = express()
app.use(helmet(), express.json({ limit: '32kb' }))
app.get('/api/health', (req, res) => {
  const ready = mongoose.connection.readyState === 1
  res.status(ready ? 200 : 503).json({ ready })
})
import { api, errors } from './auth.js'
import destinations from './destinations.js'
api.use(destinations)
import reservations from './reservations.js'
api.use(reservations)
import reports from './reports.js'
api.use(reports)
app.use('/api', api)
app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown endpoint' }))
app.use(errors)
if (process.env.NODE_ENV === 'production') {
  const root = fileURLToPath(new URL('../dist/', import.meta.url))
  app.use(express.static(root))
  app.get('/{*path}', (req, res) => res.sendFile('index.html', { root }))
}
