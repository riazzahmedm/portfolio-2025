import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildStory, fitGrid, screensFor, type StoryLog } from './wrapped-story-core.ts'

let n = 0
const film = (over: Partial<StoryLog>): StoryLog => {
  n += 1
  return {
    tmdb_id: n, title: `Film ${n}`, poster_url: `https://image.tmdb.org/t/p/w500/p${n}.jpg`, watched_on: '2026-03-02',
    created_at: `2026-03-02T00:00:${String(n % 60).padStart(2, '0')}Z`, runtime: 120, genres: [], vibe: null, rewatch: false,
    platform: null, place: null, collection: null, ...over,
  }
}

test('a year with no films has no story', () => {
  assert.equal(buildStory([film({ watched_on: '2025-01-01' })], '2026'), null)
})

test('counts only the asked year: films, hours (105 minutes when unknown) and the weekday', () => {
  const s = buildStory([
    film({ watched_on: '2026-03-02', runtime: 135 }),   // a Monday
    film({ watched_on: '2026-03-08', runtime: null }),  // a Sunday
    film({ watched_on: '2026-03-08', runtime: 0 }),
    film({ watched_on: '2025-03-08' }),
  ], '2026')!
  assert.equal(s.films, 3)
  assert.equal(s.hours, 6)   // 135 + 105 + 105 = 345 minutes
  assert.deepEqual(s.days, [1, 0, 0, 0, 0, 0, 2])
})

test('a double bill is two parts of one series on one day, the theatre one first', () => {
  const at = { platform: 'theatre', place: { name: 'Prasads Multiplex' } }
  const s = buildStory([
    film({ title: 'Ring: Part Two', collection: 'Ring Collection', watched_on: '2026-05-01', platform: 'prime' }),
    film({ title: 'Ring', collection: 'Ring Collection', watched_on: '2026-05-01', platform: 'prime' }),
    film({ title: 'Dune: Part Two', collection: 'Dune Collection', watched_on: '2026-02-01', ...at }),
    film({ title: 'Dune', collection: 'Dune Collection', watched_on: '2026-02-01', ...at }),
  ], '2026')!
  assert.equal(s.highlight?.kind, 'double')
  assert.equal(s.highlight?.kind === 'double' && s.highlight.name, 'DUNE 1+2')
  assert.equal(s.highlight?.kind === 'double' && s.highlight.caption, 'at Prasads')
  assert.equal(s.highlight?.posters.length, 2)
})

test('parts without numbers are shown as two, and a streamed pair is captioned by its date, never its source', () => {
  const s = buildStory([
    film({ title: 'Con Air', collection: 'Nic Collection', watched_on: '2026-07-25', platform: 'unofficial' }),
    film({ title: 'The Rock', collection: 'Nic Collection', watched_on: '2026-07-25', platform: 'unofficial' }),
  ], '2026')!
  assert.equal(s.highlight?.kind === 'double' && s.highlight.name, 'NIC ×2')
  assert.equal(s.highlight?.kind === 'double' && s.highlight.caption, 'on 25 July')
})

test('without a double bill it shows the latest of the biggest days, and nothing when no day had two', () => {
  const s = buildStory([
    film({ watched_on: '2026-01-11' }), film({ watched_on: '2026-01-11' }),
    film({ watched_on: '2026-04-04' }), film({ watched_on: '2026-04-04' }),
    film({ watched_on: '2026-06-06' }),
  ], '2026')!
  assert.equal(s.highlight?.kind, 'most')
  assert.equal(s.highlight?.kind === 'most' && s.highlight.count, 2)
  assert.equal(s.highlight?.kind === 'most' && s.highlight.caption, 'on 4 April')
  assert.equal(buildStory([film({})], '2026')!.highlight, null)
})

test('genres leave Drama out, keep the top eight, and each gets its own poster, a great film first', () => {
  const plain = film({ genres: ['Comedy', 'Drama'] })
  const great = film({ genres: ['Comedy', 'Action'], vibe: 'masterpiece' })
  const other = film({ genres: ['Action'] })
  const s = buildStory([plain, great, other, film({ genres: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] })], '2026')!
  assert.equal(s.genres.length, 8)
  assert.ok(!s.genres.some(g => g.name === 'Drama'))
  assert.deepEqual(s.genres.slice(0, 2).map(g => [g.name, g.count]), [['Comedy', 2], ['Action', 2]])
  assert.equal(s.genres[0].poster, great.poster_url)
  assert.equal(s.genres[1].poster, other.poster_url)   // the great film is already used by Comedy
})

test('first and last go by date, then by when they were logged', () => {
  const s = buildStory([
    film({ title: 'Late', watched_on: '2026-12-26' }),
    film({ title: 'Second', watched_on: '2026-01-03', created_at: '2026-01-03T20:00:00Z' }),
    film({ title: 'First', watched_on: '2026-01-03', created_at: '2026-01-03T10:00:00Z' }),
  ], '2026')!
  assert.deepEqual(s.ends.map(e => [e.title, e.date]), [['First', '3 January'], ['Late', '26 December']])
})

test('the busiest month, and the longest run of days even across a month', () => {
  const s = buildStory(['2026-07-30', '2026-07-31', '2026-08-01', '2026-08-01', '2026-08-02', '2026-09-10'].map(d => film({ watched_on: d })), '2026')!
  assert.deepEqual(s.busiest, { name: 'August', count: 3 })
  assert.equal(s.months[7], 3)
  assert.deepEqual(s.streak, { days: 4, from: '30 July', to: '2 August' })
})

test('rewatches, This is Cinema and loved list each film once and count the times', () => {
  const twice = { tmdb_id: 900, title: 'Again' }
  const s = buildStory([
    film({ ...twice, vibe: 'masterpiece', rewatch: true }), film({ ...twice, vibe: 'masterpiece', rewatch: true }),
    film({ vibe: 'loved' }), film({ tmdb_id: 901, title: 'Same name', vibe: 'loved' }), film({ tmdb_id: 902, title: 'Same name', vibe: 'loved' }),
  ], '2026')!
  assert.equal(s.rewatches, 2)
  assert.deepEqual(s.rewatched.map(f => [f.title, f.times]), [['Again', 2]])
  assert.deepEqual(s.cinema.map(f => [f.title, f.times]), [['Again', 2]])
  assert.equal(s.loved.length, 3)   // two different films may share a name
  assert.equal(s.lovedTimes, 3)
})

test('screens with nothing to show are left out', () => {
  assert.deepEqual(screensFor(buildStory([film({})], '2026')!), ['time', 'year', 'end'])
  const full = buildStory([film({ genres: ['Comedy'], vibe: 'masterpiece', rewatch: true })], '2026')!
  assert.deepEqual(screensFor(full), ['time', 'genres', 'year', 'rewatches', 'cinema', 'end'])
})

test('posters are as big as the space allows', () => {
  assert.deepEqual(fitGrid(11, 920, 1140, 20), { cols: 4, w: 215, h: 323 })
  assert.deepEqual(fitGrid(19, 920, 1140, 20), { cols: 5, w: 168, h: 252 })
  const many = fitGrid(300, 920, 1230, 6)
  assert.ok(Math.ceil(300 / many.cols) * (many.h + 6) - 6 <= 1230)
})
