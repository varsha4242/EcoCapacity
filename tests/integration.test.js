// Each run owns a UUID-prefixed namespace. Retain its records for inspection.
import { beforeAll, afterAll, it, expect } from 'vitest'
import { connect, disconnect } from '../server/db.js'
import { prefix } from '../server/models/fields.js'
import { app } from '../server/app.js'
let server
export let baseURL
async function startTestServer() {
  if (!prefix || process.env.MONGODB_URI !== 'mongodb://127.0.0.1:27017/ecocapacity_test') throw Error('Unsafe test configuration')
  await connect()
  server = app.listen(0, '127.0.0.1')
  await new Promise((resolve, reject) => server.once('listening', resolve).once('error', reject))
  baseURL = 'http://127.0.0.1:' + server.address().port
}
async function stopTestServer() {
  if (server) await new Promise(resolve => server.close(resolve))
  server = undefined
  await disconnect()
}
beforeAll(startTestServer, 40000)
afterAll(stopTestServer, 20000)
import jwt from 'jsonwebtoken'
import { User } from '../server/models/index.js'
const origin = 'http://127.0.0.1:5173'
async function request(path, session, body, method = body ? 'POST' : 'GET', extra = {}) {
  const response = await fetch(baseURL + '/api' + path, {
    method, headers: { origin, 'content-type': 'application/json', ...session, ...extra },
    body: JSON.stringify(body)
  })
  const data = await response.json()
  return { status: response.status, data, session: {
    cookie: response.headers.get('set-cookie')?.split(';')[0], 'x-csrf-token': data.csrf
  } }
}
const credentials = email => ({ email: email + '@example.org', password: 'Test-fixture-12345' })
async function account(name, role = 'tourist') {
  const body = credentials(name)
  const result = await request('/auth/signup', null, { ...body, role: role === 'admin' ? 'tourist' : role })
  expect(result.status).toBe(201)
  if (role === 'admin') await User.updateOne({ email: body.email }, { role })
  return result.session
}
it('restricts signup, verifies sessions and revokes on logout', async () => {
  const body = credentials('auth')
  expect((await request('/auth/signup', null, { ...body, role: 'admin' })).status).toBe(400)
  await account('auth')
  expect((await request('/auth/login', null, { ...body, password: 'wrong-password' })).status).toBe(401)
  const { session } = await request('/auth/login', null, body)
  const me = await request('/auth/me', session)
  expect(me.data.role).toBe('tourist')
  expect(me.data.passwordHash).toBeUndefined()
  const expired = jwt.sign({ sub: me.data.id, version: 0 }, process.env.JWT_SECRET, { expiresIn: -1 })
  for (const token of [expired, 'invalid']) {
    expect((await request('/auth/me', { cookie: 'session=' + token })).status).toBe(401)
  }
  expect((await request('/auth/logout', { cookie: session.cookie }, {})).status).toBe(403)
  expect((await request('/auth/logout', session, {}, 'POST', { origin: 'https://example.org' })).status).toBe(403)
  expect((await request('/auth/logout', session, {})).status).toBe(200)
  expect((await request('/auth/me', session)).status).toBe(401)
})
import { Region, Destination, SystemConfiguration, PressureSnapshot } from '../server/models/index.js'
async function siteFixture(name) {
  const admin = await account(name, 'admin')
  const region = await Region.create({ slug: name, name })
  await SystemConfiguration.updateOne({ version: 1 }, { $setOnInsert: { litresPerVisitor: 5, kgPerVisitor: 1,
    decayHours: 12, minimumConfidence: 50, syntheticQuality: 60 } }, { upsert: true })
  const body = { slug: name, name, regionId: region.id, category: 'Beach', latitude: 15, longitude: 74,
    capacity: 100, waterLitres: 500, wasteKg: 100, trafficLimit: 100, parkingSpaces: 100 }
  const created = await request('/destinations', admin, body)
  expect(created.status).toBe(201)
  const path = '/destinations/' + created.data._id
  const slot = { start: new Date(Date.now()+3600000).toISOString(), end: new Date(Date.now()+7200000).toISOString(), capacity: 4 }
  const result = await request(path + '/slots', admin, slot)
  expect(result.status).toBe(201)
  return { admin, path, slot, slotId: result.data._id, destinationId: created.data._id }
}
it('protects inventory, scores observations, searches and archives', async () => {
  const { admin, path, slot, slotId } = await siteFixture('coast')
  const tourist = await account('visitor')
  expect((await request(path, tourist, { capacity: 1 }, 'PATCH')).status).toBe(403)
  expect((await request(path, admin, { capacity: -1 }, 'PATCH')).status).toBe(400)
  expect((await request(path + '/slots', admin, { ...slot, end: slot.start })).status).toBe(400)
  const obs = { observedAt: new Date().toISOString(), visitors: 20, traffic: 20, parked: 20 }
  expect((await request(path + '/observations', admin, obs)).data.pressure).toBe(20)
  expect(await PressureSnapshot.countDocuments()).toBe(1)
  expect((await request('/destinations?q=oas&category=Beach')).data.items).toHaveLength(1)
  expect((await request('/recommendations?category=Beach')).data[0].name).toBe('coast')
  expect((await request(path, admin, undefined, 'DELETE')).status).toBe(200)
  expect((await VisitSlot.findById(slotId)).status).toBe('archived')
  expect((await request(path + '/slots', admin, slot)).status).toBe(409)
  expect((await request('/recommendations')).data).toEqual([])
  expect(await Destination.countDocuments({ status: 'archived' })).toBe(1)
})
const book = (slot, owner, key, partySize = 1) =>
  request('/slots/' + slot + '/reservations', owner, { partySize }, 'POST', { 'idempotency-key': key })
