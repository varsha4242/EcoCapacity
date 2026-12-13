import { model, str, choice, ref } from './fields.js'
export default model('CommunityReport', {
  destinationId: ref('Destination'),
  reporterId: ref('User'),
  description: str(2000),
  category: str(60),
  severity: { type: String, enum: ['low','medium','high'] },
  observedAt: Date,
  supportingInfo: { type: String, maxlength: 500 },
  resolution: { type: String, maxlength: 1000 },
  status: { ...choice('submitted','verified','rejected','resolved','confirmed'), default: 'submitted' }, verifiedAt: Date, rejectedAt: Date, resolvedAt: Date, confirmedAt: Date
})
