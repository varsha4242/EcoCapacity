const clamp = x => Math.min(100, Math.max(0, x))
const ratio = (value, limit) => Number.isFinite(value) && value >= 0 && Number.isFinite(limit) && limit > 0 ? 100 * value / limit : null
export const level = x => x == null ? null : x < 40 ? 'LOW' : x < 60 ? 'MODERATE' : x < 80 ? 'HIGH' : 'CRITICAL'

export function score(site, observation, config, now = Date.now()) {
  if (!observation || !config) return { pressure: null, confidence: 0, eligible: false }
  const { visitors, traffic, parked, observedAt, source } = observation
  const { litresPerVisitor, kgPerVisitor, decayHours, version } = config
  const waterLitres = observation.waterLitres ?? visitors * litresPerVisitor
  const wasteKg = observation.wasteKg ?? visitors * kgPerVisitor
  const crowd = ratio(visitors, site.capacity)
  const inputs = [crowd, ratio(waterLitres, site.waterLitres), ratio(wasteKg, site.wasteKg),
    ratio(traffic, site.trafficLimit), ratio(parked, site.parkingSpaces)]
  const completeness = inputs.filter(x => x !== null).length * 20
  const age = (now - new Date(observedAt).getTime()) / 3600000
  const freshness = age >= 0 ? clamp(100 * (1 - age / decayHours)) : 0
  const quality = source === 'admin' ? 100 : source === 'synthetic' ? config.syntheticQuality : 0
  const confidence = (40 * completeness + 30 * freshness + 30 * quality) / 100
  const [c,w,b,t,p] = inputs.map(clamp)
  const pressure = completeness === 100 ? (4*c + 2*w + 2*b + t + p) / 10 : null
  const factors = ['Crowd','Water','Waste','Traffic','Parking'].map((name,i) => {
    const weight = [40,20,20,10,10][i]
    return { name, weight, percent: inputs[i], points: inputs[i] == null ? null : clamp(inputs[i])*weight/100 }
  })
  return { pressure, factors, method: observation.method, level: level(pressure), confidence, completeness, freshness, quality,
    lowConfidence: confidence < config.minimumConfidence,
    crowdPercent: crowd, visitors, waterLitres, wasteKg, traffic, parked, observedAt, source,
    assumptions: { litresPerVisitor, kgPerVisitor, decayHours, version },
    eligible: pressure !== null && pressure < 80 && freshness > 0 && confidence >= config.minimumConfidence && crowd < 100 }
}

export function matchSlot(slots, partySize, now) {
  let best
  for (const { _id, start, end, capacity, reservedCount, ledgerFull } of slots) {
    const seats = capacity-reservedCount
    if (ledgerFull || !(start > now) || !(seats >= partySize)) continue
    if (!best || seats/capacity > best.fraction) best = { _id,start,end,seats,fraction:seats/capacity }
  }
  return best
}

function distanceKm(a,b) {
  const rad = Math.PI / 180
  const h = Math.sin((a.latitude-b.latitude)*rad/2)**2 +
    Math.cos(a.latitude*rad)*Math.cos(b.latitude*rad)*Math.sin((a.longitude-b.longitude)*rad/2)**2
  return 12742 * Math.asin(Math.sqrt(Math.min(1,h)))
}
export function rank(sites, options) {
  return sites.flatMap(site => {
    const { metrics, availability, status, category, slug, name } = site
    if (status !== 'open' || !metrics.eligible || !availability || options.exclude === slug ||
        (options.requiredCategory && category !== options.requiredCategory)) return []
    const distance = options.latitude === undefined ? null : distanceKm(options, site)
    const contributions = {
      capacity: 30 * availability,
      environment: 0.3 * (100 - metrics.pressure),
      category: category === options.category ? 20 : 0,
      distance: distance === null ? 0 : 0.1 * clamp(100 - distance),
      preference: options.preference === category ? 10 : 0
    }
    return [{ slug, name, distanceKm: distance, contributions, total: Object.values(contributions).reduce((a,b) => a+b,0) }]
  }).sort((a,b) => b.total - a.total || a.slug.localeCompare(b.slug))
}
