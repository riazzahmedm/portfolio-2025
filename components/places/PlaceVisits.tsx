'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Pencil, Trash2 } from 'lucide-react'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { useTapReveal } from '@/components/movies/useTapReveal'
import type { TimelineEntry } from '@/lib/places-core'
import { screenFormatLabel } from '@/lib/places'
import { Day, Marks, Paste, Seal, kindLabel } from './shared'
import PlaceForm from './PlaceForm'
import TheatreVisitForm from './TheatreVisitForm'
import EditSheet from './EditSheet'

/** The visits to one place, newest first. The admin can edit any visit here and delete the ones logged on this page (a theatre visit is a movie log, deleted from Movies). */
export default function PlaceVisits({ entries, isAdmin, title, empty }: { entries: TimelineEntry[]; isAdmin: boolean; title: string; empty: string }) {
  const router = useRouter()
  const [editing,  setEditing]  = useState<TimelineEntry | null>(null)
  const [deleting, setDeleting] = useState<TimelineEntry | null>(null)

  async function confirmDelete() {
    const e = deleting; setDeleting(null)
    if (!e) return
    const res = await fetch(`/api/places/visits/${e.id}`, { method: 'DELETE' })
    if (res.ok) { toast.success('Visit deleted', { description: e.place.name }); router.refresh() } else toast.error('Could not delete — try again')
  }

  return (
    <>
      <section className="dy-page">
        <h2>{title}</h2>
        {entries.length === 0 && <p className="dy-status">{empty}</p>}
        <ul>
          {entries.map(e => <VisitItem key={`${e.source}:${e.id}`} entry={e} isAdmin={isAdmin} onEdit={setEditing} onDelete={setDeleting} />)}
        </ul>
      </section>
      {editing && (
        <EditSheet label={editing.source === 'theatre' ? 'Edit theatre details' : 'Edit visit'} onClose={() => setEditing(null)}>
          {editing.source === 'theatre'
            ? <TheatreVisitForm entry={editing} onSaved={() => { setEditing(null); router.refresh() }} />
            : <PlaceForm initial={{ entry: editing }} onSaved={() => { setEditing(null); router.refresh() }} />}
        </EditSheet>
      )}
      {deleting && <ConfirmModal title="Delete visit?" description={`Your visit on ${new Date(`${deleting.date}T12:00:00`).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })} will be removed.`} confirmLabel="Delete" onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />}
    </>
  )
}

function VisitItem({ entry, isAdmin, onEdit, onDelete }: { entry: TimelineEntry; isAdmin: boolean; onEdit: (e: TimelineEntry) => void; onDelete: (e: TimelineEntry) => void }) {
  const { setBox, showing, bind } = useTapReveal()
  const movie = entry.movie
  const month = new Date(`${entry.date}T12:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const format = movie ? screenFormatLabel(movie.format) : null

  const text = (
    <span style={{ minWidth: 0 }}>
      <h3>{movie ? movie.title : month}</h3>
      <span className="dy-what">{movie ? [month, format].filter(Boolean).join(', ') : [kindLabel(entry.place.kind), entry.place.area].filter(Boolean).join(', ')}</span>
      <Marks vibe={entry.vibe} timing={entry.timing} spend={entry.spend} show={Boolean(movie)} />
    </span>
  )

  return (
    <li ref={setBox} {...(bind as object)} className={`dy-entry${isAdmin && showing ? ' has-actions' : ''}`}>
      {movie ? (
        <Link href={`/movies/${movie.id}`} className="dy-row">
          <Day entry={entry} />
          {text}
          {movie.posterUrl ? <Paste src={movie.posterUrl} poster /> : <Seal kind={entry.place.kind} />}
        </Link>
      ) : (
        <div className="dy-row">
          <Day entry={entry} />
          <div style={{ minWidth: 0 }}>
            {text}
            {entry.note && <p className="dy-note">{entry.note}</p>}
            {entry.photos.length > 0 && <div className="dy-photos">{entry.photos.map(u => <Paste key={u} src={u} />)}</div>}
          </div>
          <Seal kind={entry.place.kind} />
        </div>
      )}
      {isAdmin && (
        <div className="dy-actions" style={{ opacity: showing ? 1 : 0, pointerEvents: showing ? 'auto' : 'none' }}>
          <button type="button" className="gc-btn" title="Edit" aria-label="Edit visit" onClick={() => onEdit(entry)} style={{ color: '#ffe0a3' }}><Pencil size={13} /></button>
          {!movie && <button type="button" className="gc-btn" title="Delete" aria-label="Delete visit" onClick={() => onDelete(entry)} style={{ color: '#ff8585' }}><Trash2 size={13} /></button>}
        </div>
      )}
    </li>
  )
}
