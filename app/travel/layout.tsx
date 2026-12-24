import type { Metadata } from 'next'
import { IM_Fell_English, IM_Fell_English_SC } from 'next/font/google'
import 'maplibre-gl/dist/maplibre-gl.css'
import './travel.css'

// Old atlas lettering, loaded only here
const fell = IM_Fell_English({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--ff-atlas', display: 'swap' })
const fellCaps = IM_Fell_English_SC({ subsets: ['latin'], weight: '400', variable: '--ff-atlas-sc', display: 'swap' })

export const metadata: Metadata = {
  title: 'Destinations — Riaz Ahmed',
  description: 'Places I have been and places I am dreaming of, on a hand-inked globe.',
  alternates: { canonical: '/travel' },
}

export default function TravelLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${fell.variable} ${fellCaps.variable}`}>{children}</div>
}
