import type { MetadataRoute } from 'next'
import { SITE_NAME } from '@/lib/site'

/** The web app manifest: what the installed app is called, how it opens, and the long-press shortcuts. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: SITE_NAME,
    short_name: 'Riaz',
    description: 'Portfolio, shop, movies, blog, art and places by Riaz Ahmed.',
    lang: 'en',
    start_url: '/hub',            // the installed app opens on the hub, the launcher for every module
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#050505',
    theme_color: '#050505',
    categories: ['lifestyle', 'entertainment', 'productivity'],
    icons: [
      { src: '/icons/icon-192.png',          sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png',          sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Log a place',  short_name: 'Log a place', description: 'Add a visit to Been there', url: '/admin?tab=places', icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }] },
      { name: 'Been there',   short_name: 'Been there',  url: '/places', icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }] },
      { name: 'Watchlog',     short_name: 'Watchlog',    url: '/movies', icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }] },
    ],
  }
}
