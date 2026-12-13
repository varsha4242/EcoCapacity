import { randomBytes, scrypt } from 'node:crypto'
import { promisify } from 'node:util'
import { connect, disconnect } from '../server/db.js'
import { Region, Destination, VisitSlot, EnvironmentalObservation, SystemConfiguration, User } from '../server/models/index.js'

import { sites, insert } from './demo-data.js'
async function seed() {
  if (process.env.NODE_ENV === 'test') throw Error('Development only')
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env
  if (ADMIN_EMAIL || ADMIN_PASSWORD) {
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 16) throw Error('Set admin email and a password of at least 16 characters')
    const salt = randomBytes(16).toString('hex')
    const hash = await promisify(scrypt)(ADMIN_PASSWORD, salt, 64)
    const user = await insert(User, { email: ADMIN_EMAIL.trim().toLowerCase() },
      { role: 'admin', passwordHash: salt + ':' + hash.toString('hex') })
    if (user.role !== 'admin') throw Error('Admin email already in use')
  }
  await insert(SystemConfiguration, { version: 1 }, { litresPerVisitor: 5, kgPerVisitor: 0.3,
    decayHours: 24, minimumConfidence: 50, syntheticQuality: 60 })
  const north = await insert(Region, { slug: 'north-goa' }, { name: 'North Goa' })
  const south = await insert(Region, { slug: 'south-goa' }, { name: 'South Goa' })
  const tomorrow = new Date(Date.now() + 86400000 + 19800000).toISOString().slice(0, 10)
  const start = new Date(tomorrow + 'T09:00:00+05:30')
  for (const [i, [name, category, latitude, longitude]] of sites.entries()) {
    const slug = name.toLowerCase().replaceAll(' ', '-')
    const site = await insert(Destination, { slug }, { name, category, latitude, longitude,
      regionId: i < 8 ? north._id : south._id, capacity: 200, waterLitres: 1000,
      wasteKg: 60, trafficLimit: 100, parkingSpaces: 50 })
    if (site.status !== 'open') continue
    await insert(VisitSlot, { destinationId: site._id, start },
      { end: new Date(start.getTime() + 7200000), capacity: site.capacity })
    const visitors = 20 + (i * 37) % 210
    await insert(EnvironmentalObservation, { seedId: 'demo-' + slug },
      { destinationId: site._id, observedAt: new Date(), source: 'synthetic',
        visitors, traffic: Math.floor(visitors / 2), parked: Math.floor(visitors / 4) })
  }
  console.log('Seeded Goa demonstration data with synthetic observations')
}
try {
  await connect()
  await seed()
} finally { await disconnect() }
