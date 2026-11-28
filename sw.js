const CACHE_NAME = 'quiosque-praia-cache-v3';
const CORE_ASSETS = [
  '/quiosque-praia/',
  '/quiosque-praia/index.html',
  '/quiosque-praia/manifest.json',
  '/quiosque-praia/css/estilo.css',
  '/quiosque-praia/js/comanda.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(CORE_ASSETS);
      for (const asset of [
        '/quiosque-praia/icon-192.png',
        '/quiosque-praia/icon-512.png'
      ]) {
        try {
          const resp = await fetch(asset, { cache: 'no-store' });
          if (resp.ok) {
            await cache.put(asset, resp);
          }
        } catch (_) {}
      }
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
