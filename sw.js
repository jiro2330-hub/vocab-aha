// 영단어 아하! — 오프라인 저장(서비스 워커). _build/build_pwa.py 가 만든 파일이에요. 직접 고치지 마세요.
const CACHE = "aha-20261219-2015";
const PRECACHE = ["classics/library.js", "./", "index.html", "app.js", "words.js", "ebstudy.js", "device.js", "manifest.webmanifest", "credits.html", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png", "data/cats.js", "data/clean-words.js", "data/detail-files.js", "data/detail-p01.js", "data/detail-p02.js", "data/detail-p03.js", "data/detail-p04.js", "data/detail-p05.js", "data/detail-p06.js", "data/detail-p07.js", "data/detail-p08.js", "data/detail-p09.js", "data/detail-p10.js", "data/detail-p11.js", "data/detail-p12.js", "data/detail-p13.js", "data/detail-p14.js", "data/detail-p15.js", "data/detail-p16.js", "data/detail-p17.js", "data/detail-p18.js", "data/detail-p19.js", "data/detail-p20.js", "data/detail-p21.js", "data/detail-p22.js", "data/detail-p23.js", "data/detail-p24.js", "data/detail-p25.js", "data/detail-p26.js", "data/detail-p27.js", "data/detail-p28.js", "data/detail-p29.js", "data/detail-p30.js", "data/en-00.js", "data/en-01.js", "data/en-02.js", "data/en-03.js", "data/en-04.js", "data/en-05.js", "data/en-06.js", "data/en-07.js", "data/en-08.js", "data/en-09.js", "data/index.js", "data/ko-001.js", "data/ko-002.js", "data/ko-003.js", "data/ko-004.js", "data/ko-files.js", "data/levels.js", "data/pos.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// 저장된 것을 먼저 보여 주고, 인터넷이 되면 뒤에서 새 파일로 바꿔 둠
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!same && !font) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: same });
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === "opaque")) c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const r = await net;
    if (r) return r;
    if (req.mode === "navigate") return (await c.match("index.html")) || Response.error();
    return Response.error();
  }));
});
