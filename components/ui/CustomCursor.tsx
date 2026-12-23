'use client'
import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { useCursor } from '@/hooks/useCursor'

// Routes where the custom cursor should be disabled — system cursor stays visible
const EXCLUDED = ['/hub', '/movies', '/blog', '/admin']

function isExcluded(pathname: string) {
  return EXCLUDED.some(prefix => pathname === prefix || pathname.startsWith(prefix + '/'))
}

export default function CustomCursor() {
  const pathname  = usePathname()
  const [isDesktop, setIsDesktop] = useState(false)

  useEffect(() => {
    setIsDesktop(
      window.matchMedia('(pointer: fine) and (hover: hover) and (min-width: 1025px)').matches
    )
  }, [])

  const active = isDesktop && !isExcluded(pathname)

  useEffect(() => {
    if (active) {
      document.documentElement.setAttribute('data-cursor', 'custom')
    } else {
      document.documentElement.removeAttribute('data-cursor')
    }
    return () => {
      document.documentElement.removeAttribute('data-cursor')
    }
  }, [active])

  useCursor()

  // Always render so useCursor can find the element on mount.
  // Visibility is driven by the data-cursor attribute + CSS, not by conditional rendering.
  return (
    <>
      <div className="hand-cursor" aria-hidden="true" style={{ opacity: active ? 1 : 0, pointerEvents: 'none' }}>
        {/* A wobbly hand-drawn arrow: cream fill and dark outline so it reads on dark and light surfaces. The tip is at (2, 2). */}
        <svg width="26" height="30" viewBox="0 0 34 40" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M3 3 C 5 14, 7 24, 9 33 C 11 30, 13 27, 14 25 C 17 29, 20 33, 22 36 C 24 35, 25 34, 26 33 C 24 30, 21 26, 19 23 C 23 23, 26 22, 29 21 C 21 14, 12 8, 3 3 Z"
            fill="#fffdf4" stroke="#1a1410" strokeWidth="2"
          />
        </svg>
      </div>
    </>
  )
}
