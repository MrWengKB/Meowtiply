/* Meowtiply service worker — offline-first app shell */
const VERSION = 'meowtiply-v1.2.0';
const CORE = [
    './',
    'index.html',
    'style.css',
    'favicon.svg',
    'manifest.json',
    'js/data.js',
    'js/audio.js',
    'js/ui.js',
    'js/learn.js',
    'js/quiz.js',
    'js/app.js',
    'js/pet-data.js',
    'js/pet-art.js',
    'js/pet.js',
    'assets/icon-kitten.svg',
    'assets/pet-brush.svg',
    'assets/pet-cat-tree.svg',
    'assets/pet-medicine.svg',
    'assets/pet-rug.svg',
    'assets/pet-scratch-post.svg',
    'assets/pet-vitamins.svg',
    'assets/pet-window.svg',
    'assets/icon-learn.svg',
    'assets/icon-practice.svg',
    'assets/icon-settings.svg',
    'assets/icon-star.svg',
    'assets/icon-test.svg',
    'assets/item-1-dried-fish.svg',
    'assets/item-10-milk-carton.svg',
    'assets/item-2-biscuit.svg',
    'assets/item-3-cat-can.svg',
    'assets/item-4-fresh-fish.svg',
    'assets/item-5-yarn-ball.svg',
    'assets/item-6-cat-bed.svg',
    'assets/item-7-feather-wand.svg',
    'assets/item-8-paw-print.svg',
    'assets/item-9-catnip-mouse.svg',
    'assets/mascot-celebrate.svg',
    'assets/mascot-encourage.svg',
    'assets/mascot-purr.svg',
    'assets/mascot-tip.svg',
    'assets/mascot-wave.svg',
    'assets/og-image.svg',
    'icons/apple-touch-icon.png',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable-192.png',
    'icons/icon-maskable-512.png',
];
const FONT_CACHE = 'meowtiply-fonts';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== FONT_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Google Fonts: stale-while-revalidate so the fonts work offline after the first visit
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(caches.open(FONT_CACHE).then(async (cache) => {
      const cached = await cache.match(req);
      const fresh = fetch(req).then((res) => { if (res.ok || res.type === 'opaque') cache.put(req, res.clone()); return res; }).catch(() => cached);
      return cached || fresh;
    }));
    return;
  }

  if (url.origin !== self.location.origin) return; // analytics etc. go straight to the network

  // Pages: network first, fall back to the cached shell when offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put('index.html', copy));
        return res;
      }).catch(() => caches.match('index.html'))
    );
    return;
  }

  // Static files: serve from cache straight away, refresh the cache in the background
  event.respondWith(caches.open(VERSION).then(async (cache) => {
    const cached = await cache.match(req, { ignoreSearch: true });
    const fresh = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => cached);
    return cached || fresh;
  }));
});
