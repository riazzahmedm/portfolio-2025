// The logic behind Wrapped. Imports nothing, so it runs under node --test.

/** Wrapped is about films: series and single episodes are left out. */
export const filmsOnly = <T extends { type: string }>(logs: T[]): T[] => logs.filter(l => l.type === 'movie')
