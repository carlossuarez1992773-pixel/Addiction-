const CACHE = "addiction-v1";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "intro.mp4"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith("http")) return;
  // El video se pide por partes
  if (req.headers.has("range")) {
    e.respondWith(caches.match(req.url).then(async hit => {
      if (!hit) return fetch(req);
      const data = await hit.blob();
      const [, a, b] = /bytes=(\d+)-(\d*)/.exec(req.headers.get("range")) || [0, 0, ""];
      const start = Number(a), end = b ? Math.min(Number(b), data.size - 1) : data.size - 1;
      return new Response(data.slice(start, end + 1), { status: 206, headers: {
        "Content-Type": "video/mp4", "Content-Range": `bytes ${start}-${end}/${data.size}`, "Content-Length": end - start + 1 } });
    }));
    return;
  }
  // Primero internet (para recibir cambios); sin internet, lo guardado
  e.respondWith(fetch(req).then(res => {
    if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true })));
});
