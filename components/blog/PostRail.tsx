'use client'
import { useState } from 'react'
import { Check, Image as ImageIcon, Share2 } from 'lucide-react'
import { copyLink, storyUrl } from '@/lib/copy-link'
import StoryCardModal from '@/components/movies/StoryCardModal'

/** When a story was written and how long it takes, with buttons to copy its link or share it as a picture. */
export default function PostRail({ slug, written, minutes }: { slug: string; written: string; minutes: number }) {
  const [copied, setCopied] = useState(false)
  const [picture, setPicture] = useState(false)

  async function share() {
    if (await copyLink(storyUrl(slug))) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <>
    <div className="fn-facts">
      <span>{written}, a {minutes} minute read.</span>
      <button type="button" onClick={share} aria-label="Copy link to share this story">
        {copied ? <Check size={15} aria-hidden="true" /> : <Share2 size={15} aria-hidden="true" />}
        {copied ? 'copied' : 'copy link'}
      </button>
      <button type="button" onClick={() => setPicture(true)}>
        <ImageIcon size={15} aria-hidden="true" />
        story picture
      </button>
    </div>
    {picture && <StoryCardModal imageUrl={`/api/blog-card/${slug}`} name={slug} onClose={() => setPicture(false)} />}
    </>
  )
}
