/* 기기별 화면 미리보기
   - 주소에 ?device=phone | tablet | pc 를 붙이면 그 기기처럼 보이게 강제합니다.
     (화면 너비는 iframe 크기로, 터치·마우스 여부는 미디어 쿼리를 바꿔서 흉내 냄)
   - 설정(⚙️)의 "📱 화면 미리보기" 버튼으로 휴대폰·태블릿·PC 화면을 한눈에 확인합니다. */
(function () {
  const q = new URLSearchParams(location.search);
  const d = q.get("device");
  const FORCE = ["phone", "tablet", "pc"].includes(d) ? d : null;
  window.DEVICE_FORCE = FORCE;

  if (FORCE) {
    const touch = FORCE !== "pc";
    const T = "(min-width: 0px)", F = "(max-width: 0px)";
    const rewrite = (t) => String(t)
      .replace(/\(\s*pointer\s*:\s*coarse\s*\)/g, touch ? T : F)
      .replace(/\(\s*pointer\s*:\s*fine\s*\)/g, touch ? F : T)
      .replace(/\(\s*hover\s*:\s*hover\s*\)/g, touch ? F : T)
      .replace(/\(\s*hover\s*:\s*none\s*\)/g, touch ? T : F);
    const walk = (rules) => {
      for (const r of rules) {
        if (r.media && r.cssRules) {
          const t = r.media.mediaText, n = rewrite(t);
          if (n !== t) { try { r.media.mediaText = n; } catch (e) {} }
          walk(r.cssRules);
        }
      }
    };
    for (const ss of document.styleSheets) { let rules; try { rules = ss.cssRules; } catch (e) { continue; } if (rules) walk(rules); }
    const mm = window.matchMedia.bind(window);
    window.matchMedia = (s) => mm(rewrite(s));
    document.documentElement.dataset.device = FORCE;
    return; // 미리보기 안쪽 화면에는 미리보기 버튼을 만들지 않음
  }

  /* ───── 미리보기 창 ───── */
  const DEV = {
    phone:  { name: "휴대폰",       w: 390,  h: 844,  dev: "phone" },
    tabP:   { name: "태블릿 세로",  w: 820,  h: 1180, dev: "tablet" },
    tabL:   { name: "태블릿 가로",  w: 1180, h: 820,  dev: "tablet" },
    pc:     { name: "PC",           w: 1440, h: 900,  dev: "pc" },
  };
  const css = `
  #devPv{position:fixed;inset:0;z-index:200;background:#111318;display:none;flex-direction:column}
  #devPv.on{display:flex}
  #devPv .pv-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:10px 12px;background:#1b1e25}
  #devPv .pv-bar button,#devPv .pv-bar a{border:0;border-radius:10px;padding:7px 12px;background:#2c313b;color:#fff;
    font-size:.625rem;font-weight:700;cursor:pointer;text-decoration:none;font-family:inherit}
  #devPv .pv-bar button.on{background:#3d3aa8}
  #devPv .pv-bar .pv-x{margin-left:auto;background:#2c313b}
  #devPv .pv-size{color:#c9c9e0;font-size:.5625rem;margin-left:4px}
  #devPv .pv-stage{flex:1;display:flex;gap:18px;align-items:flex-start;justify-content:center;padding:14px;overflow:hidden}
  #devPv .pv-cell{display:flex;flex-direction:column;align-items:center;gap:6px}
  #devPv .pv-cap{color:#e6e6f5;font-size:.5625rem;font-weight:700}
  #devPv .pv-box{position:relative;overflow:hidden;background:#fff;border-radius:14px;box-shadow:0 0 0 6px #111,0 8px 30px rgba(0,0,0,.5)}
  #devPv iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;background:#f5f6f8}
  .pv-open{display:block;width:100%;margin-top:8px;border:1px solid var(--line);background:#fff;border-radius:10px;
    padding:8px 10px;font-size:.625rem;font-weight:700;cursor:pointer;text-align:left}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const box = document.createElement("div");
  box.id = "devPv";
  box.innerHTML = `<div class="pv-bar">
      <button data-pv="phone">${DEV.phone.name}</button>
      <button data-pv="tabP">${DEV.tabP.name}</button>
      <button data-pv="tabL">${DEV.tabL.name}</button>
      <button data-pv="pc">${DEV.pc.name}</button>
      <button data-pv="all">세 가지 나란히</button>
      <span class="pv-size" id="pvSize"></span>
      <button data-pv="reload" title="미리보기 새로 고침">새로 고침</button>
      <button class="pv-x" data-pv="close">닫기</button>
    </div><div class="pv-stage" id="pvStage"></div>`;
  document.body.appendChild(box);

  const srcFor = (dev) => { const u = new URL(location.href); u.hash = ""; u.searchParams.set("device", dev); return u.toString(); };
  let mode = "phone";
  const stage = box.querySelector("#pvStage");

  function render() {
    box.querySelectorAll("[data-pv]").forEach((b) => b.classList.toggle("on", b.dataset.pv === mode));
    const keys = mode === "all" ? ["phone", "tabP", "pc"] : [mode];
    stage.innerHTML = keys.map((k) => `<div class="pv-cell"><div class="pv-cap">${DEV[k].name} · ${DEV[k].w}×${DEV[k].h}</div>
      <div class="pv-box" data-k="${k}"><iframe src="${srcFor(DEV[k].dev)}" width="${DEV[k].w}" height="${DEV[k].h}" title="${DEV[k].name}"></iframe></div></div>`).join("");
    box.querySelector("#pvSize").textContent = mode === "all" ? "휴대폰 · 태블릿 · PC" : `${DEV[mode].w}×${DEV[mode].h}px`;
    fit();
  }
  function fit() {
    const cells = [...stage.querySelectorAll(".pv-box")];
    if (!cells.length) return;
    const W = stage.clientWidth - 28 - 18 * (cells.length - 1), H = stage.clientHeight - 70;
    const totalW = cells.reduce((s, c) => s + DEV[c.dataset.k].w, 0);
    const maxH = Math.max(...cells.map((c) => DEV[c.dataset.k].h));
    const sc = Math.min(1, W / totalW, H / maxH);
    cells.forEach((c) => {
      const v = DEV[c.dataset.k];
      c.style.width = Math.round(v.w * sc) + "px"; c.style.height = Math.round(v.h * sc) + "px";
      c.querySelector("iframe").style.transform = `scale(${sc})`;
    });
  }
  function open(m) { if (m) mode = m; box.classList.add("on"); document.body.style.overflow = "hidden"; render(); }
  function close() { box.classList.remove("on"); stage.innerHTML = ""; document.body.style.overflow = ""; }

  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pv]"); if (!b) return;
    const v = b.dataset.pv;
    if (v === "close") close();
    else if (v === "reload") render();
    else { mode = v; render(); }
  });
  addEventListener("resize", () => { if (box.classList.contains("on")) fit(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && box.classList.contains("on")) close(); });

  // 설정 창에 버튼 추가
  const settings = document.getElementById("settings");
  if (settings && !(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform())) {   // 스토어 앱에서는 숨김
    const btn = document.createElement("button");
    btn.className = "pv-open"; btn.type = "button";
    btn.textContent = "화면 미리보기 (휴대폰 · 태블릿 · PC)";
    btn.addEventListener("click", (e) => { e.stopPropagation(); settings.classList.remove("on"); open(); });
    settings.appendChild(btn);
  }
  window.openDevicePreview = open;
})();
