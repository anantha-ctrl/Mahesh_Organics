/* Mahesh Organics service worker — app-shell caching for installability + offline fallback. */
const CACHE = 'maheshorganics-v3';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/favicon.svg'];

// respondWith() must always get a real Response — never undefined.
const offline = () => new Response('', { status: 503, statusText: 'Offline' });

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  // Only handle our own GETs. API calls and other sites (Unsplash, Google…) go straight to the network.
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.includes('/backend/')) return;

  // Navigation requests: network-first, fall back to cached shell when offline.
  if (request.mode === 'navigate') {
    e.respondWith(
      fetch(request).catch(() =>
        caches.match('/index.html').then((res) => res || caches.match('/')).then((res) => res || offline())
      )
    );
    return;
  }

  // JS & CSS assets: network-first so new deployments update immediately.
  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(request).then((res) => res || offline()))
    );
    return;
  }

  // Other static files (images, fonts): cache-first; only successful responses are cached.
  e.respondWith(
    caches.match(request).then((cached) =>
      cached ||
      fetch(request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
        }
        return res;
      }).catch(() => offline())
    )
  );
});
