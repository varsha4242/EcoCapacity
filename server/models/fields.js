import mongoose from 'mongoose'
import { randomUUID } from 'node:crypto'
export const prefix = process.env.NODE_ENV === 'test' ? 'test_' + randomUUID() + '_' : ''
export const model = (name, fields, indexes = []) => {
  const schema = new mongoose.Schema(fields, { timestamps: true, strict: 'throw' })
  for (const [keys, options] of indexes) schema.index(keys, options)
  return mongoose.model(name, schema, prefix + mongoose.pluralize()(name))
}
export const str = (maxlength, extra = {}) => ({ type: String, required: true, trim: true, maxlength, ...extra })
export const choice = (...values) => str(40, { enum: values })
export const num = (min = 0, max = Number.MAX_SAFE_INTEGER) => ({ type: Number, required: true, min, max, validate: Number.isFinite })
export const count = (min = 0) => ({ ...num(min), validate: Number.isSafeInteger })
export const ref = name => ({ type: mongoose.Schema.Types.ObjectId, ref: name, required: true })
export const date = { type: Date, required: true }
export const slug = str(80, { unique: true, match: /^[a-z0-9-]+$/ })
