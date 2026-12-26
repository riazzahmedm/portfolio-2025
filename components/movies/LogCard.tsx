'use client'
import { useState } from 'react'
import { Share2, Trash2, Pencil, RefreshCw, Eye } from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'
import type { MovieLog, TMDBResult } from '@/lib/movies.types'
import { VIBES, PLATFORMS } from '@/lib/movies.types'
import StoryCardModal from './StoryCardModal'
import ConfirmModal from '@/components/ui/ConfirmModal'
import TMDBPreviewModal from './TMDBPreviewModal'
import { tiltProps, gyroRef } from '@/lib/tilt'
import { stubKind, stubWhere, stubDate, vibeInk } from '@/lib/movie-stub-core'
import { placeLine, screenFormatLabel } from '@/lib/places'
import { PLACE_VIBES, TIMINGS } from '@/lib/places-core'
import { useTapReveal } from './useTapReveal'

export default function LogCard({
  log,
  isAdmin,
  showType = true,
  onDeleted,
  onEdit,
}: {
  log:        MovieLog
  isAdmin?:   boolean
  showType?:  boolean   // the Movie/Series badge is redundant when the list is already filtered by type
  onDeleted?: (id: string) => void
  onEdit?:    (log: MovieLog) => void
}) {
  const [showStory,   setShowStory]   = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [deleting,    setDeleting]    = useState(false)
  const { setBox, showing: hovered, bind } = useTapReveal()
  const [confirmOpen, setConfirmOpen] = useState(false)

  // Shape MovieLog into TMDBResult for the preview modal
  const tmdbResult: TMDBResult | null = log.tmdb_id ? {
    id:            log.tmdb_id,
    title:         log.type === 'movie' ? log.title : undefined,
    name:          log.type !== 'movie' ? log.title : undefined,
    poster_path:   log.poster_url   ? log.poster_url.replace(/^https:\/\/image\.tmdb\.org\/t\/p\/\w+/, '')   : null,
    backdrop_path: log.backdrop_url ? log.backdrop_url.replace(/^https:\/\/image\.tmdb\.org\/t\/p\/\w+/, '') : null,
    release_date:   log.type === 'movie' && log.year ? `${log.year}-01-01` : undefined,
    first_air_date: log.type !== 'movie' && log.year ? `${log.year}-01-01` : undefined,
    genre_ids:     [],
    overview:      log.overview ?? '',
    vote_average:  log.tmdb_rating ?? 0,
  } : null

  // An episode-of-series = type 'episode' OR type 'series' with episode number filled
  const isEpisodeLog = log.type === 'episode' || (log.type === 'series' && log.episode != null)

  const seriesPrefix = isEpisodeLog
    ? `S${String(log.season ?? '').padStart(2, '0')}E${String(log.episode ?? '').padStart(2, '0')}`
    : null

  const subtitle = isEpisodeLog
    ? log.episode_title ?? ''
    : log.year?.toString() ?? ''

  // What the ticket stub says about where and when
  const kind    = stubKind(log.platform)
  const where   = stubWhere({
    platform:      log.platform,
    platformLabel: PLATFORMS.find(x => x.key === log.platform)?.label ?? null,
    placeName:     log.place?.name ?? null,
    formatLabel:   screenFormatLabel(log.screen_format),
    timingLabel:   TIMINGS.find(t => t.key === log.theatre_timing)?.label ?? null,
  })
  // the city and how the theatre was are in the tooltip, so the name has room on a narrow ticket
  const tvibe   = PLACE_VIBES.find(v => v.key === log.theatre_vibe)
  const fullWhere = kind === 'theatre'
    ? [placeLine(log.place), ...where.slice(1), tvibe ? `${tvibe.emoji} ${tvibe.label}` : null].filter(Boolean).join(' · ')
    : where.join(' · ')
  const vibe    = VIBES.find(x => x.key === log.vibe)
  const ink     = log.vibe ? vibeInk(log.vibe) : null

  async function confirmDelete() {
    setConfirmOpen(false)
    setDeleting(true)
    const res = await fetch(`/api/movies/${log.id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Entry deleted', { description: log.title })
      onDeleted?.(log.id)
    } else {
      toast.error('Failed to delete — try again')
      setDeleting(false)
    }
  }

  return (
    <>
      <article
        className={`cine-card tilt cine-on-${kind}`}
        ref={el => { gyroRef(el); setBox(el) }}
        {...tiltProps}
        {...bind}
        data-open={hovered ? '' : undefined}
      >
        <div className="cine-lobby">
          {log.poster_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="cine-poster" src={log.poster_url} alt={log.title} />
          ) : (
            <div className="cine-poster cine-noposter">🎬</div>
          )}
          <div className="tilt-glare" />

          {/* Series / Episode tag, only when the list mixes types */}
          {showType && log.type !== 'movie' && <span className="cine-tag">{log.type}</span>}

          {/* Rewatch badge — the action buttons take its corner when the card is open */}
          {log.rewatch && <span className="cine-rewatch" title="Rewatch" aria-label="Rewatch"><RefreshCw size={11} /></span>}

          <div className="cine-acts">
            {tmdbResult && (
              <button type="button" className="cine-act" onClick={() => setShowPreview(true)} title="Quick preview">
                <Eye size={13} />
              </button>
            )}
            {isAdmin && (
              <button type="button" className="cine-act" onClick={() => setShowStory(true)} title="Share to Instagram Story">
                <Share2 size={13} />
              </button>
            )}
            {isAdmin && onEdit && (
              <button type="button" className="cine-act" onClick={() => onEdit(log)} title="Edit">
                <Pencil size={13} />
              </button>
            )}
            {isAdmin && (
              <button type="button" className="cine-act cine-danger" onClick={() => setConfirmOpen(true)} disabled={deleting} title="Delete">
                <Trash2 size={13} />
              </button>
            )}
          </div>
        </div>

        <div className={`cine-stub${log.favorite_person ? ' has-face' : ''}`}>
          {log.favorite_person && (
            <span className="cine-avatar" title={`Favourite: ${log.favorite_person.name}`} aria-label={`Favourite: ${log.favorite_person.name}`}>
              {log.favorite_person.profile_url
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={log.favorite_person.profile_url} alt="" />
                : '👤'}
            </span>
          )}
          {vibe && ink && <span className="cine-vibe" style={{ '--ink-vibe': ink } as React.CSSProperties}>{vibe.label}</span>}
          {seriesPrefix && <div className="cine-prefix">{seriesPrefix}</div>}
          <Link href={`/movies/${log.id}`} className="cine-title">{log.title}</Link>
          <div className="cine-where" title={fullWhere || undefined}>
            {where.map(line => <span key={line}>{line}</span>)}
          </div>
          <div className="cine-when">
            <span className="cine-date">{stubDate(log.watched_on, new Date().getFullYear())}</span>
            <span className="cine-sub">{subtitle}</span>
          </div>
        </div>
      </article>

      {showStory && <StoryCardModal log={log} variants={[{ label: 'Classic', url: `/api/story-card/${log.id}` }, { label: 'Poster', url: `/api/watched-card/${log.id}` }, { label: 'Ticket', url: `/api/ticket-card/${log.id}` }]} onClose={() => setShowStory(false)} />}

      {showPreview && tmdbResult && (
        <TMDBPreviewModal
          result={tmdbResult}
          mediaType={log.type === 'movie' ? 'movie' : 'tv'}
          onClose={() => setShowPreview(false)}
          onPick={() => setShowPreview(false)}
        />
      )}

      {confirmOpen && (
        <ConfirmModal
          title="Delete entry?"
          description={`"${log.title}" will be permanently removed.`}
          confirmLabel="Delete"
          onConfirm={confirmDelete}
          onCancel={() => setConfirmOpen(false)}
        />
      )}
    </>
  )
}
