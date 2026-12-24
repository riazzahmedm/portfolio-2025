import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildAtlas, counts, curve, formatDate, journeyName, sanitizeJourney, sanitizeTravelPlace, totalKm,
  type JourneyRow, type PlaceRow, MODES, stretches, crowded, travelYears,
} from './travel-core.ts'

const place = (id: string, name: string, extra: Partial<PlaceRow> = {}): PlaceRow =>
  ({ id, name, country: 'India', lat: 10, lng: 70, status: 'visited', visited_on: null, note: null, photos: [], blog_slug: null, ...extra })

const PLACES: PlaceRow[] = [
  place('a', 'Alpha', { lat: 0, lng: 0 }),
  place('b', 'Bravo', { lat: 0, lng: 10 }),
  place('v', 'Via', { status: 'via' }),
  place('w', 'Wish', { status: 'wishlist', country: 'Japan' }),
  place('m', 'Manual', { visited_on: '2024-03-17', country: 'Nepal' }),
]
const JOURNEYS: JourneyRow[] = [
  { id: 'j2', title: null, travelled_on: '2025-07-21', legs: [{ from: 'b', to: 'a', mode: 'bus', on: '2025-07-22' }] },
  { id: 'j1', title: 'First', travelled_on: '2025-02-13', legs: [{ from: 'a', to: 'v', mode: 'flight', on: '2025-02-13' }, { from: 'v', to: 'b', mode: 'train', on: '2025-02-14' }] },
]
const byId = (atlas: ReturnType<typeof buildAtlas>) => Object.fromEntries(atlas.places.map(p => [p.id, p]))

test('visitors get no day of the month anywhere', () => {
  const atlas = buildAtlas(PLACES, JOURNEYS, false)
  assert.doesNotMatch(JSON.stringify(atlas), /\d{4}-\d{2}-\d{2}/)
  assert.equal(atlas.journeys[0].date, '2025-02')
  assert.equal(atlas.journeys[0].legs[1].on, '2025-02')
  assert.deepEqual(byId(atlas).m.dates, ['2024-03'])
})

test('the admin gets exact dates', () => {
  const atlas = buildAtlas(PLACES, JOURNEYS, true)
  assert.equal(atlas.journeys[0].date, '2025-02-13')
  assert.deepEqual(byId(atlas).b.dates, ['2025-02-14'])
})

test('journeys come oldest first, so replay order does not depend on the dates shown', () => {
  assert.deepEqual(buildAtlas(PLACES, JOURNEYS, false).journeys.map(j => j.id), ['j1', 'j2'])
})

test('arrivals are counted per place; a wishlist place has no dates', () => {
  const p = byId(buildAtlas(PLACES, JOURNEYS, false))
  assert.equal(p.a.visits, 1)
  assert.equal(p.b.visits, 1)
  assert.equal(p.w.visits, 0)
  assert.deepEqual(p.w.dates, [])
})

test('a leg to a deleted place is dropped, and a journey with no legs left is dropped', () => {
  const atlas = buildAtlas(PLACES, [{ id: 'x', title: null, travelled_on: '2025-01-05', legs: [{ from: 'a', to: 'gone', mode: 'bus', on: '2025-01-05' }] }], false)
  assert.deepEqual(atlas.journeys, [])
})

test('passed-through places are not counted', () => {
  assert.deepEqual(counts(buildAtlas(PLACES, JOURNEYS, false).places), { been: 3, toGo: 1, countries: 2 })
})

test('dates read as month and year, with the day only when it is known', () => {
  assert.equal(formatDate('2025-09'), 'Sept 2025')
  assert.equal(formatDate('2025-09-03'), '3 Sept 2025')
})

test('a journey without a title is named by its stops', () => {
  const atlas = buildAtlas(PLACES, JOURNEYS, false)
  const places = byId(atlas)
  assert.equal(journeyName(atlas.journeys[0], places), 'First')
  assert.equal(journeyName(atlas.journeys[1], places), 'Bravo → Alpha')
})

test('a route is the same line in both directions', () => {
  const [a, b] = PLACES
  assert.deepEqual(curve(a, b, 'flight'), [...curve(b, a, 'flight')].reverse())
  assert.deepEqual(curve(a, b, 'bus')[0], [0, 0])
})

test('distance is measured along the earth', () => {
  const atlas = buildAtlas(PLACES, [JOURNEYS[0]], true)
  assert.ok(Math.abs(totalKm(atlas.journeys, byId(atlas)) - 1112) < 3)
})

test('a new place needs a name and real coordinates', () => {
  assert.ok('error' in sanitizeTravelPlace({ lat: 1, lng: 1 }, true))
  assert.ok('error' in sanitizeTravelPlace({ name: 'X', lat: 91, lng: 0 }, true))
  assert.ok('error' in sanitizeTravelPlace({ name: 'X', lat: 0, lng: 'east' }, true))
  const ok = sanitizeTravelPlace({ name: '  Two   words ', lat: 1, lng: 2, hack: true }, true)
  assert.ok('value' in ok)
  assert.deepEqual(ok.value, { name: 'Two words', lat: 1, lng: 2, status: 'wishlist' })
})

test('an edit keeps only known fields, safe photo links and real dates', () => {
  const good = 'https://x.supabase.co/storage/v1/object/public/place-photos/travel/1.jpg'
  const res = sanitizeTravelPlace({ photos: [good, 'https://evil.example/a.jpg', 'javascript:1'], blog_slug: 'Bad Slug', note: '' }, false)
  assert.ok('value' in res)
  assert.deepEqual(res.value, { photos: [good], blog_slug: null, note: null })
  assert.ok('error' in sanitizeTravelPlace({ visited_on: '2025-02-30' }, false))
})

