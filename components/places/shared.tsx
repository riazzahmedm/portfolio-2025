import { createElement } from 'react'
import { Clapperboard, Coffee, Flag, Store, Utensils, type LucideProps } from 'lucide-react'
import { PLACE_KINDS, PLACE_VIBES, TIMINGS, THEATRE_KIND, type PlaceVibeKey, type TimelineEntry, type TimingKey } from '@/lib/places-core'

// Plain (server-safe) pieces of the diary, shared by the timeline, the wishlist and the place page. Styles: app/places/places.css.

export const kindLabel = (kind: string) => (kind === THEATRE_KIND ? 'Theatre' : PLACE_KINDS.find(k => k.key === kind)?.label ?? kind)

const KIND_ICONS: Record<string, typeof Coffee> = { cafe: Coffee, restaurant: Utensils, 'street-food': Store, activity: Flag, [THEATRE_KIND]: Clapperboard }
export const KindIcon = ({ kind, ...props }: LucideProps & { kind: string }) => createElement(KIND_ICONS[kind] ?? Flag, props)

/** The vibe colours are made for a dark page; these are the same five as ink on paper. */
export const VIBE_INK: Record<PlaceVibeKey, string> = { loved: '#6b3fc4', good: '#2f7a3a', okay: '#8a5a06', meh: '#a64d14', never: '#a82720' }

/** A rubber stamp for an entry with no picture. */
export function Seal({ kind }: { kind: string }) {
  return <span className="dy-seal" aria-hidden="true"><KindIcon kind={kind} size={24} /></span>
}

/** A photo or film poster taped to the page. */
export function Paste({ src, poster = false }: { src: string; poster?: boolean }) {
  return (
    <span className={`dy-paste${poster ? ' is-poster' : ''}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src.replace('/t/p/w500/', '/t/p/w154/')} alt="" loading="lazy" />
    </span>
  )
}

/** How it was, as an ink stamp, then the time of day and the spend. Renders nothing when none of them are known. */
export function Marks({ vibe, timing, spend, show = false }: { vibe: PlaceVibeKey | null; timing: TimingKey | null; spend: number | null; show?: boolean }) {
  const v = PLACE_VIBES.find(x => x.key === vibe)
  const t = TIMINGS.find(x => x.key === timing)
  if (!v && !t && spend === null) return null
  return (
    <span className="dy-marks">
      {v && <span className="dy-ink" style={{ color: VIBE_INK[v.key] }}>{v.label}</span>}
      {t && <span className="dy-when">{t.label.toLowerCase()}{show ? ' show' : ''}</span>}
      {spend !== null && <span className="dy-when">₹{spend} a head</span>}
    </span>
  )
}

/** The day and weekday in the margin of an entry. */
export function Day({ entry }: { entry: TimelineEntry }) {
  const d = new Date(`${entry.date}T12:00:00`)
  return <time className="dy-day" dateTime={entry.date}><b>{d.getDate()}</b>{d.toLocaleDateString('en-US', { weekday: 'short' })}</time>
}
