import { model, str, choice, count } from './fields.js'
export default model('User', {
  email: str(254, { lowercase: true, unique: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ }),
  passwordHash: str(256, { select: false }),
  role: choice('tourist','community','admin','business'),
  tokenVersion: { ...count(), default: 0 }
})
