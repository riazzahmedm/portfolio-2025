import Link from 'next/link'
import { Check, ExternalLink } from 'lucide-react'
import type { Place } from '@/lib/places'
import { kindLabel } from './shared'

/** The places still to try, as sticky notes. */
export default function Wishlist({ places, empty, isAdmin }: { places: Place[]; empty: boolean; isAdmin: boolean }) {
  return (
    <section aria-label="To try">
      {places.length === 0 && <p className="dy-status">{empty ? 'Nothing on the list yet.' : 'Nothing on the list matches.'}</p>}
      <ul className="dy-notes">
        {places.map(p => (
          <li key={p.id} className="dy-sticky">
            <Link href={`/places/${p.id}`}>
              <h3>{p.name}</h3>
              <p>{[kindLabel(p.kind), p.area, p.city].filter(Boolean).join(', ')}</p>
            </Link>
            {(p.maps_url || isAdmin) && (
              <div>
                {p.maps_url && <a href={p.maps_url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${p.name} in Maps`}><ExternalLink size={16} /></a>}
                {isAdmin && <Link href={`/admin?tab=places&place=${p.id}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginLeft: 'auto' }}><Check size={14} /> Visited</Link>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
