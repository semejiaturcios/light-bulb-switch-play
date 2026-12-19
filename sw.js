// The Pages build supplies a new revision whenever the game or its assets change.
const prefix = "light-bulb-switch:" + self.registration.scope + ":";
const cacheName = prefix + "1028170ddde15b6a56c8a5b389cea1fd5914c65498214af1365565f4118aa9a8-8d14a0c3aa1d7e275a4d6bc6e84cb5070e131b8aa748854921030757278d0fdc-fd8b3af535f4b01c7cf85171866c3f579ab00ba7a7da6de2ae353b63bd7b36d5-d8389ee0a79c0d45253cded12a8db85b02ff8f0e9ee47fe94798a4103c0bec7b-a5f361be9406acbd39831d45f2975d4bb63dbb3cd8c22ea85f572d93895a68da";
const home = self.registration.scope;
const assets = ["manifest.webmanifest", "apple-touch-icon.png", "icon-512.png"];
const urls = new Set(assets.map(path => new URL(path, home).href));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    // Bypass the HTTP cache. A failed download must leave the active version intact.
    const page = await fetch(home, {cache: "no-store"});
    if (!page.ok) throw new Error("Game download failed");
    const bytes = await crypto.subtle.digest("SHA-256", await page.clone().arrayBuffer());
    const digest = Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, "0")).join("");
    if (digest !== "1028170ddde15b6a56c8a5b389cea1fd5914c65498214af1365565f4118aa9a8") throw new Error("Game version mismatch");
    // Only create this revision's cache after the game passes verification.
    const cache = await caches.open(cacheName);
    try {
      await cache.addAll([...urls].map(url => new Request(url, {cache: "reload"})));
      await cache.put(home, page);
      await self.skipWaiting();
    } catch (error) {
      await caches.delete(cacheName);
      throw error;
    }
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    await self.clients.claim();
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  url.search = "";
  url.hash = "";
  const key = url.href === home + "index.html" ? home : url.href;
  if (key !== home && !urls.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const hit = await cache.match(key);
    if (hit) return hit;
    const response = await fetch(request);
    if (response.ok) await cache.put(key, response.clone()).catch(() => {});
    return response;
  })());
});
