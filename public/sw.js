const cacheName = "shub-shell-v7";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(cacheName)
      .then((c) =>
        c.addAll([
          "/offline.html",
          "/site.css",
          "/current.css",
          "/fonts/geist.woff2",
          "/fonts/mono.woff2",
        ]),
      ),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("shub-shell-") && k !== cacheName)
            .map((k) => caches.delete(k)),
        ),
      ),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (
    req.method !== "GET" ||
    url.origin !== self.location.origin ||
    /^\/(admin|api|media)/.test(url.pathname)
  )
    return;
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match("/offline.html")));
    return;
  }
  if (["/fonts/geist.woff2", "/fonts/mono.woff2"].includes(url.pathname))
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
