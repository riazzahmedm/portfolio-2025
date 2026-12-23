import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { readingTime } from '@/lib/reading-time'
import { getPost, getRelatedPosts } from '@/lib/blog.server'
import AccentScope from '@/components/blog/AccentScope'
import FlythroughCard from '@/components/blog/FlythroughCard'
import { FLYTHROUGHS } from '@/lib/blog-extras'
import { isAdmin } from '@/lib/admin-auth'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import BlockRenderer from '@/components/blog/BlockRenderer'
import RelatedPosts from '@/components/blog/RelatedPosts'
import PostAdminActions from '@/components/blog/PostAdminActions'
import Photo from '@/components/blog/Photo'
import ScrollNav from '@/components/ui/ScrollNav'
import ReadingProgress from '@/components/blog/ReadingProgress'
import PostRail from '@/components/blog/PostRail'
import { ThemeToggle } from '@/components/blog/BlogTheme'
import NavBack from '@/components/ui/NavBack'

type Params = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) return { title: 'Post not found' }

  const description = post.excerpt?.trim() || `${post.title} — notes and essays by ${SITE_NAME}.`
  const url         = `/blog/${post.slug}`

  return {
    title:       post.title,
    description,
    keywords:    post.tags,
    alternates:  { canonical: url },
    openGraph: {
      type:           'article',
      url,
      title:          post.title,
      description,
      siteName:       SITE_NAME,
      publishedTime:  post.published_at ?? post.created_at,
      modifiedTime:   post.updated_at,
      authors:        [SITE_NAME],
      tags:           post.tags,
    },
    twitter: {
      card:        'summary_large_image',
      title:       post.title,
      description,
    },
  }
}

export default async function BlogPostPage({ params }: Params) {
  const { slug } = await params
  const [post, admin] = await Promise.all([getPost(slug), isAdmin()])
  if (!post) notFound()
  const related = post.published ? await getRelatedPosts(post.slug, post.tags).catch(() => []) : []

  const mins  = readingTime(post)
  const fly   = FLYTHROUGHS[post.slug]   // some stories carry an interactive flythrough
  const month = new Date(post.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

  const jsonLd = {
    '@context':      'https://schema.org',
    '@type':         'BlogPosting',
    headline:        post.title,
    description:     post.excerpt ?? undefined,
    image:           post.cover_image ?? `${SITE_URL}/blog/${post.slug}/opengraph-image`,
    datePublished:   post.published_at ?? post.created_at,
    dateModified:    post.updated_at,
    author:          { '@type': 'Person', name: SITE_NAME, url: SITE_URL },
    keywords:        post.tags.join(', '),
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE_URL}/blog/${post.slug}` },
  }

  return (
    <AccentScope accent={post.accent}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <ReadingProgress />

      {/* ── Top bar: the story's title once you scroll, the light switch, and the admin actions ── */}
      <ScrollNav>
        <div className="fn-navin" style={{ justifyContent: 'space-between' }}>
          <NavBack style={{ font: '700 21px/1 var(--ff-hand)' }} />
          <div className="fn-navtitle">{post.title}</div>
          <ThemeToggle />
          {admin && <PostAdminActions slug={post.slug} title={post.title} />}
        </div>
      </ScrollNav>

      <article className="fn-page">
        <div className="fn-cover fn-print">
          <i className="fn-tape fn-tape--l" aria-hidden="true" />
          <i className="fn-tape fn-tape--r" aria-hidden="true" />
          <Photo src={post.cover_image} eager />
        </div>

        {!post.published && admin && <div className="fn-draft">Draft, not published</div>}
        <h1>{post.title}</h1>
        {post.excerpt && <p className="fn-dek">{post.excerpt}</p>}
        {post.tags.length > 0 && (
          <div className="fn-tags">
            {post.tags.map(t => (
              <Link key={t} href={`/blog?tag=${encodeURIComponent(t)}`}>{t}</Link>
            ))}
          </div>
        )}
        <PostRail slug={post.slug} written={month} minutes={mins} />

        {fly && <FlythroughCard fly={fly} />}

        <div className="fn-body">
          <BlockRenderer blocks={post.content} />
        </div>

        {fly && <FlythroughCard fly={fly} compact />}

        <div className="fn-sign">
          <span>— Riaz</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/shop-logo.png" alt="" />
        </div>
      </article>

      <RelatedPosts posts={related} />
    </AccentScope>
  )
}
