const CACHE_PREFIX = "winter-journal-shell-";
const CACHE_NAME = CACHE_PREFIX + "v77";
const EXPLORE_PHOTO_PREFIX = new URL("./assets/explore-", self.location.href).pathname;
const COMPANIONS_API = new URL("./api/companions", self.location.href).pathname;
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css?v=77",
  "./app.js?v=71",
  "./companions.js?v=76",
  "./assets/leaflet-1.9.4.css",
  "./assets/leaflet-1.9.4.js",
  "./trip-data.js?v=69",
  "./manifest.webmanifest?v=76",
  "./assets/lucky-globe-180.png?v=76",
  "./assets/lucky-globe-192.png?v=76",
  "./assets/lucky-globe-512.png?v=76",
  "./assets/lucky-run.png?v=40",
  "./assets/lucky-map-blue.jpg",
  "./assets/lucky-map-peach.jpg",
  "./assets/lucky-map-mint.jpg",
  "./assets/snow-family.png?v=46",
  "./assets/japan-winter-home.jpg",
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
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname === COMPANIONS_API) return;

  if (request.destination === "image" && url.pathname.startsWith(EXPLORE_PHOTO_PREFIX)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const saved = await cache.match(request);
      if (saved) return saved;
      const response = await fetch(request);
      if (response.ok) {
        await cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })());
    return;
  }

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
