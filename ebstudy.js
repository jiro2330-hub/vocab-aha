"use strict";
/* =====================================================================
   E북 공부 기능 (app.js보다 먼저 불러옴 — 실제 실행은 app.js가 다 읽힌 뒤)
   1. 단어 설명 창 강화 (상세판 아하·느낌·어원 + ✓ 아는 단어)
   2. 아는 단어·모르는 단어 자동 색칠 (켜기/끄기) · 이 쪽 새 단어 미리 보기 · 책별 아는 단어 비율
   3. 책 속 문장 빈칸 퀴즈 (퀴즈 탭)
   4. 읽기 속도 · 따라 읽기(문장 듣기 → 내 목소리 녹음 → 번갈아 듣기)
   5. 문단마다 이해함/애매함 체크 + 애매한 문단 모아 보기 · 문장 구조 보기(자동 분석)
   6. 연속 학습일·읽은 시간·이번 주 새 단어 · 완독 카드
   ===================================================================== */
const ST = {
  known: {}, stats: { days: {}, books: {} }, cov: {}, dev: "",
  mode: null,          // null | "shadow" 따라 읽기 | "parse" 문장 구조
  panel: null,         // null | "new" 이 쪽 새 단어 | "unclear" 애매한 문단
  sel: -1, rec: null, myUrl: null, recOn: false,
  lastAct: 0, pageT0: 0, pageKey: "",
  lc: new Map(),

  /* ---------- 시작 ---------- */
  init() {
    this.known = local.get("vocab.known.v1", {});
    this.stats = Object.assign({ days: {}, books: {} }, local.get("vocab.ebstats.v1", {}));
    this.cov = local.get("vocab.ebcov.v1", {});
    this.dev = local.get("vocab.dev", "") || (() => { const d = Math.random().toString(36).slice(2, 8); local.set("vocab.dev", d); return d; })();
    if (settings.ebUnk === undefined) settings.ebUnk = true;
    if (settings.ebLv === undefined) settings.ebLv = 2;
    ["pointerdown", "keydown", "wheel", "scroll", "touchmove"].forEach(t => window.addEventListener(t, () => { this.lastAct = Date.now(); }, { passive: true, capture: true }));
    setInterval(() => this.tick(), 10000);
  },
  saveKnown() { local.set("vocab.known.v1", this.known); StudySync.push(); },
  saveStats() { local.set("vocab.ebstats.v1", this.stats); StudySync.push(); },

  /* ---------- 아는 단어 판단 ---------- */
  lem(raw) { const k = raw.toLowerCase(); let v = this.lc.get(k); if (v === undefined) { v = lemma(raw); this.lc.set(k, v); } return v; },
  isUnk(w) {
    const e = MAP.get(w); if (!e || !e.rank) return false;
    const k = this.known[w]; if (k) return !k.k;
    if (wb[w] && wb[w].known) return false;
    if (srs[w] && srs[w].b >= 3) return false;
    return lvOf(e) > (settings.ebLv ?? 2);
  },
  /* 문장 중간의 대문자 단어 = 이름(Potter, Seoul…) → 색칠하지 않음 */
  names: new Set(),
  first(t) { const s = t.closest(".sent"); return !!(s && s.querySelector(".tok") === t); },
  named(t) { const x = t.textContent; if (!/^[A-Z]/.test(x)) return false; return !this.first(t) || this.names.has(x.toLowerCase()); },
  /* 문장 중간에 대문자로 나온 단어 = 이름 → 문장 첫머리에 나와도 이름으로 봄 (Gared said … / Gared did …) */
  findNames() { this.names = new Set(); document.querySelectorAll("#reader .tok").forEach(t => { if (/^[A-Z][a-z]/.test(t.textContent) && !this.first(t)) this.names.add(t.textContent.toLowerCase()); }); },
  unkTok(t) { return this.isUnk(t.dataset.w) && !this.named(t); },
  setKnown(w, yes) {
    this.known[w] = { k: yes ? 1 : 0, t: Date.now(), b: EB.book ? EB.book.id : "" };
    if (yes && wb[w] && !wb[w].known) { wb[w].known = true; saveWb(); }
    this.saveKnown();
    this.refreshMarks();
    if (EB.book) this.coverage(EB.book.id, EB.paras, true);
  },
  // 모르는 단어 표시: 새 모양에서는 같은 단어를 한 쪽에서 처음 한 번만
  markUnk() {
    document.querySelectorAll("#reader article").forEach(a => { const seen = new Set();
      a.querySelectorAll(".tok").forEach(t => { const u = this.unkTok(t) && !seen.has(t.dataset.w); if (u) seen.add(t.dataset.w); t.classList.toggle("unk", u); }); });
  },
  refreshMarks() {
    this.findNames();
    this.markUnk();
    const b = $("#stNewBtn"); if (b) b.innerHTML = `새 단어 <b>${this.pageUnk().length}</b>`;
    if (this.panel === "new") { const p = $("#stPanel"); if (p) p.outerHTML = this.panelHtml(); }
  },

  /* 책 전체에서 아는 단어 비율 (같은 단어가 여러 번 나오면 나온 만큼 셈) */
  coverage(id, paras, force) {
    const c = this.cov[id], sig = (settings.ebLv ?? 2) + "|" + Object.keys(this.known).length + "|" + Object.keys(wb).length;
    if (c && c.sig === sig && !force) return c;
    let all = 0, kn = 0; const unk = new Set(), names = new Set();
    const mid = (p, off) => off > 0 && !/[.!?…"“‘(]\s*$/.test(p.slice(Math.max(0, off - 3), off));
    for (const p of paras) p.replace(TOK_RE, (m, off) => { if (/^[A-Z][a-z]/.test(m) && mid(p, off)) names.add(m.toLowerCase()); return m; });
    for (const p of paras) p.replace(TOK_RE, (m, off) => {
      if (/^[A-Z]/.test(m) && (mid(p, off) || names.has(m.toLowerCase()))) return m;   // 이름은 빼고 셈
      const w = this.lem(m), e = MAP.get(w); if (!e || !e.rank) return m;
      all++; if (this.isUnk(w)) unk.add(w); else kn++;
      return m;
    });
    const r = { pct: all ? Math.round(kn / all * 100) : 100, unk: unk.size, sig, at: Date.now() };
    this.cov[id] = r; local.set("vocab.ebcov.v1", this.cov);
    return r;
  },

  /* 지금 보이는 쪽의 모르는 단어 (많이 쓰는 순) */
  pageUnk() {
    const out = new Map();
    document.querySelectorAll("#reader .sent").forEach(s => onPage(s) && s.querySelectorAll(".tok").forEach(t => {
      if (!onPage(t)) return;
      const w = t.dataset.w; if (!out.has(w) && this.unkTok(t)) out.set(w, s.dataset.ctx);
    }));
    return [...out].map(([w, ctx]) => ({ w, ctx, e: MAP.get(w) })).sort((a, b) => a.e.rank - b.e.rank);
  },

  /* ---------- 읽기 화면에 붙는 것들 ---------- */
  barHtml() {
    const und = Object.values((EB.ann && EB.ann.und) || {}).filter(v => v === 2).length;
    const lvOpts = [1, 2, 3, 4].map(n => `<option value="${n}" ${settings.ebLv == n ? "selected" : ""}>내 수준: ${n}단계 ${LV[n]}까지 앎</option>`).join("");
    return `<div class="st-bar">
      <button class="btn sm ${settings.ebUnk ? "on" : ""}" data-act="st-unk" title="모르는 단어 색칠 켜기/끄기">모르는 단어 ${settings.ebUnk ? "켬" : "끔"}</button>
      ${settings.ebUnk ? `<select id="stLv" title="이 단계까지는 아는 단어로 봐요">${lvOpts}</select>` : ""}
      <button class="btn sm ${this.panel === "new" ? "on" : ""}" data-act="st-panel" data-p="new" id="stNewBtn">새 단어 <b>…</b></button>
      <span class="st-sep"></span>
      <button class="btn sm" data-act="st-rate" data-d="-1" title="느리게">느리게</button><span class="st-rate" id="stRate">${settings.rate.toFixed(1)}x</span><button class="btn sm" data-act="st-rate" data-d="1" title="빠르게">빠르게</button>
      <button class="btn sm ${this.mode === "shadow" ? "on" : ""}" data-act="st-mode" data-m="shadow" title="문장을 듣고 따라 읽기">따라 읽기</button>
      <button class="btn sm ${this.mode === "parse" ? "on" : ""}" data-act="st-mode" data-m="parse" title="문장을 누르면 주어·동사를 색으로 구분">문장 구조</button>
      <span class="st-sep"></span>
      <button class="btn sm ${settings.ebCheck ? "on" : ""}" data-act="st-check" title="문단마다 이해함/애매함 표시">문단 체크</button>
      ${und ? `<button class="btn sm ${this.panel === "unclear" ? "on" : ""}" data-act="st-panel" data-p="unclear">애매한 문단 ${und}</button>` : ""}
      <button class="btn sm" data-act="st-quiz" title="이 책에서 담은 단어로 문장 빈칸 퀴즈">복습 퀴즈</button>
    </div>
    ${this.mode ? `<div class="tip st-tip">${this.mode === "shadow" ? "<b>따라 읽기</b>: 문장을 누르면 아래에서 원래 소리 → 내 목소리 녹음 → 번갈아 듣기를 할 수 있어요." : "<b>문장 구조</b>: 문장을 누르면 주어·동사·목적어를 색으로 나눠 보여 줘요. 자동 분석이라 틀릴 수 있어요."} 단어 설명 창은 이 모드를 끄면 다시 떠요.</div>` : ""}
    ${this.panelHtml()}`;
  },
  panelHtml() {
    if (this.panel === "new") {
      const list = this.pageUnk();
      return `<div class="panel st-panel" id="stPanel">
        <div class="st-ph"><b>이 쪽의 새 단어 ${list.length}개</b><span class="muted">먼저 보고 읽으면 훨씬 수월해요 · 단어를 누르면 설명 창</span>
          ${list.length ? `<button class="btn sm" data-act="st-addall">모두 단어장에</button>` : ""}<button class="pop-x" data-act="st-panel" data-p="new" title="닫기">${ic("x")}</button></div>
        ${list.length ? `<div class="st-words">${list.map(({ w, ctx, e }) => `<div class="st-w" data-ctx="${esc(ctx)}">
            <span class="st-ww">${tok(w)}</span><button class="icon-btn sm" data-say="${esc(w)}">${ic("vol")}</button>
            <span class="st-wk">${esc(mainKo(e) || "뜻 준비 중")}</span>
            <button class="btn sm ${wb[w] ? "" : "primary"}" data-act="st-add" data-w="${esc(w)}">${wb[w] ? "담음" : "담기"}</button>
            <button class="btn sm" data-act="st-known" data-w="${esc(w)}" title="아는 단어로 표시하면 색칠이 사라져요">알아요</button></div>`).join("")}</div>`
          : `<div class="muted" style="padding:6px 2px">이 쪽에는 새 단어가 없어요</div>`}
      </div>`;
    }
    if (this.panel === "unclear") {
      const und = (EB.ann && EB.ann.und) || {};
      const ps = Object.keys(und).filter(k => und[k] === 2).map(Number).sort((a, b) => a - b);
      return `<div class="panel st-panel" id="stPanel">
        <div class="st-ph"><b>애매했던 문단 ${ps.length}개</b><span class="muted">다시 읽고 이해되면 ✓를 눌러요</span><button class="pop-x" data-act="st-panel" data-p="unclear" title="닫기">${ic("x")}</button></div>
        ${ps.map(i => `<div class="st-un"><button class="st-unp" data-act="st-jump" data-p="${i}"><span class="muted">${Math.round(EB.cum[i] / EB.cum[EB.cum.length - 1] * 100)}%</span> ${esc(EB.paras[i].slice(0, 140))}${EB.paras[i].length > 140 ? "…" : ""}</button>
          <button class="btn sm" data-act="st-und" data-p="${i}" data-v="1">이해함</button></div>`).join("") || `<div class="muted">애매한 문단이 없어요</div>`}
      </div>`;
    }
    return "";
  },
  dockHtml() {
    if (!this.mode) return "";
    const ss = this.sents(), s = ss[this.sel];
    if (!s) return `<div class="st-dock"><span class="muted">${this.mode === "shadow" ? "따라 읽을 문장을 눌러 주세요" : "구조를 볼 문장을 눌러 주세요"}</span></div>`;
    const text = s.dataset.ctx;
    if (this.mode === "parse") return `<div class="st-dock parse"><div class="st-dh"><b>문장 구조</b><span class="muted">자동 분석이라 틀릴 수 있어요</span>
        <button class="btn sm" data-act="st-sent" data-d="-1">${ic("prev")}</button><button class="btn sm" data-act="st-sent" data-d="1">${ic("next")}</button><button class="pop-x" data-act="st-mode" data-m="parse">${ic("x")}</button></div>
      ${Parse.html(text)}</div>`;
    return `<div class="st-dock"><div class="st-dh"><b>따라 읽기</b><span class="muted">${this.sel + 1} / ${ss.length} 문장</span><button class="pop-x" data-act="st-mode" data-m="shadow">${ic("x")}</button></div>
      <div class="st-dt" data-ctx="${esc(text)}">${tok(text)}</div>
      <div class="st-db">
        <button class="btn sm" data-act="st-sent" data-d="-1">이전</button>
        <button class="btn sm primary" data-act="st-play">${ic("play")}원래 소리</button>
        <button class="btn sm ${this.recOn ? "rec" : ""}" data-act="st-rec">${this.recOn ? "녹음 끝" : "내 목소리 녹음"}</button>
        <button class="btn sm" data-act="st-mine" ${this.myUrl ? "" : "disabled"}>${ic("play")}내 목소리</button>
        <button class="btn sm" data-act="st-both" ${this.myUrl ? "" : "disabled"}>⇄ 번갈아</button>
        <button class="btn sm" data-act="st-sent" data-d="1">다음</button>
      </div></div>`;
  },
  sents() { return [...document.querySelectorAll("#reader .sent")].filter(x => /[A-Za-z]/.test(x.dataset.ctx) && onPage(x)); },
  redock() { const d = document.querySelector(".st-dock"); if (d) d.outerHTML = this.dockHtml(); document.querySelectorAll("#reader .sent").forEach(x => x.classList.remove("stsel")); const s = this.sents()[this.sel]; if (s) s.classList.add("stsel"); },

  /* 쪽을 넘긴 뒤(본문은 그대로, 보이는 쪽만 바뀜) */
  afterPage() {
    const b = $("#stNewBtn"); if (b) b.innerHTML = `새 단어 <b>${settings.ebUnk || this.panel === "new" ? this.pageUnk().length : "…"}</b>`;
    if (this.panel === "new") { const p = $("#stPanel"); if (p) p.outerHTML = this.panelHtml(); }
    this.redock();
    const key = EB.book.id + "|" + EB.page; if (key !== this.pageKey) { this.pageKey = key; this.pageT0 = Date.now(); } this.lastAct = Date.now();
  },
  /* 읽기 화면을 그린 뒤 */
  afterRender() {
    const r = $("#reader"); if (!r) return;
    r.classList.toggle("unkon", !!settings.ebUnk);
    this.findNames();
    if (settings.ebUnk) this.markUnk();
    const b = $("#stNewBtn"); if (b) b.innerHTML = `새 단어 <b>${settings.ebUnk || this.panel === "new" ? this.pageUnk().length : "…"}</b>`;
    if (this.panel === "new") { const p = $("#stPanel"); if (p) p.outerHTML = this.panelHtml(); }
    const und = (EB.ann && EB.ann.und) || {};
    r.querySelectorAll("p[data-p]").forEach(p => {
      const v = und[p.dataset.p] || 0;
      p.classList.toggle("und1", v === 1); p.classList.toggle("und2", v === 2);
      if (settings.ebCheck) p.insertAdjacentHTML("beforeend", `<span class="pchk"><button data-act="st-und" data-p="${p.dataset.p}" data-v="1" class="${v === 1 ? "on" : ""}" title="이해했어요">✓</button><button data-act="st-und" data-p="${p.dataset.p}" data-v="2" class="${v === 2 ? "on" : ""}" title="애매해요 — 나중에 모아 보기">?</button></span>`);
    });
    this.redock();
    // 쪽이 바뀌었으면 머문 시간 다시 재기
    const key = EB.book.id + "|" + EB.page;
    if (key !== this.pageKey) { this.pageKey = key; this.pageT0 = Date.now(); this.lastAct = Date.now(); }
  },

  /* ---------- 따라 읽기 ---------- */
  pick(sentEl) {
    const i = this.sents().indexOf(sentEl); if (i < 0) return;
    if (i !== this.sel) { this.sel = i; this.clearRec(); }
    this.redock();
    if (this.mode === "shadow") this.play();
  },
  play(after) {
    const s = this.sents()[this.sel]; if (!s) return;
    if (!TTS.ok) { toast("이 브라우저는 음성 읽기를 지원하지 않아요"); return; }
    speechSynthesis.cancel();
    const u = TTS.utter(s.dataset.ctx);
    s.classList.add("playing"); u.onend = u.onerror = () => { s.classList.remove("playing"); if (after) after(); };
    speechSynthesis.speak(u);
  },
  clearRec() { if (this.myUrl) URL.revokeObjectURL(this.myUrl); this.myUrl = null; if (this.recOn) this.stopRec(); },
  async rec() {
    if (this.recOn) return this.stopRec();
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast("이 화면에서는 녹음을 쓸 수 없어요"); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { toast("마이크를 쓸 수 없어요. 브라우저의 마이크 권한을 허용해 주세요 (Claude 앱 안 화면에서는 막혀 있을 수 있어요)"); return; }
    TTS.stop();
    const chunks = [], mr = new MediaRecorder(stream);
    mr.ondataavailable = e => chunks.push(e.data);
    mr.onstop = () => { stream.getTracks().forEach(t => t.stop()); if (this.myUrl) URL.revokeObjectURL(this.myUrl); this.myUrl = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || "audio/webm" })); this.recOn = false; this.redock(); };
    this.rec_ = mr; mr.start(); this.recOn = true; this.redock();
    this.recTimer = setTimeout(() => this.stopRec(), 20000);
  },
  stopRec() { clearTimeout(this.recTimer); if (this.rec_ && this.rec_.state !== "inactive") this.rec_.stop(); },
  mine(after) { if (!this.myUrl) return; const a = new Audio(this.myUrl); a.onended = () => after && after(); a.play().catch(() => toast("녹음을 재생하지 못했어요")); },

  /* ---------- 문단 체크 ---------- */
  setUnd(i, v) {
    EB.ann.und = EB.ann.und || {};
    if (EB.ann.und[i] === v) delete EB.ann.und[i]; else EB.ann.und[i] = v;
    ANN.save(); renderReader();
  },
  jump(i) {
    this.panel = null; RD.menu = false; rdTo(i);
    const p = document.querySelector(`#reader p[data-p="${i}"]`); if (p) { p.classList.add("flash"); setTimeout(() => p.classList.remove("flash"), 1600); }
  },

  /* ---------- 읽은 시간·연속 학습일 ---------- */
  today(d = new Date()) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); },
  day(k) { const d = this.stats.days[k] = this.stats.days[k] || {}; return d[this.dev] = d[this.dev] || { s: 0, w: 0 }; },
  daySum(k) { const d = this.stats.days[k] || {}; return Object.values(d).reduce((a, x) => ({ s: a.s + (x.s || 0), w: a.w + (x.w || 0) }), { s: 0, w: 0 }); },
  book(id) { return this.stats.books[id] = this.stats.books[id] || { s: 0 }; },
  tick() {
    if (S.tab !== "ebook" || EB.mode !== "read" || !EB.book || document.visibilityState !== "visible") return;
    if (Date.now() - this.lastAct > 120000 && !(TTS.ok && speechSynthesis.speaking)) return;   // 2분 넘게 손을 안 댔으면 쉬는 중
    const t = this.today(), bk = this.book(EB.book.id);
    this.day(t).s += 10; bk.s = (bk.s || 0) + 10;
    const dwell = Date.now() - this.pageT0;
    if (dwell >= 10000) {
      bk.seen = bk.seen || {};
      const shown = [EB.page];
      for (const n of shown) if (EB.pages[n] && bk.seen[n] !== t) { bk.seen[n] = t; const [a, b] = EB.pages[n]; this.day(t).w += countWords(EB.paras.slice(a, b)); }
      const last = EB.atEnd;
      if (last && !bk.done) { bk.done = Date.now(); if (EB.pages.length >= 3) this.doneCard(); }
    }
    this.saveStats();
  },
  streak() {
    let n = 0; const d = new Date();
    if (this.daySum(this.today(d)).s < 60) d.setDate(d.getDate() - 1);
    while (this.daySum(this.today(d)).s >= 60) { n++; d.setDate(d.getDate() - 1); }
    return n;
  },
  week() {
    const out = []; const d = new Date();
    for (let i = 6; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); out.push({ k: this.today(x), dow: "일월화수목금토"[x.getDay()], ...this.daySum(this.today(x)) }); }
    return out;
  },
  newThisWeek() {
    const since = Date.now() - 7 * 864e5, set = new Set();
    for (const x of Object.values(wb)) if (x.at >= since) set.add(x.w);
    for (const [w, k] of Object.entries(this.known)) if (k.k && k.t >= since) set.add(w);
    return set.size;
  },
  fmtMin(s) { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`; },
  libHtml() {
    const today = this.week()[6], st = this.streak(), n = this.newThisWeek();
    if (!today.s && !st && !n) return "";   // 아직 읽은 기록이 없으면 0만 늘어놓지 않음
    return `<div class="lib-stat"><span>오늘 ${this.fmtMin(today.s)} 읽음${st ? ` · ${st}일째` : ""}</span><span>이번 주 새 단어 ${n}개</span></div>`;
  },
  cardBadge(b) {
    const c = this.cov[b.id], bk = this.stats.books[b.id];
    return `${bk && bk.done ? `<span class="st-done">완독</span>` : ""}${c ? `<span class="st-cov ${c.pct >= 95 ? "easy" : c.pct >= 88 ? "ok" : "hard"}" title="책에 나오는 단어 중 아는 단어 비율 · 모르는 단어 ${c.unk}개">아는 단어 ${c.pct}%</span>` : ""}`;
  },

  /* 완독 카드 */
  doneCard(id = EB.book.id) {
    const meta = EB.book, bk = this.book(id);
    const added = Object.values(wb).filter(x => x.book === id), ctxN = added.filter(x => x.ctx).length;
    const knownN = Object.values(this.known).filter(k => k.k && k.b === id).length;
    const marks = Object.keys((EB.ann && EB.ann.hl) || {}).length, und = Object.values((EB.ann && EB.ann.und) || {}).filter(v => v === 2).length;
    const c = this.cov[id];
    const m = document.createElement("div");
    m.id = "stModal"; m.innerHTML = `<div class="st-modal panel">
      
      <h2>다 읽었어요!</h2>
      <p class="muted">'${esc(meta.title)}'</p>
      <div class="st-kpis big">
        <div><b>${(added.length + knownN).toLocaleString()}</b><span>이 책으로 익힌 단어</span></div>
        <div><b>${this.fmtMin(bk.s || 0)}</b><span>읽은 시간</span></div>
        <div><b>${(meta.words || countWords(EB.paras)).toLocaleString()}</b><span>읽은 단어 수</span></div>
        ${c ? `<div><b>${c.pct}%</b><span>지금 아는 단어 비율</span></div>` : ""}
      </div>
      <p class="muted" style="font-size:.65625rem">단어장에 담은 단어 ${added.length}개 · 아는 단어로 표시 ${knownN}개 · 형광펜·밑줄 ${marks}곳${und ? ` · 애매한 문단 ${und}개` : ""}</p>
      <div class="bar" style="justify-content:center">
        ${ctxN ? `<button class="btn primary" data-act="st-quiz">이 책 단어 퀴즈</button>` : ""}
        ${und ? `<button class="btn" data-act="st-panel" data-p="unclear">애매한 문단 다시 보기</button>` : ""}
        <button class="btn" data-act="st-close">닫기</button>
      </div></div>`;
    document.body.appendChild(m);
  },
  closeModal() { const m = $("#stModal"); if (m) m.remove(); },

  /* ---------- 단어 설명 창에 덧붙이기 ---------- */
  popHtml(e) {
    const d = e && e.detail; if (!d) return "";
    const ms = (d.senses || []).find(s => s.main) || (d.senses || [])[0];
    return `${d.aha ? `<div class="pop-aha" data-ctx=""><b>아하!</b> ${rich(d.aha, e.w)}</div>` : ""}
      ${ms && ms.feel ? `<div class="pop-feel" data-ctx=""><b>주로</b> ${rich(ms.feel, e.w)}</div>` : ""}
      ${d.parts || d.ety ? `<details class="pop-ety"><summary>어근·어원</summary>
        ${d.parts ? `<div class="pop-parts">${d.parts.map(([a, b]) => `<span><b>${esc(a)}</b> ${esc(b)}</span>`).join("")}</div>` : ""}
        ${d.ety ? `<div data-ctx="">${rich(d.ety)}</div>` : ""}</details>` : ""}`;
  },
  popBtn(w) {
    const e = MAP.get(w); if (!e || !e.rank) return "";
    const unk = this.isUnk(w);
    return `<button class="btn sm" data-act="st-known" data-w="${esc(w)}" data-v="${unk ? 1 : 0}" title="${unk ? "아는 단어로 표시하면 책에서 색칠이 사라져요" : "모르는 단어로 표시하면 책에서 색칠돼요"}">${unk ? "아는 단어예요" : "모르는 단어예요"}</button>`;
  },

  /* ---------- 책 속 문장 빈칸 퀴즈 ---------- */
  formIn(ctx, w) { let r = null; String(ctx).replace(TOK_RE, (m, off) => { if (!r && lemma(m) === w) r = { form: m, at: off }; return m; }); return r; },
  ctxPool(book) { return Object.values(wb).filter(x => x.ctx && (!book || x.book === book)).map(x => ({ x, f: this.formIn(x.ctx, x.w) })).filter(o => o.f); },
  ctxQs(book) {
    const pool = shuffle(this.ctxPool(book)).slice(0, 10);
    const posOf = w => { const e = MAP.get(w), s = e && senses(e); return s ? (s.find(z => z.main) || s[0]).pos : ""; };
    const wbWords = Object.keys(wb);
    return pool.map(({ x, f }) => {
      const e = MAP.get(x.w) || { w: x.w, ipa: "" }, pos = posOf(x.w), r = e.rank || 3000;
      let cand = shuffle(wbWords.filter(w => w !== x.w && MAP.get(w) && posOf(w) === pos));
      if (cand.length < 3) cand = cand.concat(shuffle(ENTRIES.filter(z => z.w !== x.w && hasKo(z) && z.rank && Math.abs(z.rank - r) < 1500 && z.w.length > 2 && (!pos || posOf(z.w) === pos)).slice(0, 400).map(z => z.w)));
      const wrongs = [...new Set(cand)].filter(w => w !== x.w).slice(0, 3);
      const choices = shuffle([x.w, ...wrongs]);
      return { type: "ctx", e, choices, ans: choices.indexOf(x.w), sent: x.ctx, form: f.form, at: f.at, bt: x.bt || "" };
    });
  },
  blankHtml(q) { return esc(q.sent.slice(0, q.at)) + `<span class="qz-blank">${"_".repeat(Math.max(5, q.form.length))}</span>` + esc(q.sent.slice(q.at + q.form.length)); },
  startQuiz(book) { QZ.src = "ctx"; QZ.book = book || null; this.closeModal(); setTab("quiz"); }
};

/* =====================================================================
   문장 구조 (자동 분석): 품사(WordNet) + 기능어 목록 + 간단한 규칙
   주어 S · 동사 V · 목적어 O · 보어 C · 수식어 M · 이음말 J
   ===================================================================== */
const Parse = {
  set: s => new Set(s.split(" ")),
  init() {
    if (this.ready) return; this.ready = true;
    this.DET = this.set("a an the this these those my your his its our their some any no every each all both either neither another such several many much few more most");
    this.SUBJ = this.set("i you he she it we they there someone somebody something everyone everybody everything anyone anybody anything nobody nothing");
    this.OBJP = this.set("me him us them myself yourself himself herself itself ourselves themselves yourselves");
    this.MOD = this.set("will would shall should can could may might must");
    this.AUX = this.set("am is are was were be been being have has had do does did 'm 're 's 've 'd 'll");
    this.BE = this.set("am is are was were be been being 'm 're 's");
    this.COP = this.set("be am is are was were been being 'm 're become became becomes becoming seem seems seemed appear appears appeared look looks looked feel feels felt sound sounds sounded remain remains remained stay stays stayed get gets got grow grows grew turn turns turned");
    this.PREP = this.set("of in on at by for with about against between into through during above below from up down over under off around near behind beside besides beyond among across along toward towards upon within without like via despite onto inside outside throughout per except");
    this.CPREP = this.set("before after since until till as");   // 뒤에 주어+동사가 오면 이음말, 아니면 전치사
    this.SUB = this.set("because although though while whereas if unless when whenever where wherever whether once");
    this.WHQ = this.set("what who whom whose which where when why how");
    this.COORD = this.set("and but or nor yet");
    this.NEG = this.set("not never n't");
    this.ADV = this.set("very really just also always often sometimes usually still already even only too quite almost then now here there soon well again ever rather perhaps maybe probably actually finally suddenly today tomorrow yesterday tonight home abroad away back later together out");
    this.TOV = this.set("want wants wanted need needs needed try tries tried plan plans planned hope hopes hoped decide decides decided like likes liked love loves loved start starts started begin begins began seem seems seemed going used ought have has had able about agree agreed refuse refused promise promised learn learned learnt forget forgot remember remembered wish wished expect expected manage managed fail failed afford continue continued prefer preferred");
    this.AF = new Set((VOCAB.adjForms || "").split("|"));
    this.PSY = this.set("interest bore amaze excite surprise tire confuse annoy frighten worry embarrass disappoint satisfy exhaust shock terrify fascinate thrill relax depress encourage overwhelm puzzle charm please astonish delight frustrate irritate scare upset impress inspire amuse concern disgust exhaust horrify insult offend relieve stun");
    const p = (VOCAB.pos || "").split("|"); this.P = new Map(); ENTRIES.forEach((e, i) => { if (p[i] !== undefined && e.rank === i + 1) this.P.set(e.w, p[i]); });
  },
  pos(w) { return this.P.get(w) || ""; },
  /* 동사로 쓸 수 있는지 + 기본형 (went → go, lives → live, stopped → stop) */
  vInfo(l) {
    const c = [l], ex = VOCAB.exc && VOCAB.exc[l]; if (ex) c.push(ex);
    if (/ies$|ied$/.test(l)) c.push(l.slice(0, -3) + "y");
    if (/es$/.test(l)) c.push(l.slice(0, -2));
    if (/s$/.test(l)) c.push(l.slice(0, -1));
    if (/ed$/.test(l)) c.push(l.slice(0, -2), l.slice(0, -1));
    if (/ing$/.test(l)) c.push(l.slice(0, -3), l.slice(0, -3) + "e");
    const m = l.match(/^(.*?)([bcdfgklmnprstvz])\2(ed|ing)$/); if (m) c.push(m[1] + m[2]);
    for (const x of c) if (this.pos(x).includes("v")) return { v: true, base: x, infl: x !== l };
    return { v: false, base: c.find(x => MAP.has(x)) || l, infl: false };
  },
  tokens(s) {
    const out = [], re = /(?:Mr|Mrs|Ms|Dr|St|Jr|Sr|Prof|Mt)\.|\p{L}+(?:['’]\p{L}+)*(?:-\p{L}+)*|['’](?:m|re|s|ve|d|ll)(?!\p{L})|n['’]t(?!\p{L})|[0-9][0-9.,]*|[,;:—–]|[.!?…]+|["“”‘’()]/gu;
    const fixed = s.replace(/(\p{L}+)(n['’]t)(?!\p{L})/gu, "$1 $2").replace(/(\p{L}+)(['’](?:m|re|ve|d|ll))(?!\p{L})/gu, "$1 $2");
    let m; while ((m = re.exec(fixed))) out.push({ t: m[0], l: m[0].toLowerCase().replace(/’/g, "'") });
    return out;
  },
  /* 1단계: 기능어 */
  tag1(ts) {
    const P = this;
    ts.forEach((x, i) => {
      const l = x.l, prev = ts[i - 1], next = ts[i + 1], nl = next ? next.l : "";
      if (!/\p{L}/u.test(l)) { x.k = /^[,;:—–]$/.test(l) ? "PUN" : /^[0-9]/.test(l) ? "NUM" : "END"; return; }
      if (P.NEG.has(l)) x.k = "NEG";
      else if (P.MOD.has(l)) x.k = "MOD";
      else if (P.AUX.has(l)) x.k = "AUX";
      else if (P.COORD.has(l)) x.k = "CO";
      else if (l === "so") x.k = next && (nl === "that" || P.SUBJ.has(nl) || P.DET.has(nl)) && i > 0 ? "SUB" : "ADV";
      else if (l === "that") x.k = prev && (prev.k === "N") ? "REL" : next && (P.SUBJ.has(nl) || P.DET.has(nl) || P.OBJP.has(nl)) ? "SUB" : next && /^\p{L}/u.test(nl) && !P.AUX.has(nl) && !P.MOD.has(nl) && !P.PREP.has(nl) && i > 0 ? "DET" : "SP";
      else if (P.WHQ.has(l) && !P.SUB.has(l)) x.k = i === 0 ? "WH" : (prev && prev.k === "W" && /^(who|whom|whose|which)$/.test(l)) ? "REL" : "SUB";
      else if (P.SUB.has(l)) x.k = "SUB";
      else if (l === "to") x.k = "TO";
      else if (l === "like" && prev && (P.SUBJ.has(prev.l) || P.AUX.has(prev.l) || P.MOD.has(prev.l) || P.NEG.has(prev.l))) x.k = "W";   // I like / do you like
      else if (P.CPREP.has(l)) x.k = "CPREP";
      else if (P.PREP.has(l)) x.k = "PREP";
      else if (l === "her") x.k = next && /^\p{L}/u.test(nl) && ![P.SUBJ, P.OBJP, P.DET, P.PREP, P.CPREP, P.COORD, P.ADV, P.AUX, P.MOD, P.SUB, P.NEG].some(z => z.has(nl)) && nl !== "to" && nl !== "that" ? "DET" : "OP";
      else if (P.DET.has(l)) x.k = "DET";
      else if (P.SUBJ.has(l)) x.k = l === "there" && i > 0 && !(next && (P.AUX.has(nl) || P.MOD.has(nl))) ? "ADV" : "SP";
      else if (P.OBJP.has(l)) x.k = "OP";
      else if (P.ADV.has(l) || (/ly$/.test(l) && (this.pos(l) || this.pos(lemma(l))).startsWith("r"))) x.k = "ADV";
      else x.k = "W";
    });
  },
  /* 2단계: 내용어(동사·명사·형용사) — 앞뒤를 보고 판단 */
  tag2(ts) {
    const back = i => { let j = i - 1; while (j >= 0 && ts[j].k === "ADV") j--; return j; };   // 부사를 건너뛴 앞 단어
    ts.forEach((x, i) => {
      if (x.k !== "W") { x.lem = x.lem || x.l; return; }
      const l = x.l, vi = this.vInfo(l), own = this.pos(l), lem = vi.v ? vi.base : lemma(l), p = own || this.pos(lem) || "n";
      x.lem = lem;
      const j = back(i), pv = ts[j], pk = pv ? pv.k : "START", next = ts[i + 1], nk = next ? next.k : "END";
      const adj = p[0] === "a" || (p.includes("a") && !p.includes("n")), nounish = () => (adj && (nk === "W" || nk === "N")) ? "A" : adj && !p.includes("n") ? "A" : "N";
      let k;
      if (/^\p{Lu}/u.test(x.t) && i > 0 && pk !== "END") k = "N";                                   // 문장 중간 대문자 = 이름
      else if (pk === "MOD" || pk === "NEG" || (pk === "AUX" && vi.v)) { const be = ts.slice(0, i).reverse().find(y => /^(AUX|MOD)$/.test(y.k)); k = be && this.BE.has(be.l) && (own.startsWith("a") || (this.AF.has(l) && this.PSY.has(lem))) ? "A" : vi.v ? "V" : (adj ? "A" : "N"); }
      else if (pk === "AUX" && !vi.v) k = adj ? "A" : "N";
      else if (pk === "TO") { const pp = ts[back(j)]; k = vi.v && !vi.infl && (p[0] === "v" || (pp && (pp.k === "A" || this.TOV.has(pp.l)))) ? "V" : nounish(); }
      else if (/^(DET|PREP|CPREP|A|NUM|G)$/.test(pk)) k = /ing$/.test(l) && pk === "PREP" && vi.v ? "G" : nounish();
      else if (/^(SP|REL|WH)$/.test(pk) || (pk === "SUB" && /^(who|which|that)$/.test(pv.l)) || (pk === "N" && j === i - 1)) k = vi.v && (vi.infl || pk !== "N" || p[0] === "v") && !(pk === "N" && /ing$/.test(l)) ? "V" : adj ? "A" : "N";
      else if (/^(START|CO|SUB|PUN)$/.test(pk)) {
        if (vi.v && vi.infl && /(ed|s)$/.test(l) && pk === "CO") k = "V";                            // "and smiled"
        else if (pk === "START" && /^\p{Lu}/u.test(x.t) && !MAP.has(l)) k = "N";
        else if (pk === "START" && vi.v && !vi.infl && p[0] === "v" && /^(DET|OP|SP|PREP|TO|ADV|END)$/.test(nk)) k = "V";   // 명령문 "Take the bus"
        else if (pk === "START" && /^(V|AUX|MOD)$/.test(nk)) k = "N";
        else if (/ing$/.test(l) && vi.v) k = "G";
        else k = nounish();
      }
      else if (pk === "V" || pk === "OP") k = /ing$/.test(l) && vi.v && pk === "V" ? "G" : p[0] === "r" ? "ADV" : nounish();
      else k = nounish();
      x.k = k;
      if (k === "V" && x.l === lem && pk === "START" && /^(V|AUX|MOD)$/.test(nk)) x.k = "N";
    });
    // 관계사: 앞이 명사면 관계절(앞 명사 설명), 아니면 종속절
    ts.forEach((x, i) => {
      if (i > 0 && /^(who|whom|whose|which|that)$/.test(x.l) && /^(SUB|REL)$/.test(x.k)) x.k = ts[i - 1].k === "N" || (x.l !== "that" && ts[i - 1].k === "PUN" && ts[i - 2] && ts[i - 2].k === "N") ? "REL" : "SUB";
      else if (x.l === "that" && i > 0 && ts[i - 1].k === "V" && this.startsClause(ts, i - 1 + 0)) x.k = "SUB";   // think that money can …
    });
    // 이름 뒤 동사: "Harry looked" (앞이 N인데 2단계에서 N으로 판단된 경우 다시 확인)
    ts.forEach((x, i) => { if (x.k === "N" && i > 0 && ts[i - 1].k === "N" && /^\p{Lu}/u.test(ts[i - 1].t) && this.vInfo(x.l).infl && !/^\p{Lu}/u.test(x.t)) x.k = "V"; });
  },
  startsClause(ts, i) { const n = ts.slice(i + 1, i + 7); const v = n.findIndex(x => /^(V|MOD|AUX)$/.test(x.k)); return v > 0 && n.slice(0, v).some(x => /^(SP|N|DET|G)$/.test(x.k)) && !n.slice(0, v).some(x => /^(SUB|REL|CO)$/.test(x.k)); },
  /* 절 나누기: 주절 · 종속절 · 관계절 · 이어진 절 */
  analyze(s) {
    this.init();
    const ts = this.tokens(s); this.tag1(ts); this.tag2(ts);
    const segs = []; let cur = { kind: "main", t: [] }, mainV = false, resume = null, front = false;
    const push = k => { if (cur.t.length) segs.push(cur); cur = { kind: k, t: [] }; };
    ts.forEach((x, i) => {
      const finite = /^(MOD|AUX)$/.test(x.k) || (x.k === "V" && !(ts[i - 1] && /^(TO|AUX|MOD|NEG)$/.test(ts[i - 1].k)) && !(ts[i - 1] && ts[i - 1].k === "ADV" && ts[i - 2] && /^(AUX|MOD|NEG)$/.test(ts[i - 2].k)));
      if (cur.kind !== "main" && resume && cur.hasV && finite && !cur.t.some((y, k) => k === cur.t.length - 1 && /^(AUX|MOD|NEG)$/.test(y.k))) { push("main"); cur.cont = true; resume = null; }
      else if (cur.kind === "sub" && front && x.k === "PUN" && this.startsClause(ts, i)) { cur.t.push(x); x.r = ""; push("main"); cur.cont = segs.some(z => z.kind === "main"); front = false; return; }
      else {
        const isB = x.k === "SUB" || x.k === "REL" || (x.k === "CPREP" && this.startsClause(ts, i)) || (x.k === "CO" && this.startsClause(ts, i));
        if (isB) {
          if (x.k === "CPREP") x.k = "SUB";
          const kind = x.k === "REL" ? "rel" : x.k === "CO" ? "co" : "sub";
          if (i === 0 && kind === "sub") { cur.kind = "sub"; front = true; }
          else { const embed = cur.kind === "main" && !cur.hasV && cur.t.length; push(kind); if (embed) resume = true; }
        }
      }
      if (finite || x.k === "V") cur.hasV = true;
      cur.t.push(x);
    });
    if (cur.t.length) segs.push(cur);
    // 역할: 주절 조각들은 이어서 한 번에
    const main = segs.filter(z => z.kind === "main");
    if (main.length) this.roles({ kind: "main", t: main.flatMap(z => z.t) });
    segs.filter(z => z.kind !== "main").forEach(z => this.roles(z));
    return segs;
  },
  roles(c) {
    const t = c.t, is = (x, re) => x && re.test(x.k);
    let i = 0;
    while (i < t.length && is(t[i], /^(SUB|REL|CO|CPREP)$/)) { t[i].r = "J"; i++; }
    if (t[i] && is(t[i], /^(PREP|CPREP|TO)$/)) { const cm = t.findIndex((x, k) => k > i && x.k === "PUN"); if (cm > 0 && !t.slice(i, cm).some(x => /^(V|MOD|AUX)$/.test(x.k))) for (; i <= cm; i++) t[i].r = t[i].k === "PUN" ? "" : "M"; }
    while (t[i] && is(t[i], /^(ADV|NEG)$/)) { t[i].r = "M"; i++; }
    if (t[i] && t[i].k === "WH") { t[i].r = "J"; i++; }
    let v = t.findIndex((x, k) => k >= i && /^(V|MOD|AUX)$/.test(x.k));
    if (v < 0) { t.forEach(x => { if (x.r === undefined) x.r = /^(PUN|END)$/.test(x.k) ? "" : "M"; }); return; }
    let e, k, seen = 0, cop;
    if (v === i && /^(AUX|MOD)$/.test(t[v].k) && t[v + 1] && /^(SP|OP|DET|N|A)$/.test(t[v + 1].k) && t.slice(v + 2).some(x => x.k === "V")) {
      // 의문문: Do you want …? → 조동사 + 주어 + 동사
      t[v].r = "V"; let s2 = v + 1; while (t[s2] && !/^(V|AUX|MOD|NEG|ADV)$/.test(t[s2].k)) { t[s2].r = "S"; s2++; }
      while (t[s2] && /^(NEG|ADV)$/.test(t[s2].k)) { t[s2].r = "M"; s2++; }
      e = t[s2] && /^(V|AUX)$/.test(t[s2].k) ? this.vgroup(t, s2) : v;
    } else {
      for (let k2 = i; k2 < v; k2++) t[k2].r = /^(PUN|END)$/.test(t[k2].k) ? "" : "S";
      e = this.vgroup(t, v);
    }
    k = e + 1; cop = this.copAt(t, e);
    const there = t[v - 1] && t[v - 1].l === "there" && t[v - 1].r === "S" && this.BE.has(t[v].l);
    if (there) { t[v - 1].r = "M"; cop = false; }   // There is/are + 진짜 주어
    while (k < t.length) {
      const x = t[k];
      if (/^(PUN|END)$/.test(x.k)) { x.r = ""; k++; continue; }
      if (x.k === "CO" && t[k + 1] && /^(V|MOD|AUX)$/.test(t[k + 1].k)) { x.r = "J"; e = this.vgroup(t, k + 1); k = e + 1; seen = 0; cop = this.copAt(t, e); continue; }
      if (/^(PREP|CPREP)$/.test(x.k) || (x.k === "TO" && !is(t[k + 1], /^V$/))) {
        x.r = "M"; k++;
        k = this.np(t, k, "M");
        continue;
      }
      if (/^(ADV|NEG)$/.test(x.k)) { x.r = "M"; k++; continue; }
      const role = there && !seen ? "S" : cop && !seen ? "C" : "O";
      if (x.k === "TO") { x.r = role; k++; while (t[k] && /^(V|DET|A|N|NUM|OP|SP|G|ADV)$/.test(t[k].k)) { t[k].r = role; k++; } seen++; continue; }
      if (/^(OP|SP)$/.test(x.k)) { x.r = role; k++; seen++; continue; }
      if (/^(DET|A|N|NUM|G|W)$/.test(x.k)) { k = this.np(t, k, role); seen++; continue; }
      x.r = "M"; k++;
    }
  },
  /* 명사 덩어리: a very large mustache · a big, beefy man */
  np(t, k, role) {
    const inNp = j => t[j] && (/^(DET|A|N|NUM|G|W|OP|SP)$/.test(t[j].k)
      || (t[j].k === "ADV" && t[j + 1] && /^(A|DET|N)$/.test(t[j + 1].k))
      || (t[j].k === "PUN" && t[j].l === "," && t[j - 1] && t[j - 1].k === "A" && t[j + 1] && /^(A|ADV)$/.test(t[j + 1].k)));
    const start = k;
    while (inNp(k)) { if (k > start && /^(OP|SP)$/.test(t[k].k)) break; t[k].r = t[k].k === "PUN" ? role : role; k++; if (/^(OP|SP)$/.test(t[k - 1].k)) break; }
    return k;
  },
  vgroup(t, v) {
    let e = v;
    for (let k = v; k <= e; k++) t[k].r = "V";
    while (t[e + 1] && (/^(V|MOD|AUX|NEG)$/.test(t[e + 1].k) || (t[e + 1].k === "ADV" && t[e + 2] && /^(V|AUX)$/.test(t[e + 2].k)))) { e++; t[e].r = t[e].k === "ADV" ? "M" : "V"; }
    if (t[e + 1] && t[e + 1].k === "TO" && t[e + 2] && t[e + 2].k === "V" && this.TOV.has(t[e].l)) { t[e + 1].r = "V"; t[e + 2].r = "V"; e += 2; }
    t[v].r = "V";
    return e;
  },
  copAt(t, e) { for (let k = e; k >= 0 && (t[k].r === "V" || t[k].r === "M"); k--) if (/^(V|AUX)$/.test(t[k].k)) return this.COP.has(t[k].l) || this.COP.has(t[k].lem || ""); return false; },
  ROLE: { S: ["주어", "s"], V: ["동사", "v"], O: ["목적어", "o"], C: ["보어", "c"], M: ["수식어", "m"], J: ["이음말", "j"] },
  KIND: { main: "주절", sub: "종속절", rel: "관계절 · 앞 명사 설명", co: "이어진 절" },
  html(s) {
    let segs;
    try { segs = this.analyze(s); } catch (e) { return `<div class="muted">이 문장은 분석하지 못했어요</div>`; }
    const join = w => w.join(" ").replace(/ (['’](?:m|re|s|ve|d|ll)|n['’]t)(?!\p{L})/gu, "$1").replace(/ ([,.;:!?…”’)])/g, "$1").replace(/([“‘(]) /g, "$1");
    const chunk = c => { const out = []; let cur = null; for (const x of c.t) { const r = x.r || ""; if (cur && cur.r === r) cur.w.push(x.t); else { cur = { r, w: [x.t] }; out.push(cur); } } return out; };
    const body = segs.map(c => `<div class="ps-cl ${c.kind}"><span class="ps-kind">${c.cont ? "주절 (이어서)" : this.KIND[c.kind]}</span>${chunk(c).map(ch => ch.r ? `<span class="ps ${this.ROLE[ch.r][1]}"><b>${this.ROLE[ch.r][0]}</b>${esc(join(ch.w))}</span>` : `<span class="ps-p">${esc(join(ch.w))}</span>`).join(" ")}</div>`).join("");
    const mt = segs.filter(c => c.kind === "main").flatMap(c => c.t);
    const pick = r => join(mt.filter(x => x.r === r).map(x => x.t));
    const sk = ["S", "V", "C", "O"].map(r => pick(r) ? `${this.ROLE[r][0]} <b>${esc(pick(r))}</b>` : "").filter(Boolean).join(" → ");
    return `<div class="ps-wrap">${body}</div>${sk ? `<div class="ps-sum">뼈대: ${sk}</div>` : ""}
      <div class="ps-legend">${Object.values(this.ROLE).map(([n, c]) => `<span class="ps ${c}"><b>${n}</b></span>`).join("")}</div>`;
  }
};

/* =====================================================================
   계정 동기화 (웹 버전에서 로그인 상태): 아는 단어 표시 + 읽은 시간·완독 기록
   ===================================================================== */
const StudySync = {
  ref: null, timer: null, writing: false,
  async start(db, uid) {
    try {
      this.ref = db.doc("data/users/" + uid + "/study");
      const d = await this.ref.get();
      if (d.exists) {
        const r = JSON.parse(JSON.stringify(d.data()));
        for (const [w, x] of Object.entries(r.known || {})) if (!ST.known[w] || (ST.known[w].t || 0) < (x.t || 0)) ST.known[w] = x;
        for (const [k, devs] of Object.entries(r.days || {})) { const loc = ST.stats.days[k] = ST.stats.days[k] || {}; for (const [dv, x] of Object.entries(devs)) { const l = loc[dv] = loc[dv] || { s: 0, w: 0 }; l.s = Math.max(l.s || 0, x.s || 0); l.w = Math.max(l.w || 0, x.w || 0); } }
        for (const [id, x] of Object.entries(r.books || {})) { const b = ST.book(id); b.s = Math.max(b.s || 0, x.s || 0); if (x.done && !b.done) b.done = x.done; }
        local.set("vocab.known.v1", ST.known); local.set("vocab.ebstats.v1", ST.stats);
        if (S.tab === "ebook") EB.mode === "read" ? ST.refreshMarks() : renderEbook();
      }
      this.push();
    } catch (e) { this.ref = null; }
  },
  push() {
    if (!this.ref) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(async () => {
      if (this.writing) return this.push();
      this.writing = true;
      const books = {}; for (const [id, b] of Object.entries(ST.stats.books)) books[id] = { s: b.s || 0, done: b.done || 0 };
      try { await this.ref.set({ known: ST.known, days: ST.stats.days, books, updatedAt: Date.now() }); } catch (e) {}
      this.writing = false;
    }, 3000);
  }
};

/* ===================== 이벤트 ===================== */
document.addEventListener("change", ev => {
  if (ev.target.id === "stLv") { settings.ebLv = +ev.target.value; saveSettings(); ST.refreshMarks(); if (EB.book) ST.coverage(EB.book.id, EB.paras, true); }
});
document.addEventListener("click", ev => {
  // 따라 읽기·문장 구조 모드: 문장의 빈 곳(띄어쓰기·문장부호)을 눌러도 문장 고르기
  if (ST.mode && S.tab === "ebook" && EB.mode === "read" && !ev.target.closest("[data-act],.kom")) {
    const s = ev.target.closest("#reader .sent"); if (s) { ST.pick(s); return; }
  }
  const el = ev.target.closest("[data-act^=st-]"); if (!el) return;
  const d = el.dataset;
  switch (d.act) {
    case "st-unk": settings.ebUnk = !settings.ebUnk; saveSettings(); renderReader(); break;
    case "st-panel": { const p = d.p; ST.closeModal(); ST.panel = ST.panel === p ? null : p; if (S.tab === "ebook" && EB.mode === "read") renderReader(); window.scrollTo({ top: 0, behavior: "smooth" }); break; }
    case "st-add": { const w = d.w, c = el.closest("[data-ctx]"); if (!wb[w]) { addWord(w, c ? c.dataset.ctx : "", { book: EB.book.id, bt: EB.book.title }); toast(`'${w}' 단어장에 담았어요`); } ST.refreshMarks(); break; }
    case "st-addall": { const list = ST.pageUnk().filter(x => !wb[x.w]); list.forEach(x => { wb[x.w] = { w: x.w, ctx: x.ctx, at: Date.now(), known: false, book: EB.book.id, bt: EB.book.title }; }); saveWb(); refreshSaved(); ST.refreshMarks(); toast(`${list.length}개 단어를 담았어요`); break; }
    case "st-known": {
      const w = d.w, yes = d.v === undefined ? true : d.v === "1";
      ST.setKnown(w, yes); toast(yes ? `'${w}' 아는 단어로 표시했어요` : `'${w}' 모르는 단어로 표시했어요`, "되돌리기", () => ST.setKnown(w, !yes));
      if (POP && POP.w === w) renderPop(null);
      break;
    }
    case "st-rate": settings.rate = Math.round(Math.min(1.4, Math.max(0.5, settings.rate + (+d.d) * 0.1)) * 10) / 10; saveSettings();
      $("#rate").value = settings.rate; $("#rateVal").textContent = settings.rate.toFixed(1) + "x"; $("#stRate").textContent = settings.rate.toFixed(1) + "x"; break;
    case "st-mode": TTS.stop(); RD.menu = false; ST.clearRec(); ST.mode = ST.mode === d.m ? null : d.m; ST.sel = -1; renderReader(); break;
    case "st-sent": { const n = ST.sents().length; if (!n) break; if (ST.sel >= 0 && ST.sel + (+d.d) >= n && !EB.atEnd) { rdFlip(1); ST.sel = 0; } else ST.sel = Math.min(Math.max(ST.sel + (+d.d), 0), n - 1); ST.clearRec(); ST.redock(); const s = ST.sents()[ST.sel]; if (ST.mode === "shadow") ST.play(); break; }
    case "st-play": ST.play(); break;
    case "st-rec": ST.rec(); break;
    case "st-mine": ST.mine(); break;
    case "st-both": ST.play(() => setTimeout(() => ST.mine(), 300)); break;
    case "st-check": settings.ebCheck = !settings.ebCheck; saveSettings(); renderReader(); break;
    case "st-und": ST.setUnd(d.p, +d.v); break;
    case "st-jump": ST.jump(+d.p); break;
    case "st-quiz": {
      const id = EB.book && EB.book.id;
      if (id && !ST.ctxPool(id).length) { toast(ST.ctxPool().length ? "이 책에서 담은 단어가 아직 없어서 단어장 전체 문장으로 낼게요" : "읽다가 단어를 담으면 그 문장으로 퀴즈가 나와요"); if (!ST.ctxPool().length) break; ST.startQuiz(null); break; }
      ST.startQuiz(id); break;
    }
    case "st-close": ST.closeModal(); break;
  }
});
