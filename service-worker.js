const CACHE_NAME = "kala-shop-v3";

const APP_FILES = [
  "/Kala-store/",
  "/Kala-store/index.html",
  "/Kala-store/manifest.json"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      cache.addAll(APP_FILES)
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
            key.startsWith("kala-shop-") &&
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

  // Admin و Manager لە Service Worker ـی Shop دەر دەکەین
  if (
    url.pathname.startsWith("/Kala-store/admin/") ||
    url.pathname.startsWith("/Kala-store/manager/")
  ) {
    return;
  }

  if (!url.pathname.startsWith("/Kala-store/")) return;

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
          const fallback = await cache.match("/Kala-store/index.html");
          if (fallback) return fallback;
        }

        return Response.error();
      }
    })()
  );
});
