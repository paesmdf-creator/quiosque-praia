const CACHE_NAME = "quiosque-pwa-supabase-v11";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const asset of CORE_ASSETS) {
        try {
          await cache.add(asset);
        } catch {
          // Ignora apenas assets opcionais ausentes sem abortar a instalação do SW
        }
      }
    })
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

function ehAssetBase(pathname) {
  if (pathname.endsWith("/")) return true;
  return CORE_ASSETS.some((asset) => {
    if (asset === "./") return false;
    const limpo = asset.replace(/^\.\//, "");
    return pathname === `/${limpo}` || pathname.endsWith(`/${limpo}`);
  });
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Não intercepta rotas de autenticação ou APIs dinâmicas
  if (url.pathname.includes("/auth/") || url.pathname.includes("/rest/")) return;

  if (!ehAssetBase(url.pathname)) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone).catch(() => {}));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(event.request, { ignoreSearch: true });
        if (cached) return cached;
        if (event.request.mode === "navigate") {
          return caches.match("./index.html", { ignoreSearch: true });
        }
        return Response.error();
      })
  );
});
