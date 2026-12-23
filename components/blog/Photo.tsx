'use client'
import { useState } from 'react'

/** A story's photo. One that is missing or cannot load leaves a blank print, never a broken-image icon. */
export default function Photo({ src, eager = false }: { src?: string | null; eager?: boolean }) {
  const [broken, setBroken] = useState<string | null>(null)   // the address that failed, so a new one gets its own chance
  if (!src || broken === src) return <span className="fn-photo fn-photo--none">photo to come</span>
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      // the photo may have failed before this page woke up, in which case onError will not fire again
      ref={el => { if (el && el.complete && el.naturalWidth === 0) setBroken(src) }}
      className="fn-photo" src={src} alt="" data-cover crossOrigin="anonymous"
      loading={eager ? 'eager' : 'lazy'} decoding="async"
      onError={() => setBroken(src)}
    />
  )
}
