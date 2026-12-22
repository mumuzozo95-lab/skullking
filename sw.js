const CACHE_NAME = 'skull-king-v4';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/bg/table_bg.jpg',
  './assets/bg/lobby_bg.jpg',
  './assets/bg/skull_crest.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // درخواست‌های بیرونی مثل Firebase را اصلاً کش نکن
  if (url.origin !== self.location.origin) return;

  // برای صفحه HTML: اول اینترنت تا آپدیت‌ها فوری اعمال شوند
  if (req.mode === 'navigate' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // برای تصاویر کارت‌ها و آواتارها: اول کش، در نبودش اینترنت و ذخیره در کش
  event.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
