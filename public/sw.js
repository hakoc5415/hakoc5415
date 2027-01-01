// POLARA 2: after the first visit the whole game works without a net. Pages are asked for anew, everything else comes from the store first.
const CACHE = 'polara-2.0.1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return
  const keep = (r) => { if (r && r.ok && r.status === 200) { const c = r.clone(); caches.open(CACHE).then((s) => s.put(q, c)).catch(() => {}) } return r }
  e.respondWith(q.mode === 'navigate' ? fetch(q).then(keep).catch(() => caches.match(q)) : caches.match(q).then((hit) => hit || fetch(q).then(keep))) })
