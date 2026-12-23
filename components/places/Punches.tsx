import Link from 'next/link'
import { PLACE_VIBES, punches, type PlaceRank } from '@/lib/places-core'
import { kindLabel } from './shared'

/** "By place": a punch card for each, most visited first. */
export default function Punches({ ranks }: { ranks: PlaceRank[] }) {
  if (ranks.length === 0) return null
  return (
    <ul className="dy-cards">
      {ranks.map(r => {
        const vibe = PLACE_VIBES.find(v => v.key === r.usualVibe)
        const { filled, empty } = punches(r.visits)
        return (
          <li key={r.place.id} style={{ minWidth: 0 }}>
            <Link href={`/places/${r.place.id}`} className="dy-punch">
              <h3>{r.place.name}</h3>
              <p>{[kindLabel(r.place.kind), r.place.area, r.place.city].filter(Boolean).join(', ')}</p>
              <span className="dy-dots" aria-hidden="true">
                {Array.from({ length: filled }, (_, i) => <i key={i} />)}
                {Array.from({ length: empty }, (_, i) => <i key={`e${i}`} className="is-empty" />)}
              </span>
              <p>{[`${r.visits} ${r.visits === 1 ? 'visit' : 'visits'}`, r.avgSpend !== null && `₹${r.avgSpend} avg`, vibe && `usually ${vibe.label.toLowerCase()}`].filter(Boolean).join(', ')}</p>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
