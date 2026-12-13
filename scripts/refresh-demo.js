import { connect, disconnect } from '../server/db.js'
import { refreshDemo } from './demo-data.js'
if (!['development',undefined].includes(process.env.NODE_ENV)) throw Error('Local development only')
try {
  await connect()
  console.log('Synthetic demonstration refresh',await refreshDemo())
} finally { await disconnect() }
