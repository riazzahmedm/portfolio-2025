'use client'
import { useEffect, useState, useRef } from 'react'
import { CheckCircle, PauseCircle, XCircle, Tv, ChevronUp, ChevronDown, Plus, Search, X, Loader2 } from 'lucide-react'
import { navIcon, NAV_ICON_SIZE } from '@/components/ui/nav-icon'
import { toast } from 'sonner'
import ScrollNav from '@/components/ui/ScrollNav'
import NavBack from '@/components/ui/NavBack'
import MarqueeHeader from '@/components/movies/MarqueeHeader'

interface SeriesProgress {
  id:               string
  tmdb_id:          number
  title:            string
  poster_url:       string | null
  current_season:   number
  current_episode:  number
  status:           'watching' | 'on_hold' | 'dropped' | 'completed'
  total_seasons:    number | null
  total_episodes:   number | null
  notes:            string | null
  last_updated:     string
}

interface TMDBResult {
  id:           number
  name:         string
  poster_path:  string | null
  first_air_date?: string
  overview?:    string
  number_of_seasons?: number
  number_of_episodes?: number
}

const STATUS_CONFIG = {
  watching:  { color: '#9be15d',  icon: <Tv size={13} />,          label: 'Watching'   },
  on_hold:   { color: '#ffc861',  icon: <PauseCircle size={13} />, label: 'On Hold'    },
  dropped:   { color: '#ff8585',  icon: <XCircle size={13} />,     label: 'Dropped'    },
  completed: { color: '#d9b8ff',  icon: <CheckCircle size={13} />, label: 'Completed'  },
}

