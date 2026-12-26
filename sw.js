// 단서 — 오프라인 저장(서비스 워커). _build/build_pwa.py 가 만든 파일이에요. 직접 고치지 마세요.
const CACHE = "aha-20261226-1737";
const PRECACHE = ["classics/library.js", "classics/meta.js", "classics/covers.webp", "fonts/aha-sans.woff2", "fonts/literata-400.woff2", "fonts/literata-600.woff2", "./", "index.html", "app.js", "home.js", "words.js", "ebstudy.js", "device.js", "manifest.webmanifest", "credits.html", "privacy.html", "support.html", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png", "data/cats.js", "data/clean-words.js", "data/clue.js", "data/detail-files.js", "data/en-00.js", "data/en-01.js", "data/en-02.js", "data/en-03.js", "data/en-04.js", "data/en-05.js", "data/en-06.js", "data/en-07.js", "data/en-08.js", "data/en-09.js", "data/index.js", "data/ko-001.js", "data/ko-002.js", "data/ko-003.js", "data/ko-004.js", "data/ko-files.js", "data/levels.js", "data/lite.js", "data/pos.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== "aha-share").map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// 앱 본체(html·js·작은 data 파일)는 인터넷이 되면 항상 새 파일을 먼저 받음(3초 넘으면 저장본) — 버전이 섞여 빈 화면이 되는 일을 막음
// 큰 파일(상세판·홈 조각·고전 책·글꼴·lib)은 저장된 것을 먼저 보여 주고 뒤에서 새로 받아 둠
const BIG = /\/data\/(detail-p|home-)\d+\.js$|\/classics\/books\/|\/lib\/|\.(png|jpg|woff2?)$/;
self.addEventListener("fetch", e => {
  const req = e.request;
  // 안드로이드: 다른 앱에서 '공유'로 보낸 파일·글을 담아 두고 앱을 엶(app.js의 SHARE.web이 꺼냄)
  if (req.method === "POST" && new URL(req.url).pathname.endsWith("/share-target")) {
    e.respondWith((async () => {
      try {
        const d = await req.formData(), files = d.getAll("files").filter(f => f && f.size !== undefined);
        await caches.delete("aha-share"); const c = await caches.open("aha-share");
        for (let i = 0; i < files.length; i++) await c.put("share-" + i, new Response(files[i]));
        const s = k => String(d.get(k) || "");
        await c.put("share-meta", new Response(JSON.stringify({ title: s("title"), text: s("text"), url: s("url"), files: files.map(f => ({ name: f.name, type: f.type })) })));
      } catch (err) {}
      return Response.redirect("./?shared=1", 303);
    })());
    return;
  }
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  if (!same) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: same });
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === "opaque")) c.put(req, r.clone()); return r; }).catch(() => null);
    if (same && !BIG.test(url.pathname)) {
      const r = await Promise.race([net, new Promise(res => setTimeout(() => res(null), 3000))]);
      if (r) return r;
      if (hit) { e.waitUntil(net); return hit; }
      const r2 = await net; if (r2) return r2;
    } else {
      if (hit) { e.waitUntil(net); return hit; }
      const r = await net;
      if (r) return r;
    }
    if (req.mode === "navigate") return (await c.match("index.html")) || Response.error();
    return Response.error();
  }));
});
