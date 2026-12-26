import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stubFor, titleSize, whereLine } from './cinema-card-core.ts'

test('the stub takes the colour of where it was watched, and cream when that is unknown', () => {
  assert.equal(stubFor('netflix').bg, '#b20710')
  assert.equal(stubFor('theatre').bg, '#e9b44c')
  assert.equal(stubFor('unofficial').bg, '#f1e2bf')
  assert.equal(stubFor(null).bg, '#f1e2bf')
})

test('the stub names the theatre or the service, and never an unofficial source', () => {
  assert.equal(whereLine('theatre', 'PVR: Preston', 'IMAX'), 'PVR: Preston · IMAX')
  assert.equal(whereLine('theatre', 'PVR: Preston', null), 'PVR: Preston')
  assert.equal(whereLine('theatre', null, null), 'At the movies')
  assert.equal(whereLine('prime', null, null), 'Prime Video')
  assert.equal(whereLine('unofficial', null, null), null)
  assert.equal(whereLine(null, null, null), null)
})

test('longer titles are set smaller', () => {
  assert.ok(titleSize('Dune') > titleSize('The Banshees of Inisherin'))
  assert.ok(titleSize('The Banshees of Inisherin') > titleSize('Dr. Strangelove or: How I Learned to Stop Worrying'))
})
