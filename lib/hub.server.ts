import { supabase } from '@/lib/supabase'
import { getPublishedPostList } from '@/lib/blog.server'
import { normalizeHubData, type HubData } from '@/lib/hub-core'

/**
 * The two real values the hub shows: how many films are logged and the newest blog story.
 * The hub is the front door, so this never throws: a slow or failed lookup becomes null and the page draws a fallback.
 */
export async function getHubData(): Promise<HubData> {
  const [films, posts] = await Promise.allSettled([
    // Same rule as the "Movies" tab: films only, and nothing still being watched
    supabase.from('logs').select('id', { count: 'exact', head: true }).eq('type', 'movie').or('status.is.null,status.neq.watching'),
    getPublishedPostList(),
  ])

  const count = films.status === 'fulfilled' && !films.value.error ? films.value.count : null
  const latest = posts.status === 'fulfilled' ? posts.value[0] ?? null : null

  return normalizeHubData({ films: count, post: latest })
}
