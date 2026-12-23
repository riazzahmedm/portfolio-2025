'use client'
import { useEffect, useState } from 'react'
import { X, Star, Tv, Clock, Globe, Bookmark } from 'lucide-react'
import type { TMDBResult } from '@/lib/movies.types'
// Also opened from the admin's search, so it carries the cinema styles with it
import '@/app/movies/cinema.css'

interface TMDBPersonRaw {
  id: number; name: string; role: string; profile_path: string | null; dept: string
}

interface WatchProvider {
  provider_id:   number
  provider_name: string
  logo_path:     string
}

interface TMDBSeason {
  season_number: number
  name:          string
  episode_count: number
  air_date:      string | null
  poster_path:   string | null
}

interface Details {
  genres:               string[]
  runtime:              number | null
  original_language:    string | null
  origin_country:       string[]
  tmdb_rating:          number | null
  tmdb_vote_count:      number | null
  certification:        string | null
  tagline:              string | null
  overview:             string | null
  director:             string | null
  cast_names:           string[]
  keywords:             string[]
  collection:           string | null
  imdb_id:              string | null
  budget:               number | null
  revenue:              number | null
  networks:             string[]
  production_companies: string[]
  people:               TMDBPersonRaw[]
  // TV-only
  number_of_seasons?:   number | null
  number_of_episodes?:  number | null
  seasons?:             TMDBSeason[]
  providers?: {
    flatrate: WatchProvider[]
    rent:     WatchProvider[]
    buy:      WatchProvider[]
    link:     string | null
  }
}

