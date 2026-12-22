// Pure logic for the hub (/hub). Imports nothing, so it runs under `node --test` without the framework or the `@/` alias.

export type HubPost = { slug: string; title: string; cover: string | null }
export type HubData = { films: number | null; post: HubPost | null }

type RawPost = { slug?: string | null; title?: string | null; cover_image?: string | null }

/**
 * Turns whatever the database returned into what the hub can safely draw. Anything missing or odd becomes null, so the hub
 * shows a fallback instead of a wrong number, an empty caption or a broken image.
 */
export function normalizeHubData(raw: { films?: number | null; post?: RawPost | null }): HubData {
  const films = Number.isInteger(raw.films) && (raw.films as number) > 0 ? (raw.films as number) : null

  const slug = raw.post?.slug?.trim()
  const title = raw.post?.title?.trim()
  const cover = raw.post?.cover_image?.trim() || null
  const post = slug && title ? { slug, title, cover } : null

  return { films, post }
}

/** The film count shown while it rolls up: ease-out cubic from 0 to exactly `to`, clamped for progress outside 0..1. */
export function countAt(to: number, progress: number): number {
  const k = Math.min(1, Math.max(0, progress))
  return Math.round(to * (1 - Math.pow(1 - k, 3)))
}

/**
 * Waits for `promise` at most `ms` milliseconds. A slow or failed lookup becomes null, so a stalled database can never hold
 * the hub (or a production build, which gives a page 60 seconds) hostage.
 */
export function withDeadline<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve(null), ms)
    promise.then(
      value => { clearTimeout(timer); resolve(value) },
      () => { clearTimeout(timer); resolve(null) },
    )
  })
}
