'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Star, Clock, Globe, RefreshCw, ExternalLink } from 'lucide-react'
import type { MovieLog } from '@/lib/movies.types'
import { VIBES, PLATFORMS, DRAWS, STANDOUTS } from '@/lib/movies.types'
import PlatformIcon from '@/components/movies/PlatformIcon'
import { stubKind, vibeInk } from '@/lib/movie-stub-core'
import { screenFormatLabel } from '@/lib/places'
import { PLACE_VIBES, TIMINGS } from '@/lib/places-core'

export default function MovieDetailPage() {
  const params  = useParams()
  const id      = params?.id as string
  const [log,   setLog]   = useState<MovieLog | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!id) return
    fetch(`/api/movies/${id}`)
      .then(r => {
        if (!r.ok) { setNotFound(true); setLoading(false); return null }
        return r.json()
      })
      .then(d => { if (d) { setLog(d); setLoading(false) } })
      .catch(() => { setLoading(false); setNotFound(true) })
  }, [id])

  if (loading) return (
    <div className="cine cine-room">
      <div className="cine-screen cine-skel" />
      <div className="cine-film">
        <div className="cine-hero">
          <div className="cine-poster-card cine-skel"><div className="cine-poster" /></div>
        </div>
        <div className="cine-admit cine-skel" style={{ height: '160px' }} />
      </div>
    </div>
  )

  if (notFound || !log) return (
    <div className="cine cine-room cine-gone">
      <div className="cine-empty" style={{ padding: 0 }}>Entry not found</div>
      <Link href="/movies" className="cine-btn is-ghost">Back to the watchlog</Link>
    </div>
  )

  const vibe     = VIBES.find(v => v.key === log.vibe)
  const platform = PLATFORMS.find(p => p.key === log.platform)
  const theatreVibe = PLACE_VIBES.find(v => v.key === log.theatre_vibe)
  const theatreTiming = TIMINGS.find(t => t.key === log.theatre_timing)
  const isEpisode = log.type === 'episode' || (log.type === 'series' && log.episode != null)
  const seriesPrefix = isEpisode
    ? `S${String(log.season ?? '').padStart(2, '0')}E${String(log.episode ?? '').padStart(2, '0')}`
    : null

  const inTheatre = stubKind(log.platform) === 'theatre'
  const where = log.place ? [log.place.area, log.place.city].filter(Boolean).join(', ') : ''

  return (
    <div className="cine cine-room">

      {/* The screen: the film's backdrop between two curtains */}
      <div className="cine-screen">
        {log.backdrop_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={log.backdrop_url} alt="" />
        )}
        <div className="cine-drape is-left" aria-hidden="true" />
        <div className="cine-drape is-right" aria-hidden="true" />
        <Link href="/movies" className="cine-back"><ArrowLeft size={14} /> Watchlog</Link>
        <div className="cine-reel">{log.type}</div>
      </div>

      <div className="cine-film">
        <div className="cine-hero">
          <div className="cine-poster-card">
            {log.poster_url
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={log.poster_url} alt={log.title} className="cine-poster" />
              : <div className="cine-poster cine-noposter">🎬</div>}
          </div>
          <div>
            {seriesPrefix && <div className="cine-prefix">{seriesPrefix}</div>}
            <h1>{log.title}</h1>
            {log.year && <div className="cine-prefix">{log.year}</div>}
          </div>
        </div>

        <div className="cine-facts">
          {log.runtime && <span className="cine-fact"><Clock size={11} /> {log.runtime} min</span>}
          {log.tmdb_rating && <span className="cine-fact is-amber"><Star size={11} fill="currentColor" /> {log.tmdb_rating}</span>}
          {log.original_language && <span className="cine-fact"><Globe size={11} /> {log.original_language.toUpperCase()}</span>}
          {log.certification && <span className="cine-fact">{log.certification}</span>}
          {log.rewatch && <span className="cine-fact is-amber"><RefreshCw size={11} /> Rewatch</span>}
          {log.genres?.map(g => <span key={g} className="cine-fact">{g}</span>)}
        </div>

        {log.tagline && <p className="cine-tagline">&ldquo;{log.tagline}&rdquo;</p>}
        {log.overview && <p className="cine-text">{log.overview}</p>}

        {/* My ticket for this one, printed in the colour of where it was watched */}
        <div className="wlb-head"><h3>My ticket</h3><i /></div>
        <div className={`cine-admit cine-on-${stubKind(log.platform)}`}>
          {vibe && vibeInk(vibe.key) && (
            <span className="cine-vibe" style={{ '--ink-vibe': vibeInk(vibe.key) } as React.CSSProperties}>{vibe.emoji} {vibe.label}</span>
          )}
          <dl>
            <div>
              <dt>Watched</dt>
              <dd>{new Date(log.watched_on + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</dd>
            </div>
            {platform && (
              <div>
                <dt>Platform</dt>
                <dd><PlatformIcon platform={platform} size={18} /> {platform.label}</dd>
              </div>
            )}
            {inTheatre && (log.place || log.screen_format || theatreVibe || theatreTiming) && (
              <div>
                <dt>Theatre</dt>
                <dd>
                  {log.place?.name}
                  {where && <small>{where}</small>}
                  {(log.screen_format || theatreTiming) && <small>{[log.screen_format && screenFormatLabel(log.screen_format), theatreTiming && `${theatreTiming.label} show`].filter(Boolean).join(', ')}</small>}
                  {theatreVibe && <small>Theatre vibe: {theatreVibe.emoji} {theatreVibe.label}</small>}
                </dd>
              </div>
            )}
          </dl>
          {log.review && <p className="cine-review">&ldquo;{log.review}&rdquo;</p>}
        </div>

        {log.draws?.length > 0 && (
          <>
            <div className="wlb-head"><h3>What drew me</h3><i /></div>
            <div className="cine-tokens">
              {log.draws.map(drawKey => {
                const draw = DRAWS.find(d => d.key === drawKey)
                return <span key={drawKey} className="cine-token">{draw?.emoji} {draw?.label ?? drawKey}</span>
              })}
            </div>
          </>
        )}

        {!!log.standouts?.length && (
          <>
            <div className="wlb-head"><h3>What stood out</h3><i /></div>
            <div className="cine-tokens">
              {log.standouts.map(key => {
                const s = STANDOUTS.find(x => x.key === key)
                return <span key={key} className="cine-token">{s?.emoji} {s?.label ?? key}</span>
              })}
            </div>
          </>
        )}

        {log.favorite_person && (
          <div className="cine-person">
            <div className="cine-face">
              {log.favorite_person.profile_url
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={log.favorite_person.profile_url} alt="" />
                : '👤'}
            </div>
            <div>
              <div className="cine-name" style={{ color: 'var(--cream-hi)' }}>{log.favorite_person.name}</div>
              <div className="cine-prefix">{log.favorite_person.role}, stand-out performance</div>
            </div>
          </div>
        )}

        {log.cast_names?.length > 0 && (
          <>
            <div className="wlb-head"><h3>Cast</h3><i /></div>
            <div className="cine-tokens">
              {log.cast_names.slice(0, 12).map(name => <span key={name} className="cine-token">{name}</span>)}
            </div>
          </>
        )}

        <div className="cine-minis">
          {log.director && <div className="cine-mini"><small>Director</small><span>{log.director}</span></div>}
          {log.collection && <div className="cine-mini"><small>Collection</small><span>{log.collection}</span></div>}
          {log.imdb_id && (
            <a href={`https://www.imdb.com/title/${log.imdb_id}`} target="_blank" rel="noopener noreferrer" className="cine-mini">
              <small>IMDb</small><span>{log.imdb_id} <ExternalLink size={13} /></span>
            </a>
          )}
        </div>

        {log.keywords?.length > 0 && (
          <>
            <div className="wlb-head"><h3>Keywords</h3><i /></div>
            <div className="cine-tokens">
              {log.keywords.slice(0, 20).map(k => <span key={k} className="cine-token">{k}</span>)}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
