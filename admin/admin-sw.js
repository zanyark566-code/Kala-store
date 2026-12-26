
const CACHE_NAME = "kala-admin-v4";

const ADMIN_PATH = "/Kala-store/admin/";

const FILES = [
  "/Kala-store/admin/",
  "/Kala-store/admin/index.html",
  "/Kala-store/admin/admin-manifest.json",
  "/Kala-store/admin/admin-icon-192.png",
  "/Kala-store/admin/admin-icon-512.png"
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
            key.startsWith("kala-admin-") &&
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

  // تەنها ناو فۆڵدەری Admin
  if (!url.pathname.startsWith(ADMIN_PATH)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(request);

        // تەنها وەڵامی دروست و ناو فۆڵدەری Admin کەش بکە
        if (
          response.ok &&
          response.type === "basic" &&
          (!response.url ||
            new URL(response.url).pathname.startsWith(ADMIN_PATH))
        ) {
          await cache.put(request, response.clone());
        }

        return response;

      } catch (error) {
        const cached = await cache.match(request);

        if (cached) return cached;

        // تەنها پەڕەی Admin وەک fallback
        if (request.mode === "navigate") {
          const adminPage = await cache.match(
            "/Kala-store/admin/index.html"
          );

          if (adminPage) return adminPage;
        }

        return new Response("Admin is offline", {
          status: 503,
          headers: {
            "Content-Type": "text/plain; charset=utf-8"
          }
        });
      }
    })()
  );
});
