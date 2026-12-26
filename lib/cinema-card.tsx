/* eslint-disable @next/next/no-img-element -- share pictures are drawn by next/og, which needs plain <img> elements */
// The cinema share pictures (film ticket, coming soon, year wrapped) and the blog's scrapbook picture,
// drawn by next/og at 1080x1920. These sit beside the older cards in share-card.tsx; they replace nothing.
// Imports are relative so the file can also be drawn outside Next.

import type { CSSProperties, ReactNode } from 'react'
import { loadGoogleFont, type OgFont } from './og-fonts'
import { stubFor, titleSize } from './cinema-card-core'

const CREAM = '#fbf3de', INK = '#241a12', RED = '#a92f1f', DARK = '#2c0a10'

async function fonts(list: [string, string][]): Promise<OgFont[]> {
  const loaded = await Promise.all(list.map(([, family]) => loadGoogleFont(family)))
  return list.flatMap(([name], i) => (loaded[i] ? [{ name, data: loaded[i]!, weight: 400 as const, style: 'normal' as const }] : []))
}
export const cinemaFonts = () => fonts([['Limelight', 'Limelight'], ['Oswald', 'Oswald:wght@400'], ['OswaldBold', 'Oswald:wght@600']])
export const scrapbookFonts = () => fonts([['Caveat', 'Caveat:wght@700'], ['CaveatBrush', 'Caveat+Brush']])

const column: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'center' }
const across = (top: number, style: CSSProperties = {}): CSSProperties => ({ position: 'absolute', top, left: 0, right: 0, display: 'flex', justifyContent: 'center', ...style })

/** The red velvet curtain every cinema picture hangs in front of. */
function Curtain({ children }: { children: ReactNode }) {
  return (
    <div style={{ width: 1080, height: 1920, display: 'flex', position: 'relative', overflow: 'hidden', background: DARK, color: CREAM, fontFamily: 'Oswald' }}>
      <div style={{ position: 'absolute', top: 0, left: 0, width: 1080, height: 1920, display: 'flex', backgroundImage: 'repeating-linear-gradient(90deg, #3d0f17 0px, #3d0f17 46px, #57161f 72px, #2c0a10 132px, #3d0f17 150px)' }} />
      <div style={{ position: 'absolute', top: 0, left: 0, width: 1080, height: 900, display: 'flex', backgroundImage: 'radial-gradient(ellipse at 50% 0%, rgba(255,196,104,0.34), rgba(255,196,104,0) 70%)' }} />
      {children}
    </div>
  )
}

/** A lit cinema sign with bulbs around its edge. */
function Marquee({ top, lines, size }: { top: number; lines: string[]; size: number }) {
  const W = 860, H = Math.round(lines.length * size * 1.2) + 116
  const along = (length: number) => { const n = Math.round((length - 28) / 92); return Array.from({ length: n + 1 }, (_, i) => 14 + ((length - 28) / n) * i) }
  const bulbs: [number, number][] = [
    ...along(W).flatMap(x => [[x, 14], [x, H - 14]] as [number, number][]),
    ...along(H).slice(1, -1).flatMap(y => [[14, y], [W - 14, y]] as [number, number][]),
  ]
  return (
    <div style={{ position: 'absolute', top, left: 110, width: W, height: H, display: 'flex', background: RED, borderRadius: 34, padding: '36px 30px', boxShadow: '0 30px 60px rgba(0,0,0,0.55)' }}>
      <div style={{ ...column, justifyContent: 'center', width: W - 60, height: H - 72, background: '#f1e2bf', borderRadius: 14, color: INK, fontFamily: 'Limelight', fontSize: size, lineHeight: 1.2 }}>
        {lines.map(line => <div key={line} style={{ display: 'flex' }}>{line}</div>)}
      </div>
      {bulbs.map(([x, y]) => (
        <div key={`${x}-${y}`} style={{ position: 'absolute', left: x - 9, top: y - 9, width: 18, height: 18, borderRadius: 9, background: '#fff3cf', boxShadow: '0 0 18px 6px rgba(255,200,97,0.85)' }} />
      ))}
    </div>
  )
}

