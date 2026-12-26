'use client'

import { useEffect, useRef, useState } from 'react'
import { Jost } from 'next/font/google'
import { Download, Pause, Play, Share2, X } from 'lucide-react'
import { toast } from 'sonner'
import type { Story } from '@/lib/wrapped-story-core'
import { createStory, STORY_HEIGHT, STORY_WIDTH } from '@/lib/wrapped-story-draw'

const jost = Jost({ subsets: ['latin', 'latin-ext'], display: 'swap', preload: false })
const VIDEO_TYPES = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm']

type Player = ReturnType<typeof createStory>

/** Waits for the posters, but never for ever: a missing one is drawn as its title. */
function loaded(images: HTMLImageElement[]) {
  const all = Promise.all(images.map(im => (im.complete ? null : new Promise(done => { im.onload = im.onerror = done }))))
  return Promise.race([all, new Promise(done => setTimeout(done, 12000))])
}

/** The year as a story: tap the sides to move, and save it as one silent video. */
export default function WrappedStory({ story, onClose }: { story: Story; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const player = useRef<Player | null>(null)
  // where playback is; kept in a ref so the drawing loop does not re-render the page
  const at = useRef({ screen: 0, start: 0, pausedAt: 0 })
  const recorder = useRef<MediaRecorder | null>(null)
  const [ready, setReady] = useState(false)
  const [paused, setPaused] = useState(false)
  const [recording, setRecording] = useState(false)
  const [video, setVideo] = useState<File | null>(null)
  const still = useRef(false)

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    let frame = 0, gone = false
    still.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const made = createStory(story, ctx, jost.style.fontFamily, String(new Date().getFullYear()))
    player.current = made

    const loop = () => {
      if (!recorder.current) {
        const a = at.current
        let t = still.current ? made.stillAt(a.screen) : ((a.pausedAt || performance.now()) - a.start) / 1000
        if (t >= made.durations[a.screen] && !still.current) {
          a.screen = (a.screen + 1) % made.count
          a.start = performance.now(); t = 0
        }
        made.draw(a.screen, t)
      }
      frame = requestAnimationFrame(loop)
    }

    const fonts = ['200', '300', '600'].map(w => document.fonts.load(`${w} 100px ${jost.style.fontFamily}`))
    Promise.allSettled([...fonts, loaded(made.images)]).then(() => {
      if (gone) return
      at.current = { screen: 0, start: performance.now(), pausedAt: 0 }
      setReady(true)
      loop()
    })

    return () => {
      gone = true
      cancelAnimationFrame(frame)
      recorder.current?.stop()
      recorder.current = null
    }
  }, [story])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = before }
  }, [onClose])

  function step(by: number) {
    const made = player.current
    if (!made || recorder.current) return
    const a = at.current
    a.screen = (a.screen + by + made.count) % made.count
    a.start = performance.now()
    if (a.pausedAt) a.pausedAt = a.start
  }

  function togglePause() {
    const a = at.current
    if (a.pausedAt) a.start += performance.now() - a.pausedAt
    a.pausedAt = a.pausedAt ? 0 : performance.now()
    setPaused(!!a.pausedAt)
  }

  /** Plays the whole story once, in real time, into a video. The screen has to stay open while it does. */
  async function record() {
    const made = player.current, el = canvas.current
    if (!made || !el || recorder.current) return
    const type = VIDEO_TYPES.find(t => window.MediaRecorder?.isTypeSupported(t))
    if (!type) { toast.error('This browser cannot record video'); return }

    const ext = type.startsWith('video/mp4') ? 'mp4' : 'webm'
    const parts: Blob[] = []
    const rec = new MediaRecorder(el.captureStream(30), { mimeType: type, videoBitsPerSecond: 6e6 })
    rec.ondataavailable = e => { if (e.data.size) parts.push(e.data) }
    let finished = false, frame = 0
    // a hidden page stops drawing, which would freeze the video part way
    const hidden = () => { if (document.hidden) rec.stop() }
    const awake = await navigator.wakeLock?.request('screen').catch(() => null)

    rec.onstop = () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', hidden)
      awake?.release().catch(() => {})
      const unmounted = recorder.current !== rec
      recorder.current = null
      if (unmounted) return
      setRecording(false)
      at.current = { screen: 0, start: performance.now(), pausedAt: 0 }
      setPaused(false)
      if (!finished) { toast.error('Recording stopped. Keep this screen open until it finishes.'); return }
      const file = new File(parts, `wrapped-${story.year}.${ext}`, { type: type.split(';')[0] })
      setVideo(file)
      download(file)
    }

    recorder.current = rec
    setRecording(true)
    setVideo(null)
    document.addEventListener('visibilitychange', hidden)
    made.draw(0, 0)
    rec.start()
    const began = performance.now()
    const tick = () => {
      let s = (performance.now() - began) / 1000
      if (s >= made.total) { finished = true; rec.stop(); return }
      let i = 0
      while (s >= made.durations[i]) s -= made.durations[i++]
      made.draw(i, s)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }

  function download(file: File) {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 60000)
  }

  async function share(file: File) {
    try {
      await navigator.share({ files: [file] })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast.error('Could not open sharing')
    }
  }

  const canShare = !!video && !!navigator.canShare?.({ files: [video] })
  const button: React.CSSProperties = {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 44, padding: '0 20px', borderRadius: 100,
    border: '1px solid rgba(255,255,255,0.18)', background: 'rgba(0,0,0,0.35)', color: '#f1e2bf', cursor: 'pointer',
    font: '700 11px var(--ff-mono), monospace', letterSpacing: '0.12em', textTransform: 'uppercase',
  }

  return (
    <div className="cine-overlay" role="dialog" aria-modal="true" aria-label={`Wrapped ${story.year} story`} style={{ flexDirection: 'column', gap: 12, zIndex: 400, background: '#050506' }}>
      <div style={{ position: 'relative', width: 'min(420px, 100%, calc((100dvh - 130px) * 9 / 16))', aspectRatio: '9 / 16' }}>
        <canvas
          ref={canvas}
          width={STORY_WIDTH}
          height={STORY_HEIGHT}
          onClick={e => step(e.nativeEvent.offsetX < e.currentTarget.clientWidth / 2 ? -1 : 1)}
          aria-label={`${story.films} films in ${story.year}. Tap the right side for the next screen and the left side to go back.`}
          style={{ display: 'block', width: '100%', height: '100%', background: '#000', cursor: 'pointer', touchAction: 'manipulation' }}
        />
        {!ready && (
          <p role="status" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', margin: 0, color: 'rgba(255,255,255,0.45)', font: '400 11px var(--ff-mono), monospace', letterSpacing: '0.12em' }}>
            Loading posters…
          </p>
        )}
      </div>

      {recording ? (
        <p role="status" style={{ margin: 0, minHeight: 44, display: 'grid', placeItems: 'center', textAlign: 'center', color: '#ffc861', font: '400 11px var(--ff-mono), monospace', letterSpacing: '0.1em' }}>
          Recording, about {Math.round(player.current?.total ?? 0)} seconds. Keep this screen open.
        </p>
      ) : (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button type="button" onClick={togglePause} disabled={!ready} aria-label={paused ? 'Play' : 'Pause'} style={{ ...button, width: 44, padding: 0 }}>
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
          <button type="button" onClick={record} disabled={!ready} style={{ ...button, borderColor: 'rgba(255,200,97,0.5)', color: '#ffc861', opacity: ready ? 1 : 0.5 }}>
            <Download size={14} /> Save video
          </button>
          {video && canShare && (
            <button type="button" onClick={() => share(video)} style={button}>
              <Share2 size={14} /> Share
            </button>
          )}
          <button type="button" onClick={onClose} aria-label="Close" style={{ ...button, width: 44, padding: 0 }}>
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  )
}
