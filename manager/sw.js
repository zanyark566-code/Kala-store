
const CACHE_NAME = "kala-manager-v3";
const MANAGER_PATH = "/Kala-store/manager/";

const FILES = [
  "/Kala-store/manager/",
  "/Kala-store/manager/index.html",
  "/Kala-store/manager/manifest.json",
  "/Kala-store/manager/manager-icon-192.png",
  "/Kala-store/manager/manager-icon-512.png"
];

// INSTALL
self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      await cache.addAll(FILES);

      await self.skipWaiting();
    })()
  );
});

// ACTIVATE
self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key =>
            key.startsWith("kala-manager-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

// FETCH
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET") return;

  if (url.origin !== self.location.origin) return;

  if (!url.pathname.startsWith(MANAGER_PATH)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(request);

        if (
          response.ok &&
          response.type === "basic" &&
          new URL(response.url).pathname.startsWith(MANAGER_PATH)
        ) {
          await cache.put(request, response.clone());
        }

        return response;

      } catch (error) {
        const cached = await cache.match(request);

        if (cached) return cached;

        if (request.mode === "navigate") {
          const page = await cache.match(
            "/Kala-store/manager/index.html"
          );

          if (page) return page;
        }

        return new Response("Manager is offline", {
          status: 503,
          headers: {
            "Content-Type": "text/plain; charset=utf-8"
          }
        });
      }
    })()
  );
});
