import { Router } from './http-framework.js'
import { createHash } from 'node:crypto'
import { Types } from 'mongoose'
import { z } from 'zod'
import { allow, fail, id } from './auth.js'
import VisitSlot, { MAX_ENTRIES } from './models/VisitSlot.js'

const routes = Router()
export default routes
const tourist = allow('tourist')
const endpoint = '/slots/:id/reservations'
const publicEntry = ({ _id, partySize, status, createdAt, cancelledAt }) =>
  ({ _id, partySize, status, createdAt, cancelledAt })

routes.post(endpoint, tourist, async (req,res) => {
  const _id = id.parse(req.params.id)
  const ownerId = req.user._id
  const key = z.string().regex(/^[a-zA-Z0-9._:-]{1,128}$/).parse(req.get('idempotency-key'))
  const { partySize } = z.strictObject({ partySize: z.int().positive() }).parse(req.body)
  const fingerprint = createHash('sha256').update(JSON.stringify([_id, String(ownerId), partySize])).digest('hex')
  const entry = { _id: new Types.ObjectId(), ownerId, key, partySize, fingerprint, status: 'active', createdAt: new Date() }
  // All conditions are checked on the document that receives both writes.
  const result = await VisitSlot.updateOne({
    _id, status: 'open', start: { $gt: entry.createdAt },
    'reservations.key': { $ne: key },
    ['reservations.' + (MAX_ENTRIES - 1)]: { $exists: false },
    $expr: { $lte: [partySize, { $subtract: ['$capacity', '$reservedCount'] }] }
  }, { $push: { reservations: entry }, $inc: { reservedCount: partySize } })
  if (result.modifiedCount) return res.status(201).json(publicEntry(entry))

  // A retry must work even after closure, cancellation or ledger exhaustion.
  const slot = await VisitSlot.findById(_id, { reservations: { $elemMatch: { key } } }).lean()
  if (!slot) fail(404)
  const prior = slot.reservations?.[0]
  if (!prior || !prior.ownerId.equals(ownerId) || prior.fingerprint !== fingerprint) fail(409)
  res.json(publicEntry(prior))
})

routes.delete(endpoint + '/:entry', tourist, async (req,res) => {
  const _id = id.parse(req.params.id)
  const match = { _id: new Types.ObjectId(id.parse(req.params.entry)), ownerId: req.user._id }
  const read = async () => {
    const slot = await VisitSlot.findById(_id, { reservations: { $elemMatch: match } }).lean()
    const entry = slot?.reservations?.[0]
    if (!entry) fail(404)
    return entry
  }
  const entry = await read()
  if (entry.status === 'active') {
    // Recheck the stored quantity and owner on the very same active element.
    const { partySize } = entry
    await VisitSlot.updateOne({
      _id, reservedCount: { $gte: partySize },
      reservations: { $elemMatch: { ...match, partySize, status: 'active' } }
    }, {
      $inc: { reservedCount: -partySize },
      $set: { 'reservations.$.status': 'cancelled', 'reservations.$.cancelledAt': new Date() }
    })
    const current = await read()
    if (current.status !== 'cancelled') fail(409)
    return res.json(publicEntry(current))
  }
  res.json(publicEntry(entry))
})

routes.get('/reservations', tourist, async (req,res) => {
  const ownerId = req.user._id
  const page = z.coerce.number().int().min(1).max(10000).default(1).parse(req.query.page)
  res.json(await VisitSlot.aggregate([
    { $match: { 'reservations.ownerId': ownerId } },
    { $unwind: '$reservations' }, { $match: { 'reservations.ownerId': ownerId } },
    { $sort: { start: -1, 'reservations._id': -1 } }, { $skip: (page-1)*50 }, { $limit: 50 },
    { $project: { _id: '$reservations._id', slotId: '$_id', destinationId: 1, start: 1, end: 1,
      partySize: '$reservations.partySize', status: '$reservations.status',
      createdAt: '$reservations.createdAt', cancelledAt: '$reservations.cancelledAt' } }
  ]))
})
