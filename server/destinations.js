import { Router } from './http-framework.js'
import { z } from 'zod'
import { allow, fail, id } from './auth.js'
import { Destination, Region, EnvironmentalObservation, PressureSnapshot, VisitSlot, SystemConfiguration } from './models/index.js'
import { MAX_ENTRIES } from './models/VisitSlot.js'
import { score, rank, matchSlot } from './scores.js'
const routes = Router()
export default routes
const admin = allow('admin')
const label = z.string().trim().min(1).max(50)
const count = z.int().nonnegative()
const positive = z.int().positive()
const latitude = z.number().min(-90).max(90)
const longitude = z.number().min(-180).max(180)
const fields = z.strictObject({
  name: label.max(100), slug: label.regex(/^[a-z0-9-]+$/), regionId: id, category: label,
  latitude, longitude, capacity: positive, trafficLimit: positive, parkingSpaces: positive,
  waterLitres: z.number().min(0.01).max(1e12), wasteKg: z.number().min(0.01).max(1e12)
})
const config = () => SystemConfiguration.findOne().sort('-version').lean()
async function findSite(req, open = false) {
  const site = await Destination.findById(id.parse(req.params.id)).lean()
  if (!site) fail(404)
  if (open && site.status !== 'open') fail(409)
  return site
}
async function details(sites, date) {
  const ids = sites.map(s => s._id)
  const start = date ? new Date(date + 'T00:00:00+05:30') : new Date()
  const range = { $gt: new Date() }
  if (date) Object.assign(range, { $gte: start, $lt: new Date(+start + 86400000) })
  const [settings, observations, slots] = await Promise.all([
    config(),
    EnvironmentalObservation.aggregate([
      { $match: { destinationId: { $in: ids } } }, { $sort: { observedAt: -1, _id: -1 } },
      { $group: { _id: '$destinationId', latest: { $first: '$$ROOT' } } }
    ]),
    VisitSlot.aggregate([
      { $match: { destinationId: { $in: ids }, status: 'open', start: range } },
      { $project: { destinationId: 1, start: 1, end: 1, capacity: 1, reservedCount: 1,
        ledgerFull: { $gte: [{ $size: '$reservations' }, MAX_ENTRIES] } } }, { $sort: { start: 1 } }
    ])
  ])
  const latest = new Map(observations.map(row => [String(row._id), row.latest]))
  const now = Date.now()
  return sites.map(site => {
    const schedule = site.status === 'open' ? slots.filter(s => s.destinationId.equals(site._id)) : []
    const availability = schedule.reduce((best,s) => s.ledgerFull ? best : Math.max(best, 1-s.reservedCount/s.capacity),0)
    return { ...site, slots: schedule, availability, metrics: score(site, latest.get(String(site._id)), settings, now) }
  })
}
routes.get('/regions', async (req,res) => res.json(await Region.find().sort('name')))
routes.get('/destinations', async (req,res) => {
  const { q, category, regionId, page, limit, sort, date, status } = z.strictObject({
    q: label.optional(), category: label.optional(), regionId: id.optional(), date: z.iso.date().optional(),
    status: z.enum(['open','closed']).optional(), sort: z.enum(['name','capacity','-capacity']).default('name'),
    page: z.coerce.number().int().min(1).max(10000).default(1), limit: z.coerce.number().int().min(1).max(50).default(20)
  }).parse(req.query)
  const filter = { status: status || { $ne: 'archived' } }
  if (q) filter.name = { $regex: RegExp.escape(q), $options: 'i' }
  if (category) filter.category = category
  if (regionId) filter.regionId = regionId
  const sites = await Destination.find(filter).sort(sort + ' _id').skip((page-1)*limit).limit(limit).lean()
  res.json({ items: await details(sites,date), page, total: await Destination.countDocuments(filter) })
})
routes.get('/destinations/:id', async (req,res) => {
  const site = await findSite(req)
  if (site.status === 'archived') fail(404)
  res.json((await details([site], z.iso.date().optional().parse(req.query.date)))[0])
})
routes.get('/recommendations', async (req,res) => {
  const options = z.strictObject({
    category: label.optional(), preference: label.optional(), requiredCategory: label.optional(),
    exclude: label.optional(), date: z.iso.date().optional(),
    district: label.optional(), detailed: z.enum(['true','false']).optional(),
    partySize: z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(positive).default(1),
    latitude: z.coerce.number().pipe(latitude).optional(), longitude: z.coerce.number().pipe(longitude).optional()
  }).parse(req.query)
  if ((options.latitude === undefined) !== (options.longitude === undefined)) fail(400)
  const [sites,regions] = await Promise.all([
    Destination.find({ status: { $ne:'archived' } }).lean().then(rows=>details(rows,options.date)),
    Region.find().lean()
  ])
  const districts = new Map(regions.map(r=>[String(r._id),r.name]))
  const exclusions = {}
  const candidates = new Map()
  const now = Date.now()
  for (const site of sites) {
    const { metrics:m, category, slug } = site
    const district = districts.get(String(site.regionId))
    const slot = matchSlot(site.slots,options.partySize,now)
    const reasons = []
    if (site.status !== 'open') reasons.push('Not open')
    else if (!slot) reasons.push(!site.slots.length ? 'No future open slot' :
      matchSlot(site.slots,1,now) ? 'Party cannot fit in one slot' : 'No bookable seats')
    if (options.exclude===slug) reasons.push('Current destination')
    if (options.district && options.district!==district) reasons.push('Different district')
    if (options.requiredCategory && options.requiredCategory!==category) reasons.push('Different category')
    if (!m.observedAt) reasons.push('Missing observation or settings')
    else {
      if (!Number.isFinite(m.pressure)) reasons.push('Invalid measurements')
      if (!m.freshness) reasons.push('Expired or future observation')
      if (m.lowConfidence) reasons.push('Low confidence')
      if (m.pressure>=80) reasons.push('Critical pressure')
      if (m.crowdPercent>=100) reasons.push('At or above capacity')
    }
    for (const reason of reasons) exclusions[reason]=(exclusions[reason]||0)+1
    if (!reasons.length && m.eligible) candidates.set(slug,{...site,district,slot,availability:slot.fraction})
  }
  const ranked = rank([...candidates.values()],options)
  const top = ranked.slice(0,10)
  if (options.detailed!=='true') return res.json(top)
  const items = top.map(row=>{
    const { _id, category, district, metrics, slot } = candidates.get(row.slug)
    return { ...row, _id, category, district, metrics, slot }
  })
  res.json({ items,total:ranked.length,exclusions,overlapping:true })
})
routes.post('/destinations', admin, async (req,res) => {
  const body = fields.parse(req.body)
  if (!await Region.exists({ _id: body.regionId })) fail(400)
  res.status(201).json(await Destination.create(body))
})
async function change(req,res) {
  const body = req.method === 'DELETE' ? { status: 'archived' } :
    fields.partial().extend({ status: z.enum(['open','closed']).optional() }).parse(req.body)
  if (!Object.keys(body).length || (body.regionId && !await Region.exists({ _id: body.regionId }))) fail(400)
  const destinationId = id.parse(req.params.id)
  const site = await Destination.findOneAndUpdate({ _id: destinationId, status: { $ne: 'archived' } },
    { $set: body }, { returnDocument: 'after', runValidators: true })
  if (!site) fail(409)
  if (site.status !== 'open') {
    await VisitSlot.updateMany({ destinationId, status: { $ne: 'archived' } }, { $set: { status: site.status } })
  }
  res.json(site)
}
routes.patch('/destinations/:id', admin, change)
routes.delete('/destinations/:id', admin, change)
routes.post('/destinations/:id/slots', admin, async (req,res) => {
  const site = await findSite(req,true)
  const { start,end,capacity } = z.strictObject({ start: z.iso.datetime(), end: z.iso.datetime(), capacity: positive }).parse(req.body)
  if (Date.parse(start) <= Date.now() || Date.parse(end) <= Date.parse(start) || capacity > site.capacity) fail(400)
  const slot = await VisitSlot.create({ destinationId: site._id, start, end, capacity })
  if (!await Destination.exists({ _id: site._id, status: 'open' })) {
    await VisitSlot.updateOne({ _id: slot._id }, { $set: { status: 'archived' } })
    fail(409)
  }
  res.status(201).json(slot)
})
routes.patch('/slots/:id', admin, async (req,res) => {
  const body = z.strictObject({ capacity: positive.optional(), status: z.literal('closed').optional() }).parse(req.body)
  if (!Object.keys(body).length) fail(400)
  const filter = { _id: id.parse(req.params.id), status: 'open', start: { $gt: new Date() } }
  if (body.capacity) {
    filter.reservedCount = { $lte: body.capacity }
    const slot = await VisitSlot.findOne(filter).select('destinationId')
    if (!slot || !await Destination.exists({ _id: slot.destinationId, status: 'open', capacity: { $gte: body.capacity } })) fail(409)
  }
  const updated = await VisitSlot.findOneAndUpdate(filter, { $set: body }, { returnDocument: 'after' }).select('-reservations')
  if (!updated) fail(409)
  res.json(updated)
})
routes.post('/destinations/:id/observations', admin, async (req,res) => {
  const site = await findSite(req,true)
  const quantity = z.number().min(0).max(1e12).optional()
  const data = z.strictObject({ visitors: count, traffic: count, parked: count, observedAt: z.iso.datetime(),
    method: z.string().trim().min(1).max(80).optional(), waterLitres: quantity, wasteKg: quantity }).parse(req.body)
  if (Date.parse(data.observedAt) > Date.now()) fail(400)
  const settings = await config()
  if (!settings) fail(503)
  const obs = await EnvironmentalObservation.create({ ...data, destinationId: site._id, source: 'admin' })
  const metrics = score(site,obs,settings)
  await PressureSnapshot.create({ destinationId: site._id, observationId: obs._id, observedAt: obs.observedAt,
    source: obs.source, configVersion: settings.version, pressure: metrics.pressure, confidence: metrics.confidence })
  res.status(201).json(metrics)
})
