// Minimal service worker: an offline fallback page and nothing else.
//
// Security rule: financial data must never persist on the device. The only
// things ever written to Cache Storage are the static /offline page and the
// build assets it references (/_next/static/*). HTML of any other route, RSC
// payloads, Server Action responses and /api are never cached: they always go
// to the network, and a failed page navigation is answered with /offline.

const CACHE_NAME = "wingman-offline-v1";
const OFFLINE_URL = "/offline";
const STATIC_PREFIX = "/_next/static/";

// Static assets referenced by the offline page's HTML (scripts, styles, fonts).
function staticAssets(html) {
  const found = html.match(/\/_next\/static\/[^"'\s\\)<>]+/g) ?? [];
  return [...new Set(found)];
}

// Stores /offline and its assets, then drops every other entry, so the cache
// always holds one consistent set of files. Throws when any fetch fails and
// leaves the previous set untouched.
async function precacheOfflinePage() {
  const page = await fetch(OFFLINE_URL, { cache: "reload" });
  if (!page.ok) throw new Error(`offline page responded ${page.status}`);
  const assets = staticAssets(await page.clone().text());
  const responses = await Promise.all(
    assets.map(async (url) => {
      const response = await fetch(url, { cache: "reload" });
      if (!response.ok) throw new Error(`${url} responded ${response.status}`);
      return [url, response];
    }),
  );

  const cache = await caches.open(CACHE_NAME);
  await cache.put(OFFLINE_URL, page);
  for (const [url, response] of responses) await cache.put(url, response);
  const keep = new Set([OFFLINE_URL, ...assets]);
  for (const request of await cache.keys()) {
    const { pathname } = new URL(request.url);
    if (!keep.has(pathname)) await cache.delete(request);
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheOfflinePage().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name !== CACHE_NAME) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

// The first successful navigation of each worker run refreshes the offline
// page, so a deploy's new assets replace the old ones.
let refreshed = false;

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(
        (response) => {
          if (!refreshed) {
            refreshed = true;
            event.waitUntil(precacheOfflinePage().catch(() => {}));
          }
          return response;
        },
        async () => (await caches.match(OFFLINE_URL)) ?? Response.error(),
      ),
    );
    return;
  }

  // Serve already-precached build assets (the offline page's own scripts and
  // styles); anything else is left to the browser.
  if (url.pathname.startsWith(STATIC_PREFIX)) {
    event.respondWith(
      caches.match(request).then((hit) => hit ?? fetch(request)),
    );
  }
});
