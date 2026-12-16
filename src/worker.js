// The production build supplies files and revision. Never intercept other
// projects on the same GitHub Pages origin or touch the visitor's IndexedDB.
const base = self.registration.scope
const prefix = 'ulsan-bloom:' + base + ':'
const current = prefix + revision
const shell = new URL('index.html', base).href
const urls = new Set(files.map((file) => new URL(file, base).href))

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(current)
      .then((cache) => cache.addAll(Array.from(urls, (url) => new Request(url, { cache: 'reload' })))),
  )
})

// Let existing tabs finish using their own revision before retiring its chunks.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== current) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

async function cached(key) {
  try {
    return await caches.match(key, { cacheName: current })
  } catch {
    // A permission change or storage eviction must not block the network.
    return undefined
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || request.headers.has('range')) return
  const url = new URL(request.url)
  if (request.mode === 'navigate') url.search = ''
  const key = url.href === base ? shell : url.href
  if (!urls.has(key)) return

  // Prefer the latest HTML and public files online. An offline start uses the
  // complete snapshot instead of mixing a new index with old, hashed chunks.
  event.respondWith(
    (async () => {
      if (key.startsWith(base + 'assets/')) {
        const immutable = await cached(key)
        if (immutable) return immutable
      }
      try {
        const response = await fetch(request, { cache: 'no-cache' })
        if (response.status < 500) return response
        return (await cached(key)) ?? response
      } catch {
        return (await cached(key)) ?? Response.error()
      }
    })(),
  )
})
