/* Keeps the app itself and the last feed, so it opens with no internet. Videos and pictures from other sites need a connection. */
const APP = 'app-__VERSION__', FEED = 'feed', FILES = ['__FILES__'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(APP).then((c) => c.addAll(['./', ...FILES])).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => ![APP, FEED].includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
/** The newest feed, or the last saved one if the connection is down or takes over 5 seconds. A saved one is marked. */
async function newest(r) {
  const net = fetch(r).then((x) => { if (x.ok) { const y = x.clone(); caches.open(FEED).then((c) => c.put(r, y)); } return x; }), old = await caches.match(r);
  if (!old) return net.catch(() => Response.error());
  const kept = () => { const h = new Headers(old.headers); h.set('x-saved', '1'); h.delete('content-encoding'); return new Response(old.body, { headers: h }); };
  return Promise.race([net, new Promise((_, no) => setTimeout(no, 5000))]).catch(kept);
}
self.addEventListener('fetch', (e) => {
  const { request: r } = e, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.origin === location.origin && u.pathname.includes('/feed/')) return e.respondWith(newest(r));
  if (u.origin === location.origin) return e.respondWith(caches.match(r, { ignoreSearch: true }).then((x) => x ?? fetch(r).catch(() => (r.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