function Framed({ src, left, top, width, height, turn = 0 }: { src: string | null; left: number; top: number; width: number; height: number; turn?: number }) {
  return (
    <div style={{ position: 'absolute', left, top, width, height, display: 'flex', background: CREAM, padding: 16, transform: `rotate(${turn}deg)`, boxShadow: '0 50px 80px -20px rgba(0,0,0,0.8)' }}>
      {src
        ? <img src={src} alt="" width={width - 32} height={height - 32} style={{ objectFit: 'cover' }} />
        : <div style={{ display: 'flex', width: width - 32, height: height - 32, background: '#241014' }} />}
    </div>
  )
}

/** The paper stub: notched at the tear line, with whatever is printed above and below it. */
function Stub({ top, height, tear, bg, fg, head, children }: { top: number; height: number; tear: number; bg: string; fg: string; head: ReactNode; children: ReactNode }) {
  const paint: CSSProperties = bg.startsWith('linear') ? { backgroundImage: bg } : { backgroundColor: bg }
  return (
    <div style={{ position: 'absolute', top, left: 90, width: 900, height, display: 'flex', borderRadius: 30, color: fg, boxShadow: '0 30px 60px rgba(0,0,0,0.5)', ...paint }}>
      <div style={{ ...across(0, { height: tear, alignItems: 'center' }) }}>{head}</div>
      <div style={{ position: 'absolute', top: tear, left: 44, width: 812, height: 0, display: 'flex', borderTop: `5px dashed ${fg}`, opacity: 0.4 }} />
      {[-32, 868].map(x => <div key={x} style={{ position: 'absolute', top: tear - 32, left: x, width: 64, height: 64, borderRadius: 32, display: 'flex', background: DARK }} />)}
      <div style={{ ...column, position: 'absolute', top: tear + 36, left: 0, width: 900, textAlign: 'center', padding: '0 50px' }}>{children}</div>
    </div>
  )
}

const title = (text: string) => (
  <div style={{ display: 'flex', justifyContent: 'center', fontFamily: 'OswaldBold', fontSize: titleSize(text), lineHeight: 1.12, textTransform: 'uppercase', textAlign: 'center' }}>
    {text.length > 60 ? `${text.slice(0, 58)}…` : text}
  </div>
)
const spaced = (text: string, size: number, top: number, color = 'rgba(251,243,222,0.75)') => (
  <div style={across(top, { fontFamily: 'OswaldBold', fontSize: size, letterSpacing: '0.34em', color })}>{text}</div>
)

export function TicketCard(p: { title: string; poster: string | null; platform: string | null; where: string | null; date: string; vibe: { emoji: string; label: string } | null }) {
  const stub = stubFor(p.platform)
  const bars = [5, 11, 5, 3, 11, 5, 3, 3, 11, 5, 11, 3, 5, 11, 3, 5, 5, 11, 3, 11, 5, 3, 11, 5, 3, 5, 11, 3, 11, 5]
  return (
    <Curtain>
      <Marquee top={70} lines={['WATCHLOG']} size={70} />
      <Framed src={p.poster} left={240} top={330} width={600} height={884} />
      <Stub top={1270} height={530} tear={118} bg={stub.bg} fg={stub.fg} head={<div style={{ display: 'flex', fontFamily: 'OswaldBold', fontSize: 36, letterSpacing: '0.42em' }}>ADMIT ONE</div>}>
        {title(p.title)}
        {p.where && <div style={{ display: 'flex', marginTop: 16, fontSize: 40 }}>{p.where}</div>}
        <div style={{ display: 'flex', marginTop: 4, fontSize: 40, opacity: 0.75 }}>{p.date}</div>
      </Stub>
      <div style={across(1692)}>
        <div style={{ display: 'flex', alignItems: 'stretch', height: 72, gap: 7 }}>
          {bars.map((w, i) => <div key={i} style={{ display: 'flex', width: w, background: stub.fg }} />)}
        </div>
      </div>
      {p.vibe && (
        <div style={{ ...column, justifyContent: 'center', position: 'absolute', top: 1140, left: 790, width: 232, height: 232, borderRadius: 116, background: CREAM, border: `8px solid ${RED}`, color: RED, transform: 'rotate(-12deg)', fontFamily: 'OswaldBold', fontSize: 32, textTransform: 'uppercase', textAlign: 'center', padding: 12, lineHeight: 1.15 }}>
          <div style={{ display: 'flex', fontSize: 66 }}>{p.vibe.emoji}</div>
          <div style={{ display: 'flex', justifyContent: 'center', textAlign: 'center' }}>{p.vibe.label}</div>
        </div>
      )}
      {spaced('RIAZ', 30, 1838)}
    </Curtain>
  )
}

