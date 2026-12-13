// @vitest-environment jsdom
import { registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createElement as h } from 'react'
import { it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'

// Native Vitest on read-only machines does not transform JSX.
if (process.argv.some(arg=>arg.includes('viteModuleRunner=false')) || process.env.NATIVE_UI === '1') {
  const { transformSync } = await import('rolldown/utils')
  const client = new URL('../client/',import.meta.url).href
  registerHooks({ load(url,context,next) {
    if(!url.startsWith(client) || !url.endsWith('.jsx')) return next(url,context)
    const source = transformSync(fileURLToPath(url),readFileSync(new URL(url),'utf8'),{jsx:{runtime:'automatic'}}).code
    return { source, format:'module', shortCircuit:true }
  } })
}
const { Auth, Navigation, Explore, Portal } = await import('../client/App.jsx')
const { Alternatives, Destination, Booking, History } = await import('../client/Visits.jsx')
const { Reports, Admin } = await import('../client/Management.jsx')
afterEach(()=>{cleanup();vi.unstubAllGlobals();globalThis.sessionStorage.clear()})
const slot = { _id:'slot', start:'2099-05-01T03:30:00Z', end:'2099-05-01T04:30:00Z', capacity:5, reservedCount:1 }
const site = { name:'Baga', _id:'baga', slug:'baga', category:'Beach', status:'open', slots:[slot],
  district:'North Goa', capacity:3500, metrics:{ pressure:88, level:'CRITICAL', visitors:4200, confidence:85,
    observedAt:'2026-01-01T00:00:00Z', crowdPercent:120, factors:[{name:'Crowd',percent:120,weight:40,points:40}] } }
const props = { site, sites:[site], regions:[], user:{role:'tourist',id:'abc'}, refresh:vi.fn(),setDate:vi.fn() }
const click = label => fireEvent.click(screen.getByRole('button',{name:label}))
const input = (name,value) => fireEvent.change(screen.getByLabelText(name),{target:{value}})
function mock(handler) {
  vi.stubGlobal('confirm',()=>true)
  const fetch=vi.fn(async(path,init)=>{
    const [status,data]=handler(path,init)
    return {ok:status<400,status,json:async()=>data}
  })
  vi.stubGlobal('fetch',fetch)
  return fetch
}
it('validates login fields and shows invalid credentials',async()=>{
  const fetch=mock(()=>[401,{}])
  render(h(Auth,{login:vi.fn()}))
  click('Login')
  expect(fetch).not.toHaveBeenCalled()
  input('Email','guest@example.org');input('Password','wrong')
  click('Login')
  expect(await screen.findByRole('alert')).toHaveProperty('textContent',expect.stringContaining('Incorrect email'))
})
it('protects the portal and limits registration roles',()=>{
  render(h(Portal,{}));render(h(Auth,{register:true}))
  expect(screen.getByText(/Sign in to open/)).toBeTruthy()
  expect(screen.queryByRole('option',{name:'Administrator'})).toBeNull()
})
it('retries recommendations and clears filters',async()=>{
  let fail=true
  const fetch=mock(()=>fail?[500,{}]:[200,{items:[],total:0,exclusions:{'Critical pressure':2}}])
  render(h(Alternatives,{sites:[site]}))
  await screen.findByRole('alert')
  fail=false
  click('Retry')
  await screen.findByText(/Critical pressure/)
  input('Visitor count','3')
  input('Category','Beach')
  click('Search')
  await waitFor(()=>expect(fetch.mock.calls.at(-1)[0]).toContain('requiredCategory=Beach'))
  expect(fetch.mock.calls.at(-1)[0]).toContain('partySize=3')
  click('Reset')
  expect(screen.getByLabelText('Visitor count').value).toBe('1')
})
it('selects the first eligible IST day, searches again and carries the matching party into booking',async()=>{
  const early={...slot,start:'2099-04-30T18:30:00Z',end:'2099-04-30T20:30:00Z'}
  const later={...slot,_id:'later',start:'2099-05-02T03:30:00Z',end:'2099-05-02T05:30:00Z'}
  const place={...site,metrics:{...site.metrics,eligible:true,pressure:20,level:'LOW',crowdPercent:12,source:'synthetic'},
    slots:[{...slot,start:'2001-01-01T00:00:00Z'},later,early]}
  const selectVisit=vi.fn()
  const fetch=mock(path=>{
    const params=new URL(path,'http://localhost').searchParams
    const match=params.get('date')==='2099-05-02'
    return [200,match?{total:1,items:[{...place,total:70,contributions:{capacity:24},slot:{...later,seats:4}}]}:
      {items:[],total:0,exclusions:{'No future open slot':1}}]
  })
  const view=render(h(Alternatives,{sites:[place],selectVisit}))
  const date=screen.getByLabelText('Visit date (IST)')
  expect(date.value).toBe('2099-05-01')
  await screen.findByText('Change date')
  date.showPicker=vi.fn()
  click('Change date')
  expect(date.ownerDocument.activeElement).toBe(date)
  expect(date.showPicker).toHaveBeenCalled()
  input('Visit date (IST)','2099-05-02')
  input('Visitor count','2')
  input('District','North Goa')
  input('Category','Beach')
  input('Preferred category','Beach')
  click('Search')
  await screen.findByText('4 seats available')
  const query=new URL(fetch.mock.calls.at(-1)[0],'http://localhost').searchParams
  expect(Object.fromEntries(query)).toEqual({detailed:'true',date:'2099-05-02',partySize:'2',district:'North Goa',requiredCategory:'Beach',preference:'Beach'})
  const calls=fetch.mock.calls.length
  click('Search')
  await waitFor(()=>expect(fetch.mock.calls.length).toBeGreaterThan(calls))
  fireEvent.click(await screen.findByText('Plan visit'))
  expect(selectVisit).toHaveBeenCalledWith('baga',expect.objectContaining({_id:'later'}),2)
  click('Reset')
  expect(date.value).toBe('2099-05-01')
  expect(screen.getByLabelText('District').value).toBe('')
  await screen.findByText('Try 2099-05-02 (IST)')
  view.unmount()
  render(h(Booking,{...props,site:place,date:'2099-05-02',visit:{slot:'later',count:2}}))
  expect(screen.getByLabelText('Visitors').value).toBe('2')
  expect(screen.getByLabelText('Time slot').value).toBe('later')
})
it('shows role navigation',()=>{
  render(h(Navigation,{user:{role:'admin'}}))
  expect(screen.getByText('Administrator portal').hash).toBe('#dashboard')
})
it('renders destination cards and searches by name',()=>{
  render(h(Explore,{...props,date:''}))
  expect(screen.getByText('Baga').hash).toBe('#place/baga')
  input('Search destinations','elsewhere')
  expect(screen.getByText(/No matching/)).toBeTruthy()
})
it('shows detail, pressure, excess and an empty alternatives state',async()=>{
  mock(()=>[200,[]])
  render(h(Destination,props))
  expect(screen.getAllByText(/CRITICAL · 88/)).toHaveLength(2)
  expect(screen.getByText('120%')).toBeTruthy()
  expect(screen.getByText('700')).toBeTruthy()
  expect(await screen.findByText(/No suitable alternatives/)).toBeTruthy()
})
it('submits one confirmed plan and displays the reference',async()=>{
  const fetch=mock(()=>[201,{_id:'abc123',status:'active'}])
  render(h(Booking,props))
  input('Visitors','2')
  click('Confirm visit')
  expect(await screen.findByText(/abc123/)).toBeTruthy()
  expect(fetch.mock.calls[0][1].body).toBe('{"partySize":2}')
})
it('surfaces conflicts and preserves retry key',async()=>{
  const fetch=mock(()=>[409,{}])
  render(h(Booking,props))
  click('Confirm visit')
  await screen.findByText(/Capacity or booking conflict/)
  click('Confirm visit')
  await waitFor(()=>expect(fetch).toHaveBeenCalledTimes(2))
  const keys=fetch.mock.calls.map(call=>call[1].headers['Idempotency-Key'])
  expect(keys[0]).toBeTruthy()
  expect(keys[0]).toBe(keys[1])
  await screen.findByRole('alert')
})
it('cancels an upcoming plan',async()=>{
  const fetch=mock(()=>[200,[{...slot,slotId:'slot',_id:'entry',status:'active',destinationId:'baga'}]])
  render(h(History,props))
  fireEvent.click(await screen.findByText('Cancel visit'))
  await screen.findByText('Reservation cancelled')
  expect(fetch.mock.calls[1][1].method).toBe('DELETE')
})
it('submits a report and renders its timeline',async()=>{
  const fetch=mock(()=>[200,[{_id:'r',destinationId:'baga',status:'verified',verifiedAt:slot.start}]])
  render(h(Reports,props))
  await screen.findByText(/verified ·/)
  input('Description','Bin full')
  click('Submit report')
  await screen.findByText('Report submitted')
  expect(JSON.parse(fetch.mock.calls[1][1].body).description).toBe('Bin full')
})
it('shows admin inventory and validates observation input',async()=>{
  mock(()=>[200,{inventory:{reserved:2},reports:{submitted:1,verified:0,resolved:0,confirmed:0}}])
  render(h(Admin,props))
  click('Inventory')
  expect(screen.getByLabelText('Visitor capacity').value).toBe('3500')
  input('Visitors','-1')
  expect(screen.getByLabelText('Visitors').checkValidity()).toBe(false)
  await screen.findByText('Planned visitors')
})
