import { useEffect, useRef, useState } from 'react'

import { api, day, fields, setSession, useAction, useData, seats } from './api.js'
import { Chart, Grid, Notice, Select, Stats } from './Common.jsx'
import { Scene } from './Scene.jsx'
import { Destination, Alternatives, History } from './Visits.jsx'
import { Admin, Reports } from './Management.jsx'
const logo = new URL('./logo.svg',import.meta.url).href

const links = { home:'Home', explore:'Explore Goa', suggest:'Alternatives', monitor:'Crowd Monitor', sustainable:'Sustainable Tourism', community:'Community', about:'About' }
const titles = { tourist:'Tourist', community:'Community', admin:'Administrator' }
export function Navigation({user,logout}) {
  const [open,toggle] = useState(false)
  const menu = useRef(null)
  return <header onKeyDown={e=>{if(open && e.key==='Escape'){toggle(false);menu.current.focus()}}}><a className="brand" href="#home"><img width="39" height="39" src={logo} alt=""/>EcoCapacity</a>
    <button ref={menu} className="menu" aria-controls="navigation" aria-expanded={open} onClick={()=>toggle(!open)}>Menu</button>
    <div className="navigation" id="navigation" data-open={open} onClick={()=>toggle(false)}>
    <nav aria-label="Main">{Object.entries(links).map(([key,title])=><a key={key} href={'#'+key}>{title}</a>)}</nav>
    <div className="row">{user ? <><a href="#dashboard">{titles[user.role]} portal</a><button onClick={logout}>Logout</button></> :
      <><a href="#login">Login</a><a href="#register" className="btn">Register</a></>}</div></div></header>
}
export function Auth({register,login}) {
  const action = useAction()
  const title = register ? 'Create your account' : 'Welcome back'
  return <section className="panel narrow"><small>EcoCapacity · Goa</small><h1>{title}</h1>
    <form onSubmit={e=>{
      e.preventDefault()
      const body = fields(e.currentTarget)
      action.run(async()=>{
        try { login(await api(register?'/auth/signup':'/auth/login',body)) }
        catch(err) {
          if(err.status===401) throw Error('Incorrect email or password.')
          if(err.status===409) throw Error('Email unavailable. Try logging in.')
          throw err
        }
      })
    }}>
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254}/></label>
      <label>Password<input name="password" type="password" autoComplete={register?'new-password':'current-password'} required minLength={register?12:1} maxLength={256}/></label>
      {register && <><small>Use at least 12 characters.</small><Select label="Account type" name="role" values={[['tourist','Tourist'],['community','Community member']]}/></>}
      <button disabled={action.busy}>{register?'Register':'Login'}</button><Notice state={action}/>
    </form><a href={register?'#login':'#register'}>{register?'Already registered? Login':'Create an account'}</a>
  </section>
}
const steps = ['Check crowd estimates','Review water, waste and transport pressure','Compare quieter alternatives','Plan within available capacity','Leave places clean and report issues']
function Info({page}) {
  if(page==='community') return <section className="panel"><h2>Help care for your neighbourhood</h2><p>Report waste, water shortages or crowding. Track the response and confirm when the issue is resolved.</p><a href="#dashboard">Open your portal</a> · <a href="#register">Join as a community member</a></section>
  if(page==='sustainable') return <section className="panel"><h2>Leave a lighter footprint</h2><p>Visit outside peak hours. Refill a bottle, use shared transport and take waste home. Follow local access rules, stay on paths and respect residents’ privacy.</p><a href="#suggest">Find suitable places →</a></section>
  return <section className="panel"><h2>About EcoCapacity</h2><p>K. M. Varsha built this demonstration for the Frigga Cloud Software Developer Internship assessment. It helps communities and visitors compare estimated demand with local resources.</p>
    <h3>Privacy and limitations</h3><p>Accounts, plans and reports are stored in MongoDB. Sessions use cookies. Avoid personal details in reports. Data is illustrative, not an official count. Voluntary plans do not grant entry. Follow local guidance.</p></section>
}
export function summary(sites) {
  const measured = sites.filter(s=>s.metrics.visitors!=null)
  return { 'Places monitored':sites.length, 'Latest visitor estimates':measured.length?measured.reduce((n,s)=>n+s.metrics.visitors,0):null,
    'High or critical':sites.filter(s=>s.metrics.pressure>=60).length, 'Suitable alternatives':sites.filter(s=>s.metrics.eligible && s.availability && s.status==='open').length }
}
function Home({sites}) {
  return <><section className="hero"><div><small>Goa, India · Destination guide</small>
    <h1>Explore More. <br/>Crowd Less. <br/><em>Travel Responsibly.</em></h1>
    <p>Discover destinations with available capacity, avoid overcrowding and help protect Goa's environment and local communities.</p>
    <form className="search" onSubmit={e=>{e.preventDefault();location.hash='explore/'+encodeURIComponent(fields(e.currentTarget).q)}}>
      <input type="search" aria-label="Search destinations" name="q" maxLength="50" placeholder="Search beaches, forts and more"/><button>Explore Goa</button>
    </form><a href="#suggest">Plan a sustainable visit →</a></div><Scene/></section>
    <Stats items={summary(sites)}/><div className="row"><h2>Discover Goa</h2><a href="#explore">All destinations →</a></div>
    <Grid sites={sites.slice(0,3)}/><h2>How EcoCapacity works</h2><ol className="steps">{steps.map(s=><li key={s}>{s}</li>)}</ol>
    <Info page="sustainable"/><Info page="community"/></>
}
export function Explore({sites,initial='',date,setDate,monitor}) {
  const [filters,set] = useState({ q:initial })
  const select = (label,key,values) => <Select label={label} values={[[ '', 'Any' ],...values]} value={filters[key]||''} onChange={e=>set({...filters,[key]:e.target.value})}/>
  const unique = key=>[...new Set(sites.map(s=>s[key]))]
  const ranking = useData(filters.sort==='Recommended'?'/recommendations?'+new URLSearchParams({ ...(filters.district && {district:filters.district}), ...(date && {date}), ...(filters.category && {requiredCategory:filters.category}) }):null)
  const order = ranking.data?.map(r=>r.slug) || []
  const metric = s => ({ 'Lowest pressure':s.metrics.pressure??Infinity,'Lowest crowd':s.metrics.crowdPercent??Infinity,
    'Most seats':-seats(s),Recommended:order.indexOf(s.slug) })[filters.sort] || 0
  const visible = sites.filter(s=>s.name.toLowerCase().includes(filters.q.toLowerCase().trim()) &&
    ['category','district','status'].every(k=>!filters[k] || filters[k]===s[k]) &&
    (!filters.level || (s.metrics.level||'UNKNOWN')===filters.level) &&
    (!filters.crowd || (s.metrics.crowdPercent==null?'Unknown':s.metrics.crowdPercent>=100?'Full or over':s.metrics.crowdPercent>=60?'Busy':'Quiet')===filters.crowd) &&
    (!filters.capacity || seats(s)>=Number(filters.capacity)) && (filters.sort!=='Recommended' || order.includes(s.slug)))
    .sort((a,b)=>metric(a)-metric(b)||a.name.localeCompare(b.name))
  return <><h1>{monitor?'Crowd Monitor':'Explore Goa'}</h1><div className="filters panel">
    <label>Search destinations<input type="search" value={filters.q} onChange={e=>set({...filters,q:e.target.value})}/></label>
    {select('Category','category',unique('category'))}{select('District','district',unique('district'))}
    {select('Status','status',['open','closed'])}{select('Pressure','level',['LOW','MODERATE','HIGH','CRITICAL','UNKNOWN'])}
    {select('Crowd','crowd',['Quiet','Busy','Full or over','Unknown'])}
    <label>Minimum total seats<input type="number" min="0" onChange={e=>set({...filters,capacity:e.target.value})}/></label>
    <label>Visit date (IST)<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
    {select('Sort by','sort',['Alphabetical','Recommended','Lowest pressure','Lowest crowd','Most seats'])}
  </div>{filters.sort==='Recommended' && <Notice state={ranking}/>}
    <p>{visible.length} destinations · Latest reported observations. Visit date filters slot inventory only.</p>
    {monitor?<Chart sites={visible}/>:<Grid sites={visible}/>}</>
}
export function Portal({user,sites,regions,refresh,revision,selectVisit}) {
  if(!user) return <section className="panel"><h1>Sign in to open your portal</h1><a className="btn" href="#login">Login</a></section>
  return <div className="portal"><aside><strong>{titles[user.role]} portal</strong><a href="#explore">Explore Goa</a><a href="#monitor">Crowd Monitor</a><a href="#suggest">Alternatives</a><a href="#sustainable">Travel tips</a><button onClick={refresh}>Refresh data</button></aside>
    <div><small>Welcome · {user.email}</small><h1>{titles[user.role]} dashboard</h1>
      {user.role==='admin' && <Admin {...{sites,regions,refresh,revision}}/>}
      {user.role==='community' && <Reports {...{sites,refresh,revision}}/>}
      {user.role==='tourist' && <><History {...{sites,refresh,revision}}/><Stats items={summary(sites)}/><Alternatives selectVisit={selectVisit} sites={sites} revision={revision}/><Info page="sustainable"/></>}
    </div></div>
}
export default function App() {
  const [hash,route] = useState(location.hash)
  const [user,setUser] = useState()
  const [date,setDate] = useState('')
  const [visit,remember] = useState()
  function selectVisit(id,slot,count) {
    setDate(day(slot.start))
    remember({id,slot:slot._id,count})
    bump(n=>n+1)
  }
  const [revision,bump] = useState(0)
  const refresh = ()=>bump(n=>n+1)
  const [page='home',param=''] = (hash.slice(1)||'home').split('/')
  const [expired,warn] = useState(false)
  function session(u) { setSession(u); setUser(u) }
  const auth = useAction()
  useEffect(()=>{
    let mounted = true
    const change=()=>{route(location.hash); window.scrollTo(0,0)}
    const expire=()=>{session(null);warn(true);location.hash='login'}
    window.addEventListener('hashchange',change)
    window.addEventListener('expired',expire)
    api('/auth/me').then(u=>{if(mounted) session(u)}).catch(err=>{if(mounted){session(null);warn(err.status!==401)}})
    return ()=>{ mounted=false;window.removeEventListener('hashchange',change);window.removeEventListener('expired',expire) }
  },[])
  const filtered = ['explore','monitor','place','plan'].includes(page)
  const list = useData('/destinations?limit=50'+(date && filtered?'&date='+date:''),revision)
  const regions = useData('/regions')
  const sites = (list.data?.items||[]).map(s=>({...s,district:regions.data?.find(r=>r._id===s.regionId)?.name||'District unavailable'}))
  const place = sites.find(s=>s._id===param)
  const props = { selectVisit, visit:visit?.id===param?visit:null, user, sites, regions:regions.data, date, setDate, revision,refresh }
  function content() {
    if(user===undefined) return <p role="status">Checking session…</p>
    if(['login','register'].includes(page)) return <Auth key={page} register={page==='register'} login={u=>{session(u);warn(false);location.hash='dashboard'}}/>
    if(['community','about','sustainable'].includes(page)) return <Info page={page}/>
    if(list.error || regions.error) return <Notice state={list.error?list:regions}/>
    if(!list.data || !regions.data) return <p role="status">Loading destinations…</p>
    if(page==='dashboard') return <Portal key={user?.id} {...props}/>
    if(page==='place'||page==='plan') return place?<Destination key={param} {...props} site={place} plan={page==='plan'}/>:<p>Destination unavailable. <a href="#explore">Explore Goa</a></p>
    if(page==='suggest') return <Alternatives standalone {...props}/>
    if(page==='explore'||page==='monitor') return <Explore key={hash} {...props} monitor={page==='monitor'} initial={decodeQuery(param)}/>
    return <Home sites={sites}/>
  }
  return <><Navigation user={user} logout={()=>auth.run(async()=>{await api('/auth/logout',{});session(null);location.hash='home'})}/>
    <main><div className="strip">Demonstration data · Goa, India · Times in IST</div><Notice state={auth}/>
    {expired && <p role="alert">Session expired or unavailable. Please sign in again.</p>}{content()}</main>
    <footer><strong>EcoCapacity · K. M. Varsha</strong><a href="#about">About, privacy and limitations</a><a href="#sustainable">Responsible tourism</a><a href="https://github.com/varsha4242/EcoCapacity">GitHub ↗</a><span>Demonstration prototype · No official permits</span></footer></>
}
function decodeQuery(value) {
  try { return decodeURIComponent(value) } catch { return '' }
}
