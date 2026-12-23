/** Extra pieces some stories carry beyond their text, keyed by the post's slug. */
export interface Flythrough {
  href:  string   // the full-screen page
  title: string
  blurb: string
  cta:   string
}

export const FLYTHROUGHS: Record<string, Flythrough> = {
  'everest-base-camp-2026': {
    href:  '/flythrough/ebc',
    title: 'Walk the trail',
    blurb: 'A hand-drawn map that fills in as you scroll: nine days on foot, from Lukla to the painted rock at Base Camp.',
    cta:   'Open the map',
  },
}
