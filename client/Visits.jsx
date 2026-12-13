import { useEffect, useRef, useState } from 'react'
import { api, day, fmt, remaining, stamp, useAction, useData } from './api.js'
import { Badge, Load, Notice, Pager, Select, Stats } from './Common.jsx'
import { Scene } from './Scene.jsx'

const defaults = {date:'',partySize:'1',district:'',requiredCategory:'',preference:''}
function nextVisit(sites,excluded,filters,after='') {
  let next=''
  for(const place of sites) {
    if(place.slug===excluded || place.status!=='open' || !place.metrics.eligible ||
       (filters.requiredCategory && filters.requiredCategory!==place.category) ||
       (filters.district && filters.district!==place.district)) continue
    for(const slot of place.slots) {
      if(!(Date.parse(slot.start)>Date.now()) || remaining(slot)<Number(filters.partySize)) continue
      const date=day(slot.start)
      if(date>after && (!next || date<next)) next=date
    }
  }
  return next
}
export function Alternatives({site,sites,date='',revision,selectVisit,standalone}) {
  const earliest = nextVisit(sites,site?.slug,defaults)
  const [draft,set] = useState(()=>({...defaults,date:!standalone && date>=day(Date.now())?date:earliest}))
  const [filters,apply] = useState(draft)
  const next = nextVisit(sites,site?.slug,filters,filters.date)
  const dateInput = useRef(null)
  const query = new URLSearchParams({detailed:'true', ...(site && {category:site.category,exclude:site.slug,latitude:site.latitude,longitude:site.longitude})})
  for(const [key,value] of Object.entries(filters)) if(value) query.set(key,value)
  const results = useData('/recommendations?'+query,revision)
  function search(values) {
    if(Object.keys(defaults).every(key=>values[key]===filters[key])) results.retry()
    set(values)
    apply(values)
  }
  function changeDate() {
    const input=dateInput.current
    input.focus()
    try { input.showPicker?.() } catch { input.focus() }
  }
  const field = key=>({value:draft[key],onChange:e=>set({...draft,[key]:e.target.value})})
  const options = key=>[['','Any'],...new Set(sites.map(s=>s[key]).filter(Boolean))]
  const Heading = standalone?'h1':'h2'
  return <section className="discover">
    <Heading>{standalone?'Discover Sustainable Alternatives':'Suitable alternatives'}</Heading>
    <p>Find quieter places in Goa with room for your whole group. Pressure reflects the latest observation, not a forecast.</p>
    <form className="filters panel" onSubmit={e=>{e.preventDefault();search(draft)}}>
      <label>Visit date (IST)<input ref={dateInput} type="date" min={day(Date.now())} required={!!earliest} {...field('date')}/></label>
      <label>Visitor count<input type="number" required min="1" max={Number.MAX_SAFE_INTEGER} {...field('partySize')}/></label>
      <Select label="Category" values={options('category')} {...field('requiredCategory')}/>
      <Select label="District" values={options('district')} {...field('district')}/>
      <Select label="Preferred category" values={options('category')} {...field('preference')}/>
      <div className="row"><button>Search</button><button type="button" className="quiet" onClick={()=>search({...defaults,date:earliest})}>Reset</button></div>
      <small>Preference boosts ranking only. Category limits results.</small>
    </form>
    <Load state={results}>{data=>{
      const {items=[],total=0,exclusions={}} = data
      return <>
        {items.length?<><p role="status">Showing {items.length} of {total} {total===1?'match':'matches'} for {filters.partySize} {Number(filters.partySize)===1?'visitor':'visitors'}</p>
          <div className="grid">{items.map(r=>{
            const m=r.metrics
            const choose=()=>selectVisit?.(r._id,r.slot,Number(filters.partySize))
            return <article key={r.slug} className="card match">
              <Scene category={r.category} variant={r.name.length}/>
              <div className="pad"><small>{r.district} · {r.category}</small>
                <h3>{r.name}</h3>Environmental pressure <Badge m={m}/>
                <p>Crowd {fmt(m.crowdPercent,'%')} · Confidence {fmt(m.confidence,'%')}</p>
                <small>{m.source} · {stamp(m.observedAt)} IST</small>
                <p className="inventory"><strong>{r.slot.seats} {r.slot.seats===1?'seat':'seats'} available</strong><br/>{stamp(r.slot.start)} – {new Date(r.slot.end).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',timeStyle:'short'})} IST</p>
                <details><summary>Match {fmt(r.total,' / 100')} · Why this place?</summary>
                  {Object.entries(r.contributions).map(([k,v])=><div key={k}>{k} +{fmt(v)}</div>)}
                  {r.distanceKm!=null && <small>{fmt(r.distanceKm,' km straight line')}</small>}</details>
                <div className="row"><a onClick={choose} href={'#place/'+r._id}>View details</a>
                  <a onClick={choose} className="btn" href={'#plan/'+r._id}>Plan visit</a></div>
              </div></article>
          })}</div></>:<div className="panel empty"><Scene/><h3>No suitable alternatives</h3>
          <p>{exclusions['Expired or future observation'] ? 'Some readings are outside the freshness window. A different date cannot refresh them.' : 'Check the reasons below or broaden your filters.'}</p>
          <button type="button" onClick={changeDate}>Change date</button>
          {next && <button type="button" className="quiet" onClick={()=>search({...filters,date:next})}>Try {next} (IST)</button>}</div>}
        {!!Object.keys(exclusions).length && <details open={!items.length}><summary>Why places were excluded</summary>
          <p>One place can count toward several reasons.</p>
          {Object.entries(exclusions).map(([reason,n])=><div key={reason}>{reason} ({n})</div>)}</details>}
      </>
    }}</Load><p><a href="#explore">Browse all destinations →</a></p></section>
}
export function Pressure({m}) {
  if(m.pressure==null) return <p>Environmental pressure unavailable. More observations are needed.</p>
  const factors = [...m.factors].sort((a,b)=>b.points-a.points)
  return <section className="panel"><h2>Environmental pressure</h2><Badge m={m}/>
    <p>Largest contribution from {factors[0].name.toLowerCase()}. {m.eligible?'Carry reusables and share a ride.':'Consider another destination or time.'}</p>
    {factors.map(f=><div className="bar" key={f.name}><span>{f.name} · {f.weight}%</span>
      <meter aria-label={f.name} max="100" value={Math.min(100,f.percent)}/><span>{fmt(f.percent,'%')} · {fmt(f.points)} pts</span></div>)}
    <p>{fmt(m.waterLitres,' L water')} · {fmt(m.wasteKg,' kg waste')} · {m.parked} parked · {m.traffic} traffic count</p>
    <small>Each factor contributes up to its weight. Traffic and parking share 20%. This demonstration heuristic cannot establish ecological carrying capacity.</small>
    <h3>Data confidence · {fmt(m.confidence,'%')}</h3>
    <p>Completeness {fmt(m.completeness,'%')} · Freshness {fmt(m.freshness,'%')} · Source quality {fmt(m.quality,'%')}</p>
    <small>{m.source} {m.method} · {stamp(m.observedAt)} IST {m.freshness===0 && '· Stale observation'}</small></section>
}
export function Booking({site,user,date,setDate,refresh,visit}) {
  const [chosen,choose] = useState(visit?.slot || '')
  const [count,change] = useState(visit?.count || 1)
  const [receipt,confirm] = useState(null)
  const lock = useRef(false)
  const action = useAction()
  const selected = date || (site.slots.length ? day(site.slots[0].start) : '')
  const slots = site.slots.filter(s=>day(s.start)===selected)
  const slot = slots.find(s=>s._id===chosen) || slots[0]
  const available = slot ? remaining(slot) : 0
  async function submit(e) {
    e.preventDefault()
    if(lock.current || !slot || count<1 || count>available || !Number.isInteger(count)) return
    if(!window.confirm('Confirm '+count+(count===1?' visitor at ':' visitors at ')+site.name+' on '+stamp(slot.start)+' IST?')) return
    lock.current=true
    await action.run(async()=>{
      const scope = ['plan',user.id,slot._id,count].join(':')
      const key = sessionStorage.getItem(scope) || crypto.randomUUID()
      sessionStorage.setItem(scope,key)
      try {
        const result = await api('/slots/'+slot._id+'/reservations',{ partySize:count },'POST',{'Idempotency-Key':key})
        sessionStorage.removeItem(scope)
        confirm(result)
      } catch(error) {
        if(error.status===409) throw Error('Capacity or booking conflict. Check the refreshed seats and choose another slot.')
        throw error
      } finally { refresh() }
    })
    lock.current=false
  }
  return <section className="panel" id="booking"><h2>Plan your visit</h2>
    <p>Voluntary visit plan only. Check local restrictions before travel.</p>
    {site.metrics.level==='CRITICAL' && <p className="alert">Critical environmental pressure. Prefer a quieter alternative.</p>}
    {receipt ? <p role="status">Reservation {receipt.status} · Reference {receipt._id} · <a href="#dashboard">View history</a></p> :
      <form onSubmit={submit}>
        <label>Visit date (IST)<input type="date" min={day(Date.now())} value={selected} onChange={e=>{setDate(e.target.value); choose('')}}/></label>
        {slot?<><Select label="Time slot" values={slots.map(s=>[s._id,stamp(s.start)+' – '+stamp(s.end)])} value={slot._id} onChange={e=>choose(e.target.value)}/>
          <label>Visitors<input type="number" required min="1" max={available} value={count} onChange={e=>change(Number(e.target.value))}/></label>
          <p>{available} {available===1?'seat':'seats'} remaining · {count} requested · {site.name}</p>
          {user?.role==='tourist'?<button disabled={action.busy || !available}>Confirm visit</button>:!user?<a href="#login">Login as a tourist to reserve</a>:<p>A tourist account is required.</p>}</>:<p>No scheduled slots. Try another date.</p>}
        <Notice state={action}/>
      </form>}</section>
}
export function Destination(props) {
  const { site, plan } = props
  const m=site.metrics
  useEffect(()=>{ if(plan) document.getElementById('booking')?.scrollIntoView?.() },[plan])
  return <><a href="#explore">← Explore Goa</a><section className="hero compact"><div><small>{site.district} · {site.category} · {site.status}</small>
    <h1>{site.name}</h1><Badge m={m}/><p>{site.description || 'A '+site.category.toLowerCase()+' destination in '+site.district+', Goa.'}</p>
    <small>Approx. {site.latitude}, {site.longitude} · Facilities and accessibility unverified</small></div><Scene category={site.category}/></section>
    <Stats items={{'Estimated visitors':m.visitors,Capacity:site.capacity,Utilization:fmt(m.crowdPercent,'%'),
      'Estimated room':m.visitors==null?null:Math.max(0,site.capacity-m.visitors),'Excess visitors':m.visitors==null?null:Math.max(0,m.visitors-site.capacity)}}/>
    <div className="split"><Pressure m={m}/>{site.status==='open'?<Booking {...props}/>:<p>Closed to visit plans.</p>}</div>
    <Alternatives {...props}/></>
}
export function History({sites,revision,refresh}) {
  const [page,set] = useState(1)
  const rows = useData('/reservations?page='+page,revision)
  const action=useAction()
  function cancel(entry) {
    if(window.confirm('Cancel this visit plan?')) action.run(async()=>{
      await api('/slots/'+entry.slotId+'/reservations/'+entry._id,undefined,'DELETE')
      refresh()
      return 'Reservation cancelled'
    })
  }
  return <section><h2>Your visits</h2><Notice state={action}/>
    <Load state={rows}>{items=><>{!items.length && <p>No plans here. <a href="#explore">Explore destinations</a></p>}
      {items.map(r=>{
        const upcoming = r.status==='active' && Date.parse(r.start)>Date.now()
        return <article className="panel" key={r._id}><small>{upcoming?'Upcoming':'History'} · {r.status}</small>
          <h3>{sites.find(s=>s._id===r.destinationId)?.name||'Archived destination'}</h3>
          <p>{stamp(r.start)} IST · {r.partySize} {r.partySize===1?'visitor':'visitors'} · Reference {r._id}</p>
          {upcoming && <button disabled={action.busy} onClick={()=>cancel(r)}>Cancel visit</button>}</article>
      })}{(items.length===50||page>1)&&<Pager page={page} set={set} length={items.length}/>}</>}</Load></section>
}
