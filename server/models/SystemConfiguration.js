import { model, count, num } from './fields.js'
export default model('SystemConfiguration', {
  version: { ...count(1), unique: true },
  litresPerVisitor: num(),
  kgPerVisitor: num(),
  decayHours: num(0.01),
  minimumConfidence: num(0,100),
  syntheticQuality: num(0,100)
})
