import { useState } from 'react'
import { api, fields, instant, localNow, stamp, useAction, useData, fmt } from './api.js'
import { Pressure } from './Visits.jsx'
import { Chart, Load, Notice, Pager, Select, Stats, Table } from './Common.jsx'

const categories = ['Excessive waste','Plastic pollution','Overcrowding','Traffic congestion','Parking congestion','Water shortage','Public toilet problems','Noise pollution','Accessibility barriers','Environmental damage']
const choices = sites => sites.map(s=>[s._id,s.name])
function Time({label,name,now=false}) {
  return <label>{label} (IST)<input name={name} type="datetime-local" required defaultValue={now?localNow():undefined}/></label>
}
export function Reports({sites,refresh,revision,admin=false}) {
  const [page,set] = useState(1)
  const [filter,select] = useState('')
  const reports = useData('/reports?page='+page+(filter?'&status='+filter:''),revision)
  const action = useAction()
  const steps = admin ? { submitted:['verified','rejected'],verified:['resolved'] } : { resolved:['confirmed'] }
  const verbs = {verified:'Verify',rejected:'Reject',resolved:'Resolve',confirmed:'Confirm resolution'}
  function send(e) {
    e.preventDefault()
    const form=e.currentTarget
    const data=fields(form)
    action.run(async()=>{
      await api('/reports',{...data,observedAt:instant(data.observedAt)})
      form.reset();set(1);select('');refresh()
      return 'Report submitted'
    })
  }
  function advance(e,r) {
    e.preventDefault()
    const status=e.nativeEvent.submitter.value
    const data=fields(e.currentTarget)
    action.run(async()=>{
      await api('/reports/'+r._id,{ status,...data },'PATCH')
      refresh()
      return 'Report '+status
    })
  }
  return <section><h2>Community reports</h2>
    {!admin && <form className="panel" onSubmit={send}>
      <div className="filters"><Select name="destinationId" label="Destination" required values={choices(sites)}/>
      <Select name="category" label="Issue category" values={categories}/>
      <Select name="severity" label="Reported severity" values={['low','medium','high']}/>
      <Time label="Observed" name="observedAt" now/></div>
      <label>Description<textarea required name="description" maxLength={2000}/></label>
      <label>Supporting information (optional)<input name="supportingInfo" maxLength={500}/></label>
      <button disabled={action.busy}>Submit report</button></form>}
    <Notice state={action}/>
    <Select label="Filter reports" values={[[ '', 'All statuses' ],'submitted','verified','rejected','resolved','confirmed']} value={filter} onChange={e=>{select(e.target.value);set(1)}}/>
    <Load state={reports}>{rows=><>{!rows.length && <p>No reports found.</p>}
      {rows.map(r=><article className="panel" key={r._id}><small>{sites.find(s=>s._id===r.destinationId)?.name||'Archived'} · {r.severity} · {r.status}</small>
        <h3>{r.category}</h3><p>{r.description}</p><p>{r.supportingInfo}</p>
        {r.observedAt && <p>Observed {stamp(r.observedAt)}</p>}
        <ol className="timeline">{['created','verified','rejected','resolved','confirmed'].filter(k=>r[k+'At']).map(k=><li key={k}>{k==='created'?'submitted':k} · {stamp(r[k+'At'])}</li>)}</ol>
        {r.resolution && <p>Resolution · {r.resolution}</p>}
        {steps[r.status] && <form onSubmit={e=>advance(e,r)}>
          {r.status==='verified' && <label>Resolution notes<textarea required name="resolution" maxLength={1000}/></label>}
          <div className="row">{steps[r.status].map(k=><button disabled={action.busy} key={k} value={k}>{verbs[k]}</button>)}</div></form>}
      </article>)}<Pager page={page} set={set} length={rows.length}/></>}</Load></section>
}
const limits = { latitude:'Latitude',longitude:'Longitude',capacity:'Visitor capacity',waterLitres:'Water allocation (L)',wasteKg:'Waste capacity (kg)',trafficLimit:'Traffic limit',parkingSpaces:'Parking capacity' }
const counts = { visitors:'Visitors',waterLitres:'Water demand (L, optional)',wasteKg:'Waste (kg, optional)',traffic:'Traffic count',parked:'Occupied parking' }
function Numbers({values,site={}}) {
  return Object.entries(values).map(([key,label])=><label key={key}>{label}
    <input type="number" name={key} min={key==='latitude'?-90:key==='longitude'?-180:values===counts?0:1}
      step={['latitude','longitude','waterLitres','wasteKg'].includes(key)?'any':1} required={!label.includes('optional')} defaultValue={site[key]}/></label>)
}
function convert(form, keys) {
  const body=fields(form)
  for(const key of Object.keys(keys)) {
    if(body[key]==='') delete body[key]
    else body[key]=Number(body[key])
  }
  return body
}
function Inventory({sites,regions,refresh}) {
  const [selected,select] = useState(sites[0]?._id||'')
  const site = sites.find(s=>s._id===selected)
  const path = '/destinations'+(site?'/'+site._id:'')
  const action=useAction()
  function save(url,body,method) {
    action.run(async()=>{
      const result=await api(url,body,method)
      if(url==='/destinations') select(result._id)
      if(method==='DELETE') select('')
      refresh()
      return result.pressure!=null?'Observation saved · '+result.level+' '+fmt(result.pressure):'Changes saved'
    })
  }
  return <section><h2>Manage destinations</h2>
    <Select label="Edit or add destination" values={[[ '', '+ New destination' ],...choices(sites)]} value={selected} onChange={e=>select(e.target.value)}/>
    <Notice state={action}/>
    <div key={site?._id||'new'}><form className="panel" onSubmit={e=>{e.preventDefault();save(path,convert(e.currentTarget,limits),site?'PATCH':'POST')}}>
      <div className="filters">{['name','slug','category'].map(k=><label key={k}>{k}<input name={k} required maxLength="50" defaultValue={site?.[k]} pattern={k==='slug'?'[a-z0-9\\-]+':undefined}/></label>)}
      <Select label="District" name="regionId" values={choices(regions)} defaultValue={site?.regionId}/>
      {site && <Select label="Status" name="status" values={['open','closed']} defaultValue={site.status}/>}
      <Numbers values={limits} site={site}/></div>
      <div className="row"><button disabled={action.busy}>Save destination</button>
      {site && <button type="button" className="danger" disabled={action.busy} onClick={()=>window.confirm('Archive destination and close inventory?') && save(path,undefined,'DELETE')}>Archive</button>}</div>
    </form>
    {site?.status==='open' && <>
      <Pressure m={site.metrics}/><form className="panel" onSubmit={e=>{
        e.preventDefault()
        const data=convert(e.currentTarget,counts)
        save(path+'/observations',{...data,observedAt:instant(data.observedAt)})
      }}><h3>Environmental observation</h3><p>Blank water and waste fields use configured per-visitor estimates.</p>
        <div className="filters"><Numbers values={counts}/><Time label="Measurement time" name="observedAt" now/>
        <label>Measurement source<input required name="method" maxLength="80" defaultValue="Demonstration"/></label></div>
        <button disabled={action.busy}>Record observation</button></form>
      <form className="panel" onSubmit={e=>{
        e.preventDefault()
        const d=fields(e.currentTarget)
        save(path+'/slots',{start:instant(d.start),end:instant(d.end),capacity:Number(d.capacity)})
      }}><h3>Schedule visits</h3><div className="filters"><Time label="Start" name="start"/><Time label="End" name="end"/>
        <Numbers values={{capacity:'Slot capacity'}}/></div><button disabled={action.busy}>Add slot</button></form>
      {site.slots.map(s=><form key={s._id} className="panel" onSubmit={e=>{
        e.preventDefault();save('/slots/'+s._id,{capacity:Number(fields(e.currentTarget).capacity)},'PATCH')
      }}><strong>{stamp(s.start)} · {s.reservedCount} reserved of {s.capacity}</strong>
        <Numbers values={{capacity:'Slot capacity'}} site={s}/><div className="row"><button disabled={action.busy}>Update capacity</button>
        <button type="button" disabled={action.busy} onClick={()=>window.confirm('Close slot?') && save('/slots/'+s._id,{status:'closed'},'PATCH')}>Close slot</button></div></form>)}
    </>}</div></section>
}
function Records({sites,revision}) {
  const [page,set]=useState(1)
  const [status,select]=useState('')
  const records=useData('/admin/reservations?page='+page+(status?'&status='+status:''),revision)
  return <section><h2>Reservation records</h2>
    <Select label="Reservation status" values={[[ '', 'All plans' ],'active','cancelled']} value={status} onChange={e=>{set(1);select(e.target.value)}}/>
    <Load state={records}>{rows=><><Table heads={['Destination','Start','Reference','Status','Party','Capacity','Reserved','Remaining']}>
      {rows.map(r=><tr key={r._id}><td>{sites.find(s=>s._id===r.destinationId)?.name||'Archived'}</td><td>{stamp(r.start)}</td><td>{r._id}</td><td>{r.status}</td><td>{r.partySize}</td><td>{r.capacity}</td><td>{r.reservedCount}</td><td>{r.capacity-r.reservedCount}</td></tr>)}
    </Table>{!rows.length && <p>No matching reservations.</p>}<Pager page={page} set={set} length={rows.length}/></>}</Load></section>
}
export function Admin(props) {
  const { sites,revision }=props
  const dashboard=useData('/dashboard',revision)
  const [tab,show]=useState('Overview')
  const observations=sites.filter(s=>s.metrics.visitors!=null)
  return <><div className="row">{['Overview','Inventory','Reservations','Reports'].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>show(t)}>{t}</button>)}</div>
    <Load state={dashboard}>{d=><Stats items={{Destinations:d.destinations,Operational:sites.filter(s=>s.status==='open').length,
      'Estimated visitors':observations.length?observations.reduce((sum,s)=>sum+s.metrics.visitors,0):null,
      'Planned visitors':d.inventory.reserved,'Confirmed plans':d.inventory.activePlans??0,
      'High pressure':sites.filter(s=>s.metrics.level==='HIGH').length,'Critical pressure':sites.filter(s=>s.metrics.level==='CRITICAL').length,
      'Open reports':d.reports.submitted+d.reports.verified,'Resolved reports':d.reports.resolved+d.reports.confirmed}}/>}</Load>
    {tab==='Overview' && <Chart sites={sites}/>}
    {tab==='Inventory' && <Inventory {...props}/>}
    {tab==='Reservations' && <Records {...props}/>}
    {tab==='Reports' && <Reports {...props} admin/>}</>
}
