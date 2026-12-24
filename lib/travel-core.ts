// Pure logic for the travel map (/travel). No imports, so the tests can load it directly.

export const MODES = {
  flight: { name: 'Flight',           color: '#a5302a', dash: [3, 2],          width: 1.8, bulge: 0.17 },
  bus:    { name: 'Bus or road',      color: '#8a5a22', dash: null,            width: 1.8, bulge: -0.03 },
  car:    { name: 'Car',              color: '#2f6b6a', dash: null,            width: 1.8, bulge: 0.08 },
  scooter:{ name: 'Scooter',          color: '#8a3d6b', dash: [3, 1],          width: 2.2, bulge: 0.12 },
  train:  { name: 'Train',            color: '#2b2118', dash: null,            width: 1.4, bulge: -0.15 },
  foot:   { name: 'On foot',          color: '#4d6b34', dash: [0.1, 2],        width: 3,   bulge: 0.05 },
  horse:  { name: 'Horse',            color: '#7a3f1d', dash: [1.4, 1.4],      width: 2.4, bulge: -0.1 },
  heli:   { name: 'Helicopter',       color: '#2f5578', dash: [4, 2, 0.5, 2],  width: 2,   bulge: -0.28 },
} as const

export type Mode = keyof typeof MODES
export const MODE_KEYS = Object.keys(MODES) as Mode[]
/** Slow, close-up travel: the camera moves in for these, and the drawing stays upright. */
export const onTrail = (mode: Mode) => mode === 'foot' || mode === 'horse' || mode === 'heli'

/** `via` is a place passed through: drawn as a dot, not counted as visited. */
export const STATUSES = ['visited', 'wishlist', 'via'] as const
export type Status = typeof STATUSES[number]
export const MAX_PHOTOS = 8

export interface PlaceRow {
  id: string; name: string; country: string | null; lat: number; lng: number; status: Status
  visited_on: string | null; note: string | null; photos: string[] | null; blog_slug: string | null
}
export interface Leg { from: string; to: string; mode: Mode; on: string }
export interface JourneyRow { id: string; title: string | null; travelled_on: string; legs: Leg[] }

export interface AtlasPlace {
  id: string; name: string; country: string; lat: number; lng: number; status: Status
  note: string; photos: string[]; blog: string | null
  /** Arrival dates, oldest first, at the precision this viewer may see. */
  dates: string[]
  visits: number
}
export interface AtlasJourney { id: string; title: string | null; date: string; legs: Leg[] }
export interface Atlas { places: AtlasPlace[]; journeys: AtlasJourney[] }

/**
 * What one viewer is allowed to see. With `exact` false (a visitor) every date is cut to year and month here, on the server,
 * so the day never reaches the browser: exact dates would show when the owner is away from home.
 */
export function buildAtlas(places: PlaceRow[], journeys: JourneyRow[], exact: boolean): Atlas {
  const show = (date: string) => (exact ? date : date.slice(0, 7))
  const known = new Set(places.map(p => p.id))
  const sorted = [...journeys]
    .sort((a, b) => a.travelled_on.localeCompare(b.travelled_on) || a.id.localeCompare(b.id))
    .map(j => ({ ...j, legs: (j.legs ?? []).filter(l => known.has(l.from) && known.has(l.to) && MODE_KEYS.includes(l.mode)) }))
    .filter(j => j.legs.length > 0)

  // One journey reaches a place once, however often it comes back to it: going out from a town and returning each
  // evening is not another visit
  const arrivals = new Map<string, Set<string>>()
  sorted.forEach(journey => {
    const first = new Map<string, string>()
    journey.legs.forEach(leg => { if (!first.has(leg.to) || leg.on < first.get(leg.to)!) first.set(leg.to, leg.on) })
    first.forEach((day, place) => {
      if (!arrivals.has(place)) arrivals.set(place, new Set())
      arrivals.get(place)!.add(day)
    })
  })

  return {
    places: places.map(p => {
      let days = [...(arrivals.get(p.id) ?? [])].sort()
      if (days.length === 0 && p.status === 'visited' && p.visited_on) days = [p.visited_on]
      if (p.status === 'wishlist') days = []
      return {
        id: p.id, name: p.name, country: p.country ?? '', lat: p.lat, lng: p.lng, status: p.status,
        note: p.note ?? '', photos: p.photos ?? [], blog: p.blog_slug,
        dates: days.map(show), visits: days.length,
      }
    }),
    journeys: sorted.map(j => ({
      id: j.id, title: j.title, date: show(j.travelled_on),
      legs: j.legs.map(l => ({ from: l.from, to: l.to, mode: l.mode, on: show(l.on) })),
    })),
  }
}

