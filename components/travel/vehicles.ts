// The hand-drawn transport: ink outlines and a wash of colour, all facing right. These are static SVG strings written
// here (never built from anything a person typed), so they are safe to put in the page as HTML.
import type { Mode } from '@/lib/travel-core'

const VINK = '#33241a', VPAPER = '#fbf4df', VGLASS = '#c4dbe0'
const P = (d: string, fill = 'none', w = 2, stroke = VINK, cls = '') => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${cls ? ` class="${cls}"` : ''}/>`
const O = (x: number, y: number, r: number, fill = 'none', w = 2, cls = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${VINK}" stroke-width="${w}"${cls ? ` class="${cls}"` : ''}/>`
const wheel = (x: number, y: number, r: number) => O(x, y, r, VINK, 1.6) + O(x, y, r*.45, VPAPER, 1) + `<g class="spin" style="transform-origin:${x}px ${y}px">${P(`M${x-r*.78} ${y} L${x+r*.8} ${y+.4} M${x} ${y-r*.8} L${x+.3} ${y+r*.78}`, 'none', 1.3, VPAPER)}</g>`

type Box = [number, number, number, number]
export const RIDE: Record<Mode, { box: Box; at: [number, number]; w: number; art: string }> = {
  bus: { box:[-16,-2,96,54], at:[40,48], w:114, art:
    O(-2,43,3.4,VPAPER,1.4,'puff') + O(-9,39,2.6,VPAPER,1.3,'puff p2') + `<g class="bob">` +
    P('M15 7 L16.2 1.8 L29 1.4 L30.2 6.6 Z','#a5302a',1.6) + P('M33 6.6 L34.2 2.8 L47 2.4 L48 6.2 Z','#5c7f3f',1.6) +
    P('M6 12 C6 8 9 6.4 13 6.6 L62 5.6 C68.5 6 72.8 11 74.2 19 L75.6 31 C76.2 36.6 74 39.2 70 39.4 L9 40.2 C6.4 40.2 5 38 5.2 34.6 Z','#e0a63f',2.2) +
    P('M11 12.2 L22 11.6 L22.4 22 L11.2 22.4 Z M26 11.5 L37.2 11.3 L37.3 21.8 L26.3 22.1 Z M41 11.2 L52 11 L52.4 21.5 L41.3 21.9 Z M57 10.8 L65 10.9 C68.3 12.6 70 16.2 70.8 22 L57.3 21.6 Z', VGLASS, 1.7) +
    O(31.6,17.6,3.1,'#d9a374',1.2) + P('M28.4 16.6 C29 12.8 34.6 12.8 35 16.4 Z',VINK,1) +
    P('M5.6 28.4 C28 27 54 28.2 75 26.8','none',3.2,'#a5302a') + O(72,33,2.1,'#ffe9a0',1.2) + P('M6 33 L9.6 33','none',2.4) + `</g>` +
    wheel(20,40,8) + wheel(60,40,8) },
  car: { box:[-16,4,92,46], at:[36,46], w:100, art:
    O(-2,40,3.2,VPAPER,1.4,'puff') + O(-9,36,2.5,VPAPER,1.3,'puff p2') + `<g class="bob">` +
    P('M22 9.4 L44 8.8 M25 9.4 L25.4 12.4 M41 9 L41.2 12','none',1.8) + P('M27 8.8 L28 5.4 L38 5 L39.4 8.6 Z','#a5302a',1.5) +
    P('M5.4 26 C6.4 23 10 22 15 21.4 L21 13.4 C22 12.2 23.4 11.8 25 11.8 L45 11.4 C47 11.6 48.4 12.4 49.6 14 L56 22 L66 23.4 C71 24.6 72.8 28 72.6 33 C72.6 36.6 70.6 38.2 67 38.4 L9 38.8 C6 38.6 4.6 36.6 4.6 33 Z','#5f9a93',2.2) +
    P('M23.6 14.8 L33.6 14.4 L33.8 21.6 L18.6 22 Z M37 14.3 L45.4 14.1 L51.6 21.6 L37.2 21.8 Z', VGLASS, 1.6) +
    O(43,18.4,2.7,'#d9a374',1.2) + P('M40.4 17.4 C41 14.4 45.8 14.4 46.2 17.2 Z',VINK,1) +
    P('M35.4 22.6 L35.8 37 M28 26.6 L31.4 26.5','none',1.5) + P('M6 31 L16 30.8 M55 30 L71.6 29.6','none',1.8,VPAPER) +
    O(69.6,28.6,2,'#ffe9a0',1.2) + P('M5 33.6 L9 33.6','none',2.4) + `</g>` +
    wheel(19,39,7.4) + wheel(57,39,7.4) },
  train: { box:[-6,-22,110,74], at:[48,48], w:138, art:
    O(84,-1,3.6,VPAPER,1.3,'smoke') + O(83,-3,4.6,VPAPER,1.3,'smoke s2') + O(82,-4,5.6,VPAPER,1.3,'smoke s3') + `<g class="bob">` +
    P('M2 16.4 C2 13 4 11.8 7 12 L38 11.4 C40.8 11.6 42 13.2 42 16.2 L42.4 38 L2.2 38.6 Z','#7d9bb5',2.2) +
    P('M7 17 L14 16.8 L14.2 27 L7.2 27.2 Z M18.4 16.8 L25.6 16.6 L25.8 26.8 L18.6 27 Z M30 16.6 L37 16.4 L37.2 26.6 L30.2 26.8 Z', VGLASS, 1.5) +
    P('M2.6 32.6 L42 32','none',1.6,VPAPER) + P('M42.4 33.4 L48 33.2','none',3) +
    P('M48 8.4 L66 7.6 L66.6 38 L48.4 38.4 Z','#b23b32',2.2) + P('M44.8 9.4 C51 4 62 3.6 69.6 7.6','none',3.4) +
    P('M52.2 13 L62 12.6 L62.3 22 L52.4 22.4 Z',VGLASS,1.6) +
    P('M66.4 18 L86.6 17.4 C91.2 18 93 22 93 27.6 C93 33.4 91 37.2 86.6 37.6 L66.6 38.2 Z','#5a4632',2.2) +
    P('M73 18.2 L73.4 37.6 M82 18 L82.2 37.4','none',1.4,'#e0a63f') +
    P('M79.4 17.6 L77.6 6.2 L89 5.8 L86.6 17.4 Z',VINK,1.6) + P('M68.6 17.8 C69.4 12.4 75 12.4 75.8 17.6','#e0a63f',1.6) +
    O(91,23,2,'#ffe9a0',1.2) + P('M89.6 37 L100 46.6 L85 46.8 Z','#b23b32',1.8) + `</g>` +
    wheel(11,42,5.6) + wheel(32,42,5.6) + wheel(57,40,8) + wheel(73.6,42.4,5.4) + wheel(85,42.4,5.4) +
    P('M57 42.6 L85 44','none',1.8,'#e0a63f') },
  flight: { box:[-44,-27,70,54], at:[0,0], w:104, art:
    P('M-27 -9 L-41 -9.4 M-29 9 L-43 9.4 M-27 0 L-34 0','none',1.8,VPAPER,'trail') + `<g class="bob">` +
    P('M7 -4.6 L-2.6 -23 C-5 -25 -10.4 -24.4 -10.2 -21.4 L-7 -4.4 Z M7 4.6 L-2.4 23.4 C-5 25 -10.4 24.4 -10.2 21.2 L-7 4.4 Z','#c4483f',2) +
    P('M-15 -3.6 L-19.6 -12.2 C-21.8 -13.8 -24.6 -12.6 -23.8 -10.4 L-21.8 -2.6 Z M-15 3.6 L-19.4 12.4 C-21.8 13.8 -24.6 12.6 -23.8 10.2 L-21.8 2.6 Z','#c4483f',1.8) +
    P('M20.4 -.8 C20.4 -4.6 16 -6.2 9.6 -6 L-16 -4 C-20.6 -3.4 -23 -1.6 -23 .2 C-23 1.8 -20.4 3.6 -16 4 L10 6.2 C16.4 6 20.4 4 20.4 1 Z',VPAPER,2.2) +
    P('M13.4 -4.2 C16.4 -2.4 16.6 2.4 13.6 4.4','none',1.8) + O(6,0,1.5,VGLASS,1) + O(1,0,1.5,VGLASS,1) + O(-4,0,1.5,VGLASS,1) + O(-9,0,1.5,VGLASS,1) +
    `<ellipse class="prop" cx="23" cy="0" rx="1.7" ry="10" fill="${VINK}" opacity=".75"/></g>` },
  foot: { box:[0,-2,50,68], at:[24,62], w:62, art:
    `<g class="leg b">` + P('M23 40 L20 51 L17.6 59.6','none',5.4,'#4a3a2c') + P('M15.4 60.6 L22 61.4','none',4.6) + `</g>` +
    `<g class="leg f">` + P('M25 40 L29 50 L30.6 59.6','none',5.4,'#6b5844') + P('M28.6 60.8 L35.6 61','none',4.6) + `</g>` +
    `<g class="bob">` + P('M16.6 18.4 C9 18 6.4 25 7.4 33 C8.4 39 13 40.6 18 39.2 L20.4 20.6 Z','#e0a63f',2) + O(13,16.6,4,'#7d9bb5',1.8) +
    P('M8 30 L17.6 29.2','none',1.4) +
    P('M17.4 19.6 C21 16 27.4 16.6 29.6 20.2 L31.4 39.6 C27 42 21 42.4 17.6 41 Z','#5c7f3f',2.2) +
    O(25.4,11.4,7,'#d9a374',1.8) + P('M17.8 10.4 C17.6 2.6 30.6 1 32.8 8.2 L35.6 9.8 L18.4 11.6 Z','#a5302a',1.8) + O(29,12.4,.9,VINK,.6) + P('M27.6 16 C29 17 30.4 16.6 31 15.6','none',1.1) +
    `<g class="arm">` + P('M36.6 27 L43 61','none',2.2) + P('M23 23.4 L29.6 31.4 L37 31','none',4.4,'#4d6b34') + O(37.6,31,2.3,'#d9a374',1.3) + `</g></g>` },
  horse: { box:[-8,-6,84,72], at:[36,63], w:92, art:
    O(3,61,3,VPAPER,1.3,'puff') + O(-3,57,2.4,VPAPER,1.2,'puff p2') +
    `<g class="gallop b">` + P('M23 42 L18.6 51 L19.6 61','none',4.6,'#6e4526') + P('M18.4 61.6 L22.4 61.8','none',4) + `</g>` +
    `<g class="gallop f">` + P('M44 42 L49 50.6 L46.6 61','none',4.6,'#6e4526') + P('M45 61.6 L49.4 61.8','none',4) + `</g>` +
    `<g class="bob">` + P('M17 31 C9 29 5 36 5.6 45 C9 42 11.4 39 17.6 37','#5a3418',1.8) +
    P('M16 32 C20 27.4 29 28.6 36 29.4 C41 29.8 44.6 28 47.6 23.4 L53 14.4 C55 11.6 58 11.4 59.6 13.4 L68.4 24 C69.6 26.4 68 28.8 65.4 28.4 L58.6 25.6 C56.6 31.6 54.6 40 49 43.4 C40 47 25 46.4 19 43.4 C15 40.6 13.8 35.4 16 32 Z','#a8703f',2.2) +
    P('M56.4 13 L55.6 6.6 L60.6 11.6','#a8703f',1.6) + P('M52.6 14.8 C47 17 45.6 22.6 42 28 C46 28.4 49.6 25 51.8 21.4','#5a3418',1.6) +
    O(61,18.4,1.1,VINK,.6) + P('M66.6 24.6 L63.8 27.4 M62 25.6 L40 24','none',1.2) +
    P('M27 29.4 L41 29.8 L40 37 L28 36.4 Z','#a5302a',1.6) +
    P('M28.4 14 C25 14.6 23.8 18 24.6 22.6 L29 21 Z','#e0a63f',1.7) + P('M28 13.6 C31.4 11.6 36 12.4 37.4 15.6 L38 29 L29 29.6 Z','#5c7f3f',2) +
    P('M32.6 28 L40 33.4 L38 42','none',4.4,'#4a3a2c') + P('M36.4 42.6 L42 43','none',3.6) +
    O(34,7.6,5.8,'#d9a374',1.7) + P('M27.8 6.8 C28 0 39 -1.6 40.6 4.8 L43.4 6.4 L28.4 8 Z','#a5302a',1.7) +
    P('M35 18 L41 22.6 L46 23.4','none',3.6,'#5c7f3f') + O(46.6,23.4,1.9,'#d9a374',1.1) + `</g>` +
    `<g class="gallop f">` + P('M24 43 L28 52 L24.8 61','none',4.6,'#8a5a32') + P('M23.4 61.6 L27.6 61.8','none',4) + `</g>` +
    `<g class="gallop b">` + P('M45 43 L42.6 52 L44.8 61','none',4.6,'#8a5a32') + P('M43.6 61.6 L47.8 61.8','none',4) + `</g>` },
  heli: { box:[0,-2,90,56], at:[50,54], w:116, art:
    `<g class="hover">` +
    P('M8 17.6 L35 23 L35 31.4 L9.6 22.6 Z','#7d9bb5',2) + P('M3.6 9.6 L11.6 17.8 L6 23.4 Z','#a5302a',1.8) +
    `<g class="spin fast" style="transform-origin:8px 19px">` + P('M8 11.4 L8.2 26.6 M.6 19 L15.4 19.2','none',1.8) + `</g>` +
    P('M30.4 24 C32 16 42 12.8 52 13.6 C66 14.4 76.6 23.6 76.6 31 C76.6 37.4 70 40.4 62 40.2 L40 39.6 C33 39 29 32.6 30.4 24 Z','#5f86a8',2.4) +
    P('M55.4 17.4 C65.6 18.6 72.8 24.8 73.6 31.2 L55.6 30.6 Z',VGLASS,1.8) + P('M42 19 L50.6 18.4 L50.8 29 L40.6 29.4 Z',VGLASS,1.6) +
    O(61,24.6,2.8,'#d9a374',1.2) + P('M58.2 23.4 C59 19.8 63.8 20 64.2 23.6 Z',VINK,1) +
    P('M32 34.4 C46 36 62 35.6 74.8 34.4','none',2.6,VPAPER) +
    P('M50 13.6 L50.2 6.4','none',3) + P('M14 6.6 C30 4.6 70 4.8 86 6.8','none',3,VINK,'rotor') +
    P('M42 40 L39.4 46.6 M62 40.4 L65 46.4 M30 48 C46 49.6 66 49.4 77 45.6','none',2.4) + `</g>` },
}
/* a drawing as an svg; moving ones also get the wobble of a hand-animated line */
export const drawing = (m: Mode, width: number, moving: boolean) => { const r = RIDE[m], [x,y,w,h] = r.box; return `<svg viewBox="${x} ${y} ${w} ${h}" width="${width}" height="${(width*h/w).toFixed(1)}" overflow="visible" aria-hidden="true"><g${moving ? ' filter="url(#boil)"' : ''}>${r.art}</g></svg>` }
const STILL: Record<Mode, Box> = { car:[2,2,73,46], horse:[2,-3,70,68], bus:[2,-1,77,52], train:[0,0,102,50], flight:[-26,-27,52,54], foot:[4,0,42,65], heli:[0,2,90,50] }
/** A still drawing of one way of travelling, for the logbook and the replay card. */
export const icon = (m: Mode, size: number) => { const [x,y,w,h] = STILL[m], tall = size*1.45; return `<svg viewBox="${x} ${y} ${w} ${h}" width="${(tall*w/h).toFixed(1)}" height="${tall.toFixed(1)}" aria-hidden="true">${RIDE[m].art}</svg>` }
