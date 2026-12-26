import { ImageResponse } from 'next/og'
import { getPost } from '@/lib/blog.server'
import { BlogCard, scrapbookFonts } from '@/lib/cinema-card'
import { stampPlace } from '@/lib/blog-stamp-core'
import { SITE_URL } from '@/lib/site'

export const runtime = 'nodejs'

/** A story as a picture to share. Open to readers: it only shows what the story page already shows. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params
    const post = await getPost(slug)   // drafts come back only for a signed-in admin
    if (!post) return new Response('Not found', { status: 404 })
    const image = (
      <BlogCard
        title={post.title}
        cover={post.cover_image}
        place={stampPlace(post.tags)}
        year={new Date(post.created_at).getFullYear()}
        address={`${SITE_URL.replace(/^https?:\/\//, '').replace(/\/$/, '')}/blog`}
      />
    )
    // Drawing is not free, so published pictures are cached; a draft never is
    const cache = post.published ? 'public, max-age=300, s-maxage=3600' : 'private, no-store'
    return new ImageResponse(image, { width: 1080, height: 1920, fonts: await scrapbookFonts(), headers: { 'Cache-Control': cache } })
  } catch (err) {
    console.error('[blog-card]', err)
    return new Response('Failed to generate image', { status: 500 })
  }
}
