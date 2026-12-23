'use client'
import Link from 'next/link'
import { Share2 } from 'lucide-react'
import type { BlogPostSummary } from '@/lib/blog.types'
import AccentScope from './AccentScope'
import Photo from './Photo'
import { copyLink, storyUrl } from '@/lib/copy-link'
import { stampPlace } from '@/lib/blog-stamp-core'

/** One story as a taped Polaroid: the big one that leads the page, a regular one, or a small one under a story. */
export default function StoryCard({ post, variant = 'card' }: { post: BlogPostSummary; variant?: 'big' | 'card' | 'small' }) {
  const place = stampPlace(post.tags)
  const Title = variant === 'small' ? 'h3' : 'h2'

  return (
    <AccentScope accent={post.accent} className={`fn-story fn-story--${variant}`}>
      {variant !== 'small' && (
        <button type="button" className="fn-share" onClick={() => copyLink(storyUrl(post.slug))} aria-label={`Copy the link to "${post.title}"`} title="Copy link">
          <Share2 size={14} />
        </button>
      )}
      <Link href={`/blog/${post.slug}`} className="fn-storylink">
        <div className="fn-print">
          <i className="fn-tape" aria-hidden="true" />
          <span className="fn-mark">{place}<b>{post.reading_minutes} min</b></span>
          <Photo src={post.cover_image} eager={variant === 'big'} />
          <Title>{post.title}</Title>
          <span className="fn-sub"><span>{post.tags.slice(0, 2).join(', ')}</span><span aria-hidden="true">read it →</span></span>
        </div>
        {variant !== 'small' && post.excerpt && <p>{post.excerpt}</p>}
      </Link>
    </AccentScope>
  )
}
