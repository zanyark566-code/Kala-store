
const CACHE_NAME = "kala-admin-v3";

const FILES = [
  "/Kala-store/admin/",
  "/Kala-store/admin/index.html",
  "/Kala-store/admin/admin-manifest.json",
  "/Kala-store/admin/admin-icon-192.png",
  "/Kala-store/admin/admin-icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      cache.addAll(FILES)
    )
  );

  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key =>
            key.startsWith("kala-admin-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET") return;
  if (url.origin !== self.location.origin) return;

  // تەنها فۆڵدەری Admin
  if (!url.pathname.startsWith("/Kala-store/admin/")) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(request);

        if (response.ok && response.type === "basic") {
          await cache.put(request, response.clone());
        }

        return response;
      } catch (error) {
        const cached = await cache.match(request);

        if (cached) return cached;

        if (request.mode === "navigate") {
          return await cache.match(
            "/Kala-store/admin/index.html"
          );
        }

        throw error;
      }
    })()
  );
});
