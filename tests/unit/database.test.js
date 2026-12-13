import { expect, it } from 'vitest'
import { databaseURI } from '../../server/config.js'
it('isolates tests and rejects a swapped or remote database', () => {
  expect(databaseURI()).toBe('mongodb://127.0.0.1:27017/ecocapacity_test')
  expect(() => databaseURI('mongodb://127.0.0.1:27017/ecocapacity')).toThrow()
  expect(() => databaseURI('mongodb://example.org/ecocapacity_test')).toThrow()
})
