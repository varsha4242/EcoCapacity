import { model, str, count, ref, date } from './fields.js'
export default model('EnvironmentalObservation', {
  destinationId: ref('Destination'),
  observedAt: date,
  source: str(80),
  visitors: count(),
  method: { type: String, maxlength: 80 },
  waterLitres: { type: Number, min: 0 },
  wasteKg: { type: Number, min: 0 },
  traffic: count(),
  parked: count(),
  seedId: str(120, { required: false, unique: true, sparse: true })
})
