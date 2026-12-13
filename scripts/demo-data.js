import { Region, Destination, VisitSlot, EnvironmentalObservation, SystemConfiguration } from '../server/models/index.js'
export const sites = [
  ['Baga', 'Beach', 15.556, 73.751],
  ['Calangute', 'Beach', 15.545, 73.755],
  ['Anjuna', 'Beach', 15.574, 73.74],
  ['Vagator', 'Beach', 15.598, 73.735],
  ['Fort Aguada', 'Heritage', 15.493, 73.773],
  ['Chapora Fort', 'Heritage', 15.604, 73.737],
  ['Miramar', 'Beach', 15.482, 73.807],
  ['Basilica of Bom Jesus', 'Heritage', 15.501, 73.912],
  ['Colva', 'Beach', 15.279, 73.915],
  ['Palolem', 'Beach', 15.01, 74.024],
  ['Agonda', 'Beach', 15.042, 73.986],
  ['Benaulim', 'Beach', 15.258, 73.92],
  ['Cabo de Rama', 'Heritage', 15.089, 73.919],
  ['Dudhsagar Falls', 'Nature', 15.315, 74.314],
  ['Butterfly Beach', 'Beach', 15.019, 74.003]
]
export async function insert(Model, filter, fields) {
  const doc = new Model({ ...filter, ...fields })
  await doc.validate()
  const now = new Date()
  const result = await Model.findOneAndUpdate(filter, {
    $setOnInsert: { ...doc.toObject(), createdAt: now, updatedAt: now }
  }, { includeResultMetadata: true, upsert: true, returnDocument: 'after', timestamps: false })
  return result.value
}

const day = 86400000
export async function refreshDemo(now = Date.now()) {
  const settings = await SystemConfiguration.findOne().sort('-version')
  if (!settings) throw Error('Missing demonstration configuration')
  const counts = { skippedSites:0, slots:0, readings:0, skippedDays:0 }
  for (const [i,[name,category,latitude,longitude]] of sites.entries()) {
    counts.skippedSites++
    const slug = name.toLowerCase().replaceAll(' ','-')
    const region = await Region.findOne({slug:i<8?'north-goa':'south-goa'})
    if (!region) continue
    const site = await Destination.findOne({slug,name,category,latitude,longitude,regionId:region._id,status:'open'})
    if (!site) continue
    const destinationId = site._id
    const seedId = 'demo-'+slug
    const history = await EnvironmentalObservation.find({destinationId}).sort('-observedAt').lean()
    const original = history.find(r=>r.seedId===seedId)
    if (!original || history.some(r=>r.source!=='synthetic' ||
      (r.seedId!==seedId && !(r.method==='Synthetic demo refresh' && new RegExp('^'+seedId+'-[0-9]+$').test(r.seedId))))) continue
    const existing = await VisitSlot.find({destinationId}).select('start end').lean()
    if (existing.some(s=> (+s.start+19800000)%day!==32400000 || s.end-s.start!==7200000)) continue
    counts.skippedSites--
    for (let d=1;d<=7;d++) {
      const start = new Date((Math.floor((now+19800000)/day)+d)*day+12600000)
      const end = new Date(+start+7200000)
      if (await VisitSlot.exists({destinationId,start:{$lt:end},end:{$gt:start}})) {
        counts.skippedDays++
        continue
      }
      counts.slots += await append(VisitSlot,{destinationId,start},{end,capacity:site.capacity})
    }
    const lifetime = settings.decayHours*3600000
    if (now-history[0].observedAt >= lifetime && !await EnvironmentalObservation.exists({destinationId,source:{$ne:'synthetic'}})) {
      const {visitors,traffic,parked} = original
      counts.readings += await append(EnvironmentalObservation,{seedId:seedId+'-'+Math.floor(now/lifetime)},
        {destinationId,observedAt:new Date(now),source:'synthetic',method:'Synthetic demo refresh',visitors,traffic,parked})
    }
  }
  return counts
}
async function append(Model,key,fields) {
  const doc = new Model({...key,...fields})
  await doc.validate()
  const timestamp = new Date()
  const result = await Model.updateOne(key,{$setOnInsert:{...doc.toObject(),createdAt:timestamp,updatedAt:timestamp}},
    {upsert:true,timestamps:false})
  return result.upsertedCount
}
