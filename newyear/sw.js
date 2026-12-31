// Offline support: keeps the whole New Year booth on the device so it runs without Wi-Fi.
// The page itself is loaded fresh whenever there's internet, so updates show up straight away.
const CACHE = 'nye-booth-c54bd9bb38';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'fonts/outfit-latin-500-normal.woff2', 'fonts/outfit-latin-800-normal.woff2', 'fonts/outfit-latin-900-normal.woff2', 'fonts/playfair-display-latin-700-italic.woff2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('nye-booth-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const timeout = ms => new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), ms));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    // Network first (gives up after 4 seconds on a weak signal), then the saved copy
    e.respondWith(Promise.race([fetch(req, { cache: 'no-store' }), timeout(4000)]).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('index.html', copy)); }
      return res;
    }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).catch(() => Response.error())));
});
