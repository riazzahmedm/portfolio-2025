import { ImageResponse } from 'next/og'
import { supabase } from '@/lib/supabase'
import { TicketCard, cinemaFonts } from '@/lib/cinema-card'
import { whereLine } from '@/lib/cinema-card-core'
import { bigPoster } from '@/lib/share-card'
import { VIBES } from '@/lib/movies.types'
import { LOGS_WITH_PLACE, placesNotReady } from '@/lib/movies-select'
import { screenFormatLabel } from '@/lib/places'
import { isAdmin } from '@/lib/admin-auth'

export const runtime = 'nodejs'

/** The film ticket picture for a logged title. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  // The film pictures are the owner's tool, like the other share cards
  if (!(await isAdmin())) return new Response('Unauthorized', { status: 401 })
  try {
    const { id } = await params
    // The theatre comes from the places join; until that table exists, fall back to the plain row
    const first = await supabase.from('logs').select(LOGS_WITH_PLACE).eq('id', id).maybeSingle()
    const log = first.error && placesNotReady(first.error) ? (await supabase.from('logs').select('*').eq('id', id).maybeSingle()).data : first.data
    if (!log) return new Response('Not found', { status: 404 })

    const vibe  = VIBES.find(v => v.key === log.vibe)
    const title = log.type === 'episode' ? `${log.title}  S${String(log.season ?? '').padStart(2, '0')}E${String(log.episode ?? '').padStart(2, '0')}` : String(log.title)
    const image = (
      <TicketCard
        title={title}
        poster={bigPoster(log.poster_url)}
        platform={log.platform}
        where={whereLine(log.platform, log.place?.name, screenFormatLabel(log.screen_format))}
        date={new Date(log.watched_on).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}
        vibe={vibe ? { emoji: vibe.emoji, label: vibe.label } : null}
      />
    )
    return new ImageResponse(image, { width: 1080, height: 1920, fonts: await cinemaFonts(), headers: { 'Cache-Control': 'private, no-store' } })
  } catch (err) {
    console.error('[ticket-card]', err)
    return new Response('Failed to generate image', { status: 500 })
  }
}
