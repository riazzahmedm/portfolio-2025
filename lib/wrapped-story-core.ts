// The numbers behind the Wrapped story video. Imports nothing, so it runs under node --test and in the browser.

export interface StoryLog {
  tmdb_id:     number | null
  title:       string
  poster_url:  string | null
  watched_on:  string          // ISO date
  created_at:  string
  runtime:     number | null
  genres:      string[] | null
  vibe:        string | null
  rewatch:     boolean
  platform:    string | null
  place?:      { name: string } | null
  collection:  string | null
}

export interface StoryFilm { title: string; poster: string | null; times: number }

/** The second small card on the first screen. Its caption never names where a film was streamed from. */
export type Highlight =
  | { kind: 'double'; name: string; caption: string; posters: (string | null)[] }
  | { kind: 'most'; count: number; caption: string; posters: (string | null)[] }

export interface Story {
  year:       string
  films:      number
  hours:      number
  days:       number[]   // Monday to Sunday
  highlight:  Highlight | null
  genres:     { name: string; count: number; poster: string | null }[]
  ends:       { title: string; date: string; poster: string | null }[]   // the first film, then the latest
  months:     number[]   // January to December
  busiest:    { name: string; count: number }
  streak:     { days: number; from: string; to: string }
  rewatches:  number
  rewatched:  StoryFilm[]
  cinema:     StoryFilm[]
  loved:      StoryFilm[]
  lovedTimes: number
}

export type ScreenKey = 'time' | 'genres' | 'year' | 'rewatches' | 'cinema' | 'end'

const MONTHS = 'January February March April May June July August September October November December'.split(' ')
const TYPICAL_MINUTES = 105
const DAY_MS = 86_400_000

