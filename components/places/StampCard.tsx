'use client'
import { useEffect, useState } from 'react'
import { headerStamps, type PlaceRank } from '@/lib/places-core'
import { KindIcon } from './shared'

const MAX_STAMPS = 17   // with "next?" that is three rows on a phone

/** The page header: a loyalty card with one inked stamp per place. `version` changes when a visit is edited or deleted. */
export default function StampCard({ version }: { version: number }) {
  const [ranks, setRanks] = useState<PlaceRank[] | null>(null)

  useEffect(() => {
    fetch('/api/places/ranking')
      .then(r => (r.ok ? r.json() : null))
      .then((d: { places: PlaceRank[] } | null) => { if (d) setRanks(d.places) })
      .catch(() => {})   // the card stays without stamps; the list below reports its own errors
  }, [version])

  const { stamps, more } = headerStamps(ranks ?? [], MAX_STAMPS)
  const visits = ranks?.reduce((n, r) => n + r.visits, 0) ?? 0

  return (
    <header className="dy-loyal">
      <h1>Been there</h1>
      <p>Cafés, food and outings, one stamp at a time.</p>
      <div className="dy-rings" aria-hidden="true">
        {stamps.map((p, i) => (
          <span key={p.id} className="dy-ring" title={p.name} style={{ '--i': i, '--r': `${((i * 37) % 30) - 15}deg` } as React.CSSProperties}><KindIcon kind={p.kind} /></span>
        ))}
        <span className="dy-ring is-next">next?</span>
      </div>
      <small>{visits > 0 && `${visits} ${visits === 1 ? 'visit' : 'visits'} to ${ranks!.length} ${ranks!.length === 1 ? 'place' : 'places'}. ${more ? `The latest ${stamps.length} are stamped.` : 'One stamp per place.'}`}</small>
    </header>
  )
}
