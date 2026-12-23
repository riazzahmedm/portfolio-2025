import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stubKind, stubWhere, stubDate, vibeInk } from './movie-stub-core.ts'

const none = { platformLabel: null, placeName: null, formatLabel: null, timingLabel: null }

test('each service gets its own stub colour; unofficial and unknown stay plain', () => {
  for (const p of ['theatre', 'netflix', 'prime', 'apple', 'hotstar', 'mubi', 'youtube']) assert.equal(stubKind(p), p)
  for (const p of ['unofficial', 'something-new', 'toString', null]) assert.equal(stubKind(p), 'plain')
})

test('a theatre stub names the theatre, then the format and show time', () => {
  assert.deepEqual(stubWhere({ ...none, platform: 'theatre', platformLabel: 'Theatre', placeName: 'PVR: Preston', formatLabel: 'IMAX', timingLabel: 'Night' }), ['PVR: Preston', 'IMAX, night show'])
  assert.deepEqual(stubWhere({ ...none, platform: 'theatre', platformLabel: 'Theatre', placeName: 'Prasads', timingLabel: 'Morning' }), ['Prasads', 'morning show'])
  assert.deepEqual(stubWhere({ ...none, platform: 'theatre', platformLabel: 'Theatre' }), ['Theatre'])
})

test('a home stub names the service, says nothing for an unofficial copy, and invents nothing', () => {
  assert.deepEqual(stubWhere({ ...none, platform: 'netflix', platformLabel: 'Netflix' }), ['Netflix'])
  assert.deepEqual(stubWhere({ ...none, platform: 'unofficial', platformLabel: 'Unofficial' }), [])
  assert.deepEqual(stubWhere({ ...none, platform: null }), [])
  assert.deepEqual(stubWhere({ ...none, platform: 'something-new' }), [])
})

test('the watch date shows the year only when it is not this year', () => {
  assert.equal(stubDate('2026-12-20', 2026), '20 Dec')
  assert.equal(stubDate('2025-01-05', 2026), '5 Jan ’25')
  assert.equal(stubDate('', 2026), '')
})

test('every vibe has an ink dark enough to stamp on cream; unknown vibes have none', () => {
  for (const v of ['masterpiece', 'loved', 'solid', 'fine', 'painful']) assert.match(vibeInk(v) ?? '', /^#[0-9a-f]{6}$/)
  assert.equal(vibeInk('nope'), null)
  assert.equal(vibeInk('toString'), null)
})