const sayDate = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`
const oldestFirst = (a: StoryLog, b: StoryLog) => a.watched_on.localeCompare(b.watched_on) || a.created_at.localeCompare(b.created_at)

/** Each film once, in the order given, with how many times it appears. */
function distinct(logs: StoryLog[]): StoryFilm[] {
  const seen = new Map<string, StoryFilm>()
  for (const l of logs) {
    const key = String(l.tmdb_id ?? l.title)
    const film = seen.get(key) ?? { title: l.title, poster: null, times: 0 }
    film.times += 1
    film.poster ??= l.poster_url
    seen.set(key, film)
  }
  return [...seen.values()]
}

function byDay(logs: StoryLog[]): [string, StoryLog[]][] {
  const days = new Map<string, StoryLog[]>()
  for (const l of logs) days.set(l.watched_on, [...(days.get(l.watched_on) ?? []), l])
  return [...days].sort((a, b) => a[0].localeCompare(b[0]))
}

/** "Part Two", "Part 2", "Chapter II" or a trailing number; a title without one is the first part. */
function partNumber(title: string): number {
  const words: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, i: 1, ii: 2, iii: 3, iv: 4, v: 5 }
  const found = /(?:part|chapter|vol\.?|volume)\s+(\w+)\s*$/i.exec(title)?.[1] ?? /\s(\d|II|III|IV)\s*$/.exec(title)?.[1]
  if (!found) return 1
  return words[found.toLowerCase()] ?? (Number(found) || 1)
}

/** Two films of one series on one day. A theatre pair wins over a streamed one, then the later day. */
function doubleBill(logs: StoryLog[]): Highlight | null {
  let best: { pair: StoryLog[]; inTheatre: boolean } | null = null
  for (const [, ls] of byDay(logs)) {
    for (const first of ls) {
      const second = first.collection ? ls.find(l => l.collection === first.collection && l.title !== first.title) : undefined
      if (!second) continue
      const pair = [first, second].sort((a, b) => partNumber(a.title) - partNumber(b.title))
      const inTheatre = pair.every(l => l.platform === 'theatre' && l.place?.name && l.place.name === pair[0].place?.name)
      if (!best || inTheatre || !best.inTheatre) best = { pair, inTheatre }
      break
    }
  }
  if (!best) return null
  const [a, b] = best.pair
  const series = a.collection!.replace(/\s*(\(.*\))?\s*collection\s*$/i, '').toUpperCase()
  const numbered = partNumber(a.title) !== partNumber(b.title)
  return {
    kind: 'double',
    name: numbered ? `${series} ${partNumber(a.title)}+${partNumber(b.title)}` : `${series} ×2`,
    caption: best.inTheatre ? `at ${a.place!.name.replace(/\s+(Multiplex|Cinemas)$/i, '')}` : `on ${sayDate(a.watched_on)}`,
    posters: [a.poster_url, b.poster_url],
  }
}

/** The latest of the days with the most films, when some day had at least two. */
function biggestDay(logs: StoryLog[]): Highlight | null {
  const days = byDay(logs)
  const count = Math.max(...days.map(([, ls]) => ls.length))
  if (count < 2) return null
  const [date, ls] = days.filter(([, l]) => l.length === count).at(-1)!
  return { kind: 'most', count, caption: `on ${sayDate(date)}`, posters: ls.slice(0, 3).map(l => l.poster_url) }
}

function topGenres(logs: StoryLog[]): Story['genres'] {
  const counts = new Map<string, number>()
  for (const l of logs) for (const g of l.genres ?? []) if (g && g !== 'Drama') counts.set(g, (counts.get(g) ?? 0) + 1)
  const rank = (l: StoryLog) => (l.vibe === 'masterpiece' ? 0 : l.vibe === 'loved' ? 1 : 2)
  const used = new Set<string>()
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, count]) => {
    const pick = logs.filter(l => l.genres?.includes(name) && l.poster_url && !used.has(l.title)).sort((a, b) => rank(a) - rank(b))[0]
    if (pick) used.add(pick.title)
    return { name, count, poster: pick?.poster_url ?? null }
  })
}

function longestStreak(logs: StoryLog[]): Story['streak'] {
  const dates = byDay(logs).map(([d]) => d)
  let run = [dates[0]], best = run
  for (let i = 1; i < dates.length; i++) {
    run = Date.parse(dates[i]) - Date.parse(dates[i - 1]) === DAY_MS ? [...run, dates[i]] : [dates[i]]
    if (run.length > best.length) best = run
  }
  return { days: best.length, from: sayDate(best[0]), to: sayDate(best[best.length - 1]) }
}

export function buildStory(all: StoryLog[], year: string): Story | null {
  const logs = all.filter(l => l.watched_on.startsWith(`${year}-`))
  if (!logs.length) return null
  const days = [0, 0, 0, 0, 0, 0, 0], months = Array<number>(12).fill(0)
  for (const l of logs) {
    days[(new Date(`${l.watched_on}T00:00:00Z`).getUTCDay() + 6) % 7] += 1
    months[Number(l.watched_on.slice(5, 7)) - 1] += 1
  }
  const busiest = months.lastIndexOf(Math.max(...months))
  const ordered = [...logs].sort(oldestFirst)
  const rewatched = logs.filter(l => l.rewatch), loved = logs.filter(l => l.vibe === 'loved')
  return {
    year,
    films: logs.length,
    hours: Math.round(logs.reduce((sum, l) => sum + (l.runtime && l.runtime > 0 ? l.runtime : TYPICAL_MINUTES), 0) / 60),
    days,
    highlight: doubleBill(logs) ?? biggestDay(logs),
    genres: topGenres(logs),
    ends: [ordered[0], ordered[ordered.length - 1]].map(l => ({ title: l.title, date: sayDate(l.watched_on), poster: l.poster_url })),
    months,
    busiest: { name: MONTHS[busiest], count: months[busiest] },
    streak: longestStreak(logs),
    rewatches: rewatched.length,
    rewatched: distinct(rewatched),
    cinema: distinct(logs.filter(l => l.vibe === 'masterpiece')),
    loved: distinct(loved),
    lovedTimes: loved.length,
  }
}

/** The screens in playing order, without the ones that would be empty. The closing card always plays. */
export function screensFor(s: Story): ScreenKey[] {
  return (['time', 'genres', 'year', 'rewatches', 'cinema', 'end'] as const).filter(key =>
    (key !== 'genres' || s.genres.length > 0) && (key !== 'rewatches' || s.rewatches > 0) && (key !== 'cinema' || s.cinema.length > 0))
}

/** The grid of 2:3 posters that makes each one as large as it can be inside the area. */
export function fitGrid(n: number, areaW: number, areaH: number, gap: number): { cols: number; w: number; h: number } {
  let best = { cols: 3, w: 0, h: 0 }
  for (let cols = 3; cols <= 40; cols++) {
    const rows = Math.max(1, Math.ceil(n / cols))
    const w = Math.floor(Math.min((areaW - (cols - 1) * gap) / cols, (areaH - (rows - 1) * gap) / rows / 1.5))
    if (w > best.w) best = { cols, w, h: Math.round(w * 1.5) }
  }
  return best
}
