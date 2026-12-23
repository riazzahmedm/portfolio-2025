import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stampPlace } from './blog-stamp-core.ts'

test('the stamp names the first tag that is a place', () => {
  assert.equal(stampPlace(['Nepal', 'Trekking', 'Himalayas']), 'Nepal')
  assert.equal(stampPlace(['Travel', 'Lonavala', 'Matheran']), 'Lonavala')
  assert.equal(stampPlace(['travel', 'karnataka', 'weekend trip']), 'karnataka')
})

test('with only general tags it uses the first one', () => {
  assert.equal(stampPlace(['Travel', 'weekend trip']), 'Travel')
})

test('with no tags the stamp has no place', () => {
  assert.equal(stampPlace([]), '')
})
