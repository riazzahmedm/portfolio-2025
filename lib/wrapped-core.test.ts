import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filmsOnly } from './wrapped-core.ts'

test('Wrapped counts films only, never series or episodes', () => {
  const logs = [{ type: 'movie', title: 'Dune' }, { type: 'series', title: 'Dark' }, { type: 'episode', title: 'Dark S01E01' }]
  assert.deepEqual(filmsOnly(logs).map(l => l.title), ['Dune'])
})
