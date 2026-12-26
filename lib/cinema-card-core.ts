// The logic behind the cinema share pictures. Imports nothing, so it runs under node --test and in the browser.

/** The ticket stub's colours by where it was watched: the same ones the Watchlog tickets use (app/movies/cinema.css). */
const STUBS: Record<string, { bg: string; fg: string }> = {
  theatre: { bg: '#e9b44c', fg: '#241a12' },
  netflix: { bg: '#b20710', fg: '#ffffff' },
  prime:   { bg: '#0f6cb6', fg: '#ffffff' },
  apple:   { bg: '#0b0b0d', fg: '#f5f5f7' },
  hotstar: { bg: 'linear-gradient(150deg, #101f66, #5a2a9c)', fg: '#ffffff' },
  mubi:    { bg: '#0f5754', fg: '#ffffff' },
  youtube: { bg: '#ffffff', fg: '#a80014' },
}
export const stubFor = (platform: string | null | undefined) => STUBS[platform ?? ''] ?? { bg: '#f1e2bf', fg: '#241a12' }

const SERVICES: Record<string, string> = { netflix: 'Netflix', prime: 'Prime Video', apple: 'Apple TV+', hotstar: 'Hotstar', mubi: 'MUBI', youtube: 'YouTube' }

/** The theatre (with its screen format) or the streaming service. Unofficial sources are never shown. */
export function whereLine(platform: string | null | undefined, place: string | null | undefined, format: string | null | undefined): string | null {
  if (platform === 'theatre') return place ? [place, format].filter(Boolean).join(' · ') : 'At the movies'
  return SERVICES[platform ?? ''] ?? null
}

export const titleSize = (title: string) => (title.length > 34 ? 50 : title.length > 22 ? 60 : title.length > 14 ? 68 : 80)
