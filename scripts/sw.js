// Vite injects the hashed asset paths for this build.
const assets = new Set(
  ASSET_PATHS.map((path) => new URL(path, self.location).href),
);
const cacheName = "listok-assets-v1";

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      const old = (await cache.keys()).filter((key) => !assets.has(key.url));
      await Promise.all(old.map((key) => cache.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !assets.has(request.url)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName).catch(() => null);
      const hit = await cache?.match(request).catch(() => null);
      if (hit) return hit;
      const response = await fetch(request);
      if (cache && response.status === 200 && !response.redirected) {
        await cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })(),
  );
});
