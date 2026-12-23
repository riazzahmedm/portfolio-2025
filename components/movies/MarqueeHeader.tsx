import Link from 'next/link'

// Bulbs round the frame of the marquee: two long rows and two short sides.
const BULBS = [
  ...Array.from({ length: 14 }, (_, i) => [2 + (i * 96) / 13, 0]),
  ...Array.from({ length: 14 }, (_, i) => [2 + (i * 96) / 13, 100]),
  ...[1, 2, 3, 4, 5].flatMap(i => [[0, (i * 100) / 6], [100, (i * 100) / 6]]),
]

/**
 * The top of the watchlog: a lit cinema marquee in front of a red curtain. The page root must be positioned and
 * isolated (position: relative; isolation: isolate) so the curtain sits behind the nav bar and the board.
 * The stamp is also the way into the admin: an installed app has no address bar to type /admin into.
 */
export default function MarqueeHeader({ kicker, title, line }: { kicker: string; title: string; line: string }) {
  return (
    <>
      <div className="cine-curtain" aria-hidden="true" />
      <div className="cine-marquee">
        <div className="cine-bulbs" aria-hidden="true">
          {BULBS.map(([x, y], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%` }} />)}
        </div>
        <div className="cine-board">
          <small>{kicker}</small>
          <h1>{title}</h1>
          <p>{line}</p>
        </div>
        <Link href="/admin?tab=movies" className="cine-stamp" aria-label="Admin" prefetch={false}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/shop-logo.png" alt="" />
        </Link>
      </div>
    </>
  )
}
