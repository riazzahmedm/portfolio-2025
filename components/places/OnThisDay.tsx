'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { TimelineEntry } from '@/lib/places-core'

type Hit = TimelineEntry & { yearsAgo: number }
const ago = (n: number) => (n === 1 ? '1 year ago' : `${n} years ago`)

/** A slip of paper saying where you were on today's date in earlier years. Renders nothing when there is nothing. */
export default function OnThisDay() {
  const [hits, setHits] = useState<Hit[]>([])

  useEffect(() => {
    const now = new Date()
    const md  = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    fetch(`/api/places/on-this-day?md=${md}&year=${now.getFullYear()}`)
      .then(r => (r.ok ? r.json() : []))
      .then((rows: Hit[]) => setHits(Array.isArray(rows) ? rows : []))
      .catch(() => {})
  }, [])

  if (hits.length === 0) return null

  return (
    <section className="dy-otd" aria-label="On this day">
      <b>On this day</b>
      {hits.map(h => (
        <Link key={`${h.source}:${h.id}`} href={`/places/${h.place.id}`}>
          {ago(h.yearsAgo)} you were at {h.place.name}{h.movie ? `, for ${h.movie.title}` : ''}.
        </Link>
      ))}
    </section>
  )
}
