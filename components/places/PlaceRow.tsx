'use client'
import Link from 'next/link'
import { Pencil, Trash2 } from 'lucide-react'
import { useTapReveal } from '@/components/movies/useTapReveal'
import type { TimelineEntry } from '@/lib/places-core'
import { screenFormatLabel } from '@/lib/places'
import { Day, Marks, Paste, Seal, kindLabel } from './shared'

/** One line of a diary page: the day, what you need to remember the visit, and its poster, photo or stamp. */
export default function PlaceRow({ entry, isAdmin, onEdit, onDelete }: {
  entry: TimelineEntry; isAdmin: boolean; onEdit?: (e: TimelineEntry) => void; onDelete?: (e: TimelineEntry) => void
}) {
  const { setBox, showing, bind } = useTapReveal()
  const movie = entry.movie   // set for a theatre visit: the row is titled by the theatre, with the film underneath
  const format = movie ? screenFormatLabel(movie.format) : null
  const what = movie ? `saw ${movie.title}${format ? ` in ${format}` : ''}` : [kindLabel(entry.place.kind), entry.place.area].filter(Boolean).join(', ')

  // A theatre row edits the theatre details of its movie log; only visits can be deleted here
  return (
    <li ref={setBox} {...(bind as object)} className={`dy-entry${isAdmin && showing ? ' has-actions' : ''}`}>
      <Link href={`/places/${entry.place.id}`} className="dy-row">
        <Day entry={entry} />
        <span style={{ minWidth: 0 }}>
          <h3>{entry.place.name}</h3>
          <span className="dy-what">{what}</span>
          <Marks vibe={entry.vibe} timing={entry.timing} spend={entry.spend} show={Boolean(movie)} />
        </span>
        {movie?.posterUrl ? <Paste src={movie.posterUrl} poster /> : entry.photos[0] ? <Paste src={entry.photos[0]} /> : <Seal kind={entry.place.kind} />}
      </Link>

      {isAdmin && (
        <div className="dy-actions" style={{ opacity: showing ? 1 : 0, pointerEvents: showing ? 'auto' : 'none' }}>
          <button type="button" className="gc-btn" title="Edit" aria-label="Edit visit" onClick={() => onEdit?.(entry)} style={{ color: '#ffe0a3' }}><Pencil size={13} /></button>
          {!movie && <button type="button" className="gc-btn" title="Delete" aria-label="Delete visit" onClick={() => onDelete?.(entry)} style={{ color: '#ff8585' }}><Trash2 size={13} /></button>}
        </div>
      )}
    </li>
  )
}
