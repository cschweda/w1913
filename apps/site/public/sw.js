// W1913's service worker: only for visitors who chose "Keep W1913 on this
// device" on the About page (app/composables/useOffline.ts registers it; a
// visitor who never asks never has one). It does three small things, for GET
// requests to this site only:
//   1. Dictionary data (/data/..., the period check's word lists): from the
//      copy saved on the device, else the network.
//   2. The site's own files (/_nuxt/, fonts, icons): the same. Their names
//      carry a hash or a version, so a saved copy is never stale.
//   3. A page: always from the network when there is one. Only when the
//      network fails does it answer with the saved application shell, which
//      then shows the word from the saved dictionary data.
// Everything else (lookups, search, health checks) goes to the network
// untouched. Nothing is ever sent anywhere else. To change what is cached,
// change the names below: old caches are removed when the worker activates.
const DATA = "w1913-data-v1";
const ASSETS = "w1913-assets-v1";
// Recordings heard while the copy was on (app/composables/useVoice.ts saves them; this worker only keeps the cache).
const AUDIO = "w1913-audio-v1";
const KEEP = [DATA, ASSETS, AUDIO];
const SHELL = "/w/shell";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith("w1913-") && !KEEP.includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

async function cacheFirst(cacheName, request) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok && response.type === "basic") cache.put(request, response.clone()).catch(() => {});
  return response;
}

async function page(request) {
  try {
    return await fetch(request);
  } catch (error) {
    const shell = await (await caches.open(ASSETS)).match(SHELL);
    if (shell) return shell;
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;
  if (path.startsWith("/data/") || path === "/_w/words") event.respondWith(cacheFirst(DATA, request));
  else if (path.startsWith("/_nuxt/") || path.startsWith("/fonts/") || /^\/(favicon\.svg|icon-\d+\.png|apple-touch-icon\.png|manifest\.webmanifest)$/.test(path)) event.respondWith(cacheFirst(ASSETS, request));
  else if (request.mode === "navigate") event.respondWith(page(request));
});
