// Everything that is drawn on the map itself: pins, routes, the travelling vehicles and the camera. MapLibre works by
// changing its own DOM, so this is plain code; React (TravelAtlas) owns the buttons and cards around it.
import type { LngLatLike, Map as MapLibreMap, Marker, GeoJSONSource } from 'maplibre-gl'
import { CURVE_STEPS, curve, onTrail, stretches, type Atlas, type AtlasJourney, type AtlasPlace, type Leg, type Mode } from '@/lib/travel-core'
import { ATLAS_STYLE } from './map-style'
import { RIDE, drawing } from './vehicles'

type MapLibre = Pick<typeof import('maplibre-gl'), 'Map' | 'Marker' | 'LngLatBounds'>

export type Filter = 'all' | 'visited' | 'wishlist'
export interface View {
  atlas: Atlas
  filter: Filter
  /** The legs travelled so far during a replay; null shows everything. */
  travelled: Leg[] | null
  open: string | null
}
interface Handlers {
  place: (id: string) => void
  mapClick: (lng: number, lat: number) => void
  rotate: (bearing: number) => void
}
export interface PlayOptions {
  pause: number
  logOpen: boolean
  legMs: (leg: Leg) => number
  onLeg?: (leg: Leg) => void
}

const phone = () => innerWidth <= 900
const nothing = { top: 0, bottom: 0, left: 0, right: 0 }
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const PIN = {
  visited: '<svg viewBox="-17 -17 34 34"><circle r="13" fill="#f8f0da" stroke="#a5302a" stroke-width="2.6"/><circle r="8.5" fill="none" stroke="#a5302a" stroke-width="1"/><path d="M-5 0l3.6 3.8L5-4" fill="none" stroke="#a5302a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M11-9q6-2 10 1M13-4q5-2 9 0" fill="none" stroke="#a5302a" stroke-width="1.3" stroke-linecap="round"/></svg>',
  wishlist: '<svg viewBox="-17 -17 34 34"><ellipse rx="11.5" ry="11" fill="rgba(248,240,218,.9)" stroke="#2f5578" stroke-width="2" stroke-dasharray="4 3"/><path d="M-13-2q2-12 14-11" fill="none" stroke="#2f5578" stroke-width="1" opacity=".7"/><text y="6" text-anchor="middle" style="font-family:var(--ff-hand),cursive" font-weight="700" font-size="18" fill="#2f5578">?</text></svg>',
}

/* little things drawn in the margins of old atlases */
const INK = 'fill="none" stroke="#3a2a1c" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"'
const DOODLES: [[number, number], string][] = [
  [[66, -6], `<svg viewBox="0 0 74 56" ${INK}><path d="M10 38h52l-8 11H19z" fill="#f8f0da"/><path d="M36 38V6M36 8q18 10 18 24H36M36 12q-14 8-16 22h16" fill="#f8f0da"/><path d="M36 6h9l-9 4M4 52q6-5 12 0t12 0 12 0 12 0 12 0"/></svg>`],
  [[-140, 2], `<svg viewBox="0 0 74 40" ${INK}><path d="M4 30q8-20 18 0M26 30q10-24 20 0M50 30q2-20 12-20 8 0 8 8-6 0-8 3"/><circle cx="62" cy="15" r="1"/><path d="M2 32q6-4 12 0t12 0 12 0 12 0 12 0 10 0"/></svg>`],
  [[-38, -22], `<svg viewBox="0 0 74 40" ${INK}><path d="M14 28q4-18 26-16 18 2 22 14l8-6v16l-8-6q-10 10-30 8-14-1-18-10z" fill="#f8f0da"/><circle cx="24" cy="23" r="1.5"/><path d="M28 10q-2-8-9-6M28 10q2-9 10-7"/></svg>`],
]

