import { Router } from './http-framework.js'
import { z } from 'zod'
import { allow, fail, id } from './auth.js'
import { Types } from 'mongoose'
import { CommunityReport, Destination, VisitSlot, EnvironmentalObservation, User } from './models/index.js'

const routes = Router()
export default routes
const participants = allow('community','admin')
const scope = user => user.role === 'admin' ? {} : { reporterId: user._id }
routes.post('/reports', allow('community'), async (req,res) => {
  const data = z.strictObject({
    destinationId: id, category: z.string().trim().min(1).max(60),
    severity: z.enum(['low','medium','high']).optional(),
    observedAt: z.iso.datetime().refine(v => Date.parse(v) <= Date.now()).optional(),
    supportingInfo: z.string().trim().max(500).optional(),
    description: z.string().trim().min(1).max(2000)
  }).parse(req.body)
  if (!await Destination.exists({ _id: data.destinationId, status: { $ne: 'archived' } })) fail(404)
  res.status(201).json(await CommunityReport.create({ ...data, reporterId: req.user._id }))
})
const states = z.enum(['submitted','verified','rejected','resolved','confirmed'])
routes.get('/reports', participants, async (req,res) => {
  const { page, status, destinationId } = z.strictObject({
    page: z.coerce.number().int().min(1).max(10000).default(1),
    status: states.optional(), destinationId: id.optional()
  }).parse(req.query)
  const filter = scope(req.user)
  if (status) filter.status = status
  if (destinationId) filter.destinationId = destinationId
  res.json(await CommunityReport.find(filter).sort('-createdAt -_id').skip((page-1)*50).limit(50))
})
routes.get('/reports/:id', participants, async (req,res) => {
  const report = await CommunityReport.findOne({ ...scope(req.user), _id: id.parse(req.params.id) })
  if (!report) fail(404)
  res.json(report)
})
const previous = { verified: 'submitted', rejected: 'submitted', resolved: 'verified', confirmed: 'resolved' }
routes.patch('/reports/:id', participants, async (req,res) => {
  const { status, resolution } = z.strictObject({ status: states.exclude(['submitted']),
    resolution: z.string().trim().min(1).max(1000).optional() }).parse(req.body)
  if (resolution && status !== 'resolved') fail(400)
  if (req.user.role !== (status === 'confirmed' ? 'community' : 'admin')) fail(403)
  const filter = { ...scope(req.user), _id: id.parse(req.params.id) }
  const report = await CommunityReport.findOneAndUpdate({ ...filter, status: previous[status] },
    { $set: { status, ...(resolution && { resolution }), [status + 'At']: new Date() } }, { returnDocument: 'after', runValidators: true })
  if (!report) fail(await CommunityReport.exists(filter) ? 409 : 404)
  res.json(report)
})

routes.get('/admin/reservations', allow('admin'), async (req,res) => {
  const { page, status, destinationId } = z.strictObject({
    page: z.coerce.number().int().min(1).max(10000).default(1),
    status: z.enum(['active','cancelled']).optional(), destinationId: id.optional()
  }).parse(req.query)
  res.json(await VisitSlot.aggregate([
    { $match: destinationId ? { destinationId: new Types.ObjectId(destinationId) } : {} },
    { $unwind: '$reservations' },
    { $match: status ? { 'reservations.status': status } : {} },
    { $sort: { 'reservations.createdAt': -1, 'reservations._id': -1 } },
    { $skip: (page-1)*50 }, { $limit: 50 },
    { $project: { _id: '$reservations._id', destinationId: 1, start: 1, capacity: 1, reservedCount: 1,
      status: '$reservations.status', partySize: '$reservations.partySize' } }
  ]))
})
routes.get('/dashboard', allow('admin'), async (req,res) => {
  const { destinationId } = z.strictObject({ destinationId: id.optional() }).parse(req.query)
  const filter = destinationId ? { destinationId: new Types.ObjectId(destinationId) } : {}
  const sites = destinationId ? { _id: filter.destinationId } : {}
  const [destinations, reports, inventory, observations, users] = await Promise.all([
    Destination.countDocuments(sites),
    CommunityReport.aggregate([
      { $match: filter }, { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    VisitSlot.aggregate([
      { $match: { ...filter, status: 'open', start: { $gt: new Date() } } },
      { $group: { _id: null, slots: { $sum: 1 }, capacity: { $sum: '$capacity' }, reserved: { $sum: '$reservedCount' },
        activePlans: { $sum: { $size: { $filter: { input: '$reservations', cond: { $eq: ['$$this.status','active'] } } } } } } },
      { $unset: '_id' }
    ]),
    EnvironmentalObservation.countDocuments(filter),
    User.countDocuments()
  ])
  res.json({ destinations, totalRegisteredUsers: users, observations,
    reports: Object.fromEntries(states.options.map(s => [s, reports.find(row => row._id === s)?.count ?? 0])),
    inventory: inventory[0] || { slots: 0, capacity: 0, reserved: 0 } })
})
