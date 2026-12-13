import { useState } from 'react'
import { fmt, seats } from './api.js'
import { Scene } from './Scene.jsx'
export function Notice({state}) {
  if(state.error) return <p className="alert" role="alert">{state.error.message || state.error} {state.retry && <button onClick={state.retry} type="button">Retry</button>}</p>
  return <div role="status">{state.busy || state.refreshing ? 'Working…' : state.message}</div>
}
export function Load({state,children}) {
  if(state.error) return <Notice state={state}/>
  if(!state.data || state.refreshing) return <p role="status" aria-busy="true">Checking the latest data…</p>
  return children(state.data)
}
export function Stats({items}) {
  return <dl className="stats">{Object.entries(items).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value ?? 'Unavailable'}</dd></div>)}</dl>
}
export function Badge({m}) {
  return <span className={'badge '+(m.level || '')}>{m.level || 'UNKNOWN'} · {fmt(m.pressure,' / 100')}</span>
}
export function Card({site}) {
  const url = '#place/'+site._id
  return <article className="card"><Scene category={site.category} variant={site.name.length}/>
    <div className="pad"><small>{site.district} · {site.category} · {site.status}</small>
    <h3><a href={url}>{site.name}</a></h3><Badge m={site.metrics}/>
    <p>Crowd {fmt(site.metrics.crowdPercent,'%')} · Confidence {fmt(site.metrics.confidence,'%')}</p>
    <div className="row"><a href={url}>View details →</a>{site.status==='open' && seats(site)>0 && <a className="btn" href={'#plan/'+site._id}>Plan visit</a>}</div></div></article>
}
export function Grid({sites}) {
  return sites.length ? <div className="grid">{sites.map(s=><Card key={s._id} site={s}/>)}</div> : <p>No matching destinations. Adjust your filters or date.</p>
}
export function Chart({sites}) {
  const [key,set] = useState('pressure')
  return <section className="panel"><label>Compare destinations<select value={key} onChange={e=>set(e.target.value)}>
    <option value="pressure">Environmental pressure</option><option value="crowdPercent">Crowd utilization (%)</option><option value="confidence">Data confidence (%)</option>
  </select></label>
  {sites.map(s=><a className="bar" key={s._id} href={'#place/'+s._id}><span>{s.name}</span>
    {s.metrics[key]!=null ? <meter aria-label={s.name} min="0" max="100" value={Math.min(s.metrics[key],100)}/> : <span/>}
    <span>{fmt(s.metrics[key])}</span></a>)}</section>
}
export function Pager({page,set,length}) {
  return <div className="row"><button disabled={page===1} onClick={()=>set(page-1)}>Previous</button>Page {page}<button disabled={length<50} onClick={()=>set(page+1)}>Next</button></div>
}
export function Select({label,values,...props}) {
  return <label>{label}<select {...props}>{values.map(v=>Array.isArray(v)?<option key={v[0]} value={v[0]}>{v[1]}</option>:<option key={v}>{v}</option>)}</select></label>
}
export function Table({heads,children}) {
  return <div className="scroll" tabIndex={0}><table><thead><tr>{heads.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>
}