const cancel = (slot, owner, entry) =>
  request('/slots/' + slot + '/reservations/' + entry, owner, undefined, 'DELETE')
async function invariant(slotId) {
  const slot = await VisitSlot.findById(slotId).lean()
  const sum = slot.reservations.reduce((n,r) => n + (r.status === 'active' ? r.partySize : 0),0)
  expect(slot.reservedCount).toBe(sum)
  expect(sum).toBeLessThanOrEqual(slot.capacity)
  return slot
}
it('serializes booking retries, key conflicts, capacity cuts and cancellation', async () => {
  const { admin, slotId, path, slot } = await siteFixture('retry')
  const owner = await account('owner')
  const other = await account('other')
  const batch = await Promise.all(Array.from({ length: 12 }, () => book(slotId,owner,'retry',3)))
  expect(batch.filter(r => r.status === 201)).toHaveLength(1)
  expect(batch.filter(r => r.status === 200)).toHaveLength(11)
  const entry = batch[0].data._id
  expect(new Set(batch.map(r => r.data._id)).size).toBe(1)
  expect((await book(slotId,other,'retry')).status).toBe(409)
  expect((await book(slotId,owner,'retry',2)).status).toBe(409)
  expect((await cancel(slotId,other,entry)).status).toBe(404)
  expect((await request('/slots/' + slotId,admin,{ capacity: 2 },'PATCH')).status).toBe(409)
  expect((await invariant(slotId)).reservedCount).toBe(3)
  const results = await Promise.all(Array.from({ length: 8 }, () => cancel(slotId,owner,entry)))
  expect(results.every(r => r.status === 200 && r.data.status === 'cancelled')).toBe(true)
  expect((await book(slotId,owner,'retry',3)).data.status).toBe('cancelled')
  expect((await invariant(slotId)).reservedCount).toBe(0)
  const second = await request(path + '/slots',admin,{ ...slot, start: slot.end, end: new Date(Date.now()+10800000).toISOString() })
  expect((await book(second.data._id,owner,'retry')).status).toBe(201)
  expect((await request('/reservations',other)).data).toEqual([])
  expect((await request('/reservations',owner)).data).toHaveLength(2)
})
it('keeps mixed parties within capacity through final-seat and conflicting-key races', async () => {
  const { slotId, admin } = await siteFixture('race')
  const tourist = await account('racer')
  const conflict = await Promise.all([book(slotId,tourist,'shared',1),book(slotId,tourist,'shared',2)])
  expect(conflict.map(r => r.status).sort()).toEqual([201,409])
  const requests = Array.from({ length: 24 }, (_,i) => book(slotId,tourist,'race' + i,1 + i%3))
  const [cut,...results] = await Promise.all([request('/slots/' + slotId,admin,{ capacity: 3 },'PATCH'), ...requests])
  expect([200,409]).toContain(cut.status)
  expect(results.every(r => [201,409].includes(r.status))).toBe(true)
  const current = await invariant(slotId)
  expect(current.reservedCount).toBe(current.capacity)
  expect(current.capacity).toBe(cut.status === 200 ? 3 : 4)
})
it('retains cancelled keys at the ledger limit and blocks closed inventory', async () => {
  const { slotId, admin, path } = await siteFixture('ledger')
  const owner = await account('ledgeruser')
  const first = await book(slotId,owner,'initial')
  await cancel(slotId,owner,first.data._id)
  const slot = await VisitSlot.findById(slotId).lean()
  const fixtures = Array.from({ length: 1999 }, (_,i) => ({ ...slot.reservations[0], _id: new Types.ObjectId(), key: 'fill'+i }))
  await VisitSlot.collection.updateOne({ _id: slot._id }, { $push: { reservations: { $each: fixtures } } })
  expect((await book(slotId,owner,'extra')).status).toBe(409)
  expect((await book(slotId,owner,'initial')).data.status).toBe('cancelled')
  expect((await invariant(slotId)).reservations).toHaveLength(2000)
  await request(path,admin,{ status: 'closed' },'PATCH')
  expect((await book(slotId,owner,'closed')).status).toBe(409)
})
it('scopes complaint histories, enforces transitions and aggregates actual data', async () => {
  const { admin, destinationId, slotId } = await siteFixture('reports')
  const author = await account('reporter','community')
  const peer = await account('neighbor','community')
  const visitor = await account('reportvisitor')
  const body = { destinationId, category: 'Waste', description: 'Overflowing bin near entrance' }
  expect((await request('/reports',visitor,body)).status).toBe(403)
  expect((await request('/reports',author,{ ...body, status: 'resolved' })).status).toBe(400)
  const report = await request('/reports',author,body)
  expect(report.status).toBe(201)
  const path = '/reports/' + report.data._id
  expect((await request(path,peer)).status).toBe(404)
  expect((await request('/reports',peer)).data).toEqual([])
  const change = (session,status) => request(path,session,{ status },'PATCH')
  expect((await change(admin,'resolved')).status).toBe(409)
  expect((await change(author,'verified')).status).toBe(403)
  const verify = await Promise.all([change(admin,'verified'),change(admin,'verified')])
  expect(verify.map(r => r.status).sort()).toEqual([200,409])
  expect((await request(path,admin,{ status:'resolved',resolution:'Bin cleared' },'PATCH')).status).toBe(200)
  expect((await change(peer,'confirmed')).status).toBe(404)
  expect((await request(path,author)).data.resolution).toBe('Bin cleared')
  const confirmed = await change(author,'confirmed')
  expect(confirmed.data.status).toBe('confirmed')
  for (const field of ['verifiedAt','resolvedAt','confirmedAt']) expect(confirmed.data[field]).toBeTruthy()
  const second = await request('/reports',author,body)
  const rejected = '/reports/' + second.data._id
  expect((await request(rejected,admin,{ status: 'rejected' },'PATCH')).data.rejectedAt).toBeTruthy()
  expect((await request(rejected,admin,{ status: 'verified' },'PATCH')).status).toBe(409)
  expect((await request('/dashboard',author)).status).toBe(403)
  const booking = await book(slotId,visitor,'dashboard',2)
  expect(booking.status).toBe(201)
  const url = '/dashboard?destinationId=' + destinationId
  expect((await request(url,admin)).data).toMatchObject({
    destinations: 1, reports: { confirmed: 1, rejected: 1 }, inventory: { slots: 1, capacity: 4, reserved: 2 }
  })
  await cancel(slotId,visitor,booking.data._id)
  expect((await request(url,admin)).data.inventory.reserved).toBe(0)
})
it('demonstrates Baga pressure, eligible alternatives, persistence and atomic rejection', async () => {
  const {path,admin,destinationId} = await siteFixture('baga')
  const visitor = await account('planner')
  const district = (await Destination.findById(destinationId)).regionId
  const update = await request(path,admin,{capacity:3500,waterLitres:10000,wasteKg:1000},'PATCH')
  expect(update.status).toBe(200)
  const observedAt = new Date().toISOString()
  const reading = await request(path+'/observations',admin,{ observedAt, method:'Demo', visitors:4200,
    waterLitres:8000,wasteKg:750,traffic:85,parked:85 })
  expect(reading.data).toMatchObject({pressure:88,level:'CRITICAL',crowdPercent:120,eligible:false})
  expect(reading.data.visitors-update.data.capacity).toBe(700)
  expect(reading.data.factors.reduce((total,f)=>total+f.points,0)).toBe(88)
  const alt = await request('/destinations',admin,{name:'Agonda',slug:'agonda',category:'Beach',regionId:String(district),
    capacity:100,latitude:15,longitude:74,waterLitres:500,wasteKg:100,trafficLimit:100,parkingSpaces:100})
  const url = '/destinations/'+alt.data._id
  await request(url+'/observations',admin,{observedAt,visitors:5,traffic:1,parked:1})
  const slot = await request(url+'/slots',admin,{start:new Date(Date.now()+600000).toISOString(),
    end:new Date(Date.now()+3600000).toISOString(),capacity:3})
  const suggestions = (await request('/recommendations?category=Beach')).data.map(r=>r.slug)
  expect(suggestions).toContain('agonda')
  expect(suggestions).not.toContain('baga')
  const saved = await book(slot.data._id,visitor,'plan',2)
  expect(saved.status).toBe(201)
  expect((await book(slot.data._id,visitor,'extra',2)).status).toBe(409)
  expect((await request(url)).data.slots[0].reservedCount).toBe(2)
  expect((await request('/reservations',visitor)).data[0]._id).toBe(saved.data._id)
  // Reopen only the UUID-isolated test listener and database connection.
  await stopTestServer()
  await startTestServer()
  const restored = await request('/reservations',visitor)
  expect(restored.status).toBe(200)
  expect(restored.data[0]).toMatchObject({_id:saved.data._id,partySize:2,status:'active'})
  const replay = await book(slot.data._id,visitor,'plan',2)
  expect(replay.status).toBe(200)
  expect(replay.data._id).toBe(saved.data._id)
  expect((await invariant(slot.data._id)).reservedCount).toBe(2)
  expect((await request('/admin/reservations',visitor)).status).toBe(403)
  const records = await request('/admin/reservations?destinationId='+alt.data._id,admin)
  expect(records.data[0]).toMatchObject({partySize:2,status:'active'})
  expect(records.data[0].key).toBeUndefined()
  await cancel(slot.data._id,visitor,saved.data._id)
  expect((await request(url)).data.slots[0].reservedCount).toBe(0)
})
it('serves a connected API', async () => {
  const response = await fetch(baseURL + '/api/health')
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ ready: true })
})
import { VisitSlot } from '../server/models/index.js'
import { Types } from 'mongoose'
it('enforces one slot per destination and start', async () => {
  const slot = { destinationId: new Types.ObjectId(), start: new Date(1), end: new Date(2), capacity: 2 }
  await VisitSlot.create(slot)
  await expect(VisitSlot.create(slot)).rejects.toMatchObject({ code: 11000 })
})

