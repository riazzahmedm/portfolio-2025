'use client'
import PlaceRow from './PlaceRow'
import type { TimelineEntry } from '@/lib/places-core'

/** A diary page for each month, with one line per visit. */
export default function Timeline({ groups, more, isAdmin, onEdit, onDelete }: {
  groups: { month: string; label: string; entries: TimelineEntry[] }[]
  more: boolean   // older visits are still to be loaded, so the last month's count is not final
  isAdmin: boolean; onEdit?: (e: TimelineEntry) => void; onDelete?: (e: TimelineEntry) => void
}) {
  return (
    <div>
      {groups.map((g, i) => (
        <section key={g.month} className="dy-page" aria-label={g.label}>
          <h2>{g.label}{!(more && i === groups.length - 1) && <small>{g.entries.length} {g.entries.length === 1 ? 'visit' : 'visits'}</small>}</h2>
          <ul>
            {g.entries.map(e => <PlaceRow key={`${e.source}:${e.id}`} entry={e} isAdmin={isAdmin} onEdit={onEdit} onDelete={onDelete} />)}
          </ul>
        </section>
      ))}
    </div>
  )
}
