import { model, str, count, ref, num, date } from './fields.js'
export default model('PressureSnapshot', {
  destinationId: ref('Destination'),
  observationId: ref('EnvironmentalObservation'),
  observedAt: date,
  source: str(80),
  configVersion: count(1),
  pressure: { ...num(0,100), required: false },
  confidence: num(0,100)
})
