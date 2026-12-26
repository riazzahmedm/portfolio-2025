'use client'
import { useState } from 'react'
import { Trash2, PlayCircle, Eye, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import type { WatchlistItem, TMDBResult, WatchProvidersLite } from '@/lib/movies.types'
import ConfirmModal from '@/components/ui/ConfirmModal'
import TMDBPreviewModal from '@/components/movies/TMDBPreviewModal'
import StoryCardModal from '@/components/movies/StoryCardModal'
import { tiltProps, gyroRef } from '@/lib/tilt'
import { useTapReveal } from './useTapReveal'

/**
 * Where to watch, on the poster: up to three streaming logos (names in the tooltip), or "Rent or buy" when it can only be
 * hired. Series also get a "Series" tag; movies need none. Renders nothing while the lookup is pending.
 */
function Availability({ info, series }: { info?: WatchProvidersLite | null; series: boolean }) {
  const streaming = info?.streaming ?? []
  const shown = streaming.slice(0, 3)
  const more  = streaming.length - shown.length
  const names = streaming.map(s => s.name).join(', ')
  if (!series && streaming.length === 0 && !info?.rentBuy) return null

  return (
    <div className="cine-avail">
      {series && <span className="cine-pill">Series</span>}
      {shown.length > 0 ? (
        <span title={`Streaming on ${names}`} aria-label={`Streaming on ${names}`} className="cine-logos">
          {shown.map(s => (
            s.logo
              // eslint-disable-next-line @next/next/no-img-element
              ? <img key={s.name} src={s.logo} alt="" onError={e => { e.currentTarget.style.display = 'none' }} />
              : <span key={s.name} className="cine-pill">{s.name}</span>
          ))}
          {more > 0 && <span className="cine-pill">+{more}</span>}
        </span>
      ) : info?.rentBuy ? (
        <span className="cine-pill" title="Available to rent or buy">Rent or buy</span>
      ) : null}
    </div>
  )
}

export default function WatchlistCard({
  item,
  isAdmin,
  onRemoved,
  onLog,
  providers,
}: {
  item:      WatchlistItem
  isAdmin?:  boolean
  onRemoved: (id: string) => void
  onLog:     (item: WatchlistItem) => void
  providers?: WatchProvidersLite | null   // undefined while loading or unknown
}) {
  const { setBox, showing: hovered, bind } = useTapReveal()
  const [deleting,    setDeleting]    = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [preview,     setPreview]     = useState(false)
  const [sharing,     setSharing]     = useState(false)

  async function confirmRemove() {
    setConfirmOpen(false)
    setDeleting(true)
    const res = await fetch(`/api/watchlist/${item.id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Removed from Watch Later', { description: item.title })
      onRemoved(item.id)
    } else {
      toast.error('Failed to remove — try again')
      setDeleting(false)
    }
  }

  // Shape WatchlistItem into a TMDBResult for the preview modal
  const tmdbResult: TMDBResult = {
    id:           item.tmdb_id ?? 0,
    title:        item.type === 'movie' ? item.title : undefined,
    name:         item.type === 'series' ? item.title : undefined,
    poster_path:  item.poster_url  ? item.poster_url.replace(/^https:\/\/image\.tmdb\.org\/t\/p\/\w+/, '')  : null,
    backdrop_path:item.backdrop_url ? item.backdrop_url.replace(/^https:\/\/image\.tmdb\.org\/t\/p\/\w+/, '') : null,
    release_date:  item.type === 'movie'  && item.year ? `${item.year}-01-01` : undefined,
    first_air_date:item.type === 'series' && item.year ? `${item.year}-01-01` : undefined,
    genre_ids:    [],
    overview:     item.overview ?? '',
    vote_average: item.tmdb_rating ?? 0,
  }

  return (
    <>
    <article
      className="cine-card tilt"
      ref={el => { gyroRef(el); setBox(el) }}
      {...tiltProps}
      {...bind}
      data-open={hovered ? '' : undefined}
    >
      <div className="cine-lobby">
        {item.poster_url
          // eslint-disable-next-line @next/next/no-img-element
          ? <img className="cine-poster" src={item.poster_url} alt={item.title} />
          : <div className="cine-poster cine-noposter">🎬</div>
        }
        <div className="tilt-glare" />

        {/* Where to watch (and a Series tag for series) */}
        <Availability info={providers} series={item.type === 'series'} />

        {/* Actions: hover with a mouse, tap the card on a touch screen */}
        <div className="cine-acts">
          {/* View detail — always visible to everyone */}
          {item.tmdb_id && (
            <button type="button" className="cine-act" onClick={() => setPreview(true)} title="View details">
              <Eye size={13} />
            </button>
          )}
          {/* The "I'm super hyped" story card: the owner's Instagram tool, so only the admin sees it */}
          {isAdmin && (
            <button type="button" className="cine-act" onClick={() => setSharing(true)} title="Share as a story" aria-label="Share as a story">
              <Share2 size={13} />
            </button>
          )}
          {isAdmin && (
            <button type="button" className="cine-act" onClick={() => onLog(item)} title="Log it now">
              <PlayCircle size={14} />
            </button>
          )}
          {isAdmin && (
            <button type="button" className="cine-act cine-danger" onClick={() => setConfirmOpen(true)} disabled={deleting} title="Remove">
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      <div className="cine-stub">
        <div className="cine-title">{item.title}</div>
        <div className="cine-where">
          {item.genres.length > 0 && <span>{item.genres.slice(0, 2).join(', ')}</span>}
        </div>
        <div className="cine-when">
          <span className="cine-date">{item.tmdb_rating ? `★ ${Number(item.tmdb_rating).toFixed(1)}` : ''}</span>
          <span className="cine-sub">{item.year}</span>
        </div>
      </div>
    </article>

    {sharing && <StoryCardModal variants={[{ label: 'Super hyped', url: `/api/hype-card/${item.id}` }, { label: 'Coming soon', url: `/api/soon-card/${item.id}` }]} name={`${item.title} hype`} onClose={() => setSharing(false)} />}

    {confirmOpen && (
      <ConfirmModal
        title="Remove from Watch Later?"
        description={`"${item.title}" will be removed from your list.`}
        confirmLabel="Remove"
        onConfirm={confirmRemove}
        onCancel={() => setConfirmOpen(false)}
      />
    )}

    {preview && item.tmdb_id && (
      <TMDBPreviewModal
        result={tmdbResult}
        mediaType={item.type === 'movie' ? 'movie' : 'tv'}
        onClose={() => setPreview(false)}
        onPick={() => setPreview(false)}
      />
    )}
    </>
  )
}