const line = (mode: Mode, coordinates: [number, number][]): GeoJSON.Feature => ({ type: 'Feature', properties: { mode }, geometry: { type: 'LineString', coordinates } })
const collection = (features: GeoJSON.Feature[]): GeoJSON.FeatureCollection => ({ type: 'FeatureCollection', features })

export type AtlasMap = ReturnType<typeof createAtlas>

export function createAtlas(maplibregl: MapLibre, container: HTMLElement, on: Handlers) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  // Real 3D mountains are heavy: leave the globe flat on very small phones and when motion is turned down
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  const flat = calm || (memory !== undefined && memory <= 2)
  const home = () => ({ center: (phone() ? [85, 19] : [89, 19]) as [number, number], zoom: phone() ? 2.25 : 3.35, pitch: 0, bearing: 0 })

  const map: MapLibreMap = new maplibregl.Map({ container, style: ATLAS_STYLE, ...home(), maxPitch: 62, maxZoom: 11, attributionControl: { compact: true } })
  map.on('error', e => console.warn('map', e.error?.message))

  const pins = new Map<string, { marker: Marker; sig: string }>()
  let counts: Marker[] = []
  let view: View | null = null
  let loaded = false
  let run = 0

  const marker = (element: HTMLElement, at: LngLatLike) => new maplibregl.Marker({ element, opacityWhenCovered: '0' }).setLngLat(at).addTo(map)
  const source = (id: string) => map.getSource(id) as GeoJSONSource | undefined

  for (const [at, svg] of DOODLES) {
    const holder = document.createElement('div'); holder.innerHTML = svg
    const art = holder.firstElementChild as SVGElement
    art.classList.add('doodle')
    marker(art as unknown as HTMLElement, at)
  }

  function pinFor(place: AtlasPlace) {
    const sig = `${place.status}|${place.name}`
    const pin = pins.get(place.id)
    if (pin && pin.sig === sig) { pin.marker.setLngLat([place.lng, place.lat]); return pin.marker }
    pin?.marker.remove()
    const el = document.createElement('div')
    el.tabIndex = 0
    el.setAttribute('role', 'button')
    if (place.status === 'via') {
      el.className = 'via'
      el.title = `${place.name} (a stop on the way)`
      el.setAttribute('aria-label', el.title)
      el.innerHTML = `<span>${esc(place.name)}</span>`
    } else {
      el.className = `pin ${place.status}`
      el.setAttribute('aria-label', `${place.name}, ${place.status === 'wishlist' ? 'to go' : 'visited'}`)
      el.innerHTML = `${PIN[place.status]}<span class="name">${esc(place.name)}</span>`
    }
    el.addEventListener('click', e => { e.stopPropagation(); on.place(place.id) })
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); on.place(place.id) } })
    const made = marker(el, [place.lng, place.lat])
    pins.set(place.id, { marker: made, sig })
    return made
  }

  function draw() {
    if (!view || !loaded) return
    const { atlas, filter, travelled, open } = view
    const byId = Object.fromEntries(atlas.places.map(p => [p.id, p]))
    for (const [id, pin] of pins) if (!byId[id]) { pin.marker.remove(); pins.delete(id) }

    const reached = travelled && new Set(travelled.flatMap(l => [l.from, l.to]))
    for (const place of atlas.places) {
      const el = pinFor(place).getElement()
      const hidden = place.status === 'via' ? filter === 'wishlist' || !!travelled
        : (filter !== 'all' && place.status !== filter) || (!!reached && place.status === 'visited' && !reached.has(place.id))
      el.style.display = hidden ? 'none' : ''
      el.classList.toggle('open', place.id === open)
    }

    // One line for each pair of places and way of travelling, however often it was done
    const legs = filter === 'wishlist' ? [] : travelled ?? atlas.journeys.flatMap(j => j.legs)
    const routes = new Map<string, { leg: Leg; times: number }>()
    for (const leg of legs) {
      const key = [...[leg.from, leg.to].sort(), leg.mode].join('|')
      const route = routes.get(key)
      if (route) route.times++; else routes.set(key, { leg, times: 1 })
    }
    counts.forEach(c => c.remove()); counts = []
    const features = [...routes.values()].map(({ leg, times }) => {
      const points = curve(byId[leg.from], byId[leg.to], leg.mode)
      if (times >= 3 && !travelled) {
        const badge = document.createElement('span')
        badge.className = 'count'
        badge.textContent = `×${times}`
        // Buses and trains share towns, so their badges sit at different points along the line
        counts.push(marker(badge, points[leg.mode === 'bus' ? 32 : leg.mode === 'train' ? 14 : 24]))
      }
      return line(leg.mode, points)
    })
    source('routes')?.setData(collection(features))
  }

  // Pins and routes go up as soon as the style is ready. Waiting for 'load' would hide them until every tile had
  // arrived, which on a slow connection leaves a blank globe.
  map.on('style.load', () => {
    if (!flat) map.setTerrain({ source: 'dem', exaggeration: 1.15 })
    loaded = true
    draw()
  })
  map.on('rotate', () => on.rotate(map.getBearing()))
  map.on('zoom', () => {
    container.classList.toggle('near', map.getZoom() > 4.6)
    container.classList.toggle('close', map.getZoom() > 8)   // the stops crowd the places, so their names wait for this
  })
  map.on('click', e => on.mapClick(e.lngLat.wrap().lng, e.lngLat.lat))

  /* ── riding a leg ── */
  const rideEl = document.createElement('div')
  rideEl.className = 'ride'
  const ride = new maplibregl.Marker({ element: rideEl, opacityWhenCovered: '0' })
  let vehicle: HTMLElement | null = null

  function board(mode: Mode) {
    const art = RIDE[mode], k = art.w / art.box[2] * (phone() ? 0.85 : 1)
    rideEl.innerHTML = `<div class="veh">${drawing(mode, +(art.box[2] * k).toFixed(1), !calm)}</div>`
    vehicle = rideEl.firstElementChild as HTMLElement
    const ax = (art.at[0] - art.box[0]) * k, ay = (art.at[1] - art.box[1]) * k
    Object.assign(vehicle.style, { left: `${-ax}px`, top: `${-ay}px`, transformOrigin: `${ax}px ${ay}px` })
  }
  /* face the way it is going on screen, keeping wheels and feet underneath */
  function head(mode: Mode, from: [number, number], to: [number, number]) {
    if (!vehicle) return
    const a = map.project(from), b = map.project(to), angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI, west = Math.abs(angle) > 90
    vehicle.style.transform = mode === 'flight' ? `rotate(${angle}deg)`
      : onTrail(mode) ? `rotate(${mode === 'heli' ? (west ? -7 : 7) : 0}deg) scaleX(${west ? -1 : 1})`
      : `rotate(${west ? angle - 180 : angle}deg) scaleX(${west ? -1 : 1})`
  }
  const sleep = (ms: number) => new Promise<void>(done => setTimeout(done, ms))
  const setLive = (features: GeoJSON.Feature[]) => source('live')?.setData(collection(features))

  function travel(leg: Leg, byId: Record<string, AtlasPlace>, ms: number, done: GeoJSON.Feature[], mine: number) {
    const points = curve(byId[leg.from], byId[leg.to], leg.mode)
    board(leg.mode)
    ride.setLngLat(points[0]).addTo(map)
    head(leg.mode, points[0], points[1])
    return new Promise<void>(finish => {
      const start = performance.now()
      const step = (now: number) => {
        if (mine !== run) return finish()
        const u = calm ? 1 : Math.min(1, Math.max(0, (now - start) / ms))
        const i = Math.min(CURVE_STEPS - 1, Math.floor(u * CURVE_STEPS)), r = u * CURVE_STEPS - i
        const at: [number, number] = [points[i][0] + (points[i + 1][0] - points[i][0]) * r, points[i][1] + (points[i + 1][1] - points[i][1]) * r]
        ride.setLngLat(at)
        head(leg.mode, points[i], points[i + 1])
        setLive([...done, line(leg.mode, [...points.slice(0, i + 1), at])])
        if (u < 1) requestAnimationFrame(step)
        else { done.push(line(leg.mode, points)); finish() }
      }
      step(start)
    })
  }

  function frame(legs: Leg[], byId: Record<string, AtlasPlace>, logOpen: boolean, maxZoom = 9) {
    const bounds = new maplibregl.LngLatBounds()
    legs.forEach(l => curve(byId[l.from], byId[l.to], l.mode).forEach(p => bounds.extend(p)))
    const padding = phone()
      ? { top: 150, bottom: logOpen ? innerHeight * 0.58 : 240, left: 36, right: 36 }
      : { top: 190, bottom: 100, left: 90, right: logOpen ? 380 : 90 }
    const camera = map.cameraForBounds(bounds, { padding, maxZoom })
    const zoom = camera?.zoom ?? 2
    if (camera) map.flyTo({ center: camera.center, zoom, pitch: zoom > 7 ? 45 : 0, bearing: 0, duration: calm ? 0 : 1000, essential: true, padding: nothing })
  }

  function clearLive() { setLive([]); ride.remove() }
  function stop() { run++; clearLive() }

  // Where a place being added (or moved) will land
  let draft: Marker | null = null
  function mark(at: { lng: number; lat: number } | null) {
    draft?.remove()
    draft = null
    if (!at) return
    const el = document.createElement('div')
    el.className = 'draft'
    draft = marker(el, [at.lng, at.lat])
  }

  return {
    mark,
    update(next: View) { view = next; draw() },

    /** Draws one journey leg by leg. Resolves false if it was interrupted. */
    async play(journey: AtlasJourney, byId: Record<string, AtlasPlace>, options: PlayOptions) {
      const mine = run
      frame(journey.legs, byId, options.logOpen)
      await sleep(calm ? 300 : options.pause)
      const done: GeoJSON.Feature[] = []
      // Where the journey potters about between neighbouring places, the camera moves in; otherwise it shows the whole
      let framed = journey.legs
      for (const part of stretches(journey.legs, byId)) {
        if (mine !== run) return false
        const want = part.close ? part.legs : journey.legs
        if (want !== framed) {
          framed = want
          frame(want, byId, options.logOpen, part.close ? 11 : 9)
          await sleep(calm ? 0 : 1150)
        }
        for (const leg of part.legs) {
          await travel(leg, byId, options.legMs(leg), done, mine)
          if (mine !== run) return false
          options.onLeg?.(leg)
        }
      }
      return true
    },
    /** The vehicle fades out where it stopped; the route stays. */
    arrive() { vehicle?.classList.add('arrived') },
    clearLive,
    stop,

    flyTo(place: AtlasPlace, zoom = 6.5, pitch = 40) {
      const spin = [...place.id].reduce((n, c) => n + c.charCodeAt(0), 0) % 60 - 30
      map.flyTo({
        center: [place.lng, place.lat], zoom, pitch: flat ? 0 : pitch, bearing: spin, duration: calm ? 0 : 2200, essential: true,
        padding: phone() ? { ...nothing, bottom: innerHeight * 0.45 } : { ...nothing, right: 300 },
      })
    },
    look(lng: number, lat: number) { map.flyTo({ center: [lng, lat], zoom: 8, duration: calm ? 0 : 1500, essential: true, padding: phone() ? { ...nothing, bottom: innerHeight * 0.5 } : { ...nothing, right: 300 } }) },
    home() { map.flyTo({ ...home(), padding: nothing, duration: calm ? 0 : 1600, essential: true }) },
    zoomIn: () => map.zoomIn(),
    zoomOut: () => map.zoomOut(),
    picking(on: boolean) { map.getCanvas().style.cursor = on ? 'crosshair' : '' },
    destroy() { run++; map.remove() },
  }
}
