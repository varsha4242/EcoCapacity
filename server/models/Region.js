import { model, str, slug } from './fields.js'
export default model('Region', {
  slug,
  name: str(80)
})
