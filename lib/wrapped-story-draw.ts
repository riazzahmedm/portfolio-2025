// Draws the Wrapped story onto a 1080x1920 canvas, so the same pictures play on screen and record into a video.
// Browser only. The numbers come from lib/wrapped-story-core.ts.

import { fitGrid, screensFor, type ScreenKey, type Story, type StoryFilm } from './wrapped-story-core'

export const STORY_WIDTH = 1080
export const STORY_HEIGHT = 1920

const W = STORY_WIDTH, H = STORY_HEIGHT
const BONE = '#ece6da', AMBER = '#d9a566', STEEL = '#8fb6c9', DIM = 'rgba(236,230,218,.55)'
const DAY_NAMES = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']
// how long each screen plays, and the moment shown when motion is turned off
const TIMING: Record<ScreenKey, { lasts: number; still: number }> = {
  time:      { lasts: 9,    still: 8.5 },
  genres:    { lasts: 8.5,  still: 7.5 },
  year:      { lasts: 8,    still: 7.5 },
  rewatches: { lasts: 8.5,  still: 7 },
  cinema:    { lasts: 8.5,  still: 7.5 },
  end:       { lasts: 10.5, still: 6.5 },
}

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const ease = (v: number) => { v = clamp(v); return v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2 }
const out = (v: number) => 1 - Math.pow(1 - clamp(v), 3)
/** How far through an animation that starts `at` seconds and takes `d` seconds. */
const p = (t: number, at: number, d = .9) => clamp((t - at) / d)
const rnd = (s: number) => { const v = Math.sin(s * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
const many = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

interface TextStyle { size?: number; weight?: number; color?: string; align?: CanvasTextAlign; space?: number; max?: number; alpha?: number }

export function createStory(story: Story, x: CanvasRenderingContext2D, family: string, thisYear: string) {
  const images: HTMLImageElement[] = []
  /** A poster at the width it is drawn. `?canvas` gives it its own cache entry: a copy cached for a plain <img> cannot be recorded. */
  function load(url: string | null, width: 'w185' | 'w342' | 'w500'): HTMLImageElement | null {
    if (!url) return null
    const im = new Image()
    im.crossOrigin = 'anonymous'
    im.src = url.startsWith('https://image.tmdb.org/') ? `${url.replace(/\/w\d+\//, `/${width}/`)}?canvas` : url
    images.push(im)
    return im
  }
  const ready = (im: HTMLImageElement | null): im is HTMLImageElement => !!im && im.complete && im.naturalWidth > 0
  const spacing = 'letterSpacing' in x   // older Safari cannot space canvas text
  const space = (px: number) => { if (spacing) x.letterSpacing = `${px}px` }

  // ── shared drawing ──────────────────────────────────────────────────────
  function T(str: string, X: number, Y: number, o: TextStyle = {}) {
    const { size = 40, weight = 300, color = BONE, align = 'center', max = 960, alpha = 1 } = o
    if (alpha <= 0) return
    x.save(); x.globalAlpha *= alpha; x.fillStyle = color; x.textAlign = align; x.textBaseline = 'alphabetic'
    let s = size, sp = spacing ? o.space ?? 0 : 0
    do { x.font = `${weight} ${s}px ${family}`; space(sp); s -= 3; sp *= .96 } while (x.measureText(str).width > max && s > 14)
    x.fillText(str, X + (align === 'center' ? sp / 2 : 0), Y)
    x.restore()
  }
  const rect = (X: number, Y: number, w: number, h: number, col: string) => { x.fillStyle = col; x.fillRect(X, Y, Math.max(0, w), h) }
  const frameRect = (X: number, Y: number, w: number, h: number, col: string, line = 2) => { x.strokeStyle = col; x.lineWidth = line; x.strokeRect(X, Y, w, h) }
  const panel = (Y: number, h: number, tint: string, edge: string) => { rect(80, Y, 920, h, tint); frameRect(80, Y, 920, h, edge) }

  /** Fill the box without stretching, keeping the upper part of a poster. */
  function cover(im: HTMLImageElement | null, X: number, Y: number, w: number, h: number) {
    if (!ready(im)) return rect(X, Y, w, h, '#191a1f')
    const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / s, sh = h / s
    x.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) * .2, sw, sh, X, Y, w, h)
  }
  /** A poster, or its title when there is no picture. */
  function poster(im: HTMLImageElement | null, title: string, X: number, Y: number, w: number, h: number) {
    if (ready(im)) return cover(im, X, Y, w, h)
    rect(X, Y, w, h, '#1b1b1f')
    T(title, X + w / 2, Y + h / 2, { size: w * .16, max: w - 8, color: DIM })
  }
  function timesBadge(times: number, w: number, h: number) {
    if (times < 2) return
    rect(w / 2 - 70, -h / 2 + 8, 62, 42, AMBER)
    T(`×${times}`, w / 2 - 39, -h / 2 + 40, { size: 32, weight: 600, color: '#111' })
  }

  /** The night sky behind every screen. */
  function sky(t: number) {
    rect(0, 0, W, H, '#020203')
    for (let i = 0; i < 260; i++) {
      const y = (rnd(i + 2) * H + t * 6 * (.3 + rnd(i))) % H
      x.globalAlpha = .15 + rnd(i + 5) * .6 * (.7 + .3 * Math.sin(t * 3 + i))
      rect(rnd(i + 1) * W, y, 1 + rnd(i + 3) * 3, 1 + rnd(i + 3) * 3, '#fff4e0')
    }
    x.globalAlpha = 1
  }

  /** Film grain and a vignette over everything. */
  const grain = document.createElement('canvas'); grain.width = 360; grain.height = 640
  {
    const g = grain.getContext('2d')!, d = g.createImageData(360, 640)
    for (let i = 0; i < d.data.length; i += 4) { const v = rnd(i) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255 }
    g.putImageData(d, 0, 0)
  }
  function finish(t: number) {
    const v = x.createRadialGradient(540, 900, 500, 540, 960, 1300)
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.75)'); x.fillStyle = v; x.fillRect(0, 0, W, H)
    const f = Math.floor(t * 18)
    x.save(); x.globalAlpha = .07; x.globalCompositeOperation = 'overlay'
    x.drawImage(grain, -rnd(f) * 60, -rnd(f + 9) * 60, W + 90, H + 90); x.restore()
  }

  /** A line whose letters arrive mirrored and turn the right way round one after another. */
  function turning(str: string, Y: number, t: number, at: number, each: number, o: TextStyle) {
    const { size = 40, weight = 300, color = BONE, max = 920 } = o
    x.save(); x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; space(0)
    const letters = [...str]
    let s = size, sp = o.space ?? 0, widths: number[], total: number
    do {
      x.font = `${weight} ${s}px ${family}`
      widths = letters.map(ch => x.measureText(ch).width)
      total = widths.reduce((a, b) => a + b, 0) + sp * (letters.length - 1)
      s -= 3; sp *= .96
    } while (total > max && s > 14)
    let X = 540 - total / 2
    letters.forEach((ch, i) => {
      const w = widths[i], a = Math.cos(Math.PI * (1 - ease(p(t, at + i * each, .55))))   // -1 mirrored, 0 edge on, 1 upright
      x.save(); x.translate(X + w / 2, Y); x.scale(Math.abs(a) < .02 ? .02 : a, 1); x.globalAlpha *= .45 + .55 * Math.abs(a); x.fillText(ch, 0, 0); x.restore()
      X += w + sp
    })
    x.restore()
  }

  /** Where each poster of a centred grid goes; a part-filled last row is centred too. */
  function grid(n: number, areaH: number, gap: number) {
    const { cols, w, h } = fitGrid(n, 920, areaH, gap)
    const rows = Math.ceil(n / cols), x0 = 540 - (cols * w + (cols - 1) * gap) / 2, y0 = 520
    const at = (i: number) => {
      const row = Math.floor(i / cols), short = row === rows - 1 ? (cols - (n - row * cols)) * (w + gap) / 2 : 0
      return { X: x0 + short + (i % cols) * (w + gap), Y: y0 + row * (h + gap) }
    }
    return { w, h, at, bottom: y0 + rows * (h + gap) - gap }
  }

  function heading(lead: string, big: string, count: string, alpha: number) {
    T(lead, 540, 230, { size: 40, space: 26, color: DIM, alpha })
    T(big, 540, 365, { size: 120, weight: 600, space: 12, max: 920, alpha })
    T(count, 540, 445, { size: 42, color: AMBER, alpha })
  }

  // ── the screens. All keep 80px at the sides and about 200px top and bottom, clear of a story app's controls ──

  const highlight = story.highlight
  const pair = highlight?.posters.map(u => load(u, 'w342')) ?? []
  function time(t: number) {
    sky(t)
    T(`MY ${story.year}`, 540, 250, { size: 40, space: 26, color: DIM, alpha: p(t, .2) })
    T(String(Math.round(story.films * out(p(t, .4, 2)))), 540, 660, { size: 460, weight: 200, max: 920, alpha: p(t, .4, .5) })
    T(story.films === 1 ? 'FILM' : 'FILMS', 540, 770, { size: 64, space: 44, alpha: p(t, 1.1) })
    const whole = Math.round(story.hours / 24)
    const spent = Math.round(story.hours * out(p(t, 1.7, 1.3)))
    T(whole ? `${spent} hours, or ${many(whole, 'whole day')}` : many(spent, 'hour'), 540, 880, { size: 48, color: AMBER, alpha: p(t, 1.7) })

    const Y = 1030, CW = 440, CH = 660
    const card = (X: number, at: number, label: string, value: string, caption: string, inside: (mid: number) => void) => {
      const k = out(p(t, at)); if (!k) return
      x.save(); x.translate(0, 40 * (1 - k)); x.globalAlpha = k
      rect(X, Y, CW, CH, 'rgba(236,230,218,.045)'); frameRect(X, Y, CW, CH, 'rgba(236,230,218,.16)')
      const mid = X + CW / 2
      T(label, mid, Y + 90, { size: 30, space: 10, max: CW - 80, color: STEEL })
      T(value, mid, Y + 200, { size: 68, weight: 600, space: 6, max: CW - 80 })
      T(caption, mid, Y + CH - 56, { size: 38, max: CW - 80, color: DIM })
      inside(mid)
      x.restore()
    }

    const top = Math.max(...story.days), win = story.days.indexOf(top)
    const dayX = highlight ? 80 : 320
    card(dayX, 2.8, 'MY FILM DAY', DAY_NAMES[win], many(top, 'film'), () => {
      story.days.forEach((v, i) => {
        const h = 210 * v / top * out(p(t, 3.2 + i * .1, .8)), X = dayX + 46 + i * 52
        rect(X, Y + 500 - h, 36, h, i === win ? AMBER : 'rgba(236,230,218,.3)')
        T(DAY_NAMES[i][0], X + 18, Y + 542, { size: 26, color: i === win ? AMBER : DIM })
      })
    })
    if (!highlight) return
    const double = highlight.kind === 'double'
    card(560, 3.9, double ? 'BACK TO BACK' : 'MOST IN A DAY', double ? highlight.name : many(highlight.count, 'film').toUpperCase(), highlight.caption, mid => {
      const step = pair.length > 2 ? 108 : 150, w = pair.length > 2 ? 148 : 184, h = w * 1.5
      pair.forEach((im, i) => {
        const k = out(p(t, 4.4 + i * .5, .8)), side = i - (pair.length - 1) / 2
        x.save(); x.globalAlpha *= k; x.translate(mid + side * step + side * 60 * (1 - k), Y + 395); x.rotate(side * .09 * k)
        cover(im, -w / 2, -h / 2, w, h); frameRect(-w / 2, -h / 2, w, h, 'rgba(236,230,218,.4)')
        x.restore()
      })
    })
  }

  const deep = story.genres.map((g, i) => load(g.poster, i ? 'w185' : 'w500'))
  function genres(t: number) {
    sky(t)
    T('HOW DEEP I WENT', 540, 250, { size: 40, space: 26, color: 'rgba(236,230,218,.7)', alpha: p(t, .2) })
    const { name, count } = story.genres[0], k = out(p(t, .5, 1))
    if (k) {
      x.save(); x.globalAlpha = k; x.translate(540, 610); const z = 1.08 - .08 * k; x.scale(z, z); x.translate(-540, -610)
      x.save(); x.beginPath(); x.rect(80, 320, 920, 580); x.clip(); cover(deep[0], 80, 320, 920, 580)
      const shade = x.createLinearGradient(0, 320, 0, 900); shade.addColorStop(0, 'rgba(5,7,10,.25)'); shade.addColorStop(1, 'rgba(5,7,10,.94)')
      x.fillStyle = shade; x.fillRect(80, 320, 920, 580); x.restore()
      frameRect(80, 320, 920, 580, 'rgba(217,165,102,.75)', 3)
      T('LEVEL 1', 128, 700, { size: 32, space: 14, align: 'left', color: AMBER })
      T(name.toUpperCase(), 128, 832, { size: 130, weight: 600, space: 8, align: 'left', max: 620 })
      T(String(Math.round(count * out(p(t, .9, 1.2)))), 952, 812, { size: 132, weight: 200, align: 'right' })
      T(count === 1 ? 'film' : 'films', 952, 860, { size: 36, align: 'right', color: DIM })
      x.restore()
    }
    story.genres.slice(1).forEach((g, i) => {
      const q = out(p(t, 1.7 + i * .55, .7)); if (!q) return
      const X = 80 + i * 16, w = 920 - i * 32, Y = 940 + i * 112, h = 100   // each level narrower and fainter
      x.save(); x.globalAlpha = q; x.translate(0, -34 * (1 - q))
      rect(X, Y, w, h, 'rgba(6,11,19,.86)')
      rect(X, Y, w, h, `rgba(143,182,201,${.13 - i * .014})`)
      cover(deep[i + 1], X, Y, 74, h)
      rect(X + 74, Y + h - 5, (w - 74) * g.count / count * ease(p(t, 1.9 + i * .55, .9)), 5, STEEL)
      T(String(i + 2), X + 118, Y + 66, { size: 34, color: STEEL })
      T(g.name === 'Science Fiction' ? 'SCI-FI' : g.name.toUpperCase(), X + 166, Y + 68, { size: 48, weight: 600, space: 8, align: 'left', max: w - 330 })
      T(String(g.count), X + w - 34, Y + 70, { size: 56, weight: 200, align: 'right' })
      x.restore()
    })
  }

  const ends = story.ends.map(e => load(e.poster, 'w342'))
  function year(t: number) {
    sky(t)
    T(story.year === thisYear ? 'MY YEAR SO FAR' : 'MY YEAR', 540, 250, { size: 40, space: 26, color: DIM, alpha: p(t, .2) })

    const k = out(p(t, .4, 1.1))
    x.save(); x.globalAlpha = k; x.translate(-90 * (1 - k), 0)
    panel(320, 640, '#0a2130', 'rgba(143,182,201,.45)')
    ends.forEach((im, i) => {
      const e = story.ends[i], X = i ? 600 : 210, q = out(p(t, .8 + i * .6, .8))
      x.save(); x.globalAlpha *= q; x.translate(0, 30 * (1 - q))
      T(i ? 'LAST' : 'FIRST', X + 135, 395, { size: 34, space: 20, color: i ? AMBER : STEEL })
      poster(im, e.title, X, 425, 270, 405)
      T(e.title, X + 135, 885, { size: 40, max: 370 })
      T(e.date, X + 135, 928, { size: 30, color: DIM })
      x.restore()
    })
    x.restore()

    // the year by month, filled from December back to January
    const top = Math.max(...story.months), head = 1010 - 940 * clamp((t - 2.6) / 2.8)
    T('MY BUSIEST MONTH', 540, 1040, { size: 32, space: 20, color: STEEL, alpha: p(t, 2.3) })
    T(story.busiest.name.toUpperCase(), 540, 1128, { size: 84, weight: 600, space: 10, max: 900, alpha: p(t, 2.6) })
    T(many(story.busiest.count, 'film'), 540, 1184, { size: 38, color: AMBER, alpha: p(t, 2.9) })
    story.months.forEach((v, i) => {
      const X = 90 + i * 76, lit = X + 32 > head, h = lit ? Math.max(6, 170 * v / top) : 6
      rect(X, 1400 - h, 64, h, lit ? (v === top ? AMBER : 'rgba(236,230,218,.75)') : 'rgba(236,230,218,.22)')
      T('JFMAMJJASOND'[i], X + 32, 1442, { size: 26, color: DIM, alpha: p(t, 2.3) })
    })

    // the longest run of days with a film, one square lighting up for each
    const q = out(p(t, 4.4, .9)); if (!q) return
    const { days, from, to } = story.streak
    x.save(); x.globalAlpha = q; x.translate(0, 30 * (1 - q))
    panel(1500, 240, 'rgba(236,230,218,.045)', 'rgba(236,230,218,.16)')
    T('LONGEST STREAK', 540, 1562, { size: 32, space: 20, color: STEEL })
    T(days === 1 ? '1 DAY' : `${days} DAYS IN A ROW`, 540, 1645, { size: 72, weight: 600, space: 8, max: 840 })
    const squares = Math.min(days, 24), x0 = 540 - (squares * 34 - 10) / 2
    for (let i = 0; i < squares; i++) rect(x0 + i * 34, 1667, 24, 12, t > 5 + i * (1.4 / Math.max(squares, 7)) ? AMBER : 'rgba(236,230,218,.2)')
    T(from === to ? from : `${from} to ${to}`, 540, 1720, { size: 30, color: DIM })
    x.restore()
  }

  const loadFilms = (films: StoryFilm[], width: 'w185' | 'w342') => films.map(f => load(f.poster, width))

  const back = loadFilms(story.rewatched, 'w185')
  function rewatches(t: number) {
    sky(t)
    const n = story.rewatched.length, g = grid(n, 1140, 20)
    turning('WHAT I WENT BACK TO', 230, t, .3, .045, { size: 40, space: 20, color: '#e06e5a' })
    turning(`${story.rewatches} ${story.rewatches === 1 ? 'REWATCH' : 'REWATCHES'}`, 365, t, .8, .11, { size: 120, weight: 600, space: 8 })
    story.rewatched.forEach((f, i) => {
      const { X, Y } = g.at(i), q = p(t, 1.6 + i * (3 / n), .7)
      if (!q) return
      const a = Math.cos(Math.PI * (1 - ease(q)))   // -1 mirrored, 0 edge on, 1 upright
      x.save(); x.globalAlpha = Math.min(1, q * 3); x.translate(X + g.w / 2, Y + g.h / 2); x.scale(Math.abs(a) < .02 ? .02 : a, 1)
      poster(back[i], f.title, -g.w / 2, -g.h / 2, g.w, g.h)
      frameRect(-g.w / 2, -g.h / 2, g.w, g.h, 'rgba(224,110,90,.6)', 3)
      timesBadge(f.times, g.w, g.h)
      x.restore()
    })
  }

  const great = loadFilms(story.cinema, 'w342')
  function cinema(t: number) {
    sky(t)
    const n = story.cinema.length, g = grid(n, 1140, 20)
    heading('WHAT I CALLED', 'THIS IS CINEMA', many(n, 'film'), p(t, .1))
    story.cinema.forEach((f, i) => {
      const { X, Y } = g.at(i), k = out(p(t, .5 + i * Math.min(.28, 3.4 / n), .7))
      if (!k) return
      x.save(); x.globalAlpha = k; x.translate(X + g.w / 2, Y + g.h / 2); const z = 1.25 - .25 * k; x.scale(z, z)
      poster(great[i], f.title, -g.w / 2, -g.h / 2, g.w, g.h)
      frameRect(-g.w / 2, -g.h / 2, g.w, g.h, 'rgba(217,165,102,.8)', 3)
      timesBadge(f.times, g.w, g.h)
      x.restore()
    })
    const twice = story.cinema.filter(f => f.times > 1).map(f => f.title)
    if (twice.length && twice.length < 4 && g.bottom < 1560) {
      T('SEEN TWICE OR MORE', 540, g.bottom + 105, { size: 30, space: 16, color: STEEL, alpha: p(t, 4.2) })
      T(twice.join(' and '), 540, g.bottom + 170, { size: 46, max: 920, alpha: p(t, 4.5) })
    }
  }

  const wall = loadFilms(story.loved, 'w185')
  function end(t: number) {
    sky(t)
    const n = story.loved.length
    const dim = ease(p(t, n ? 7 : .3, .9))
    if (n) {
      const g = grid(n, 1230, 6)
      heading('AND EVERY ONE I', 'LOVED', story.lovedTimes > n ? `${story.lovedTimes} times, ${many(n, 'film')}` : many(n, 'film'), p(t, .1) * (1 - dim))
      x.save(); x.globalAlpha = 1 - .86 * dim
      story.loved.forEach((f, i) => {
        const k = out(p(t, .5 + 4.6 * (i / n), .45)); if (!k) return
        const { X, Y } = g.at(i)
        x.save(); x.globalAlpha *= k; x.translate(X + g.w / 2, Y + g.h / 2); const z = 1.6 - .6 * k; x.scale(z, z)
        poster(wall[i], f.title, -g.w / 2, -g.h / 2, g.w, g.h)
        x.restore()
      })
      x.restore()
    }
    if (!dim) return
    x.save(); x.shadowColor = '#000'; x.shadowBlur = 40
    ;['SAME SEAT', 'NEXT YEAR'].forEach((words, i) =>
      T(words, 540, 860 + i * 200, { size: 168, weight: i ? 600 : 200, space: 14, max: 920, color: i ? AMBER : BONE, alpha: clamp(dim * 2.4 - i * 1.1) }))
    T(`RIAZ  ${story.year}`, 540, 1270, { size: 36, space: 24, color: DIM, alpha: dim })
    x.restore()
  }

  // ── playing ─────────────────────────────────────────────────────────────
  const painters: Record<ScreenKey, (t: number) => void> = { time, genres, year, rewatches, cinema, end }
  const screens = screensFor(story)
  const count = screens.length
  const durations = screens.map(s => TIMING[s].lasts)
  const barW = (960 - (count - 1) * 12) / count

  /** Screen `i` at `t` seconds into it, with the story progress bars. */
  function draw(i: number, t: number) {
    x.clearRect(0, 0, W, H); x.globalAlpha = 1; space(0)
    painters[screens[i]](t)
    finish(t + i * 7)
    if (i < count - 1 && t > durations[i] - .25) rect(0, 0, W, H, `rgba(0,0,0,${clamp((t - durations[i] + .25) / .25)})`)
    if (t < .25) rect(0, 0, W, H, `rgba(0,0,0,${1 - t / .25})`)
    for (let k = 0; k < count; k++) {
      const X = 60 + k * (barW + 12)
      rect(X, 56, barW, 3, 'rgba(236,230,218,.25)')
      rect(X, 56, barW * (k < i ? 1 : k === i ? clamp(t / durations[i]) : 0), 3, BONE)
    }
  }

  return {
    count,
    durations,
    total: durations.reduce((a, b) => a + b, 0),
    stillAt: (i: number) => TIMING[screens[i]].still,
    images,
    draw,
  }
}
