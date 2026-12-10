// Streaminggott: Seiten immer frisch aus dem Netz; offline wird die letzte Fassung gezeigt.
// Daten-Anfragen (/api) und Bilder werden nicht zwischengespeichert.
const CACHE = 'streaminggott-app-v2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.mode !== 'navigate') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith('/entwurf')) return;
  e.respondWith(
    fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; })
      .catch(() => caches.match(req).then(r => r || new Response('<meta charset=utf-8><body style="background:#000;color:#fff;font:17px system-ui;padding:40px">Du bist offline. Streaminggott lädt, sobald du wieder Netz hast.</body>', { headers: { 'content-type': 'text/html; charset=utf-8' } })))
  );
});
