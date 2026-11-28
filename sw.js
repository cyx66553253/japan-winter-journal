const CACHE_PREFIX = "winter-journal-shell-";
const CACHE_NAME = CACHE_PREFIX + "v56";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css?v=54",
  "./app.js?v=55",
  "./trip-data.js?v=56",
  "./manifest.webmanifest?v=56",
  "./assets/lucky-globe-180.png?v=56",
  "./assets/lucky-globe-192.png?v=56",
  "./assets/lucky-globe-512.png?v=56",
  "./assets/lucky-run.png?v=40",
  "./assets/snow-family.png?v=46",
  "./assets/google-maps-pin.png",
  "./assets/rounded-sc-400.woff2",
  "./assets/rounded-sc-500.woff2",
  "./assets/rounded-ja-400.woff2",
  "./assets/rounded-ja-500.woff2",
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
