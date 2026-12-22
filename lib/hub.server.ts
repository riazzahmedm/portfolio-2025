import { supabase } from '@/lib/supabase'
import { normalizeHubData, withDeadline, type HubData } from '@/lib/hub-core'

const DEADLINE_MS = 5000   // per lookup; a production build gives a page 60 s in total

type Latest = { slug: string | null; title: string | null; cover_image: string | null } | null

// The last values that really came back. A brief database failure while the page revalidates then keeps showing them
// instead of replacing a good page with the fallback for the next hour. (Per server instance, so a cold start can still fall back.)
let lastFilms: number | null = null
let lastPost: Latest = null

/**
 * The two real values the hub shows: how many films are logged and the newest blog story.
 * The hub is the front door, so this never throws and never waits long: a failed lookup falls back to the last good value, then to null.
 */
export async function getHubData(): Promise<HubData> {
  const [films, post] = await Promise.all([
    // Same rule as the "Movies" tab: films only, and nothing still being watched
    withDeadline(
      Promise.resolve(supabase.from('logs').select('id', { count: 'exact', head: true }).eq('type', 'movie').or('status.is.null,status.neq.watching')),
      DEADLINE_MS,
    ),
    // Only the newest published story's title, link and cover (not every post's full text)
    withDeadline(
      Promise.resolve(supabase.from('blog_posts').select('slug, title, cover_image').eq('published', true).order('created_at', { ascending: false }).limit(1)),
      DEADLINE_MS,
    ),
  ])

  if (films && !films.error && films.count != null) lastFilms = films.count
  if (post && !post.error) lastPost = (post.data?.[0] as Latest | undefined) ?? null

  return normalizeHubData({ films: lastFilms, post: lastPost })
}
