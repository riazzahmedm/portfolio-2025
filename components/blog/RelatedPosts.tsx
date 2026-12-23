import type { BlogPostSummary } from '@/lib/blog.types'
import StoryCard from './StoryCard'

export default function RelatedPosts({ posts }: { posts: BlogPostSummary[] }) {
  if (posts.length === 0) return null

  return (
    <section className="fn-keep" aria-label="More stories">
      <h2>Turn the page</h2>
      <div className="fn-keepgrid">
        {posts.map(p => <StoryCard key={p.id} post={p} variant="small" />)}
      </div>
    </section>
  )
}
