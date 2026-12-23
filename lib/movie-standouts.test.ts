import { test } from 'node:test'
import assert from 'node:assert/strict'
import { standoutsFallback } from './movie-standouts.ts'

const missing = { code: 'PGRST204', message: "Could not find the 'standouts' column of 'logs' in the schema cache" }

test('before the column exists, an entry with nothing picked saves without it', () => {
  assert.equal(standoutsFallback(missing, []), 'retry')
  assert.equal(standoutsFallback(missing, undefined), 'retry')
})

test('before the column exists, picked standouts are not dropped silently', () => {
  assert.equal(standoutsFallback(missing, ['story']), 'run-sql')
})

test('other errors and successful saves are left alone', () => {
  assert.equal(standoutsFallback(null, ['story']), 'none')
  assert.equal(standoutsFallback({ message: 'duplicate key' }, []), 'none')
})
