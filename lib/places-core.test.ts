import test from 'node:test'
import assert from 'node:assert/strict'
import {
  timingForHour, sanitizeVisit, mergeTimeline, pageAfter, groupByMonth, placeStats, theatreStats, canWishlist, visitsNotReady, matchesQuery, rankPlaces, onThisDay, headerStamps, punches,
  type TimelineEntry, type PlaceRank,
} from './places-core.ts'

const place = { id: 'p1', kind: 'cafe', name: 'Roast Lab', city: 'Hyderabad', area: null }
function entry(id: string, date: string, extra: Partial<TimelineEntry> = {}): TimelineEntry {
  return {
    id, source: 'visit', date, createdAt: `${date}T10:00:00Z`, place, vibe: null, timing: null, spend: null,
    note: null, photos: [], mustOrder: [], ...extra,
  }
}

test('timingForHour maps the day into four timings', () => {
  const cases: [number, string][] = [[5, 'morning'], [11, 'morning'], [12, 'afternoon'], [16, 'afternoon'], [17, 'evening'], [20, 'evening'], [21, 'night'], [0, 'night'], [4, 'night']]
  for (const [h, want] of cases) assert.equal(timingForHour(h), want, `hour ${h}`)
})

test('sanitizeVisit requires place and a real date when creating', () => {
  assert.ok('error' in sanitizeVisit({ visited_on: '2026-11-10' }, true))
  assert.ok('error' in sanitizeVisit({ place_id: 'p1', visited_on: '2026-13-40' }, true))
  assert.ok('value' in sanitizeVisit({ place_id: 'p1', visited_on: '2026-11-10' }, true))
})

test('sanitizeVisit keeps spend 0 and nulls bad spend, vibe and timing', () => {
  const ok = (b: Record<string, unknown>) => (sanitizeVisit({ place_id: 'p1', visited_on: '2026-11-10', ...b }, true) as { value: Record<string, unknown> }).value
  assert.equal(ok({ spend_per_head: 0 }).spend_per_head, 0)
  assert.equal(ok({ spend_per_head: '-5' }).spend_per_head, null)
  assert.equal(ok({ spend_per_head: 'abc' }).spend_per_head, null)
  assert.equal(ok({ vibe: 'bogus' }).vibe, null)
  assert.equal(ok({ timing: 'noon' }).timing, null)
})

test('sanitizeVisit caps and cleans lists', () => {
  const v = (sanitizeVisit({
    place_id: 'p1', visited_on: '2026-11-10',
    must_order: Array.from({ length: 20 }, (_, i) => (i === 0 ? '  Filter coffee  ' : i === 1 ? '   ' : `dish ${i}`)),
    photos: [...Array.from({ length: 9 }, (_, i) => `https://x.test/${i}.jpg`), 'javascript:alert(1)'],
  }, true) as { value: { must_order: string[]; photos: string[] } }).value
  assert.equal(v.must_order.length, 12)
  assert.equal(v.must_order[0], 'Filter coffee')
  assert.ok(!v.must_order.includes(''))
  assert.equal(v.photos.length, 8)
  assert.ok(v.photos.every(u => u.startsWith('http')))
})

test('sanitizeVisit patch returns only the fields sent', () => {
  const r = sanitizeVisit({ note: 'x' }, false) as { value: Record<string, unknown> }
  assert.deepEqual(Object.keys(r.value), ['note'])
})

test('mergeTimeline orders newest first and keeps same-day visits', () => {
  const merged = mergeTimeline([entry('a', '2026-11-10'), entry('b', '2026-11-02')], [entry('t', '2026-11-10', { source: 'theatre', createdAt: '2026-11-10T20:00:00Z' })])
  assert.deepEqual(merged.map(e => e.id), ['t', 'a', 'b'])
})

test('mergeTimeline orders a single day night, evening, afternoon, morning, then entries with no time', () => {
  const day = (id: string, timing: TimelineEntry['timing'], createdAt: string, source: TimelineEntry['source'] = 'visit') =>
    entry(id, '2026-11-08', { timing, createdAt, source })
  const merged = mergeTimeline(
    [day('morning', 'morning', '2026-11-08T09:00:00Z'), day('night', 'night', '2026-11-08T08:00:00Z'), day('none-old', null, '2026-11-08T07:00:00Z'), day('evening', 'evening', '2026-11-08T10:00:00Z'), day('afternoon', 'afternoon', '2026-11-08T11:00:00Z')],
    [day('none-new', null, '2026-11-08T12:00:00Z', 'theatre')],
  )
  assert.deepEqual(merged.map(e => e.id), ['night', 'evening', 'afternoon', 'morning', 'none-new', 'none-old'])
})

