/* MessMate service worker — fast repeat loads (stale-while-revalidate) */
const CACHE = 'messmate-v10';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/styles.css',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/js/core.js',
  './assets/js/views.js',
  './assets/js/sheets.js',
  './assets/js/sync.js',
  './assets/js/main.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // fonts & sync go straight to the network

  // পেজ নেভিগেশন: নেটওয়ার্ক আগে, না পেলে ক্যাশে
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // স্ট্যাটিক ফাইল: ক্যাশে থাকলে সঙ্গে সঙ্গে দাও, ব্যাকগ্রাউন্ডে আপডেট
  event.respondWith((async () => {
    const cached = await caches.match(req);
    const network = fetch(req).then(res => {
      if (res && res.status === 200) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    });

    if (cached) {
      network.catch(() => {});
      return cached;
    }
    try {
      return await network;
    } catch (e) {
      const fallback = await caches.match(req, { ignoreSearch: true });
      return fallback || Response.error();
    }
  })());
});