test('moving a place back to the wishlist clears its date', () => {
  const res = sanitizeTravelPlace({ status: 'wishlist' }, false)
  assert.ok('value' in res)
  assert.deepEqual(res.value, { status: 'wishlist', visited_on: null })
})

test('a journey needs a date and at least one leg between two different places', () => {
  const leg = { from: 'a', to: 'b', mode: 'bus' }
  assert.ok('error' in sanitizeJourney({ travelled_on: 'soon', legs: [leg] }))
  assert.ok('error' in sanitizeJourney({ travelled_on: '2025-01-02', legs: [] }))
  assert.ok('error' in sanitizeJourney({ travelled_on: '2025-01-02', legs: [{ ...leg, to: 'a' }] }))
  assert.ok('error' in sanitizeJourney({ travelled_on: '2025-01-02', legs: [{ ...leg, mode: 'boat' }] }))
  assert.ok('error' in sanitizeJourney({ travelled_on: '2025-01-02', legs: [{ ...leg, on: '2025-01-01' }] }))
  const ok = sanitizeJourney({ travelled_on: '2025-01-02', title: ' ', legs: [leg] })
  assert.ok('value' in ok)
  assert.deepEqual(ok.value, { travelled_on: '2025-01-02', title: null, legs: [{ from: 'a', to: 'b', mode: 'bus', on: '2025-01-02' }] })
})

test('a journey can go by car or on horseback, and walking no longer claims the horse', () => {
  const result = sanitizeJourney({ travelled_on: '2000-01-01', legs: [{ from: 'a', to: 'b', mode: 'car' }, { from: 'b', to: 'c', mode: 'horse' }] })
  assert.ok('value' in result, 'error' in result ? result.error : '')
  assert.equal(MODES.foot.name, 'On foot')
})

test('coming back to a town during one journey is still one visit', () => {
  const loop: JourneyRow = { id: 'loop', title: null, travelled_on: '2025-03-01', legs: [
    { from: 'a', to: 'b', mode: 'bus', on: '2025-03-01' }, { from: 'b', to: 'v', mode: 'bus', on: '2025-03-02' },
    { from: 'v', to: 'b', mode: 'bus', on: '2025-03-02' }, { from: 'b', to: 'v', mode: 'bus', on: '2025-03-03' }, { from: 'v', to: 'b', mode: 'bus', on: '2025-03-03' },
  ] }
  const b = byId(buildAtlas(PLACES, [loop], true)).b
  assert.deepEqual([b.visits, b.dates], [1, ['2025-03-01']])
})

test('a scooter is a way to travel, and a way this version does not know is left out rather than breaking the map', () => {
  const saved = sanitizeJourney({ travelled_on: '2000-01-01', legs: [{ from: 'a', to: 'b', mode: 'scooter' }] })
  assert.ok('value' in saved, 'error' in saved ? saved.error : '')
  const later = { id: 'n', title: null, travelled_on: '2025-04-01', legs: [{ from: 'a', to: 'b', mode: 'hovercraft', on: '2025-04-01' }, { from: 'b', to: 'a', mode: 'bus', on: '2025-04-01' }] } as unknown as JourneyRow
  assert.deepEqual(buildAtlas(PLACES, [later], false).journeys[0].legs.map(l => l.mode), ['bus'])
})

// Hill and Lake are a few kilometres from Alpha; Bravo is about 1100 km away
const NEARBY: PlaceRow[] = [...PLACES, place('h', 'Hill', { lat: 0.1, lng: 0.1 }), place('k', 'Lake', { lat: 0.2, lng: 0 })]
const around = () => byId(buildAtlas(NEARBY, [], true))
const hop = (from: string, to: string, mode: 'bus' | 'train' | 'car' | 'flight' = 'bus') => ({ from, to, mode, on: '2025-01-01' })
const shape = (legs: ReturnType<typeof hop>[]) => stretches(legs, around()).map(s => [s.close, s.legs.map(l => l.from + l.to).join(' ')])

test('a run of short hops between three or more places is watched close up, however one travels', () => {
  assert.deepEqual(shape([hop('b', 'a'), hop('a', 'h', 'train'), hop('h', 'k', 'car'), hop('k', 'a', 'car'), hop('a', 'b')]),
    [[false, 'ba'], [true, 'ah hk ka'], [false, 'ab']])
})

test('going between only two neighbouring places does not move the camera in', () => {
  assert.deepEqual(shape([hop('b', 'a'), hop('a', 'h'), hop('h', 'a'), hop('a', 'b')]), [[false, 'ba ah ha ab']])
})

test('a place with two or more neighbours is crowded', () => {
  const p = around()
  assert.equal(crowded(p.a, Object.values(p)), true)
  assert.equal(crowded(p.b, Object.values(p)), false)
})

test('the years travelled, newest first, each once', () => {
  const on = (day: string, id: string): JourneyRow => ({ id, title: null, travelled_on: day, legs: [{ from: 'a', to: 'b', mode: 'bus', on: day }] })
  const atlas = buildAtlas(PLACES, [on('2025-03-01', 'x'), on('2023-12-05', 'y'), on('2025-11-09', 'z')], false)
  assert.deepEqual(travelYears(atlas.journeys), ['2025', '2023'])
})
