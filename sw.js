const CACHE_PREFIX = "winter-journal-shell-";
const CACHE_NAME = CACHE_PREFIX + "v100";
const ASSET_CACHE = "winter-journal-assets-v1";
const ASSET_PREFIX = new URL("./assets/", self.location.href).pathname;
const API_PREFIX = new URL("./api/", self.location.href).pathname;
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css?v=99",
  "./app.js?v=100",
  "./companions.js?v=76",
  "./trip-data.js?v=99",
  "./manifest.webmanifest?v=76"
];
const SHELL_URLS = new Set(APP_SHELL.map((path) => new URL(path, self.location.href).href));
const CORE_ASSETS = [
  "./assets/leaflet-1.9.4.css",
  "./assets/leaflet-1.9.4.js",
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

async function reuseLegacyAssets(assetCache) {
  const keys = await caches.keys();
  const oldShells = keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).reverse();
  for (const key of oldShells) {
    const oldShell = await caches.open(key);
    try {
      for (const request of await oldShell.keys()) {
        if (!new URL(request.url).pathname.startsWith(ASSET_PREFIX)) continue;
        if (await assetCache.match(request)) continue;
        const response = await oldShell.match(request);
        if (response) await assetCache.put(request, response);
      }
      await caches.delete(key);
    } catch {
      // Keep the old copy accessible if storage runs out during migration.
    }
  }
}

async function loadAsset(request, cache) {
  const saved = (await cache.match(request)) ?? (await caches.match(request));
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok && response.status !== 206 && !response.redirected) {
    await cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

async function loadPage(request) {
  const saved = await caches.match("./index.html", { cacheName: CACHE_NAME });
  try {
    const response = await fetch(request, { signal: AbortSignal.timeout(3_000) });
    return response.status >= 500 && saved ? saved : response;
  } catch {
    return saved ?? Response.error();
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL.map((path) => new Request(new URL(path, self.location.href), { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const assets = await caches.open(ASSET_CACHE);
    await reuseLegacyAssets(assets);
    await Promise.allSettled(CORE_ASSETS.map((path) => loadAsset(new URL(path, self.location.href), assets)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith(API_PREFIX)) return;

  if (request.mode === "navigate") {
    event.respondWith(loadPage(request));
  } else if (url.pathname.startsWith(ASSET_PREFIX)) {
    event.respondWith(caches.open(ASSET_CACHE).then((cache) => loadAsset(request, cache), () => fetch(request)));
  } else if (SHELL_URLS.has(url.href)) {
    event.respondWith(caches.match(request, { cacheName: CACHE_NAME }).then((saved) => saved ?? fetch(request)));
  }
});
