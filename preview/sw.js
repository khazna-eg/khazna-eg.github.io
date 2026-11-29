const CACHE = 'khazna-v214-preview';
self.addEventListener('install', (e) => {
  // no precache: first visit downloads each file once; the cache-first fetch handler fills the cache as files are used
  e.waitUntil(self.skipWaiting());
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
  // Never intercept version-check pings (?check=): they must always hit the network.
  if (url.search.includes('check=')) return;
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
