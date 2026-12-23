import Link from 'next/link'
import { ExternalLink, Plus } from 'lucide-react'
import ScrollNav from '@/components/ui/ScrollNav'
import NavBack from '@/components/ui/NavBack'
import { PLACE_VIBES, THEATRE_KIND, type TimelineEntry, type PlaceVibeKey } from '@/lib/places-core'
import { screenFormatLabel, type Place } from '@/lib/places'
import { KindIcon, VIBE_INK, kindLabel } from './shared'
import PlaceVisits from './PlaceVisits'

type Stats = { visits: number; avgSpend?: number | null; usualFormat?: string | null; usualVibe: PlaceVibeKey | null }
export interface PlaceDetailData { place: Place; entries: TimelineEntry[]; stats: Stats; mustOrder: string[]; wishlisted: boolean }

/** The place's name stamped around the icon for its kind. */
function BigStamp({ name, kind }: { name: string; kind: string }) {
  return (
    <svg className="dy-big" viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke="currentColor">
      <filter id="dy-rough"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" /></filter>
      <g filter="url(#dy-rough)">
        <circle cx="60" cy="60" r="56" strokeWidth="3" />
        <circle cx="60" cy="60" r="38" strokeWidth="1.5" />
        <path id="dy-arc" d="M60 60m-47 0a47 47 0 1 1 94 0a47 47 0 1 1-94 0" stroke="none" />
        <text fill="currentColor" stroke="none" style={{ font: '600 11.5px var(--ff-display)', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
          {/* a long name has its letters squeezed to fit once round the ring */}
          <textPath href="#dy-arc" textLength="286" lengthAdjust={name.length > 20 ? 'spacingAndGlyphs' : 'spacing'}>{name} ★ been there ★</textPath>
        </text>
        <KindIcon kind={kind} x={38} y={38} width={44} height={44} strokeWidth={1.6} />
      </g>
    </svg>
  )
}

function Tile({ value, label, color }: { value: React.ReactNode; label: string; color?: string }) {
  return <div className="dy-tile"><b style={{ color }}>{value}</b><span>{label}</span></div>
}

/** A place with all its visits. A theatre lists the movies seen there instead, with no photos or must-order. */
export default function PlaceDetail({ data, isAdmin }: { data: PlaceDetailData; isAdmin: boolean }) {
  const { place, entries, stats, mustOrder } = data
  const isTheatre = place.kind === THEATRE_KIND
  const hero  = entries.flatMap(e => e.photos)[0]
  const vibe  = PLACE_VIBES.find(v => v.key === stats.usualVibe)

  return (
    <div className="diary">
      <ScrollNav><div className="dy-bar"><NavBack style={{ font: '700 22px/1 var(--ff-hand)' }} /></div></ScrollNav>

      <main className="dy-detail">
        {hero ? (
          <span className="dy-paste dy-hero">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={hero} alt="" />
          </span>
        ) : <BigStamp name={place.name} kind={place.kind} />}
        <h1 className="dy-title">{place.name}</h1>
        <p className="dy-sub">{[kindLabel(place.kind), place.area, place.city].filter(Boolean).join(', ')}</p>

        <div className="dy-tiles">
          <Tile value={stats.visits} label={stats.visits === 1 ? 'visit' : 'visits'} />
          {isTheatre
            ? <Tile value={screenFormatLabel(stats.usualFormat) ?? '—'} label="usual format" />
            : <Tile value={stats.avgSpend != null ? `₹${stats.avgSpend}` : '—'} label="per head" />}
          <Tile value={vibe ? vibe.label : '—'} label={vibe ? 'usually' : 'no rating yet'} color={vibe && VIBE_INK[vibe.key]} />
        </div>

        {mustOrder.length > 0 && (
          <section className="dy-napkin">
            <h2>Must order</h2>
            <ul>{mustOrder.map(m => <li key={m}>{m}</li>)}</ul>
          </section>
        )}

        {place.maps_url && (
          <a className="dy-maps" href={place.maps_url} target="_blank" rel="noopener noreferrer">Open in Maps <ExternalLink size={16} /></a>
        )}

        <PlaceVisits entries={entries} isAdmin={isAdmin} title={isTheatre ? 'Films seen here' : 'Visits'} empty={data.wishlisted ? 'On the list to try. No visits yet.' : 'No visits yet.'} />

        {isAdmin && !isTheatre && (
          <Link href={`/admin?tab=places&place=${place.id}`} className="dy-log-again"><Plus size={18} /> Log another visit</Link>
        )}
      </main>
    </div>
  )
}
