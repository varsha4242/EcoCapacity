import { Router } from './http-framework.js'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import jwt from 'jsonwebtoken'
import { rateLimit } from 'express-rate-limit'
import cookieParser from 'cookie-parser'
import { z } from 'zod'
import './config.js'
import { User } from './models/index.js'

const secret = process.env.JWT_SECRET
if (!secret || Buffer.byteLength(secret) < 32) throw Error('Set JWT_SECRET to a random secret of at least 32 bytes')
const production = process.env.NODE_ENV === 'production'
const origin = process.env.APP_ORIGIN || (production ? null : 'http://127.0.0.1:5173')
if (!origin || new URL(origin).origin !== origin || (production && !origin.startsWith('https://'))) throw Error('Configure APP_ORIGIN')
const cookie = { httpOnly: true, secure: production, sameSite: 'strict', path: '/api' }
const derive = promisify(scrypt)
export const api = Router()
export const id = z.string().regex(/^[a-f0-9]{24}$/)
export function fail(status) { throw Object.assign(Error(), { status }) }
export function errors(err, req, res, next) {
  if (res.headersSent) return next(err)
  const status = err.code === 11000 ? 409 :
    err instanceof z.ZodError || ['ValidationError','CastError'].includes(err.name) ? 400 : err.status
  const messages = { 400: 'Invalid request', 401: 'Authentication required', 403: 'Forbidden',
    404: 'Not found', 409: 'Conflict', 413: 'Payload too large', 429: 'Too many requests', 503: 'Unavailable' }
  res.status(messages[status] ? status : 500).json({ error: messages[status] || 'Internal error' })
}
api.use(cookieParser(), rateLimit({ windowMs: 60000, limit: 600, message: { error: 'Too many requests' } }))
api.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (!['GET','HEAD'].includes(req.method) && req.get('origin') !== origin) fail(403)
  next()
})
export const allow = (...roles) => async (req, res, next) => {
  let claims
  try { claims = jwt.verify(req.cookies.session, secret, { algorithms: ['HS256'], maxAge: '1h' }) }
  catch { fail(401) }
  if (!id.safeParse(claims.sub).success || !claims.exp || !claims.csrf) fail(401)
  const user = await User.findById(claims.sub)
  if (!user || claims.version !== user.tokenVersion) fail(401)
  if (roles.length && !roles.includes(user.role)) fail(403)
  if (!['GET','HEAD'].includes(req.method) && claims.csrf !== req.get('x-csrf-token')) fail(403)
  req.user = user
  req.csrf = claims.csrf
  next()
}
const login = z.strictObject({ email: z.string().trim().max(254).toLowerCase().email(), password: z.string().min(1).max(256) })
const signup = login.extend({ password: login.shape.password.min(12), role: z.enum(['tourist','community']).default('tourist') })
const profile = (user, csrf) => ({ id: user.id, email: user.email, role: user.role, csrf })
function issue(res, user) {
  const csrf = randomBytes(32).toString('hex')
  const token = jwt.sign({ sub: user.id, version: user.tokenVersion, csrf }, secret, { algorithm: 'HS256', expiresIn: '1h' })
  res.cookie('session', token, { ...cookie, maxAge: 3600000 }).json(profile(user, csrf))
}
api.use(['/auth/login','/auth/signup'], rateLimit({ windowMs: 60000, limit: 20, message: { error: 'Too many attempts' } }))
api.post('/auth/signup', async (req, res) => {
  const { email, password, role } = signup.parse(req.body)
  const salt = randomBytes(16).toString('hex')
  const passwordHash = salt + ':' + (await derive(password, salt, 64)).toString('hex')
  issue(res.status(201), await User.create({ email, passwordHash, role }))
})
api.post('/auth/login', async (req, res) => {
  const { email, password } = login.parse(req.body)
  const user = await User.findOne({ email }).select('+passwordHash')
  const [salt, hash] = user ? user.passwordHash.split(':') : ['missing']
  const candidate = await derive(password, salt, 64)
  if (!user || !timingSafeEqual(candidate, Buffer.from(hash, 'hex'))) fail(401)
  issue(res, user)
})
api.get('/auth/me', allow(), (req, res) => res.json(profile(req.user, req.csrf)))
api.post('/auth/logout', allow(), async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } })
  res.clearCookie('session', cookie).json({ signedOut: true })
})
