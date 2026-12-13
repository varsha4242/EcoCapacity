import { model, str, choice, count, ref, num, slug } from './fields.js'
export default model('Destination', {
  slug,
  name: str(100),
  regionId: ref('Region'),
  category: str(50),
  latitude: num(-90,90),
  longitude: num(-180,180),
  capacity: count(1),
  waterLitres: num(0.01),
  wasteKg: num(0.01),
  trafficLimit: count(1),
  parkingSpaces: count(1),
  status: { ...choice('open','closed','archived'), default: 'open' }
})
