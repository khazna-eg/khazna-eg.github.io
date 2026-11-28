const CACHE = 'khazna-v130-preview';
const SHELL = [
  './',
  './index.html',
  './css/style.css', './css/layout.css', './css/chat-telegram.css',
  './js/config.js',
  './js/i18n.js',
  './js/driver.js',
  './js/engines.js',
  './js/groq.js',
  './js/stickers.js',
  './js/tones.js',
  './js/docgen.js',
  './js/assistant.js',
  './js/upload.js',
  './js/etax.js', './js/txcheck.js', './js/views.js',
  './js/app.js',
  './manifest.json',
  './assets/logo.svg',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Never cache API or storage traffic.
  if (url.hostname.includes('supabase')) return;
  if (e.request.method !== 'GET') return;
  if (url.origin === location.origin) {
    // Page navigations and the HTML shell: network-first so a new deploy shows up immediately.
    const isNav = e.request.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname === '/' || url.pathname === '/preview/' || url.pathname.endsWith('/preview/index.html');
    if (isNav) {
      e.respondWith(
        fetch(e.request).then((res) => {
          if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
          return res;
        }).catch(() => caches.match(e.request))
      );
      return;
    }
    // Versioned app files (?v=N) are immutable per deploy: cache-first for instant repeat loads.
    if (url.search.includes('v=')) {
      e.respondWith(
        caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
          if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
          return res;
        }))
      );
      return;
    }
    // Unversioned same-origin (manifest, icons, posters, videos): network-first with cache fallback.
    e.respondWith(
      fetch(e.request).then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
        return res;
      }).catch(() => caches.match(e.request))
    );
    return;
  }
  // CDN assets: cache-first.
  const cacheable = (url.hostname.includes('gstatic') || url.hostname.includes('googleapis') || url.hostname.includes('jsdelivr'));
  e.respondWith(
    caches.match(e.request).then((hit) => {
      const fresh = fetch(e.request).then((res) => {
        if (res && res.ok && cacheable) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
        return res;
      }).catch(() => hit);
      return hit || fresh;
    })
  );
});
