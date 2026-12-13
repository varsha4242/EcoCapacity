import { existsSync } from 'node:fs'
if (process.env.NODE_ENV !== 'test' && existsSync('.env')) process.loadEnvFile()
export function databaseURI(uri = process.env.MONGODB_URI) {
  const expected = 'mongodb://127.0.0.1:27017/ecocapacity' + (process.env.NODE_ENV === 'test' ? '_test' : '')
  if (uri !== undefined && uri !== expected) throw new Error('Unexpected MongoDB target')
  return expected
}
