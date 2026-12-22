'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { countAt, type HubData } from '@/lib/hub-core'
import './hub.css'

// Seconds between one object landing and the next, in DOM order: sticky, ticket, polaroid, receipt, sticker, passport
const DELAYS = [0, 0.15, 0.3, 0.45, 0.6, 0.75]
const COUNT_MS = 1600
const SETTLE_MS = 2200   // longer than the slowest entrance (the receipt prints for 1.5 s)

/**
 * The hub's six handmade objects. The server draws every object fully visible; once this mounts (and only if the visitor has
 * not asked for reduced motion) it hides them and plays each one's animation as it scrolls into view. Animation is driven
 * from the DOM, not state, so nothing re-renders while it plays.
 */
export default function HubDesk({ data, children }: { data: HubData; children?: React.ReactNode }) {
  const { films, post } = data
  const rootRef = useRef<HTMLDivElement>(null)
  const countRef = useRef<HTMLElement>(null)
  const [coverBroken, setCoverBroken] = useState(false)
  const cover = post?.cover && !coverBroken ? post.cover : null

  // Before the first paint: hide the objects (so they do not flash visible then vanish) and zero the film count.
  useLayoutEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    rootRef.current?.setAttribute('data-ready', 'true')
    if (countRef.current && films) countRef.current.textContent = '0'
  }, [films])

  useEffect(() => {
    const root = rootRef.current
    if (!root || root.getAttribute('data-ready') !== 'true') return

    const objs = Array.from(root.querySelectorAll<HTMLElement>('.hubx-obj'))
    const timers: number[] = []
    const started = new Set<HTMLElement>()
    let frame = 0, ticking = false

    const rollCount = () => {
      const el = countRef.current
      if (!el || !films) return
      const t0 = performance.now()
      const step = (now: number) => {
        const k = (now - t0) / COUNT_MS
        el.textContent = String(countAt(films, k))
        if (k < 1) frame = requestAnimationFrame(step)
      }
      frame = requestAnimationFrame(step)
    }

    const check = () => {
      ticking = false
      objs.forEach((el, i) => {
        if (started.has(el)) return
        const r = el.getBoundingClientRect()
        if (r.top < innerHeight * 0.88 && r.bottom > innerHeight * 0.12) {
          started.add(el)
          timers.push(window.setTimeout(() => {
            el.classList.add('in')
            if (el.classList.contains('hubx-ticket')) rollCount()
            // Once the entrance is over, remove its animation so moving the pointer off (or tabbing past) cannot replay it
            timers.push(window.setTimeout(() => el.classList.add('done'), SETTLE_MS))
          }, DELAYS[i] * 1000))
        }
      })
    }
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(check) } }

    check()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    return () => {
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
      timers.forEach(clearTimeout)
      cancelAnimationFrame(frame)
    }
  }, [films])

  return (
    <main className="hubx-wrap">
      <div className="hubx" ref={rootRef}>
        <header className="hubx-head">
          <div className="hubx-hi">dump of my bag —</div>
          <h1 className="hubx-title">What are you here for?</h1>
          <p className="hubx-sub">Six places on one desk. Pick something up.</p>
          <div className="hubx-hint" aria-hidden="true">↘ tap anything</div>
        </header>

        <div className="hubx-desk">
          <Link href="/" className="hubx-obj hubx-sticky hubx-span2">
            Hi, I&apos;m Riaz. I build apps &amp; I make things.
            <small>↳ Portfolio</small>
          </Link>

          <Link href="/movies" className="hubx-obj hubx-ticket hubx-span2">
            <div className="hubx-ticket-body">
              <div className="hubx-ticket-main">
                <b>WATCHLOG · ADMIT ONE</b>
                <h3>Movies</h3>
                <p>every film, and how it felt</p>
              </div>
              <div className="hubx-stub"><div><strong ref={countRef}>{films ?? '♥'}</strong>SEEN</div></div>
            </div>
          </Link>

          <Link href="/blog" className="hubx-obj hubx-polaroid">
            <div className="hubx-photo">
              {cover
                ? <Image src={cover} alt="" fill sizes="(min-width: 900px) 220px, 45vw" onError={() => setCoverBroken(true)} />
                : <div className="hubx-mtn" />}
            </div>
            <p><span className="hubx-sr">Blog: </span>{post ? post.title : 'Field notes'}</p>
          </Link>

          <Link href="/shop" className="hubx-obj hubx-receipt">
            <h3>THE SHOP</h3>
            <div className="hubx-line"><span>PRINTS</span><span>—</span></div>
            <div className="hubx-line"><span>STICKERS</span><span>—</span></div>
            <div className="hubx-line"><span>POSTERS</span><span>—</span></div>
            <div className="hubx-thanks">thank you!</div>
          </Link>

          <Link href="/art" className="hubx-obj hubx-sticker">
            <div className="hubx-disc"><div><Image src="/shop-logo.png" alt="" width={117} height={159} /></div></div>
            <span>Art</span>
          </Link>

          <Link href="/places" className="hubx-obj hubx-passport">
            <h3>Been there</h3>
            <p>cafés, chai &amp; theatres</p>
            <svg className="hubx-stamp" viewBox="0 0 100 100" fill="none" stroke="currentColor" aria-hidden="true">
              <circle cx="50" cy="50" r="46" strokeWidth="3" />
              <circle cx="50" cy="50" r="38" strokeWidth="1" />
              <text x="50" y="47" textAnchor="middle" fontFamily="var(--ff-display)" fontSize="13" fill="currentColor" stroke="none">BEEN</text>
              <text x="50" y="63" textAnchor="middle" fontFamily="var(--ff-display)" fontSize="13" fill="currentColor" stroke="none">THERE</text>
            </svg>
          </Link>
        </div>
      </div>
      {children}
    </main>
  )
}
