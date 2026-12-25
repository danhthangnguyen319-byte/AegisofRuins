const CACHE_NAME = 'aor-pwa-v10';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        cache.addAll([
          './',
          './index.html',
          './manifest.json',
          './manifest.webmanifest',
          './assets/icon-180.png',
          './assets/icon-192.png',
          './assets/icon-512.png',
          './assets/demon-moon.webp',
          './assets/skin-luffy.webp',
          './assets/skin-moon.webp',
        ])
      )
      .catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (req.headers && req.headers.has('range')) return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first cho mọi HTML/CSS/JS/manifest và tài nguyên cùng origin; mất mạng mới lùi về cache
  // Không lưu final-battle.mp3 (~8.5 MB) vào Cache Storage để mở nhanh trên 4G/APK
  const skipRuntimeCache = url.pathname.endsWith('/final-battle.mp3');
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (!skipRuntimeCache && res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: false }).then((cached) => {
          if (cached) return cached;
          if (req.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return caches.match(req, { ignoreSearch: true });
        })
      )
  );
});