export function SoonCard(p: { title: string; poster: string | null; rating: number | null }) {
  return (
    <Curtain>
      <Marquee top={80} lines={['COMING', 'SOON']} size={110} />
      <Framed src={p.poster} left={220} top={510} width={640} height={930} turn={-3} />
      <Stub top={1500} height={310} tear={100} bg="#f1e2bf" fg={INK} head={<div style={{ display: 'flex', fontFamily: 'Limelight', fontSize: 50, color: RED }}>I&apos;m super hyped</div>}>
        {title(p.title)}
        <div style={{ display: 'flex', marginTop: 10, fontSize: 38, opacity: 0.75 }}>{p.rating ? `to watch · rated ${p.rating.toFixed(1)}` : 'to watch'}</div>
      </Stub>
      {spaced('WATCHLOG', 34, 1838)}
    </Curtain>
  )
}

// The notebook's dot grid. next/og does not tile CSS gradients, so it is a vector pattern instead.
const DOTS = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920"><defs><pattern id="d" width="42" height="42" patternUnits="userSpaceOnUse"><circle cx="21" cy="21" r="3" fill="#3c3223" fill-opacity="0.24"/></pattern></defs><rect width="1080" height="1920" fill="url(#d)"/></svg>')}`

/** A story as a taped Polaroid on the blog's notebook paper. */
export function BlogCard(p: { title: string; cover: string | null; place: string; year: number; address: string }) {
  const place = p.place.charAt(0).toUpperCase() + p.place.slice(1)
  return (
    <div style={{ width: 1080, height: 1920, display: 'flex', position: 'relative', overflow: 'hidden', background: '#f4efe2', color: '#2a2116', fontFamily: 'Caveat' }}>
      <img src={DOTS} alt="" width={1080} height={1920} style={{ position: 'absolute', top: 0, left: 0 }} />
      <div style={across(104, { fontFamily: 'CaveatBrush', fontSize: 132 })}>Field Notes</div>
      <div style={across(268, { fontSize: 56, opacity: 0.75 })}>Tales I brought home</div>
      <div style={{ ...column, position: 'absolute', top: 420, left: 110, width: 860, height: 1010, padding: 34, background: '#fffefa', transform: 'rotate(-2.5deg)', boxShadow: '0 40px 60px -24px rgba(40,30,10,0.55)' }}>
        {p.cover
          ? <img src={p.cover} alt="" width={792} height={830} style={{ objectFit: 'cover' }} />
          : <div style={{ display: 'flex', width: 792, height: 830, background: '#d9cfb4' }} />}
        <div style={{ display: 'flex', marginTop: 30, fontSize: 64 }}>{place}</div>
      </div>
      <div style={{ position: 'absolute', top: 386, left: 425, width: 230, height: 66, display: 'flex', background: 'rgba(236,218,150,0.85)', transform: 'rotate(3deg)' }} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'absolute', top: 1286, left: 790, width: 236, height: 236, borderRadius: 118, border: '5px solid #b3382c', background: 'rgba(244,239,226,0.93)', color: '#b3382c', transform: 'rotate(-14deg)' }}>
        <div style={{ ...column, justifyContent: 'center', width: 208, height: 208, borderRadius: 104, border: '3px solid #b3382c', fontSize: 44, lineHeight: 1.1 }}>
          <div style={{ display: 'flex' }}>{place}</div>
          <div style={{ display: 'flex' }}>{String(p.year)}</div>
        </div>
      </div>
      <div style={across(1545, { padding: '0 90px' })}>
        <div style={{ display: 'flex', justifyContent: 'center', textAlign: 'center', fontFamily: 'CaveatBrush', fontSize: p.title.length > 60 ? 66 : 80, lineHeight: 1.1 }}>{p.title}</div>
      </div>
      <div style={across(1810, { fontSize: 46, color: '#b3382c' })}>{`read it at ${p.address}`}</div>
    </div>
  )
}
