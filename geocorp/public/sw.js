/**
 * Offline shell for the web (PWA) build (`npm run build` + `npm run preview`).
 *
 * NETWORK FIRST: whenever the GeoCorp server answers, the page and its files
 * come from the server, so a new build (after `git pull` + `npm run build`)
 * shows up on the next reload. The cache is only a fallback that makes the
 * app open with no connection.
 *
 * The previous version served everything cache-first, which kept showing an
 * old build forever on a machine that had opened the app once — this version
 * also deletes those old caches when it activates.
 *
 * Hashed build files (/assets/name-HASH.js) never change, so they may be
 * answered from the cache directly.
 */
const CACHE = 'geocorp-shell-v4'
/* Photos and documents from the server file store: content-addressed, so a
   cached copy is always correct — kept across app updates for offline use. */
const FILES = 'geocorp-files-v1'
const SHELL = ['/', '/index.html', '/icon.svg', '/manifest.webmanifest']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
      .catch(() => { /* offline install — the shell fills on first use */ })
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== FILES).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

const put = (request, res) => {
  if (!res || !res.ok || res.type === 'opaque') return
  const copy = res.clone()
  caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {})
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  /* Server files never change behind their URL: cache first, then network. */
  if (/^\/api\/files\/[a-f0-9]{64}$/.test(url.pathname)) {
    event.respondWith(
      caches.open(FILES).then((cache) => cache.match(request).then((hit) => hit || fetch(request).then((res) => {
        if (res && res.ok) cache.put(request, res.clone()).catch(() => {})
        return res
      }))),
    )
    return
  }
  /* Data APIs and live events: always straight to the server. */
  if (url.pathname.startsWith('/api/')) return

  /* Immutable hashed build files: cache first. */
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((hit) => hit || fetch(request).then((res) => { put(request, res); return res })),
    )
    return
  }

  /* Pages and everything else: network first, cache as offline fallback. */
  event.respondWith(
    fetch(request, { cache: 'no-store' })
      .then((res) => { put(request, res); return res })
      .catch(() =>
        caches.match(request).then((hit) => {
          if (hit) return hit
          if (request.mode === 'navigate') return caches.match('/index.html').then((r) => r || Response.error())
          return Response.error()
        }),
      ),
  )
})