import { refreshDemo } from '../scripts/demo-data.js'
import { EnvironmentalObservation as Reading } from '../server/models/index.js'
it('rolls demo inventory once, retaining closed slots and respecting genuine history', async () => {
  const region = await Region.findOneAndUpdate({slug:'north-goa'}, {$setOnInsert:{name:'North Goa'}}, {upsert:true,returnDocument:'after'})
  const site = await Destination.create({slug:'vagator',name:'Vagator',category:'Beach',latitude:15.598,longitude:73.735,
    regionId:region._id,capacity:200,waterLitres:1000,wasteKg:60,trafficLimit:100,parkingSpaces:50})
  const destinationId = site._id
  const reading = { destinationId, observedAt:new Date(1), visitors:20, traffic:10, parked:5 }
  await Reading.create({...reading,source:'synthetic',seedId:'demo-vagator'})
  await Promise.all([refreshDemo(),refreshDemo()])
  expect(await Reading.countDocuments({destinationId})).toBe(2)
  expect(await VisitSlot.countDocuments({destinationId})).toBe(7)
  const future = await VisitSlot.findOne({destinationId})
  const owner = await account('preservation')
  expect((await book(future.id,owner,'retained',2)).status).toBe(201)
  const slot = await VisitSlot.findByIdAndUpdate(future.id,{status:'closed'},{returnDocument:'after'}).lean()
  expect(slot.reservedCount).toBe(2)
  await refreshDemo()
  expect(await VisitSlot.findById(slot._id).lean()).toEqual(slot)
  const genuine = await Reading.create({...reading,source:'admin'})
  const before = await Reading.findById(genuine.id).lean()
  await refreshDemo(Date.now()+864000000)
  expect(await Reading.findById(genuine.id).lean()).toEqual(before)
  expect(await VisitSlot.findById(slot._id).lean()).toEqual(slot)
  expect(await Reading.countDocuments({destinationId})).toBe(3)
  expect(await VisitSlot.countDocuments({destinationId})).toBe(7)
})

