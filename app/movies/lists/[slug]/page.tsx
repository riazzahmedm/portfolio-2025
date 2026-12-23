'use client'
import { useEffect, useState, useRef } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ListPlus, Plus, Search, X, Loader2, Trash2, Film, Tv } from 'lucide-react'
import { navIcon, NAV_ICON_SIZE } from '@/components/ui/nav-icon'
import { toast } from 'sonner'
import ScrollNav from '@/components/ui/ScrollNav'
import NavBack from '@/components/ui/NavBack'
import MarqueeHeader from '@/components/movies/MarqueeHeader'

interface ListItem {
  id: string; title: string; poster_url: string | null; type: string | null
  year: number | null; note: string | null; rank: number; log_id: string | null
  tmdb_id?: number | null
}
interface MovieList {
  id: string; title: string; description: string | null; created_at: string
  movie_list_items: ListItem[]
}
interface TMDBResult {
  id:            number
  title?:        string
  name?:         string
  poster_path:   string | null
  release_date?: string
  first_air_date?: string
  media_type?:   string
}

function AddItemModal({ slug, onClose, onAdded }: { slug: string; onClose: () => void; onAdded: (item: ListItem) => void }) {
  const [query,    setQuery]    = useState('')
  const [mediaTab, setMediaTab] = useState<'movie' | 'tv'>('movie')
  const [results,  setResults]  = useState<TMDBResult[]>([])
  const [loading,  setLoading]  = useState(false)
  const [selected, setSelected] = useState<TMDBResult | null>(null)
  const [note,     setNote]     = useState('')
  const [saving,   setSaving]   = useState(false)
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current)
    if (!query.trim()) { setResults([]); return }
    debounce.current = setTimeout(async () => {
      setLoading(true)
      try {
        const res  = await fetch(`/api/tmdb/search?q=${encodeURIComponent(query)}&type=${mediaTab}`)
        const data = await res.json()
        setResults(Array.isArray(data) ? data : [])
      } finally { setLoading(false) }
    }, 320)
  }, [query, mediaTab])

  // Reset results when switching tab
  useEffect(() => { setResults([]); setSelected(null) }, [mediaTab])

  async function handleAdd() {
    if (!selected) return
    setSaving(true)
    const title      = selected.title ?? selected.name ?? ''
    const year       = parseInt((selected.release_date ?? selected.first_air_date ?? '').slice(0, 4)) || null
    const poster_url = selected.poster_path
      ? `https://image.tmdb.org/t/p/w185${selected.poster_path}`
      : null
    const type = mediaTab === 'tv' ? 'series' : 'movie'

    const res = await fetch(`/api/movies/lists/${slug}/items`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ tmdb_id: selected.id, title, poster_url, type, year, note: note.trim() || null, rank: 0 }),
    })
    setSaving(false)
    if (res.ok) {
      const item = await res.json()
      onAdded(item)
      toast.success(`"${title}" added to list`)
      onClose()
    } else {
      const err = await res.json().catch(() => ({}))
      toast.error(err.error ?? 'Failed to add item')
    }
  }

  const displayName = (r: TMDBResult) => r.title ?? r.name ?? ''
  const displayYear = (r: TMDBResult) => (r.release_date ?? r.first_air_date ?? '').slice(0, 4)

  return (
    <div className="cine-overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="cine-modal" role="dialog" aria-modal="true" aria-label="Add to this list">
        <div className="cine-modal-head">
          <h2>Add to this list</h2>
          <button type="button" className="cine-x" onClick={onClose} aria-label="Close"><X size={15} /></button>
        </div>
        <div className="cine-modal-body">
          <div className="cine-modal-actions">
            {(['movie', 'tv'] as const).map(t => (
              <button type="button" key={t} onClick={() => setMediaTab(t)} aria-pressed={mediaTab === t} className={`cine-chip${mediaTab === t ? ' is-on' : ''}`}>
                {t === 'movie' ? <Film size={11} /> : <Tv size={11} />}
                {t === 'movie' ? 'Movie' : 'TV Series'}
              </button>
            ))}
          </div>

          <div className="cine-search-box">
            <Search size={14} />
            <input
              autoFocus
              value={query}
              onChange={e => { setQuery(e.target.value); setSelected(null) }}
              placeholder={`Search ${mediaTab === 'movie' ? 'movies' : 'TV shows'}…`}
            />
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
                      : mediaTab === 'movie' ? <Film size={12} /> : <Tv size={12} />}
                  </span>
                  <span className="cine-result-name">{displayName(r)}{displayYear(r) && <small>{displayYear(r)}</small>}</span>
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
                    : <Film size={12} />}
                </span>
                <span className="cine-result-name">{displayName(selected)}{displayYear(selected) && <small>{displayYear(selected)}</small>}</span>
                <button type="button" className="cine-x" onClick={() => { setSelected(null); setResults([]) }} aria-label="Choose another"><X size={14} /></button>
              </div>
              <label className="cine-field">Note (optional)
                <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Why this is on the list…" rows={2} />
              </label>
            </>
          )}

          <div className="cine-modal-actions">
            <button type="button" className="cine-btn is-ghost" onClick={onClose}>Cancel</button>
            <button type="button" className="cine-btn is-grow" onClick={handleAdd} disabled={!selected || saving}>
              {saving ? <><Loader2 size={14} className="cine-spin" /> Adding…</> : 'Add to list'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ListDetailPage() {
  const params = useParams()
  const slug   = params?.slug as string
  const [list,    setList]    = useState<MovieList | null>(null)
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [showAdd, setShowAdd] = useState(false)

  useEffect(() => {
    if (!slug) return
    fetch(`/api/movies/lists/${slug}`)
      .then(r => r.json())
      .then(d => { setList(d); setLoading(false) })
      .catch(() => setLoading(false))
    fetch('/api/auth/admin').then(r => r.json()).then(d => setIsAdmin(d.authed))
  }, [slug])

  async function deleteItem(itemId: string, title: string) {
    if (!confirm(`Remove "${title}" from list?`)) return
    const res = await fetch(`/api/movies/lists/${slug}/items/${itemId}`, { method: 'DELETE' })
    if (res.ok) {
      setList(prev => prev ? { ...prev, movie_list_items: prev.movie_list_items.filter(i => i.id !== itemId) } : prev)
      toast.success('Item removed')
    } else {
      toast.error('Failed to remove')
    }
  }

  if (loading) return (
    <div className="cine cine-room">
      <ScrollNav><div className="cine-bar"><NavBack style={{ font: '700 21px/1 var(--ff-hand), cursive' }} /></div></ScrollNav>
      <div className="cine-page cine-stack">
        {[0, 1, 2, 3, 4].map(i => <div key={i} className="cine-row cine-skel" style={{ height: '92px' }} />)}
      </div>
    </div>
  )

  if (!list) return (
    <div className="cine cine-room cine-gone">
      <div className="cine-empty" style={{ padding: 0 }}>List not found</div>
      <Link href="/movies/lists" className="cine-btn is-ghost">All lists</Link>
    </div>
  )

  const items = (list.movie_list_items ?? []).sort((a, b) => a.rank - b.rank)

  return (
    <div className="cine cine-room">
      {showAdd && isAdmin && (
        <AddItemModal
          slug={slug}
          onClose={() => setShowAdd(false)}
          onAdded={item => setList(prev => prev ? { ...prev, movie_list_items: [...prev.movie_list_items, item] } : prev)}
        />
      )}

      <ScrollNav>
        <div className="cine-bar">
          <NavBack style={{ font: '700 21px/1 var(--ff-hand), cursive' }} />
          {isAdmin && (
            <button type="button" onClick={() => setShowAdd(true)} title="Add item" aria-label="Add item" style={{ ...navIcon, color: 'var(--amber)' }}>
              <ListPlus size={NAV_ICON_SIZE} />
            </button>
          )}
        </div>
      </ScrollNav>

      <MarqueeHeader kicker="THE PROGRAMME" title={list.title} line={`${items.length} ${items.length === 1 ? 'title' : 'titles'}`} />

      <div className="cine-page">
        {list.description && <p className="cine-text" style={{ textAlign: 'center', margin: '0 0 24px' }}>{list.description}</p>}

        {items.length === 0 ? (
          <div className="cine-empty cine-blank">
            Nothing on this list yet.
            {isAdmin && (
              <button type="button" className="cine-btn" onClick={() => setShowAdd(true)}>
                <Plus size={15} /> Add the first item
              </button>
            )}
          </div>
        ) : (
          <div className="cine-stack">
            {items.map((item, i) => (
              <div key={item.id} className="cine-row" style={{ flexWrap: 'nowrap' }}>
                <div className="cine-rank">{i + 1}</div>
                <div className="cine-thumb">
                  {item.poster_url
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={item.poster_url} alt="" />
                    : <Film size={16} />}
                </div>
                <div className="cine-info">
                  {item.log_id
                    ? <Link href={`/movies/${item.log_id}`} className="cine-name">{item.title}</Link>
                    : <span className="cine-name">{item.title}</span>}
                  <div className="cine-meta">
                    {item.year && <span>{item.year}</span>}
                    {item.type && <span className="cine-kind">{item.type}</span>}
                  </div>
                  {item.note && <p className="cine-note">{item.note}</p>}
                </div>
                {isAdmin && (
                  <button type="button" className="cine-mini-btn is-danger" onClick={() => deleteItem(item.id, item.title)} aria-label={`Remove ${item.title}`} title="Remove">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
