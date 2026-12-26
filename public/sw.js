/* Keeps the app itself, the last feed and recent pictures, so it opens with no internet. Videos always need a connection. */
const APP = 'app-__VERSION__', FEED = 'feed', PICS = 'pics', FILES = ['__FILES__'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(APP).then((c) => c.addAll(['./', ...FILES])).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => ![APP, FEED, PICS].includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
const trim = async (c, n) => { const k = await c.keys(); if (k.length > n) await Promise.all(k.slice(0, k.length - n).map((x) => c.delete(x))); };
self.addEventListener('fetch', (e) => {
  const { request: r } = e, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.origin === location.origin && u.pathname.includes('/feed/')) return e.respondWith(fetch(r).then((x) => { if (x.ok) { const y = x.clone(); caches.open(FEED).then((c) => c.put(r, y)); } return x; }).catch(() => caches.match(r).then((x) => x ?? Response.error())));
  if (u.origin === location.origin) return e.respondWith(caches.match(r, { ignoreSearch: true }).then((x) => x ?? fetch(r).catch(() => (r.mode === 'navigate' ? caches.match('./') : Response.error()))));
  if (r.destination === 'image') e.respondWith(caches.open(PICS).then(async (c) => { const hit = await c.match(r); if (hit) return hit; const x = await fetch(r); if (x.ok || x.type === 'opaque') c.put(r, x.clone()).then(() => trim(c, 160)).catch(() => {}); return x; }).catch(() => Response.error()));
});
