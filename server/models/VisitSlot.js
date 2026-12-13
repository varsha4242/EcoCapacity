import { model, count, date, ref, choice, str } from './fields.js'
export const MAX_ENTRIES = 2000
export default model('VisitSlot', {
  destinationId: ref('Destination'), start: date,
  end: { ...date, validate(value) { return value > this.start } },
  capacity: count(1), reservedCount: { ...count(), default: 0 },
  status: { ...choice('open', 'closed', 'archived'), default: 'open' },
  reservations: {
    type: [{
      ownerId: { ...ref('User'), immutable: true },
      key: str(128, { immutable: true }),
      fingerprint: str(64, { match: /^[a-f0-9]{64}$/, immutable: true }),
      partySize: { ...count(1), immutable: true },
      status: choice('active', 'cancelled'),
      createdAt: date, cancelledAt: Date
    }],
    validate: entries => entries.length <= MAX_ENTRIES && new Set(entries.map(r => r.key)).size === entries.length
  }
}, [[{ destinationId: 1, start: 1 }, { unique: true }], [{ 'reservations.ownerId': 1, start: -1 }, {}]])
