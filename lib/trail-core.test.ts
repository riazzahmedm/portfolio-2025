import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import '../public/flythrough/trail-core.js'

type State = { i: number; t: number; alt: number; near: number; card: number }
const trailState = (globalThis as unknown as { trailState: (stops: { p: number; alt: number }[], p: number) => State }).trailState
const stops = [{ p: 0, alt: 2860 }, { p: 0.2, alt: 2610 }, { p: 0.6, alt: 4410 }, { p: 0.83, alt: 5364 }]

test('the walk starts at the first stop with no day card', () => {
  assert.deepEqual(trailState(stops, 0), { i: 0, t: 0, alt: 2860, near: 0, card: 0 })
})

test('altitude is interpolated between stops and rounded to 10 m', () => {
  assert.equal(trailState(stops, 0.4).alt, 3510)
})

test('the next day takes over once you are past 55% of the way there', () => {
  assert.equal(trailState(stops, 0.4).card, 1)
  assert.equal(trailState(stops, 0.45).card, 2)
})

test('scrolling past either end holds the end values', () => {
  assert.equal(trailState(stops, -1).alt, 2860)
  assert.equal(trailState(stops, 1).alt, 5360)
  assert.equal(trailState(stops, 1).card, 3)
})

test('the map page never uses one id twice', () => {
  const html = readFileSync(new URL('../public/flythrough/ebc.html', import.meta.url), 'utf8')
  const ids = [...html.matchAll(/\bid="([^"]+)"|\bid:\s*'([^']+)'/g)].map(m => m[1] ?? m[2])
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [])
})