function fmt(n: number) {
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(1)}B`
  if (n >= 1_000_000)     return `$${(n / 1_000_000).toFixed(0)}M`
  return `$${n.toLocaleString()}`
}

export default function TMDBPreviewModal({
  result,
  mediaType,
  onClose,
  onPick,
  onWatchLater,
  pickLabel = 'Select this',
}: {
  result:         TMDBResult
  mediaType:      'movie' | 'tv'
  onClose:        () => void
  onPick:         (r: TMDBResult) => void
  onWatchLater?:  (r: TMDBResult, genres: string[]) => void
  pickLabel?:     string
}) {
  const [details,  setDetails]  = useState<Details | null>(null)
  const [loading,  setLoading]  = useState(true)

  const title    = result.title ?? result.name ?? ''
  const year     = (result.release_date ?? result.first_air_date ?? '').slice(0, 4)
  const poster   = result.poster_path   ? `https://image.tmdb.org/t/p/w342${result.poster_path}`   : null
  const backdrop = result.backdrop_path ? `https://image.tmdb.org/t/p/w1280${result.backdrop_path}` : null

  useEffect(() => {
    setLoading(true)
    fetch(`/api/tmdb/details?id=${result.id}&type=${mediaType}`)
      .then(r => (r.ok ? r.json() : Promise.reject(new Error('details unavailable'))))
      .then(d => { setDetails(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [result.id, mediaType])

  const crew = details?.people.filter(p => p.dept === 'Crew') ?? []
  const cast = details?.people.filter(p => p.dept === 'Cast') ?? []

  const providers = details?.providers

  return (
    <div className="cine-overlay is-preview" onClick={onClose}>
      <div className="cine-modal is-preview" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <div className="cine-preview-top">
          {backdrop && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={backdrop} alt="" />
          )}
          <button type="button" className="cine-x" onClick={onClose} aria-label="Close"><X size={15} /></button>
          <div className="cine-preview-poster">
            <span className="cine-thumb">
              {poster
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={poster} alt={title} />
                : '🎬'}
            </span>
          </div>
        </div>

        <div className="cine-modal-body">
          <div>
            <h2 className="cine-preview-title">{title}</h2>
            {details?.tagline && <p className="cine-tagline">&ldquo;{details.tagline}&rdquo;</p>}
            <div className="cine-facts">
              {year && <span className="cine-fact">{year}</span>}
              {details?.certification && <span className="cine-fact">{details.certification}</span>}
              {result.number_of_seasons != null && (
                <span className="cine-fact"><Tv size={10} /> {result.number_of_seasons} season{result.number_of_seasons !== 1 ? 's' : ''}</span>
              )}
              {details?.runtime && <span className="cine-fact"><Clock size={10} /> {details.runtime} min</span>}
              {details?.tmdb_rating && (
                <span className="cine-fact">
                  <Star size={10} fill="currentColor" /> {details.tmdb_rating}
                  {details.tmdb_vote_count && <span>({(details.tmdb_vote_count / 1000).toFixed(0)}k)</span>}
                </span>
              )}
              {details?.original_language && <span className="cine-fact"><Globe size={10} /> {details.original_language.toUpperCase()}</span>}
            </div>
          </div>

          {loading && (
            <div className="cine-stack">
              {[80, 60, 95, 70].map((w, i) => <div key={i} className="cine-token cine-skel" style={{ width: `${w}%`, height: '14px', padding: 0 }} />)}
            </div>
          )}

          {!loading && !details && <p className="cine-text" role="alert">Couldn&rsquo;t load the details from TMDB. Close this and try again.</p>}

          {details && (
            <>
              {details.genres.length > 0 && (
                <div className="cine-tokens">{details.genres.map(g => <span key={g} className="cine-token">{g}</span>)}</div>
              )}

              {details.overview && <p className="cine-text">{details.overview}</p>}

              {mediaType === 'tv' && details.seasons && details.seasons.length > 0 && (
                <div>
                  <h3>Seasons, {details.number_of_episodes ?? '?'} episodes in all</h3>
                  <div className="cine-results" style={{ maxHeight: 'none' }}>
                    {details.seasons.map(s => (
                      <div key={s.season_number} className="cine-result">
                        <span className="cine-thumb">
                          {s.poster_path
                            // eslint-disable-next-line @next/next/no-img-element
                            ? <img src={`https://image.tmdb.org/t/p/w92${s.poster_path}`} alt="" />
                            : '📺'}
                        </span>
                        <span className="cine-result-name">{s.name}{s.air_date && <small>{s.air_date.slice(0, 4)}</small>}</span>
                        <span className="cine-prefix">{s.episode_count} ep{s.episode_count !== 1 ? 's' : ''}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {crew.length > 0 && (
                <div>
                  <h3>Behind the camera</h3>
                  <div className="cine-tokens">
                    {crew.map(p => <span key={`${p.id}-${p.role}`} className="cine-token"><b>{p.name}</b> {p.role}</span>)}
                  </div>
                </div>
              )}

              {cast.length > 0 && (
                <div>
                  <h3>Cast</h3>
                  <div className="cine-cast">
                    {cast.map(p => (
                      <div key={`${p.id}-${p.role}`}>
                        <span className="cine-face">
                          {p.profile_path
                            // eslint-disable-next-line @next/next/no-img-element
                            ? <img src={`https://image.tmdb.org/t/p/w92${p.profile_path}`} alt="" />
                            : '👤'}
                        </span>
                        {p.name}
                        <small>{p.role}</small>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3>Details</h3>
                <div className="cine-pairs">
                  {details.collection && <div style={{ gridColumn: '1 / -1' }}><small>Collection</small>{details.collection}</div>}
                  {details.origin_country.length > 0 && <div><small>Country</small>{details.origin_country.join(', ')}</div>}
                  {details.networks.length > 0 && <div><small>Network</small>{details.networks.join(', ')}</div>}
                  {details.budget != null && details.budget > 0 && <div><small>Budget</small>{fmt(details.budget)}</div>}
                  {details.revenue != null && details.revenue > 0 && <div><small>Revenue</small>{fmt(details.revenue)}</div>}
                  {details.production_companies.length > 0 && <div style={{ gridColumn: '1 / -1' }}><small>Production</small>{details.production_companies.slice(0, 4).join(', ')}</div>}
                  {details.imdb_id && (
                    <div>
                      <small>IMDb</small>
                      <a href={`https://www.imdb.com/title/${details.imdb_id}`} target="_blank" rel="noopener noreferrer">{details.imdb_id}</a>
                    </div>
                  )}
                </div>
              </div>

              {providers && (providers.flatrate.length > 0 || providers.rent.length > 0 || providers.buy.length > 0) && (
                <div>
                  <h3>Where to watch</h3>
                  {providers.flatrate.length > 0 && (
                    <div className="cine-logos-row">
                      {providers.flatrate.map(p => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={p.provider_id} src={`https://image.tmdb.org/t/p/w45${p.logo_path}`} alt={p.provider_name} title={p.provider_name} />
                      ))}
                    </div>
                  )}
                  {providers.rent.length > 0 && (
                    <>
                      <div className="cine-field">Rent</div>
                      <div className="cine-logos-row">
                        {providers.rent.map(p => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img key={p.provider_id} src={`https://image.tmdb.org/t/p/w45${p.logo_path}`} alt={p.provider_name} title={p.provider_name} />
                        ))}
                      </div>
                    </>
                  )}
                  {providers.link && <a href={providers.link} target="_blank" rel="noopener noreferrer" className="cine-link">Full availability on JustWatch</a>}
                </div>
              )}

              {details.keywords.length > 0 && (
                <div>
                  <h3>Keywords</h3>
                  <div className="cine-tokens">{details.keywords.slice(0, 20).map(k => <span key={k} className="cine-token">{k}</span>)}</div>
                </div>
              )}
            </>
          )}

          <div className="cine-modal-actions cine-preview-actions">
            <button type="button" className="cine-btn is-grow" onClick={() => { onPick(result); onClose() }}>{pickLabel}</button>
            {onWatchLater && (
              <button type="button" className="cine-btn is-ghost" title="Save for later" onClick={() => { onWatchLater(result, details?.genres ?? []); onClose() }}>
                <Bookmark size={14} /> Later
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
