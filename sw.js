const CACHE_NAME = "quiosque-pwa-supabase-v10";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./js/comanda.js",
  "./manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Não intercepta rotas de autenticação ou APIs dinâmicas
  if (url.pathname.includes("/auth/") || url.pathname.includes("/rest/")) return;

  const isCoreAsset = CORE_ASSETS.some((asset) =>
    url.pathname.endsWith(asset.replace("./", "")) || (asset === "./" && url.pathname.endsWith("/"))
  );

  if (!isCoreAsset) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone).catch(() => {}));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
