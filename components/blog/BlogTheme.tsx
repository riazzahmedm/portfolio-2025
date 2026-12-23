'use client'
import { createContext, useContext, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Moon, Sun } from 'lucide-react'

type Theme = 'dark' | 'light'
const KEY = 'blog-theme'
const Ctx = createContext<{ theme: Theme; toggle: () => void }>({ theme: 'dark', toggle: () => {} })

/**
 * The blog's own light/dark theme. It is kept apart from the rest of the site on purpose: the Shop and Movies
 * are dark-only designs, so flipping the blog to light must not follow you into them.
 */
export function BlogTheme({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [theme, setTheme] = useState<Theme>('dark')

  // A reader's own choice wins. Until they make one, follow the device: light phones get light paper, dark phones stay dark,
  // and the page keeps following if the device switches (for instance at sunset) until they tap the toggle.
  useEffect(() => {
    let saved: string | null = null
    try { saved = localStorage.getItem(KEY) } catch { /* private mode: follow the device */ }
    if (saved === 'light' || saved === 'dark') { setTheme(saved); return }

    const media = window.matchMedia('(prefers-color-scheme: light)')
    const follow = () => {
      // once the reader has tapped the toggle (it stores their choice) the device no longer decides
      try { if (localStorage.getItem(KEY)) return } catch { /* follow the device */ }
      setTheme(media.matches ? 'light' : 'dark')
    }
    follow()
    media.addEventListener('change', follow)
    return () => media.removeEventListener('change', follow)
  }, [])

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try { localStorage.setItem(KEY, next) } catch { /* it just won't be remembered */ }
  }

  // The post editor is a dark-only screen, and keeps the plain look: the scrapbook is for reading
  const editing = pathname.startsWith('/blog/admin')
  const effective: Theme = editing ? 'dark' : theme

  return (
    <Ctx.Provider value={{ theme: effective, toggle }}>
      <div className={editing ? 'fn' : 'fn fn-scrap'} data-theme={effective}>{children}</div>
    </Ctx.Provider>
  )
}

/** The light switch in the top bar. */
export function ThemeToggle() {
  const { theme, toggle } = useContext(Ctx)
  const toLight = theme === 'dark'
  return (
    <button type="button" onClick={toggle} className="fn-switch" aria-label={toLight ? 'Switch to light mode' : 'Switch to dark mode'}>
      {toLight ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
      {toLight ? 'lights on' : 'lights off'}
    </button>
  )
}
