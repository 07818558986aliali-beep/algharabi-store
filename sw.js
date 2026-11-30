// Service worker — يخلّي التطبيق يفتح بسرعة وحتى مع ضعف الإنترنت.
// غيّر VERSION عند كل تحديث كبير لتنظيف الكاش القديم.
const VERSION = "1.0.0";
const CACHE = `algharabi-${VERSION}`;
const SHELL = [
  "./", "index.html", "style.css", "app.js", "config.js", "seed-models.js",
  "manifest.webmanifest", "icon-192.png", "icon-512.png",
];
// مصادر خارجية تُخزَّن أثناء التشغيل (مكتبات Firebase والخطوط)
const EXTERNAL_OK = ["www.gstatic.com", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("algharabi-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && !EXTERNAL_OK.includes(url.hostname)) return; // Firestore/Auth تمر مباشرة بدون كاش

  // stale-while-revalidate
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: false });
      const network = fetch(req)
        .then((res) => { if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone()); return res; })
        .catch(() => null);
      if (cached) { e.waitUntil(network); return cached; }
      const res = await network;
      if (res) return res;
      if (req.mode === "navigate") return cache.match("index.html");
      return new Response("", { status: 504, statusText: "offline" });
    }),
  );
});
