/* Ground Zero offline. The build replaces the two placeholders below (see vite.config.ts).
   Only the files of the app are kept: map tiles, terrain and weather always come from their own servers. */
const VERSION = "__VERSION__";
const FILES = self.__PRECACHE__ || [];
const APP = `gz-app-${VERSION}`;
const MEDIA = "gz-media-1";
const MEDIA_MAX = 160;

self.addEventListener("install", (e) => {
  e.waitUntil(
    (async () => {
      const cache = await caches.open(APP);
      for (const p of ["./", "./en/"]) await cache.add(new Request(p, { cache: "reload" }));
      // hashed names never change content: what the previous version already holds is copied, not downloaded again
      await Promise.all(
        FILES.map(async (f) => {
          const old = await caches.match(f);
          if (old) await cache.put(f, old);
          else await cache.add(f).catch(() => undefined);
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith("gz-") && k !== APP && k !== MEDIA) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);
  if (request.method !== "GET" || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const path = url.pathname.slice(scope.pathname.length);
  if (request.mode === "navigate") {
    // the network first, so that a new version shows at once; only the two pages of the site are kept
    const page = { "": "./", "en/": "./en/" }[path];
    e.respondWith(
      fetch(request)
        .then(async (r) => {
          if (r.ok && page) await (await caches.open(APP)).put(page, r.clone());
          return r;
        })
        .catch(async () => (await caches.match(page ?? "./", { ignoreVary: true })) ?? Response.error()),
    );
  } else if (path.startsWith("assets/")) {
    // the name holds the fingerprint of the content: a Vary header of the server must not hide the copy
    e.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit ?? fetch(request)));
  } else if (path.startsWith("media/")) {
    e.respondWith(
      (async () => {
        const cache = await caches.open(MEDIA);
        const hit = await cache.match(request);
        if (hit) return hit;
        const r = await fetch(request);
        if (r.ok) {
          await cache.put(request, r.clone());
          const keys = await cache.keys();
          for (const k of keys.slice(0, Math.max(0, keys.length - MEDIA_MAX))) await cache.delete(k);
        }
        return r;
      })(),
    );
  }
});
