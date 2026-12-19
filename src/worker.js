// The production build supplies files and revision. Never intercept other
// projects on the same GitHub Pages origin or touch the visitor's IndexedDB.
const base = self.registration.scope
const prefix = 'ulsan-bloom:' + base + ':'
const current = prefix + revision
const shell = new URL('index.html', base).href
const urls = new Set(files.map((file) => new URL(file, base).href))
// The optional flight is a full, hashed Vite asset. Only people who choose
// to watch it should pay for the download. The three stills stay in the shell.
const film = (url) => url.endsWith('.mp4')

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(current)
      .then((cache) =>
        cache.addAll(
          [...urls].filter((url) => !film(url)).map((url) => new Request(url, { cache: 'reload' })),
        ),
      ),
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

// Cache Storage rejects partial responses. Feed the initial stream to the
// player while we save a complete copy for later offline seeks.
async function playFilm(event) {
  const request = event.request
  const key = request.url
  const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get('range') || '')
  let response = await cached(key)
  if (!response) {
    // Leave Safari's two-byte probe and seeks during download to the server.
    // Servers without range support may still return the entire movie.
    const partial = range && (range[1] !== '0' || range[2] === '1')
    response = await fetch(partial ? request : key)
    if (response.status !== 200) return response
    const copy = response.clone()
    event.waitUntil(
      caches
        .open(current)
        .then((cache) => cache.put(key, copy))
        .catch(() => undefined), // Play online even when storage is full.
    )
  }
  if (!range || (!range[1] && !range[2])) return response
  const length = Number(response.headers.get('content-length'))
  if (
    range[1] === '0' &&
    !response.headers.has('content-encoding') &&
    length > 0 &&
    (!range[2] || Number(range[2]) >= length - 1)
  ) {
    return part(response.body, 0, length - 1, length)
  }
  const data = await response.blob()
  const size = data.size
  const first = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]))
  const last = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1
  if (first > last) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } })
  }
  return part(data.slice(first, last + 1), first, last, size)
}

function part(body, first, last, size) {
  return new Response(body, {
    status: 206,
    headers: {
      'Accept-Ranges': 'bytes',
      'Content-Type': 'video/mp4',
      'Content-Range': 'bytes ' + first + '-' + last + '/' + size,
      'Content-Length': String(last - first + 1),
    },
  })
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (request.mode === 'navigate') url.search = ''
  const key = url.href === base ? shell : url.href
  if (!urls.has(key)) return
  if (film(key)) return event.respondWith(playFilm(event))
  if (request.headers.has('range')) return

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
