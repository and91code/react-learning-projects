const CACHE_NAME = 'treino-abc-pro-v3'
const APP_SHELL = [
  '/',
  '/manifest.webmanifest',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const response = await fetch('/')
    if (!response.ok) throw new Error('Unable to fetch the application shell.')
    const html = await response.text()
    const assetPaths = Array.from(
      html.matchAll(/(?:src|href)=["']([^"']+)["']/g),
      (match) => new URL(match[1], self.location.origin),
    )
      .filter((url) =>
        url.origin === self.location.origin
        && /^\/assets\/.+\.(?:css|js)$/.test(url.pathname),
      )
      .map((url) => url.pathname)
    const cache = await caches.open(CACHE_NAME)
    await cache.addAll([...new Set([...APP_SHELL, ...assetPaths])])
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key.startsWith('treino-abc-pro-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key)),
    )),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then((response) => {
      const copy = response.clone()
      void caches.open(CACHE_NAME).then((cache) => cache.put('/', copy))
      return response
    }).catch(async () => (await caches.match(request)) || (await caches.match('/'))))
    return
  }

  event.respondWith(caches.match(request).then(async (cached) => {
    if (cached) return cached
    const response = await fetch(request)
    if (response.ok) {
      const copy = response.clone()
      void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
    }
    return response
  }))
})
