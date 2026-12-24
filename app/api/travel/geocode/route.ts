import { isAdmin } from '@/lib/admin-auth'
import { rateLimit, tooMany } from '@/lib/rate-limit'

// Place search for the admin's "Add place", through OpenStreetMap's Nominatim. Their rules: at most one request a
// second and a User-Agent that names the site (never a person). The browser never calls them directly.
const BASE = 'https://nominatim.openstreetmap.org'
const AGENT = 'riazz-portfolio-travel-map/1.0 (+https://riazz.vercel.app)'

type Hit = { name?: string; display_name?: string; lat: string; lon: string; address?: { country?: string } }

const toSpot = (h: Hit) => ({
  name: h.name || h.display_name?.split(',')[0] || '', country: h.address?.country ?? '',
  lat: Number(h.lat), lng: Number(h.lon), label: h.display_name ?? '',
})

export async function GET(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const params = new URL(req.url).searchParams
  const q = params.get('q')?.trim().slice(0, 120)
  const lat = Number(params.get('lat') ?? NaN), lng = Number(params.get('lng') ?? NaN)
  const reverse = !q && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
  if (!q && !reverse) return Response.json({ error: 'Type a place to search for' }, { status: 400 })

  const limit = await rateLimit('travel-geocode', 1, 1100)
  if (!limit.ok) return tooMany(limit.retryAfter, 'One search a second, please')

  const query = new URLSearchParams({ format: 'jsonv2', addressdetails: '1', 'accept-language': 'en' })
  if (reverse) { query.set('lat', String(lat)); query.set('lon', String(lng)); query.set('zoom', '10') }
  else { query.set('q', q!); query.set('limit', '5') }

  try {
    const res = await fetch(`${BASE}/${reverse ? 'reverse' : 'search'}?${query}`, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(8000), cache: 'no-store' })
    if (!res.ok) throw new Error(String(res.status))
    const body = await res.json()
    const hits: Hit[] = reverse ? (body?.lat ? [body] : []) : body
    return Response.json(hits.map(toSpot))
  } catch (err) {
    console.error('[geocode]', err)
    return Response.json({ error: 'The place search did not answer. Tap the map instead.' }, { status: 502 })
  }
}