function AddSeriesModal({ onClose, onAdded }: { onClose: () => void; onAdded: (item: SeriesProgress) => void }) {
  const [query,    setQuery]    = useState('')
  const [results,  setResults]  = useState<TMDBResult[]>([])
  const [loading,  setLoading]  = useState(false)
  const [selected, setSelected] = useState<TMDBResult | null>(null)
  const [status,   setStatus]   = useState<'watching' | 'on_hold' | 'dropped' | 'completed'>('watching')
  const [saving,   setSaving]   = useState(false)
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current)
    if (!query.trim()) { setResults([]); return }
    debounce.current = setTimeout(async () => {
      setLoading(true)
      try {
        const res  = await fetch(`/api/tmdb/search?q=${encodeURIComponent(query)}&type=tv`)
        const data = await res.json()
        setResults(Array.isArray(data) ? data : [])
      } finally { setLoading(false) }
    }, 320)
  }, [query])

  async function handleAdd() {
    if (!selected) return
    setSaving(true)
    const poster_url = selected.poster_path
      ? `https://image.tmdb.org/t/p/w185${selected.poster_path}`
      : null
    const res = await fetch('/api/series-progress', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        tmdb_id:        selected.id,
        title:          selected.name,
        poster_url,
        status,
        total_seasons:  selected.number_of_seasons  ?? null,
        total_episodes: selected.number_of_episodes ?? null,
      }),
    })
    setSaving(false)
    if (res.ok) {
      const item = await res.json()
      onAdded(item)
      toast.success(`"${selected.name}" added to tracker`)
      onClose()
    } else {
      const err = await res.json().catch(() => ({}))
      toast.error(err.error ?? 'Failed to add')
    }
  }

  return (
    <div className="cine-overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="cine-modal" role="dialog" aria-modal="true" aria-label="Add a series">
        <div className="cine-modal-head">
          <h2>Add a series</h2>
          <button type="button" className="cine-x" onClick={onClose} aria-label="Close"><X size={15} /></button>
        </div>
        <div className="cine-modal-body">
          <div className="cine-search-box">
            <Search size={14} />
            <input autoFocus value={query} onChange={e => { setQuery(e.target.value); setSelected(null) }} placeholder="Search TV shows…" />
            {loading && <Loader2 size={14} className="cine-spin" />}
          </div>

          {results.length > 0 && !selected && (
            <div className="cine-results">
              {results.map(r => (
                <button type="button" key={r.id} onClick={() => setSelected(r)} className="cine-result">
                  <span className="cine-thumb">
                    {r.poster_path
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={`https://image.tmdb.org/t/p/w92${r.poster_path}`} alt="" />
                      : <Tv size={12} />}
                  </span>
                  <span className="cine-result-name">{r.name}{r.first_air_date && <small>{r.first_air_date.slice(0, 4)}</small>}</span>
                </button>
              ))}
            </div>
          )}

          {selected && (
            <>
              <div className="cine-result">
                <span className="cine-thumb">
                  {selected.poster_path
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={`https://image.tmdb.org/t/p/w92${selected.poster_path}`} alt="" />
                    : <Tv size={12} />}
                </span>
                <span className="cine-result-name">
                  {selected.name}
                  {selected.number_of_seasons && <small>{selected.number_of_seasons} seasons · {selected.number_of_episodes ?? '?'} episodes</small>}
                </span>
                <button type="button" className="cine-x" onClick={() => setSelected(null)} aria-label="Choose another"><X size={14} /></button>
              </div>
              <div className="cine-chips" role="group" aria-label="Status">
                {(Object.entries(STATUS_CONFIG) as [keyof typeof STATUS_CONFIG, typeof STATUS_CONFIG[keyof typeof STATUS_CONFIG]][]).map(([k, v]) => (
                  <button type="button" key={k} onClick={() => setStatus(k)} aria-pressed={status === k} className={`cine-chip${status === k ? ' is-on' : ''}`}>
                    {v.icon} {v.label}
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="cine-modal-actions">
            <button type="button" className="cine-btn is-ghost" onClick={onClose}>Cancel</button>
            <button type="button" className="cine-btn is-grow" onClick={handleAdd} disabled={!selected || saving}>
              {saving ? <><Loader2 size={14} className="cine-spin" /> Adding…</> : 'Add to tracker'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function TrackerPage() {
  const [items,      setItems]      = useState<SeriesProgress[]>([])
  const [loading,    setLoading]    = useState(true)
  const [isAdmin,    setIsAdmin]    = useState(false)
  const [showAdd,    setShowAdd]    = useState(false)

  useEffect(() => {
    fetch('/api/series-progress').then(r => r.json()).then(d => { setItems(Array.isArray(d) ? d : []); setLoading(false) }).catch(() => setLoading(false))
    fetch('/api/auth/admin').then(r => r.json()).then(d => setIsAdmin(d.authed))
  }, [])

  async function updateProgress(id: string, field: 'current_season' | 'current_episode' | 'status', value: number | string) {
    const res = await fetch(`/api/series-progress/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: value }),
    })
    if (res.ok) {
      const updated = await res.json()
      setItems(prev => prev.map(i => i.id === id ? updated : i))
    } else {
      toast.error('Failed to update')
    }
  }

  async function deleteItem(id: string, title: string) {
    if (!confirm(`Remove "${title}" from tracker?`)) return
    const res = await fetch(`/api/series-progress/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setItems(prev => prev.filter(i => i.id !== id))
      toast.success('Removed from tracker')
    } else {
      toast.error('Failed to remove')
    }
  }

  const grouped = {
    watching:  items.filter(i => i.status === 'watching'),
    on_hold:   items.filter(i => i.status === 'on_hold'),
    completed: items.filter(i => i.status === 'completed'),
    dropped:   items.filter(i => i.status === 'dropped'),
  }

  return (
    <div className="cine cine-room">
      {showAdd && isAdmin && (
        <AddSeriesModal
          onClose={() => setShowAdd(false)}
          onAdded={item => setItems(prev => {
            const exists = prev.find(i => i.id === item.id)
            return exists ? prev.map(i => i.id === item.id ? item : i) : [item, ...prev]
          })}
        />
      )}

      <ScrollNav>
        <div className="cine-bar">
          <NavBack style={{ font: '700 21px/1 var(--ff-hand), cursive' }} />
          {isAdmin && (
            <button type="button" onClick={() => setShowAdd(true)} title="Add series" aria-label="Add series" style={{ ...navIcon, color: 'var(--amber)' }}>
              <Tv size={NAV_ICON_SIZE} />
            </button>
          )}
        </div>
      </ScrollNav>

      <MarqueeHeader kicker="TO BE CONTINUED" title="Series Tracker" line={items.length ? `${items.length} on the reel` : 'where I am in each'} />

      <div className="cine-page">
        {loading ? (
          <div className="cine-stack">
            {[1,2,3,4].map(i => <div key={i} className="cine-row cine-skel" style={{ height: '92px' }} />)}
          </div>
        ) : items.length === 0 ? (
          <div className="cine-empty cine-blank">
            No series being tracked yet.
            {isAdmin && (
              <button type="button" className="cine-btn" onClick={() => setShowAdd(true)}>
                <Plus size={15} /> Track your first series
              </button>
            )}
          </div>
        ) : (
          (Object.entries(grouped) as [keyof typeof grouped, SeriesProgress[]][])
            .filter(([, list]) => list.length > 0)
            .map(([status, list]) => {
              const cfg = STATUS_CONFIG[status]
              return (
                <section key={status}>
                  <div className="wlb-head" style={{ color: cfg.color }}>
                    <h3>{cfg.label}</h3>
                    <span>{list.length}</span>
                    <i />
                  </div>

                  <div className="cine-stack">
                    {list.map(item => {
                      const progress = item.total_seasons && item.total_seasons > 0
                        ? Math.round(((item.current_season - 1) / item.total_seasons) * 100)
                        : null
                      return (
                        <div key={item.id} className="cine-row">
                          <div className="cine-thumb">
                            {item.poster_url
                              // eslint-disable-next-line @next/next/no-img-element
                              ? <img src={item.poster_url} alt="" />
                              : <Tv size={14} />}
                          </div>

                          <div className="cine-info">
                            <div className="cine-name">{item.title}</div>
                            <div className="cine-meta">
                              <span>S{String(item.current_season).padStart(2,'0')} E{String(item.current_episode).padStart(2,'0')}</span>
                              {item.total_seasons && <span>of {item.total_seasons} seasons</span>}
                            </div>
                            {progress !== null && <div className="cine-meter"><i style={{ width: `${progress}%` }} /></div>}
                          </div>

                          {/* Season/Episode controls — admin only */}
                          {isAdmin && (
                            <div className="cine-controls">
                              <div className="cine-step">
                                S
                                <button type="button" className="cine-mini-btn" onClick={() => updateProgress(item.id, 'current_season', Math.max(1, item.current_season - 1))} aria-label={`Previous season for ${item.title}`}><ChevronDown size={13} /></button>
                                <button type="button" className="cine-mini-btn" onClick={() => updateProgress(item.id, 'current_season', item.current_season + 1)} aria-label={`Next season for ${item.title}`}><ChevronUp size={13} /></button>
                              </div>
                              <div className="cine-step">
                                E
                                <button type="button" className="cine-mini-btn" onClick={() => updateProgress(item.id, 'current_episode', Math.max(0, item.current_episode - 1))} aria-label={`Previous episode for ${item.title}`}><ChevronDown size={13} /></button>
                                <button type="button" className="cine-mini-btn" onClick={() => updateProgress(item.id, 'current_episode', item.current_episode + 1)} aria-label={`Next episode for ${item.title}`}><ChevronUp size={13} /></button>
                              </div>
                              <select className="cine-pick" value={item.status} onChange={e => updateProgress(item.id, 'status', e.target.value)} aria-label={`Status of ${item.title}`}>
                                {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                              </select>
                              <button type="button" className="cine-mini-btn is-danger" onClick={() => deleteItem(item.id, item.title)} aria-label={`Remove ${item.title} from tracker`} title="Remove">
                                <XCircle size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </section>
              )
            })
        )}
      </div>
    </div>
  )
}
