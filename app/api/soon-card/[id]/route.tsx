import { ImageResponse } from 'next/og'
import { supabase } from '@/lib/supabase'
import { SoonCard, cinemaFonts } from '@/lib/cinema-card'
import { bigPoster } from '@/lib/share-card'
import { isAdmin } from '@/lib/admin-auth'

export const runtime = 'nodejs'

/** The "coming soon" picture for a Watch Later title. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return new Response('Unauthorized', { status: 401 })
  try {
    const { id } = await params
    const { data: item } = await supabase.from('watchlist').select('title,poster_url,tmdb_rating').eq('id', id).maybeSingle()
    if (!item) return new Response('Not found', { status: 404 })
    const image = <SoonCard title={String(item.title)} poster={bigPoster(item.poster_url)} rating={item.tmdb_rating ? Number(item.tmdb_rating) : null} />
    return new ImageResponse(image, { width: 1080, height: 1920, fonts: await cinemaFonts(), headers: { 'Cache-Control': 'private, no-store' } })
  } catch (err) {
    console.error('[soon-card]', err)
    return new Response('Failed to generate image', { status: 500 })
  }
}
