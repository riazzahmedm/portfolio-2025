'use client'
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import ScrollNav from '@/components/ui/ScrollNav'
import { PenSquare, X } from 'lucide-react'
import { AnimatePresence } from 'framer-motion'
import type { BlogPostSummary } from '@/lib/blog.types'
import StoryCard from '@/components/blog/StoryCard'
import { ThemeToggle } from '@/components/blog/BlogTheme'
import { navIcon, NAV_ICON_SIZE } from '@/components/ui/nav-icon'
import Loader from '@/components/ui/Loader'
import NavBack from '@/components/ui/NavBack'

// The active tag lives in the URL so tag links are shareable and survive a reload.
// Reading it through useSyncExternalStore keeps the server render unfiltered
// (crawlable, cached) and applies the filter right after hydration.
const TAG_EVENT = 'blog-tag'

function subscribeToTag(onChange: () => void) {
  window.addEventListener('popstate', onChange)
  window.addEventListener(TAG_EVENT, onChange)
  return () => {
    window.removeEventListener('popstate', onChange)
    window.removeEventListener(TAG_EVENT, onChange)
  }
}

const readTag = () => new URLSearchParams(window.location.search).get('tag')?.trim().toLowerCase() ?? ''
const getServerTag = () => ''

export default function BlogIndex({ posts }: { posts: BlogPostSummary[] }) {
  const [loaded,  setLoaded]  = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [search,  setSearch]  = useState('')
  const tag = useSyncExternalStore(subscribeToTag, readTag, getServerTag)

  const setTag = useCallback((next: string) => {
    const url = new URL(window.location.href)
    if (next) url.searchParams.set('tag', next)
    else url.searchParams.delete('tag')
    window.history.replaceState(null, '', url)
    window.dispatchEvent(new Event(TAG_EVENT))
  }, [])

  // Drafts never reach this page, so the only admin affordance is the "new post" link.
  useEffect(() => {
    fetch('/api/auth/admin').then(r => r.json()).then(d => setIsAdmin(Boolean(d.authed))).catch(() => {})
  }, [])

  const allTags = Array.from(
    new Set(posts.flatMap(p => p.tags).map(t => t.trim().toLowerCase()))
  ).sort()

  const filtered = posts
    .filter(p => !search || p.title.toLowerCase().includes(search.toLowerCase()) || (p.excerpt ?? '').toLowerCase().includes(search.toLowerCase()))
    .filter(p => !tag    || p.tags.map(t => t.trim().toLowerCase()).includes(tag))

  return (
    <>
      <AnimatePresence mode="wait">
        {!loaded && <Loader key="loader" onComplete={() => setLoaded(true)} />}
      </AnimatePresence>

      {/* ── Top bar: the light switch, plus a new-post link for the admin ── */}
      <ScrollNav>
        <div className="fn-navin">
          <span style={{ marginRight: 'auto' }}><NavBack style={{ font: '700 21px/1 var(--ff-hand)' }} /></span>
          {isAdmin && (
            <Link href="/blog/admin" style={{ ...navIcon, color: 'var(--fn-lime)' }} title="Write a story" aria-label="Write a story">
              <PenSquare size={NAV_ICON_SIZE} />
            </Link>
          )}
          <ThemeToggle />
        </div>
      </ScrollNav>

      <div className="fn-wrap">
        {/* ── An airmail label, with the signature as its postage stamp ── */}
        <header className="fn-label">
          <span className="fn-post">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/shop-logo.png" alt="Riaz" />
          </span>
          <div>
            <span className="fn-avion">World ahoy</span>
            <h1>Field Notes</h1>
            <p>Tales I brought home</p>
          </div>
        </header>

        {/* ── Search and topics ── */}
        <div className="fn-find">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="find a story…" aria-label="Search stories" />
          {search && (
            <button type="button" onClick={() => setSearch('')} aria-label="Clear search"><X size={16} /></button>
          )}
        </div>
        <div className="fn-topics" role="group" aria-label="Filter by topic">
          <button type="button" aria-pressed={!tag} onClick={() => setTag('')}>all</button>
          {allTags.map(t => (
            <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(tag === t ? '' : t)}>{t}</button>
          ))}
        </div>

        {/* ── Stories ── */}
        {filtered.length === 0 ? (
          <div className="fn-empty">{search || tag ? 'No stories match. Clear the search or pick "all".' : 'No stories yet.'}</div>
        ) : (
          <div className="fn-sheet">
            {filtered.map((post, i) => <StoryCard key={post.id} post={post} variant={i === 0 ? 'big' : 'card'} />)}
          </div>
        )}
      </div>
    </>
  )
}
