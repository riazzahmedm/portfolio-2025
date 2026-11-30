// A deliberately tiny service worker: it makes the site installable and shows a friendly page when you are offline.
// It caches NOTHING else. API responses, admin pages and the shop are never stored, so nothing private or stale can be served.
// Bump VERSION to replace the cached offline page.
const VERSION = 'v1'
const CACHE = `riazz-${VERSION}`
const OFFLINE_URL = '/offline.html'

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([OFFLINE_URL, '/icons/icon-192.png'])).then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('riazz-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

// Page loads go to the network as usual; only if that fails (offline) does the offline page appear.
self.addEventListener('fetch', event => {
  const req = event.request
  if (req.mode !== 'navigate') return
  event.respondWith(fetch(req).catch(() => caches.match(OFFLINE_URL)))
})