it('requires a single fitting slot on the selected IST day and keeps ledgers private', async () => {
  const region = await Region.create({slug:'island',name:'island'})
  const {_id:destinationId} = await Destination.create({slug:'island',name:'Island',regionId:region._id,
    category:'Beach',latitude:15,longitude:74,capacity:100,waterLitres:500,wasteKg:100,trafficLimit:100,parkingSpaces:100})
  await Reading.create({destinationId,source:'admin',observedAt:new Date(),visitors:1,traffic:1,parked:1})
  const date = new Date(Date.now()+20*86400000).toISOString().slice(0,10)
  const midnight = Date.parse(date+'T00:00:00+05:30')
  for (const offset of [0,3600000,86400000]) {
    await VisitSlot.create({destinationId,start:new Date(midnight+offset),end:new Date(midnight+offset+60000),capacity:offset===86400000?10:3})
  }
  const path = '/recommendations?detailed=true&district=island&date='+date
  const result = await request(path+'&partySize=3&preference=Nature')
  expect(result.data.total).toBe(1)
  expect(result.data.items[0].slot.seats).toBe(3)
  expect(JSON.stringify(result.data)).not.toContain('reservations')
  expect((await request(path+'&partySize=4')).data.total).toBe(0)
  expect((await request(path+'&requiredCategory=Nature')).data.total).toBe(0)
  expect((await request(path+'&partySize=0')).status).toBe(400)
})
