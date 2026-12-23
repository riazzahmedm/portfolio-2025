'use client'
import { useState } from 'react'
import { Check, Share2 } from 'lucide-react'
import { copyLink, storyUrl } from '@/lib/copy-link'

/** When a story was written and how long it takes, with a button that copies its link. */
export default function PostRail({ slug, written, minutes }: { slug: string; written: string; minutes: number }) {
  const [copied, setCopied] = useState(false)

  async function share() {
    if (await copyLink(storyUrl(slug))) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <div className="fn-facts">
      <span>{written}, a {minutes} minute read.</span>
      <button type="button" onClick={share} aria-label="Copy link to share this story">
        {copied ? <Check size={15} aria-hidden="true" /> : <Share2 size={15} aria-hidden="true" />}
        {copied ? 'copied' : 'copy link'}
      </button>
    </div>
  )
}
