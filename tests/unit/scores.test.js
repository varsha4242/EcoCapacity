import { it, expect } from 'vitest'
import { level, score, rank } from '../../server/scores.js'
it('preserves overflow, thresholds and missing or stale data', () => {
  expect([39.99,40,60,80].map(level)).toEqual(['LOW','MODERATE','HIGH','CRITICAL'])
  const site = { capacity: 10, waterLitres: 20, wasteKg: 20, trafficLimit: 20, parkingSpaces: 20 }
  const data = { observedAt: 0, source: 'admin', visitors: 12, traffic: 10, parked: 10 }
  const config = { litresPerVisitor: 1, kgPerVisitor: 1, decayHours: 1, minimumConfidence: 50 }
  expect(score(site,data,config,0)).toMatchObject({ crowdPercent: 120, pressure: 74, confidence: 100, eligible: false })
  expect(score(site,{ ...data, visitors: 1 },config,3600000).eligible).toBe(false)
  expect(score({ ...site, capacity: 0 },data,config).pressure).toBeNull()
  expect(score(site,null,config).eligible).toBe(false)
})
it('excludes unavailable options and orders equal totals by slug', () => {
  const a = { slug: 'a', metrics: { eligible: true, pressure: 20 }, availability: 1, status: 'open', category: 'Beach' }
  const sites = [{ ...a, slug: 'b' }, a, { ...a, status: 'restricted' }, { ...a, availability: 0 }, { ...a, metrics: { eligible: false } }]
  expect(rank(sites,{}).map(x => x.slug)).toEqual(['a','b'])
  expect(rank(sites,{ requiredCategory: 'Nature' })).toEqual([])
})
import { matchSlot } from '../../server/scores.js'
it('rejects split capacity, expired starts and full ledgers',()=>{
  const slot = {start:101,capacity:4,reservedCount:2}
  expect(matchSlot([slot,slot],3,100)).toBeUndefined()
  expect(matchSlot([{...slot,ledgerFull:true}],1,100)).toBeUndefined()
  expect(matchSlot([slot],1,101)).toBeUndefined()
  expect(matchSlot([slot],2,100).seats).toBe(2)
})
