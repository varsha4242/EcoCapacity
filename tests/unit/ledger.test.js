import { it, expect } from 'vitest'
import mongoose from 'mongoose'
import VisitSlot from '../../server/models/VisitSlot.js'
it('bounds a fully cancelled ledger including multi-byte keys', async () => {
  const id = new mongoose.Types.ObjectId()
  const slot = new VisitSlot({ destinationId: id, start: new Date(1), end: new Date(2), capacity: 1,
    reservations: Array.from({ length: 2000 }, (_, i) => ({
      ownerId: id, key: String(i).padStart(128, '界'), fingerprint: 'f'.repeat(64),
      partySize: Number.MAX_SAFE_INTEGER, status: 'cancelled', createdAt: new Date(), cancelledAt: new Date()
    })) })
  await slot.validate()
  expect(mongoose.mongo.BSON.calculateObjectSize(slot.toObject())).toBeLessThan(16 * 1024 * 1024)
  slot.reservations.push({ ...slot.reservations[0].toObject(), key: 'extra' })
  await expect(slot.validate()).rejects.toHaveProperty('errors.reservations')
}, 15000)
