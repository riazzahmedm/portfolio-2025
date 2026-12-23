// What a movie's ticket stub says (/movies). Imports nothing, so it runs under node --test.

const COLOURED = ['theatre', 'netflix', 'prime', 'apple', 'hotstar', 'mubi', 'youtube']

/** Which colour the stub is printed on: the service's own, or 'plain' cream (also for unofficial copies, on purpose). */
export const stubKind = (platform: string | null): string => (platform && COLOURED.includes(platform) ? platform : 'plain')

/** The one or two lines under the title. An unknown or missing platform says nothing rather than guess. */
export function stubWhere({ platform, platformLabel, placeName, formatLabel, timingLabel }: {
  platform:      string | null
  platformLabel: string | null
  placeName:     string | null
  formatLabel:   string | null
  timingLabel:   string | null
}): string[] {
  if (platform === 'theatre') {
    const show = [formatLabel, timingLabel && `${timingLabel.toLowerCase()} show`].filter(Boolean).join(', ')
    return [placeName ?? 'Theatre', show].filter(Boolean)
  }
  // how an unofficial copy was got is never shown
  if (platform === 'unofficial') return []
  return platform && platformLabel ? [platformLabel] : []
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "20 Dec", with the year only when it isn't this year, so it never wraps on a narrow ticket. */
export function stubDate(iso: string, thisYear: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  if (!m) return ''
  const base = `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]}`
  return Number(m[1]) === thisYear ? base : `${base} ’${m[1].slice(2)}`
}

// The vibe colours in lib/movies.types.ts are made for black; these are the same moods, inked for cream paper.
const INK: Record<string, string> = {
  masterpiece: '#8a5a00',
  loved:       '#5b3fae',
  solid:       '#3d6b10',
  fine:        '#4d5470',
  painful:     '#a01414',
}

export const vibeInk = (vibe: string): string | null => (Object.hasOwn(INK, vibe) ? INK[vibe] : null)
