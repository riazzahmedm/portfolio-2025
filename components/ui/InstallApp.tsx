'use client'
import { useEffect, useState } from 'react'
import { Download, Share } from 'lucide-react'

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

/**
 * "Install app" for the hub. Chrome and Edge offer a real install prompt (kept from `beforeinstallprompt`); iPhone and iPad Safari have
 * none, so there it shows how to add the site to the Home Screen. Shows nothing once the app is installed or when the browser cannot install it.
 */
export default function InstallApp() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null)
  const [ios, setIos] = useState(false)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    const raf = requestAnimationFrame(() => { setInstalled(standalone); setIos(isIos && !standalone) })   // after the first paint, so it never changes server HTML
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e as InstallPrompt) }
    const onInstalled = () => { setInstalled(true); setPrompt(null) }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled) }
  }, [])

  if (installed || (!prompt && !ios)) return null

  const base: React.CSSProperties = { marginTop: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', textAlign: 'center', fontFamily: 'var(--ff-body)', fontSize: '13px', color: 'var(--text-dim)' }

  if (prompt) {
    return (
      <div style={base}>
        <button type="button" onClick={async () => { await prompt.prompt(); const { outcome } = await prompt.userChoice; if (outcome === 'accepted') setPrompt(null) }}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 20px', borderRadius: '999px', cursor: 'pointer', font: '600 13px var(--ff-body)', color: '#cdbcff', background: 'rgba(184,160,255,0.12)', border: '1px solid rgba(184,160,255,0.4)' }}>
          <Download size={15} aria-hidden="true" /> Install app
        </button>
        <span>Open it from your home screen, like any app.</span>
      </div>
    )
  }

  return (
    <p style={base}>
      <span>To install: tap</span> <Share size={15} aria-label="Share" /> <span>then “Add to Home Screen”.</span>
    </p>
  )
}
