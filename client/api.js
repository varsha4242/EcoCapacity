import { useEffect, useState } from 'react'
let csrf
export function setSession(user) { csrf = user?.csrf }
export async function api(path, body, method = body ? 'POST' : 'GET', headers = {}) {
  const response = await fetch('/api'+path, { credentials: 'same-origin', method,
    headers: { ...(body && { 'Content-Type':'application/json' }), ...(csrf && method !== 'GET' && { 'X-CSRF-Token': csrf }), ...headers },
    body: JSON.stringify(body) })
  if (!response.ok) {
    if (response.status === 401 && !['/auth/login','/auth/me','/auth/signup'].includes(path)) globalThis.dispatchEvent(new Event('expired'))
    const reason = { 400:'Check the fields and dates.',401:'Please sign in again.',403:'This action is not allowed.',
      404:'Record unavailable.',409:'This request conflicts with the latest data. Refresh and check availability.',
      429:'Too many requests. Please wait a minute.' }
    throw Object.assign(Error(reason[response.status] || 'Service unavailable. Try again.'), { status: response.status })
  }
  return response.json()
}
async function read(path) {
  const result = await api(path)
  if (path.startsWith('/destinations?')) {
    for (let page=2; result.items.length < result.total; page++) {
      const next = await api(path+'&page='+page)
      if (!next.items.length) break
      result.items.push(...next.items)
    }
  }
  return result
}
export function useData(path, revision=0) {
  const [state,set] = useState({})
  const [counter,retry] = useState(0)
  useEffect(() => {
    if (!path) return
    let current = true
    set(old => old.path === path ? { ...old, error:null, refreshing:true } : {})
    read(path).then(data => { if(current) set({ path,data }) })
      .catch(error => { if(current) set({ path,error }) })
    return () => { current=false }
  },[path,revision,counter])
  return { ...(path && path===state.path ? state : {}), retry:()=>retry(n=>n+1) }
}
export function useAction() {
  const [state,set] = useState({})
  return { ...state, run: async (action) => {
    if (state.busy) return
    set({ busy:true })
    try { set({ message:await action() }) }
    catch(error) { set({ error:error.message }) }
  } }
}
export const fields = form => Object.fromEntries(new FormData(form))
export const stamp = date => new Date(date).toLocaleString('en-IN',{ timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short' })
export const day = date => new Date(+new Date(date)+19800000).toISOString().slice(0,10)
export const localNow = () => new Date(Date.now()+19800000).toISOString().slice(0,16)
export const instant = value => new Date(value+':00+05:30').toISOString()
export const remaining = slot => slot.ledgerFull ? 0 : slot.capacity-slot.reservedCount
export const seats = site => site.slots.reduce((n,s)=>n+remaining(s),0)
export const fmt = (n,suffix='') => n == null ? 'Unavailable' : Number(n.toFixed(1)).toLocaleString('en-IN')+suffix