test('mergeTimeline keeps newer days first whatever the time of day', () => {
  const merged = mergeTimeline([entry('old-night', '2026-11-01', { timing: 'night' }), entry('new-morning', '2026-11-02', { timing: 'morning' })], [])
  assert.deepEqual(merged.map(e => e.id), ['new-morning', 'old-night'])
})

test('mergeTimeline puts two visits at the same time of day newest-logged first', () => {
  const merged = mergeTimeline([entry('a', '2026-11-08', { timing: 'evening', createdAt: '2026-11-08T10:00:00Z' }), entry('b', '2026-11-08', { timing: 'evening', createdAt: '2026-11-08T12:00:00Z' })], [])
  assert.deepEqual(merged.map(e => e.id), ['b', 'a'])
})

test('mergeTimeline drops theatre rows with no place', () => {
  const orphan = entry('o', '2026-11-09', { source: 'theatre', place: { ...place, id: '' } })
  assert.deepEqual(mergeTimeline([], [orphan]), [])
})

test('pageAfter pages without gaps or repeats across a same-day boundary', () => {
  const sorted = mergeTimeline([entry('1', '2026-11-10'), entry('2', '2026-11-08', { createdAt: '2026-11-08T12:00:00Z' }), entry('3', '2026-11-08', { createdAt: '2026-11-08T09:00:00Z' }), entry('4', '2026-11-05'), entry('5', '2026-11-01')], [])
  const first = pageAfter(sorted, null, 2)
  const second = pageAfter(sorted, first.next, 2)
  const third = pageAfter(sorted, second.next, 2)
  assert.deepEqual([...first.items, ...second.items, ...third.items].map(e => e.id), ['1', '2', '3', '4', '5'])
  assert.equal(third.next, null)
  assert.deepEqual(pageAfter(sorted, 'visit:nope', 2).items.map(e => e.id), ['1', '2'])
})

test('groupByMonth groups in order with a readable label', () => {
  const g = groupByMonth([entry('a', '2026-11-10'), entry('b', '2026-11-02'), entry('c', '2026-10-30')])
  assert.deepEqual(g.map(x => [x.month, x.label, x.entries.length]), [['2026-11', 'November 2026', 2], ['2026-10', 'October 2026', 1]])
})

test('placeStats averages only visits with a spend and counts zero', () => {
  const s = placeStats([entry('a', '2026-11-10', { spend: 350 }), entry('b', '2026-11-09', { spend: 0 }), entry('c', '2026-11-08')])
  assert.equal(s.visits, 3)
  assert.equal(s.avgSpend, 175)
})

test('placeStats has no average when nothing has a spend, and handles no visits', () => {
  assert.equal(placeStats([entry('a', '2026-11-10')]).avgSpend, null)
  assert.deepEqual(placeStats([]), { visits: 0, avgSpend: null, usualVibe: null })
})

test('placeStats usual vibe is the most common, ties go to the newest', () => {
  const v = (id: string, d: string, vibe: 'loved' | 'good') => entry(id, d, { vibe })
  assert.equal(placeStats([v('a', '2026-11-10', 'loved'), v('b', '2026-11-09', 'good'), v('c', '2026-11-08', 'good'), v('d', '2026-11-07', 'loved')]).usualVibe, 'loved')
  assert.equal(placeStats([v('a', '2026-11-10', 'good'), v('b', '2026-11-09', 'loved')]).usualVibe, 'good')
})

test('theatreStats ignores logs without a format or vibe', () => {
  const s = theatreStats([{ screen_format: 'imax', theatre_vibe: null }, { screen_format: null, theatre_vibe: null }, { screen_format: 'imax', theatre_vibe: null }, { screen_format: 'barco', theatre_vibe: null }])
  assert.deepEqual(s, { visits: 4, usualFormat: 'imax', usualVibe: null })
})

test('canWishlist only allows unvisited places of a loggable kind', () => {
  assert.equal(canWishlist({ kind: 'cafe' }, 0), true)
  assert.equal(canWishlist({ kind: 'cafe' }, 1), false)
  assert.equal(canWishlist({ kind: 'theatre' }, 0), false)
  assert.equal(canWishlist({ kind: 'spa' }, 0), false)
})

test('visitsNotReady spots a missing table or column only', () => {
  assert.equal(visitsNotReady({ code: '42P01', message: 'relation "place_visits" does not exist' }), true)
  assert.equal(visitsNotReady({ code: '42703', message: 'column places.wishlisted_at does not exist' }), true)
  assert.equal(visitsNotReady({ code: '23505', message: 'duplicate key' }), false)
  assert.equal(visitsNotReady({ code: '42703', message: 'column logs.some_typo does not exist' }), false)
  assert.equal(visitsNotReady({ code: '42P01', message: 'relation "orders" does not exist' }), false)
  assert.equal(visitsNotReady({ message: "Could not find the 'theatre_vibe' column of 'logs' in the schema cache" }), true)
  assert.equal(visitsNotReady({ code: '42703', message: 'column "theatre_timing" of relation "logs" does not exist' }), true)
  assert.equal(visitsNotReady(undefined), false)
})

