'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { countAt, type HubData } from '@/lib/hub-core'
import './hub.css'

// Seconds between one object landing and the next, in DOM order: sticky, ticket, polaroid, receipt, sticker, passport, stamp card
const DELAYS = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9]
const COUNT_MS = 1600
const SETTLE_MS = 2200   // longer than the slowest entrance (the receipt prints for 1.5 s)

/** A small cup of chai, drawn in one line weight; used as the card's mark and as its ink stamp. */
function Cup() {
  return (
    <svg className="hubx-cup" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 10h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" />
      <path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16M9 6c-1-1 1-2 0-3M13 6c-1-1 1-2 0-3" />
    </svg>
  )
}

/**
 * The hub's seven handmade objects. The server draws every object fully visible; once this mounts (and only if the visitor has
 * not asked for reduced motion) it hides them and plays each one's animation as it scrolls into view. Animation is driven
 * from the DOM, not state, so nothing re-renders while it plays.
 */
export default function HubDesk({ data }: { data: HubData }) {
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
          <div className="hubx-hi">you caught me mid-project</div>
          <h1 className="hubx-title">Poke around my desk.</h1>
          <p className="hubx-sub">A bit of everything I like doing.</p>
          <div className="hubx-hint" aria-hidden="true">
            {/* drawn, not typed: phones turn the arrow character into an emoji */}
            <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 5c5 3 9 7.5 14 13M18.5 8.5c-.2 3.400-.3 6.500-.4 9.700-3.300.1-6.200.2-9.300.6" />
            </svg>
            pick anything up
          </div>
        </header>

        <div className="hubx-desk">
          <Link href="/" className="hubx-obj hubx-sticky hubx-span2">
            Hi, I&apos;m Riaz. I build apps &amp; I make things.
            <small>↳ Portfolio</small>
          </Link>

          <Link href="/movies" className="hubx-obj hubx-ticket hubx-span2">
            {/* Two separate pieces of card: the corner bites of each meet at the perforation, and the stub can tear away on hover */}
            <div className="hubx-ticket-main">
              <div className="hubx-ticket-frame">
                <b>WATCHLOG CINEMAS</b>
                <h3>Movies</h3>
                <p>every film, and how it felt</p>
                <div className="hubx-seat" aria-hidden="true">
                  <span>SCREEN<em>1</em></span>
                  <span>ROW<em>R</em></span>
                  <span>SEAT<em>07</em></span>
                </div>
              </div>
            </div>
            <div className="hubx-stub">
              <div className="hubx-stub-print">
                <span>ADMIT ONE</span>
                <strong ref={countRef}>{films ?? '\u2665\uFE0E'}</strong>
                <span>SEEN</span>
                <i className="hubx-barcode" aria-hidden="true" />
              </div>
            </div>
          </Link>

          <Link href="/blog" className="hubx-obj hubx-polaroid">
            <div className="hubx-photo">
              {cover
                ? <Image src={cover} alt="" fill sizes="(min-width: 900px) 220px, 45vw" onError={() => setCoverBroken(true)} />
                : <div className="hubx-mtn" />}
            </div>
            <div className="hubx-caption">
              <p><span className="hubx-sr">Blog: </span>{post ? post.title : 'Field notes'}</p>
            </div>
          </Link>

          <Link href="/shop" className="hubx-obj hubx-receipt">
            {/* The torn edges are cut into the slip, not the link, so the link keeps its shadow and focus ring */}
            <div className="hubx-slip">
              <h3>THE SHOP</h3>
              <div className="hubx-meta" aria-hidden="true">Digital Art</div>
              <div className="hubx-line hubx-cols" aria-hidden="true"><span>ITEM</span><span>AMT</span></div>
              <div className="hubx-line"><span>PRINTS</span><span aria-hidden="true">—</span></div>
              <div className="hubx-line"><span>STICKERS</span><span aria-hidden="true">—</span></div>
              <div className="hubx-line"><span>POSTERS</span><span aria-hidden="true">—</span></div>
              <div className="hubx-line hubx-total" aria-hidden="true"><span>TOTAL</span><span>—</span></div>
              <i className="hubx-barcode" aria-hidden="true" />
              <div className="hubx-thanks">thank you!</div>
            </div>
          </Link>

          <Link href="/art" className="hubx-obj hubx-sticker hubx-span2">
            <div className="hubx-disc">
              <div className="hubx-disc-face">
                <div className="hubx-disc-art">
                  <Image src="/shop-logo.png" alt="" width={117} height={159} />
                </div>
              </div>
              {/* Outside the masked circle: inside it the word was not always painted */}
              <span className="hubx-disc-word">ART</span>
              <i className="hubx-peel" aria-hidden="true" />
            </div>
          </Link>

          <Link href="/travel" className="hubx-obj hubx-passport hubx-span2">
            <div className="hubx-page">
              <h3>Destinations</h3>
              <p>places been &amp; dreaming of</p>
              <span className="hubx-mrz" aria-hidden="true">P&lt;&lt;RIAZ&lt;&lt;NEXT&lt;STOP&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;</span>
            </div>
            <div className="hubx-page" aria-hidden="true">
              <div className="hubx-entry">ARRIVAL<em>★ SOMEWHERE NEW ★</em></div>
              <svg className="hubx-stamp" viewBox="0 0 100 100" fill="none" stroke="currentColor">
                <circle cx="50" cy="50" r="46" strokeWidth="3" />
                <circle cx="50" cy="50" r="38" strokeWidth="1" />
                <text x="50" y="47" textAnchor="middle" fontFamily="var(--ff-display)" fontSize="14" fill="currentColor" stroke="none">BON</text>
                <text x="50" y="64" textAnchor="middle" fontFamily="var(--ff-display)" fontSize="14" fill="currentColor" stroke="none">VOYAGE</text>
              </svg>
            </div>
          </Link>

          <Link href="/places" className="hubx-obj hubx-loyalty hubx-span2">
            <div className="hubx-card-head">
              <div>
                <h3>Been there</h3>
                <p>cafés, chai &amp; theatres</p>
              </div>
              <Cup />
            </div>
            {/* A café stamp card: seven visits inked, the eighth lands as you watch */}
            <div className="hubx-punches" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => (
                <span key={i} className={i < 7 ? 'hubx-punch hubx-inked' : 'hubx-punch'}>
                  {i < 7 && <Cup />}
                  {i === 7 && <i className="hubx-stamp"><Cup /></i>}
                  {i === 9 && 'next?'}
                </span>
              ))}
            </div>
          </Link>
        </div>
      </div>
    </main>
  )
}
