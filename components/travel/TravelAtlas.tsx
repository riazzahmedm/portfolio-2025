'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { counts, crowded, formatDate, travelYears, type Atlas, type AtlasJourney, type Leg } from '@/lib/travel-core'
import { createAtlas, type AtlasMap, type Filter } from './atlas-map'
import Logbook, { howTravelled } from './Logbook'
import PlaceCard from './PlaceCard'
import PlaceForm, { type Spot } from './PlaceForm'
import JourneyForm from './JourneyForm'
import { api, today } from './api'
import { icon } from './vehicles'

type Data = Atlas & { admin: boolean; ready: boolean }
type Panel = { type: 'place'; id: string } | { type: 'edit'; id: string } | { type: 'new' } | { type: 'journey' }

const EMPTY: Atlas = { places: [], journeys: [] }
const FILTERS: [Filter, string][] = [['all', 'All'], ['visited', 'Been'], ['wishlist', 'To go']]

export default function TravelAtlas() {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<AtlasMap | null>(null)
  const compass = useRef<SVGSVGElement>(null)
  const seq = useRef(0)

  const [data, setData] = useState<Data | null>(null)
  const [problem, setProblem] = useState('')
  const [mapReady, setMapReady] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [travelled, setTravelled] = useState<Leg[] | null>(null)
  const [replaying, setReplaying] = useState(false)
  const [choosing, setChoosing] = useState(false)   // the year tags above Replay
  const [hud, setHud] = useState<{ journey: AtlasJourney; line: string } | null>(null)
  const [logbook, setLogbook] = useState<boolean | null>(null)   // null: open only where there is room for it
  const [panel, setPanel] = useState<Panel | null>(null)
  const [spot, setSpot] = useState<Spot | null>(null)
  const [stamp, setStamp] = useState<{ n: number; date: string } | null>(null)
  const [doomed, setDoomed] = useState<AtlasJourney | null>(null)

  const atlas = data ?? EMPTY
  const admin = data?.admin ?? false
  const byId = useMemo(() => Object.fromEntries(atlas.places.map(p => [p.id, p])), [atlas])
  const tally = counts(atlas.places)
  const openId = panel && (panel.type === 'place' || panel.type === 'edit') ? panel.id : null
  const open = openId ? byId[openId] : undefined
  const logOpen = () => logbook ?? innerWidth > 1100

  const load = useCallback(() => api<Data>('/api/travel').then(
    next => { setData(next); return next },
    (err: unknown) => { setProblem(err instanceof Error ? err.message : 'The map data did not load.'); return null },
  ), [])

  // Map events arrive long after the map was made, so they go through a ref that always holds the newest handlers
  const handlers = useRef<{ place: (id: string) => void; mapClick: (lng: number, lat: number) => void }>({ place: () => {}, mapClick: () => {} })

  const stop = () => {
    seq.current++
    map.current?.stop()
    setHud(null)
    setTravelled(null)
    setReplaying(false)
    setChoosing(false)
  }
  const close = () => { setPanel(null); setSpot(null); setChoosing(false); map.current?.picking(false) }

  const openPlace = (id: string, places = byId) => {
    const place = places[id]
    if (!place) return
    stop()
    close()
    setPanel({ type: 'place', id })
    if (innerWidth <= 900) setLogbook(false)
    // Somewhere with close neighbours needs to come nearer, or their pins sit on top of each other
    map.current?.flyTo(place, crowded(place, Object.values(places)) ? 9 : undefined)
  }

  // A tap on the map (or a search result) while adding a place: move the pin there and fill in what is known
  const pick = async (lng: number, lat: number) => {
    setSpot({ lng, lat, name: '', country: '', from: 'map' })
    try {
      const [hit] = await api<{ name: string; country: string }[]>(`/api/travel/geocode?lat=${lat}&lng=${lng}`)
      if (hit) setSpot(s => (s && s.lat === lat && s.lng === lng ? { ...s, name: hit.name, country: hit.country } : s))
    } catch { /* the name can be typed by hand */ }
  }

  useEffect(() => {
    handlers.current = {
      place: id => { if (!replaying && panel?.type !== 'new') openPlace(id) },
      mapClick: (lng, lat) => {
        if (replaying) return
        setChoosing(false)
        if (panel?.type === 'new') void pick(lng, lat)
        else if (panel?.type === 'place') close()
      },
    }
  })

  useEffect(() => {
    let gone = false
    let made: AtlasMap | null = null
    void load()
    import('maplibre-gl').then(lib => {
      if (gone || !box.current) return
      // The built file is an older module format, so depending on the bundler the library is on `default`
      made = createAtlas(lib.default ?? lib, box.current, {
        place: id => handlers.current.place(id),
        mapClick: (lng, lat) => handlers.current.mapClick(lng, lat),
        rotate: bearing => { if (compass.current) compass.current.style.transform = `rotate(${-bearing}deg)` },
      })
      map.current = made
      setMapReady(true)
    }).catch(err => {
      console.error(err)
      setProblem('This browser could not draw the map. It needs WebGL.')
    })
    return () => { gone = true; made?.destroy(); map.current = null }
  }, [load])

  useEffect(() => {
    map.current?.update({ atlas: data ?? EMPTY, filter, travelled, open: openId })
  }, [data, filter, travelled, openId, mapReady])

  useEffect(() => { map.current?.mark(spot) }, [spot, mapReady])

  const showJourney = async (journey: AtlasJourney) => {
    if (replaying || !map.current) return
    stop()
    close()
    const run = seq.current
    if (innerWidth <= 900) setLogbook(false)
    setFilter('all')
    setHud({ journey, line: howTravelled(journey) })
    const finished = await map.current.play(journey, byId, {
      pause: 1050,
      logOpen: innerWidth > 900 && logOpen(),
      legMs: leg => (leg.mode === 'foot' ? 2800 : leg.mode === 'horse' ? 2400 : leg.mode === 'scooter' ? 1300 : Math.max(1800, 3600 / journey.legs.length)),
    })
    if (finished && run === seq.current) map.current?.arrive()
  }

  const years = travelYears(atlas.journeys)

  // Replay stops what is playing; otherwise it offers the years, unless there is only one to offer
  const replayTapped = () => {
    if (replaying) { stop(); map.current?.home(); return }
    if (years.length < 2) { void replay(); return }
    if (choosing) { setChoosing(false); return }
    stop()
    close()
    setLogbook(false)
    setChoosing(true)
  }

  const replay = async (year?: string) => {
    const journeys = year ? atlas.journeys.filter(j => j.date.startsWith(year)) : atlas.journeys
    if (!map.current || journeys.length === 0) { toast('No journeys to replay yet'); return }
    stop()
    close()
    const run = seq.current
    setLogbook(false)
    setFilter('all')
    setReplaying(true)
    setTravelled([])
    const seen: Leg[] = []
    for (const [n, journey] of journeys.entries()) {
      setHud({ journey, line: `${year ? `${year}: ` : ''}${n + 1} of ${journeys.length}, ${howTravelled(journey)}` })
      const finished = await map.current.play(journey, byId, {
        pause: 900,
        logOpen: false,
        legMs: leg => (leg.mode === 'foot' ? 1600 : leg.mode === 'horse' ? 1400 : Math.max(900, 1800 / journey.legs.length)),
        onLeg: leg => { seen.push(leg); setTravelled([...seen]) },
      })
      if (!finished || run !== seq.current) return
      map.current.clearLive()
    }
    await new Promise(done => setTimeout(done, 600))
    if (run === seq.current) { stop(); map.current?.home() }
  }

  const surprise = () => {
    const wishes = atlas.places.filter(p => p.status === 'wishlist')
    if (wishes.length === 0) { toast('Nothing on the to-go list yet'); return }
    setFilter('all')
    openPlace(wishes[Math.floor(Math.random() * wishes.length)].id)
  }

  const startAdding = () => {
    if (panel?.type === 'new') { close(); return }
    stop()
    close()
    setLogbook(false)
    setPanel({ type: 'new' })
    map.current?.picking(true)
  }

  const thud = (date: string) => setStamp(s => ({ n: (s?.n ?? 0) + 1, date }))

  const markVisited = async (id: string) => {
    const date = today()
    try {
      await api(`/api/travel/places/${id}`, 'PATCH', { status: 'visited', visited_on: date })
      thud(date)
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'That did not save')
    }
  }

  const saved = async (id: string, justVisited: boolean) => {
    close()
    if (justVisited) thud(today())
    const next = await load()
    if (next) openPlace(id, Object.fromEntries(next.places.map(p => [p.id, p])))
  }

  const deleteJourney = async (journey: AtlasJourney) => {
    setDoomed(null)
    try {
      await api(`/api/travel/journeys/${journey.id}`, 'DELETE')
      stop()
      await load()
      toast('Journey removed')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'That did not delete')
    }
  }

  const notice = problem || (data && !data.ready && admin ? 'Run the travel map SQL block in supabase/full-schema.sql to start adding places.' : '')

  return (
    <main className="atlas" data-no-ptr="">
      <div className="at-mat" />
      <div ref={box} className="at-map" />
      <div className="at-grain" />

      <div className="at-title-shade">
        <header className="at-title">
          <h1>Destinations</h1>
          <p>places been &amp; dreaming of</p>
          <div className="at-tally">
            <span className="v"><b>{tally.been}</b>been</span>
            <span className="w"><b>{tally.toGo}</b>to go</span>
            <span><b>{tally.countries}</b>countries</span>
          </div>
        </header>
      </div>

      <div className="at-filters" role="group" aria-label="Show">
        {FILTERS.map(([key, label]) => (
          <button key={key} type="button" data-f={key} aria-pressed={filter === key} onClick={() => { stop(); setFilter(key) }}>{label}</button>
        ))}
      </div>

      <div className="at-dock">
        <button type="button" data-tool="replay" className={replaying ? 'running' : undefined} aria-expanded={choosing || undefined} onClick={replayTapped}>{replaying ? 'Stop' : 'Replay'}</button>
        <button type="button" data-tool="log" aria-expanded={logbook ?? undefined} onClick={() => { if (!logOpen()) close(); else if (!replaying) stop(); setLogbook(!logOpen()) }}>Logbook</button>
        {admin && <button type="button" data-tool="surprise" onClick={surprise}>Surprise me</button>}
        {admin && <button type="button" data-tool="add" className={panel?.type === 'new' ? 'on' : undefined} onClick={startAdding}>Add place</button>}
      </div>

      {choosing && (
        <div className="at-years" role="group" aria-label="Replay which year">
          <button type="button" onClick={() => void replay()}>All</button>
          {years.map(year => <button key={year} type="button" onClick={() => void replay(year)}>{year}</button>)}
        </div>
      )}

      <div className="at-zoom">
        <button type="button" aria-label="Zoom in" onClick={() => map.current?.zoomIn()}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => map.current?.zoomOut()}>&minus;</button>
      </div>
      <svg ref={compass} className="at-compass" viewBox="-50 -50 100 100" aria-hidden="true">
        <circle r="44" fill="#f8f0da" stroke="#3a2a1c" strokeWidth="1.5" /><circle r="36" fill="none" stroke="#3a2a1c" strokeWidth=".6" strokeDasharray="2 3" />
        <path d="M0-36 7-7 36 0 7 7 0 36-7 7-36 0-7-7Z" fill="#3a2a1c" /><path d="M0-36 0 0 7-7ZM36 0 0 0 7 7ZM0 36 0 0-7 7ZM-36 0 0 0-7-7Z" fill="#a8843a" />
        <path d="M0-36 7-7 0 0Z" fill="#a5302a" /><text y="-37" textAnchor="middle" className="at-north" fontSize="13" fill="#3a2a1c" stroke="#f8f0da" strokeWidth="3" paintOrder="stroke">N</text>
      </svg>

      {hud && (
        <div className="at-hud at-sheet" aria-live="polite">
          <div className="yr">{formatDate(hud.journey.date)}</div>
          <div className="nm">{hud.journey.title ?? [hud.journey.legs[0].from, ...hud.journey.legs.map(l => l.to)].map(id => byId[id]?.name).join(' → ')}</div>
          <div className="ct">
            {[...new Set(hud.journey.legs.map(l => l.mode))].map(m => <b key={m} dangerouslySetInnerHTML={{ __html: icon(m, 18) }} />)} {hud.line}
          </div>
        </div>
      )}

      <Logbook
        atlas={atlas} places={byId} admin={admin} open={logbook} selected={hud && !replaying ? hud.journey.id : null}
        onShow={showJourney} onAdd={() => { stop(); close(); setLogbook(false); setPanel({ type: 'journey' }) }} onDelete={setDoomed}
        onClose={() => { stop(); setLogbook(false) }}
      />

      {panel?.type === 'place' && open && (
        <PlaceCard
          key={open.id} place={open} admin={admin} onClose={close}
          onLook={() => map.current?.flyTo(open, 10.3, 52)}
          onVisited={() => markVisited(open.id)}
          onEdit={() => setPanel({ type: 'edit', id: open.id })}
        />
      )}
      {(panel?.type === 'new' || (panel?.type === 'edit' && open)) && (
        <PlaceForm
          key={panel.type === 'edit' ? panel.id : 'new'}
          place={panel.type === 'edit' ? open : undefined}
          spot={spot}
          onSpot={next => { setSpot(next); map.current?.look(next.lng, next.lat) }}
          onClose={close}
          onSaved={saved}
          onDeleted={async () => { close(); await load(); toast('Removed from the map') }}
          onDuplicate={id => { close(); openPlace(id) }}
        />
      )}
      {panel?.type === 'journey' && (
        <JourneyForm places={atlas.places} onClose={close} onSaved={async () => { close(); await load(); toast('Added to the logbook') }} />
      )}

      {/* The stamp that lands when a place is marked visited; a new key restarts the animation */}
      {stamp && (
        <div className="at-stampwrap" key={stamp.n} onAnimationEnd={() => setStamp(null)}>
          <svg className="at-stamp" viewBox="0 0 200 200" aria-hidden="true">
            <defs>
              <filter id="at-inky"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="3" /></filter>
              <path id="at-ring" d="M100,100 m-70,0 a70,70 0 1,1 140,0 a70,70 0 1,1 -140,0" />
            </defs>
            <g filter="url(#at-inky)" fill="none" stroke="currentColor">
              <circle cx="100" cy="100" r="92" strokeWidth="5" /><circle cx="100" cy="100" r="84" strokeWidth="1.5" /><circle cx="100" cy="100" r="54" strokeWidth="1.5" />
              <text className="sc" fontSize="15" letterSpacing="2" fill="currentColor" stroke="none"><textPath href="#at-ring">Riaz Ahmed ★ Been there ★ Riaz Ahmed ★ Been there ★</textPath></text>
              <text className="sc" x="100" y="103" textAnchor="middle" fontSize="30" fill="currentColor" stroke="none">Visited</text>
              <text className="hand" x="100" y="126" textAnchor="middle" fontSize="18" fill="currentColor" stroke="none">{formatDate(stamp.date)}</text>
            </g>
          </svg>
        </div>
      )}

      {/* Gives the moving drawings the wobble of a hand-animated line */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <filter id="boil" x="-25%" y="-25%" width="150%" height="150%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="3" result="n"><animate attributeName="seed" values="3;8;13" dur="0.39s" calcMode="discrete" repeatCount="indefinite" /></feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.8" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>

      {notice && <p className="at-notice at-sheet" role="status">{notice}</p>}

      {doomed && (
        <ConfirmModal title="Delete this journey?" description={`${formatDate(doomed.date)}. The places stay on the map.`} onCancel={() => setDoomed(null)} onConfirm={() => deleteJourney(doomed)} />
      )}
    </main>
  )
}