export function counts(places: AtlasPlace[]) {
  const been = places.filter(p => p.status === 'visited')
  return {
    been: been.length,
    toGo: places.filter(p => p.status === 'wishlist').length,
    countries: new Set(been.map(p => p.country).filter(Boolean)).size,
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec']

/** "2025-09" → "Sept 2025"; "2025-09-03" → "3 Sept 2025". */
export function formatDate(date: string): string {
  const [year, month, day] = date.split('-')
  return `${day ? `${Number(day)} ` : ''}${MONTHS[Number(month) - 1]} ${year}`
}

export function journeyName(journey: AtlasJourney, places: Record<string, AtlasPlace>): string {
  if (journey.title) return journey.title
  return [journey.legs[0].from, ...journey.legs.map(l => l.to)].map(id => places[id].name).join(' → ')
}

type Point = { id: string; lat: number; lng: number }
export const CURVE_STEPS = 48

/** A gentle curve, the same line both ways, so the flight, bus and train between two towns stay apart. [lng, lat] pairs. */
export function curve(from: Point, to: Point, mode: Mode): [number, number][] {
  const flip = from.id > to.id
  const [p, q] = flip ? [to, from] : [from, to]
  const k = MODES[mode].bulge
  // Go the short way round when the two ends are on opposite sides of the date line
  const qLng = q.lng - p.lng > 180 ? q.lng - 360 : p.lng - q.lng > 180 ? q.lng + 360 : q.lng
  const cx = (p.lng + qLng) / 2 - (q.lat - p.lat) * k
  const cy = (p.lat + q.lat) / 2 + (qLng - p.lng) * k
  const points = Array.from({ length: CURVE_STEPS + 1 }, (_, i): [number, number] => {
    const u = i / CURVE_STEPS, v = 1 - u
    return [v * v * p.lng + 2 * v * u * cx + u * u * qLng, v * v * p.lat + 2 * v * u * cy + u * u * q.lat]
  })
  return flip ? points.reverse() : points
}

const rad = (x: number) => (x * Math.PI) / 180
function km(a: Point, b: Point) {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

/** Places closer than this are one neighbourhood: too near to tell apart with the whole journey on screen. */
const NEAR_KM = 80

/** True when at least two other places sit in this one's neighbourhood. */
export const crowded = (place: AtlasPlace, places: AtlasPlace[]) =>
  places.filter(p => p.id !== place.id && km(place, p) <= NEAR_KM).length >= 2

export interface Stretch { legs: Leg[]; close: boolean }

/**
 * A journey cut where the camera should move. A run of short hops that touches three or more places is watched
 * close up; everything else is watched with the whole journey in view.
 */
export function stretches(legs: Leg[], places: Record<string, AtlasPlace>): Stretch[] {
  const short = (l: Leg) => km(places[l.from], places[l.to]) <= NEAR_KM
  const runs: Leg[][] = []
  for (const leg of legs) {
    const run = runs.at(-1)
    if (run && short(run[0]) === short(leg)) run.push(leg)
    else runs.push([leg])
  }
  const out: Stretch[] = []
  for (const run of runs) {
    const close = short(run[0]) && new Set(run.flatMap(l => [l.from, l.to])).size >= 3
    const last = out.at(-1)
    if (last && !last.close && !close) last.legs.push(...run)
    else out.push({ legs: [...run], close })
  }
  return out
}

/** The years there are journeys in, newest first. */
export const travelYears = (journeys: AtlasJourney[]) => [...new Set(journeys.map(j => j.date.slice(0, 4)))].sort().reverse()

/** Straight-line distance of every leg added up. */
export const totalKm = (journeys: AtlasJourney[], places: Record<string, AtlasPlace>) =>
  journeys.reduce((sum, j) => sum + j.legs.reduce((s, l) => s + km(places[l.from], places[l.to]), 0), 0)

// ── Input from the admin ─────────────────────────────────────────────────────────────────────────────

type Result<T> = { value: T } | { error: string }

const clip = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '')
const record = (body: unknown) => (body && typeof body === 'object' ? body : {}) as Record<string, unknown>

function isDay(v: unknown): v is string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const d = new Date(`${v}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v
}
const inRange = (v: unknown, limit: number): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= limit

/** Only our own uploads may be shown as photos. */
export const isTravelPhoto = (url: unknown): url is string =>
  typeof url === 'string' && /^https:\/\/[^/]+\/storage\/v1\/object\/public\/place-photos\/travel\/[\w.-]+$/.test(url)

/** Whitelists and trims a place. `full` (create) needs a name and coordinates. */
export function sanitizeTravelPlace(body: unknown, full: boolean): Result<Record<string, unknown>> {
  const b = record(body)
  const out: Record<string, unknown> = {}

  if ('name' in b || full) {
    const name = clip(b.name, 80)
    if (!name) return { error: 'A name is required' }
    out.name = name
  }
  if ('country' in b) out.country = clip(b.country, 60) || null
  for (const [key, limit] of [['lat', 90], ['lng', 180]] as const) {
    if (key in b || full) {
      if (!inRange(b[key], limit)) return { error: 'That spot is not on the map' }
      out[key] = b[key]
    }
  }
  if ('status' in b || full) {
    const status = b.status ?? 'wishlist'
    if (!STATUSES.includes(status as Status)) return { error: 'Unknown status' }
    out.status = status
  }
  if ('visited_on' in b) {
    if (b.visited_on !== null && b.visited_on !== '' && !isDay(b.visited_on)) return { error: 'That date does not exist' }
    out.visited_on = b.visited_on || null
  }
  if ('note' in b) out.note = clip(b.note, 400) || null
  if ('photos' in b) out.photos = Array.isArray(b.photos) ? b.photos.filter(isTravelPhoto).slice(0, MAX_PHOTOS) : []
  if ('blog_slug' in b) {
    const slug = clip(b.blog_slug, 120)
    out.blog_slug = /^[a-z0-9-]+$/.test(slug) ? slug : null
  }
  if (!full && out.status === 'wishlist') out.visited_on = null
  return { value: out }
}

export function sanitizeJourney(body: unknown): Result<{ travelled_on: string; title: string | null; legs: Leg[] }> {
  const b = record(body)
  if (!isDay(b.travelled_on)) return { error: 'Pick the date you set off' }
  const start = b.travelled_on
  if (!Array.isArray(b.legs) || b.legs.length === 0) return { error: 'Add at least one stop' }
  if (b.legs.length > 30) return { error: 'That is too many stops for one journey' }

  const legs: Leg[] = []
  for (const raw of b.legs) {
    const l = record(raw)
    const from = clip(l.from, 64), to = clip(l.to, 64)
    if (!from || !to) return { error: 'Every stop needs a place' }
    if (from === to) return { error: 'A leg has to go somewhere else' }
    if (!MODE_KEYS.includes(l.mode as Mode)) return { error: 'Pick how you travelled' }
    const on = l.on === undefined || l.on === '' ? start : l.on
    if (!isDay(on) || on < start) return { error: 'A stop cannot be dated before the journey starts' }
    legs.push({ from, to, mode: l.mode as Mode, on })
  }
  return { value: { travelled_on: start, title: clip(b.title, 80) || null, legs } }
}
