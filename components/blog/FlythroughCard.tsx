import Link from 'next/link'
import type { Flythrough } from '@/lib/blog-extras'

/** A folded map that opens a story's trail map full-screen. `compact` is the shorter closing version. */
export default function FlythroughCard({ fly, compact = false }: { fly: Flythrough; compact?: boolean }) {
  return (
    <Link href={fly.href} className={`fn-map${compact ? ' fn-map--end' : ''}`} prefetch={false}>
      <b>{fly.title}</b>
      {!compact && (
        <>
          <svg viewBox="0 0 320 132" aria-hidden="true">
            <g className="contour">
              <ellipse cx="258" cy="100" rx="44" ry="22" /><ellipse cx="258" cy="100" rx="58" ry="30" />
              <ellipse cx="166" cy="28" rx="32" ry="18" /><ellipse cx="166" cy="28" rx="47" ry="26" />
            </g>
            <path className="river" d="M124 132C116 108 140 96 132 74S104 34 122 2" />
            <path className="peak" d="M146 38l20-28 9 13 7-7 17 22" />
            <path className="peak" d="M228 114l22-32 10 14 9-9 21 27" />
            <path d="M160 19l5 5 4-4 5 4M243 92l6 5 4-5 5 5" />
            <path className="wood" d="M54 124l5-11 5 11zM68 117l5-11 5 11zM82 126l5-11 5 11zM96 116l4-9 4 9z" />
            <g>
              <circle cx="34" cy="36" r="13" /><path d="M34 19l5 17-5 17-5-17z" /><path d="M17 36h34" />
              <text x="34" y="14" textAnchor="middle">N</text>
            </g>
            <path className="route" d="M28 110C60 108 58 84 92 82s36 14 66-6 26-30 56-26 40-14 64-26" />
            <path className="mark" d="M278 18l12 12M290 18l-12 12" />
            <circle className="stop" cx="28" cy="110" r="4.5" /><circle className="stop" cx="92" cy="82" r="3.5" />
            <circle className="stop" cx="158" cy="76" r="3.5" /><circle className="stop" cx="214" cy="50" r="3.5" />
            <text x="12" y="129">Lukla</text>
            <text x="284" y="48" textAnchor="middle">Base Camp</text>
          </svg>
          <span>{fly.blurb}</span>
        </>
      )}
      <em>{fly.cta} →</em>
    </Link>
  )
}
