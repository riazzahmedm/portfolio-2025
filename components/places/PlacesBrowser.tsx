'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Plus, X, Heart } from 'lucide-react'
import ScrollNav from '@/components/ui/ScrollNav'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { PLACE_KINDS, PLACE_VIBES, TIMINGS, THEATRE_KIND, type TimelineEntry, type PlaceRank } from '@/lib/places-core'
import type { Place } from '@/lib/places'
import Timeline from './Timeline'
import PlaceForm from './PlaceForm'
import TheatreVisitForm from './TheatreVisitForm'
import EditSheet from './EditSheet'
import OnThisDay from './OnThisDay'
import StampCard from './StampCard'
import Punches from './Punches'
import Wishlist from './Wishlist'
import { kindLabel } from './shared'
import NavBack from '@/components/ui/NavBack'

type Groups = { month: string; label: string; entries: TimelineEntry[] }[]
const KIND_CHIPS = [...PLACE_KINDS, { key: THEATRE_KIND, label: 'Theatre' }]

export default function PlacesBrowser() {
  const [isAdmin, setIsAdmin] = useState(false)
  const [tab,     setTab]     = useState<'visited' | 'wishlist'>('visited')
  const [search,  setSearch]  = useState('')
  const [q,       setQ]       = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [vibe,    setVibe]    = useState('')
  const [city,    setCity]    = useState('')
  const [view,    setView]    = useState<'timeline' | 'places'>('timeline')
  const [cities,  setCities]  = useState<string[]>([])
  const [ranks,   setRanks]   = useState<PlaceRank[]>([])
  const [kind,    setKind]    = useState('')
  const [timing,  setTiming]  = useState('')
  const [groups,  setGroups]  = useState<Groups>([])
  const [next,    setNext]    = useState<string | null>(null)
  const [total,   setTotal]   = useState(0)
  const [loading, setLoading] = useState(true)
  const [failed,  setFailed]  = useState(false)
  const [wish,    setWish]    = useState<Place[]>([])
  const [editing, setEditing] = useState<TimelineEntry | null>(null)
  const [deleting, setDeleting] = useState<TimelineEntry | null>(null)
  const [version, setVersion] = useState(0)   // bumped after an edit or delete, so the stamp card reloads

  useEffect(() => { fetch('/api/auth/admin').then(r => r.json()).then(d => setIsAdmin(!!d.authed)).catch(() => {}) }, [])
  const loadWish = useCallback(() => { fetch('/api/places/wishlist').then(r => (r.ok ? r.json() : [])).then(d => setWish(Array.isArray(d) ? d : [])).catch(() => {}) }, [])
  useEffect(loadWish, [loadWish])

  // The first page for the current filters ("size" lets an edit or delete reload as many rows as were showing);
  // "Load more" appends the next page. Callers set `loading` first, so this never sets state before its first await.
  const load = useCallback(async (cursor: string | null, size?: number) => {
    const qs = new URLSearchParams()
    if (kind) qs.set('kind', kind)
    if (timing) qs.set('timing', timing)
    if (vibe) qs.set('vibe', vibe)
    if (city) qs.set('city', city)
    if (q) qs.set('q', q)
    try {
      if (view === 'places') {
        const res = await fetch(`/api/places/ranking?${qs}`)
        if (!res.ok) throw new Error()
        const d = await res.json() as { places: PlaceRank[]; total: number; cities: string[] }
        setFailed(false); setRanks(d.places); setTotal(d.total); setCities(d.cities); setNext(null)
        return
      }
      if (cursor) qs.set('cursor', cursor)
      if (size) qs.set('limit', String(size))
      const res = await fetch(`/api/places/timeline?${qs}`)
      if (!res.ok) throw new Error()
      const d = await res.json() as { groups: Groups; next: string | null; total: number; cities: string[] }
      setFailed(false); setNext(d.next); setTotal(d.total); setCities(d.cities)
      setGroups(prev => {
        if (!cursor) return d.groups
        // a month can continue across pages: merge into the last group instead of repeating its heading, and
        // never show a row twice (a page restarts from the top if its cursor row was deleted in between)
        const seen = new Set(prev.flatMap(g => g.entries.map(e => `${e.source}:${e.id}`)))
        const merged = [...prev]
        for (const g of d.groups) {
          const fresh = g.entries.filter(e => !seen.has(`${e.source}:${e.id}`))
          if (fresh.length === 0) continue
          const last = merged[merged.length - 1]
          if (last && last.month === g.month) merged[merged.length - 1] = { ...last, entries: [...last.entries, ...fresh] }
          else merged.push({ ...g, entries: fresh })
        }
        return merged
      })
    } catch { setFailed(true) } finally { setLoading(false) }
  }, [kind, timing, vibe, city, q, view])
  useEffect(() => { load(null) }, [load])   // eslint-disable-line react-hooks/set-state-in-effect -- loads data from the API; state is only set after the fetch

  // After an edit or delete, reload everything that was on screen (up to the API's page cap) so "Load more" pages are not lost
  const reload = () => { setLoading(true); setVersion(v => v + 1); load(null, Math.min(100, Math.max(40, groups.reduce((n, g) => n + g.entries.length, 0)))) }
  const changeFilter = (apply: () => void) => { apply(); setLoading(true) }
  // Search as you type, a moment after you stop
  useEffect(() => {
    const t = setTimeout(() => { const next = search.trim(); if (next !== q) { setLoading(true); setQ(next) } }, 250)
    return () => clearTimeout(t)
  }, [search, q])
  const needle = search.trim().toLowerCase()
  const shownWish = wish.filter(p => (!kind || p.kind === kind) && (!needle || [p.name, p.area, p.city, kindLabel(p.kind)].filter(Boolean).join(' ').toLowerCase().includes(needle)))
  const activeFilterCount = (kind ? 1 : 0) + (tab === 'visited' ? (timing ? 1 : 0) + (vibe ? 1 : 0) + (city ? 1 : 0) : 0)

  async function confirmDelete() {
    const e = deleting; setDeleting(null)
    if (!e) return
    const res = await fetch(`/api/places/visits/${e.id}`, { method: 'DELETE' })
    if (res.ok) { toast.success('Visit deleted', { description: e.place.name }); reload() } else toast.error('Could not delete — try again')
  }

  const filtered = Boolean(kind || timing || vibe || city || q)
  const empty = !loading && !failed && (view === 'places' ? ranks.length === 0 : groups.length === 0)

  return (
    <div className="diary">
      <ScrollNav>
        <div className="dy-bar">
          <NavBack style={{ font: '700 22px/1 var(--ff-hand)' }} />
          <div className="dy-bar-end">
            <button type="button" className="dy-hand" aria-pressed={tab === 'wishlist'} aria-label={tab === 'wishlist' ? 'Back to visits' : 'Places to try'} onClick={() => setTab(t => t === 'wishlist' ? 'visited' : 'wishlist')}>
              <Heart size={20} fill={tab === 'wishlist' ? 'currentColor' : 'none'} aria-hidden /> To try{wish.length > 0 ? ` (${wish.length})` : ''}
            </button>
            {isAdmin && <Link href="/admin?tab=places" className="dy-hand" title="Log a place" aria-label="Log a place"><Plus size={22} /></Link>}
          </div>
        </div>
      </ScrollNav>

      <main className="dy-wrap">
        {tab === 'visited' ? <StampCard version={version} /> : (
          <header>
            <h1 className="dy-title">To try</h1>
            <p className="dy-sub">Places I keep meaning to go.</p>
          </header>
        )}

        <div className="dy-find">
          <div className="dy-search">
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder={tab === 'wishlist' ? 'search the list' : 'search places, dishes, films'} aria-label="Search" />
            {search && <button type="button" onClick={() => setSearch('')} aria-label="Clear search"><X size={14} /></button>}
          </div>
          <button type="button" className={`dy-filters-btn${filtersOpen || activeFilterCount ? ' is-on' : ''}`} aria-expanded={filtersOpen} aria-controls="places-filter-panel" onClick={() => setFiltersOpen(o => !o)}>
            filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </button>
        </div>

        {filtersOpen && (
          <div id="places-filter-panel" className="dy-chips">
            <FilterGroup label="Kind">
              {KIND_CHIPS.map(k => <button key={k.key} type="button" aria-pressed={kind === k.key} onClick={() => changeFilter(() => setKind(kind === k.key ? '' : k.key))}>{k.label}</button>)}
            </FilterGroup>
            {tab === 'visited' && (
              <>
                <FilterGroup label="When">
                  {TIMINGS.map(t => <button key={t.key} type="button" aria-pressed={timing === t.key} onClick={() => changeFilter(() => setTiming(timing === t.key ? '' : t.key))}>{t.label}</button>)}
                </FilterGroup>
                <FilterGroup label="How">
                  {PLACE_VIBES.map(v => <button key={v.key} type="button" aria-pressed={vibe === v.key} onClick={() => changeFilter(() => setVibe(vibe === v.key ? '' : v.key))}>{v.label}</button>)}
                </FilterGroup>
                {cities.length > 1 && (
                  <FilterGroup label="City">
                    {cities.map(c => <button key={c} type="button" aria-pressed={city === c} onClick={() => changeFilter(() => setCity(city === c ? '' : c))}>{c}</button>)}
                  </FilterGroup>
                )}
              </>
            )}
          </div>
        )}

        {tab === 'visited' ? (
          <>
            {!filtered && view === 'timeline' && <OnThisDay />}
            {filtered && !loading && !failed && total > 0 && <p className="dy-count">{total} {view === 'places' ? (total === 1 ? 'place' : 'places') : (total === 1 ? 'visit' : 'visits')} found</p>}
            <div className="dy-tabs">
              {([{ key: 'timeline' as const, label: 'By date' }, { key: 'places' as const, label: 'By place' }]).map(v => (
                <button key={v.key} type="button" aria-pressed={view === v.key} onClick={() => { if (view !== v.key) changeFilter(() => setView(v.key)) }}>{v.label}</button>
              ))}
            </div>
            {view === 'places'
              ? <Punches ranks={ranks} />
              : <Timeline groups={groups} more={Boolean(next)} isAdmin={isAdmin} onEdit={setEditing} onDelete={setDeleting} />}

            {loading && <p className="dy-status">Turning the pages…</p>}
            {failed && <p className="dy-status" role="alert">Could not load. <button type="button" className="dy-more" onClick={() => { setLoading(true); load(next) }} style={{ marginTop: '10px' }}>Retry</button></p>}
            {empty && <p className="dy-status">{kind === THEATRE_KIND && timing ? 'Only theatre visits with a time of day match a timing filter.' : filtered ? 'Nothing matches that search.' : 'Nothing logged yet.'}</p>}
            {next && !loading && <button type="button" className="dy-more" onClick={() => { setLoading(true); load(next) }}>turn the page</button>}
          </>
        ) : (
          <Wishlist places={shownWish} empty={wish.length === 0} isAdmin={isAdmin} />
        )}
      </main>

      {editing && (
        <EditSheet label={editing.source === 'theatre' ? 'Edit theatre details' : 'Edit visit'} onClose={() => setEditing(null)}>
          {editing.source === 'theatre'
            ? <TheatreVisitForm entry={editing} onSaved={() => { setEditing(null); reload() }} />
            : <PlaceForm initial={{ entry: editing }} onSaved={() => { setEditing(null); reload() }} />}
        </EditSheet>
      )}
      {deleting && <ConfirmModal title="Delete visit?" description={`Your visit to "${deleting.place.name}" will be removed.`} confirmLabel="Delete" onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />}
    </div>
  )
}

/** A labelled group of chips inside the filter panel. */
function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <b aria-hidden="true">{label}</b>
      {children}
    </div>
  )
}
