'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ListPlus, Plus, X, Loader2 } from 'lucide-react'
import { navIcon, NAV_ICON_SIZE } from '@/components/ui/nav-icon'
import { toast } from 'sonner'
import ScrollNav from '@/components/ui/ScrollNav'
import NavBack from '@/components/ui/NavBack'
import MarqueeHeader from '@/components/movies/MarqueeHeader'

interface MovieList {
  id:          string
  title:       string
  slug:        string
  description: string | null
  created_at:  string
  movie_list_items: { count: number }[]
}

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

function NewListModal({ onClose, onCreated }: { onClose: () => void; onCreated: (list: MovieList) => void }) {
  const [title,       setTitle]       = useState('')
  const [slug,        setSlug]        = useState('')
  const [description, setDescription] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [saving,      setSaving]      = useState(false)

  function handleTitleChange(v: string) {
    setTitle(v)
    if (!slugTouched) setSlug(slugify(v))
  }

  async function handleCreate() {
    if (!title.trim() || !slug.trim()) return
    setSaving(true)
    const res = await fetch('/api/movies/lists', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ title: title.trim(), slug: slug.trim(), description: description.trim() || null }),
    })
    setSaving(false)
    if (res.ok) {
      const list = await res.json()
      onCreated({ ...list, movie_list_items: [{ count: 0 }] })
      toast.success(`"${title}" created`)
      onClose()
    } else {
      const err = await res.json().catch(() => ({}))
      toast.error(err.error ?? 'Failed to create list')
    }
  }

  return (
    <div className="cine-overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="cine-modal" role="dialog" aria-modal="true" aria-label="New list">
        <div className="cine-modal-head">
          <h2>New list</h2>
          <button type="button" className="cine-x" onClick={onClose} aria-label="Close"><X size={15} /></button>
        </div>
        <div className="cine-modal-body">
          <label className="cine-field">Title *
            <input autoFocus value={title} onChange={e => handleTitleChange(e.target.value)} placeholder="e.g. Best of 2024" />
          </label>
          <label className="cine-field">Slug *
            <input value={slug} onChange={e => { setSlug(e.target.value); setSlugTouched(true) }} placeholder="best-of-2024" />
            <span style={{ textTransform: 'none', letterSpacing: 0 }}>/movies/lists/{slug || '…'}</span>
          </label>
          <label className="cine-field">Description
            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="A short description…" rows={3} />
          </label>
          <div className="cine-modal-actions">
            <button type="button" className="cine-btn is-ghost" onClick={onClose}>Cancel</button>
            <button type="button" className="cine-btn is-grow" onClick={handleCreate} disabled={!title.trim() || !slug.trim() || saving}>
              {saving ? <><Loader2 size={14} className="cine-spin" /> Creating…</> : 'Create list'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ListsPage() {
  const [lists,    setLists]    = useState<MovieList[]>([])
  const [loading,  setLoading]  = useState(true)
  const [isAdmin,  setIsAdmin]  = useState(false)
  const [showNew,  setShowNew]  = useState(false)

  useEffect(() => {
    fetch('/api/movies/lists')
      .then(r => r.json())
      .then(d => { setLists(Array.isArray(d) ? d : []); setLoading(false) })
      .catch(() => setLoading(false))
    fetch('/api/auth/admin').then(r => r.json()).then(d => setIsAdmin(d.authed))
  }, [])

  return (
    <div className="cine cine-room">
      {showNew && isAdmin && (
        <NewListModal
          onClose={() => setShowNew(false)}
          onCreated={list => setLists(prev => [list, ...prev])}
        />
      )}

      <ScrollNav>
        <div className="cine-bar">
          <NavBack style={{ font: '700 21px/1 var(--ff-hand), cursive' }} />
          {isAdmin && (
            <button type="button" onClick={() => setShowNew(true)} title="New list" aria-label="New list" style={{ ...navIcon, color: 'var(--amber)' }}>
              <ListPlus size={NAV_ICON_SIZE} />
            </button>
          )}
        </div>
      </ScrollNav>

      <MarqueeHeader kicker="DOUBLE FEATURES" title="Lists" line={lists.length === 1 ? '1 programme, hand picked' : lists.length > 1 ? `${lists.length} programmes, hand picked` : 'hand picked'} />

      <div className="cine-page">
        {loading ? (
          <div className="cine-stack">
            {[1,2,3].map(i => <div key={i} className="cine-pass cine-skel" style={{ height: '82px' }} />)}
          </div>
        ) : lists.length === 0 ? (
          <div className="cine-empty cine-blank">
            No lists yet.
            {isAdmin && (
              <button type="button" className="cine-btn" onClick={() => setShowNew(true)}>
                <Plus size={15} /> Create your first list
              </button>
            )}
          </div>
        ) : (
          <div className="cine-stack">
            {lists.map(list => {
              const count = list.movie_list_items?.[0]?.count ?? 0
              return (
                <Link key={list.id} href={`/movies/lists/${list.slug}`} className="cine-pass">
                  <div className="cine-pass-main">
                    <h2>{list.title}</h2>
                    {list.description && <p>{list.description}</p>}
                  </div>
                  <div className="cine-pass-end">
                    <b>{count}</b>
                    <small>{count === 1 ? 'title' : 'titles'}</small>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
