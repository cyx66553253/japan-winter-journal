const CACHE_PREFIX = "winter-journal-shell-";
const CACHE_NAME = CACHE_PREFIX + "v42";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css?v=42",
  "./app.js?v=42",
  "./trip-data.js?v=41",
  "./manifest.webmanifest",
  "./assets/lucky-travel-180.png",
  "./assets/lucky-travel-192.png",
  "./assets/lucky-travel-512.png",
  "./assets/lucky-run.png?v=40",
  "./assets/google-maps-pin.png",
  "./assets/tokyo-station.jpg",
  "./assets/hakone-ashi.jpg",
  "./assets/atami-coast.jpg",
  "./assets/ginza-clock.jpg",
  "./assets/tokyo-tower.jpg",
  "./assets/tokyo-dome-yoasobi.jpg",
  "./assets/tokyo-departure.jpg",
  "./assets/singapore-clock.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const oldCaches = keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME);
    await Promise.all(oldCaches.map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    try {
      return await fetch(request);
    } catch {
      const cache = await caches.open(CACHE_NAME);
      const fallback = request.mode === "navigate" ? "./index.html" : request;
      return (await cache.match(fallback)) || Response.error();
    }
  })());
});