test('matchesQuery finds a visit by place, area, kind, note or dish, case-insensitively', () => {
  const e = entry('a', '2026-05-01', { place: { ...place, name: 'Pista House', area: 'Gachibowli', kind: 'restaurant' }, note: 'Best haleem', mustOrder: ['Zafrani Mutton Biryani'] })
  for (const q of ['pista', 'GACHI', 'restaurant', 'haleem', 'biryani', 'hyderabad']) assert.equal(matchesQuery(e, q), true, q)
  assert.equal(matchesQuery(e, 'sushi'), false)
})

test('matchesQuery needs every word, in any order, and an empty query matches everything', () => {
  const e = entry('a', '2026-05-01', { place: { ...place, name: 'Pista House', area: 'Gachibowli', kind: 'restaurant' } })
  assert.equal(matchesQuery(e, 'gachibowli pista'), true)
  assert.equal(matchesQuery(e, 'pista kukatpally'), false)
  assert.equal(matchesQuery(e, '   '), true)
})

test('matchesQuery finds a theatre visit by its movie title', () => {
  const e = entry('t', '2026-05-01', { source: 'theatre', place: { ...place, kind: 'theatre', name: 'AAA Cinemas' }, movie: { id: 'm', title: 'The Odyssey', posterUrl: null, format: 'imax' } })
  assert.equal(matchesQuery(e, 'odyssey'), true)
  assert.equal(matchesQuery(e, 'aaa'), true)
})

test('rankPlaces ranks by visits, then by the most recent visit, and summarises each place', () => {
  const a = { ...place, id: 'a', name: 'Alpha' }, b = { ...place, id: 'b', name: 'Beta' }, c = { ...place, id: 'c', name: 'Gamma' }
  const ranks = rankPlaces([
    entry('1', '2026-01-01', { place: a, spend: 100, vibe: 'loved' }), entry('2', '2026-03-01', { place: a, spend: 300, vibe: 'loved' }),
    entry('3', '2026-02-01', { place: b }), entry('4', '2026-04-01', { place: c }),
  ])
  assert.deepEqual(ranks.map(r => [r.place.name, r.visits]), [['Alpha', 2], ['Gamma', 1], ['Beta', 1]])
  assert.equal(ranks[0].avgSpend, 200)
  assert.equal(ranks[0].usualVibe, 'loved')
  assert.equal(ranks[0].lastDate, '2026-03-01')
})

test('onThisDay finds earlier years on the same day, newest year first, and never this year', () => {
  const rows = [entry('1', '2025-11-17'), entry('2', '2024-11-17'), entry('3', '2026-11-17'), entry('4', '2025-11-18')]
  assert.deepEqual(onThisDay(rows, '11-17', 2026).map(r => [r.id, r.yearsAgo]), [['1', 1], ['2', 2]])
  assert.deepEqual(onThisDay(rows, '01-01', 2026), [])
})

// ── Diary header and punch cards ─────────────────────────────────────────────

const rankOf = (id: string, lastDate: string): PlaceRank => ({
  place: { id, kind: 'cafe', name: id, city: null, area: null }, visits: 1, lastDate, avgSpend: null, usualVibe: null,
})

test('header stamps run from the oldest latest-visit to the newest', () => {
  const { stamps, more } = headerStamps([rankOf('b', '2026-05-01'), rankOf('c', '2026-12-01'), rankOf('a', '2023-01-01')], 17)
  assert.deepEqual(stamps.map(p => p.id), ['a', 'b', 'c'])
  assert.equal(more, 0)
})

test('header stamps keep only the most recently visited places and count the rest', () => {
  const { stamps, more } = headerStamps([rankOf('old', '2022-01-01'), rankOf('new', '2026-01-01'), rankOf('mid', '2024-01-01')], 2)
  assert.deepEqual(stamps.map(p => p.id), ['mid', 'new'])
  assert.equal(more, 1)
})

test('a punch card holds ten, grows in tens and stops at thirty', () => {
  assert.deepEqual(punches(1),  { filled: 1,  empty: 9 })
  assert.deepEqual(punches(10), { filled: 10, empty: 0 })
  assert.deepEqual(punches(12), { filled: 12, empty: 8 })
  assert.deepEqual(punches(80), { filled: 30, empty: 0 })
})
