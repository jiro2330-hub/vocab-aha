"use strict";
/* =====================================================================
   단서(옛 이름: 영단어 아하!) — 앱 코드
   데이터:
     data/index.js   표제어 2만 개 (빈도순, 발음)
     data/en-XX.js   WordNet 영어 뜻 (필요할 때 불러옴)
     data/ko-XXX.js  한국어 뜻·예문 간단판 (빈도순으로 계속 추가)
     words.js        상세판 (뜻별 느낌·아하 그림·어원·예문 5개 이상)
   ===================================================================== */
const CATS = [["all","전체"],["talk","회화"],["toeic","토익"],["elem","초등"],["mid","중등"],["high","고등"]];
/* 분류는 공개 단어 목록 기준 (data/cats.js, _build/build_cats.py):
   회화 = 영화·드라마 자막 빈도 상위 3,000 / 토익 = TOEIC Service List
   초등·중등·고등 = 2022 개정 영어과 교육과정 기본 어휘 (*·**·표시 없음) */
const CATMAP = Object.create(null);
for (const [k, v] of Object.entries((window.VOCAB && VOCAB.catWords) || {}))
  for (const w of v.split(" ")) (CATMAP[w] = CATMAP[w] || []).push(k);
const CAT_NAME = Object.fromEntries(CATS);
const LV = { 1: "입문", 2: "기초", 3: "중급", 4: "상급", 5: "고급" };
const LVS = [["all", "전체 단계"], ["1", "1단계 입문"], ["2", "2단계 기초"], ["3", "3단계 중급"], ["4", "4단계 상급"], ["5", "5단계 고급"], ["12", "1~2단계"], ["123", "1~3단계"], ["45", "4~5단계"]];
const TIERS = [["all","전체 2만"],["1000","필수 1,000"],["3000","필수 3,000"],["5000","핵심 5,000"],["10000","중급 1만"]];
const $ = s => document.querySelector(s);
const MOBILE_MQ = "(max-width:820px), (pointer:coarse) and (max-width:1400px)";
const TABLET_MQ = "(pointer:coarse) and (min-width:600px) and (min-height:600px) and (max-width:1400px)";
const isMobile = () => matchMedia(MOBILE_MQ).matches;

/* ===================== 표제어 ===================== */
const ENTRIES = VOCAB.index.split("\n").map((line, i) => {
  const [w, ipa, z] = line.split("\t");
  return { w, ipa, zipf: +z, rank: i + 1, lv: VOCAB.levels ? +VOCAB.levels[i] || 0 : 0 };
});
const MAP = new Map(ENTRIES.map(e => [e.w, e]));
function ensureEntry(w) {
  let e = MAP.get(w);
  if (!e) { e = { w, ipa: "", zipf: 0, rank: null }; ENTRIES.push(e); MAP.set(w, e); }
  return e;
}
const DICT = {};
WORDS.forEach(d => {
  DICT[d.w] = d;
  const e = ensureEntry(d.w);
  e.detail = d;
  if (d.ipa) e.ipa = d.ipa;
});
function applyDetail() {
  for (const w in VOCAB.detail) {
    const d = Object.assign({ w }, VOCAB.detail[w]);
    DICT[w] = d;
    const e = ensureEntry(w); e.detail = d; e._s = null;
  }
}
function applyKo() {
  for (const w in VOCAB.ko) { const e = ensureEntry(w); e.ko = VOCAB.ko[w]; e._s = null; }
}

/* 뜻 정보 (상세판 > 간단판 > 없음) */
// 원고 작성용 꼬리표(사실 중심·최핵심·뜻만·중립 등)는 화면에서 뺌 — 분야 표시(의학·종교 등)와 ⚠️는 남김
const TAG_RE = /\s*(?:—\s*)?(?:최*핵심(?:\s*구별)?|사실\s*중심|뜻만|중립)(?=\s*(?:[—,]|$|최*핵심|사실|뜻만))\s*/g;
function cleanKo(k) {
  if (!k || !/[핵사뜻중]/.test(k)) return k;
  return k.replace(/\(([^()]*)\)/g, (m, inner) => {
    const t = inner.replace(TAG_RE, " ").replace(/\s*[—,]\s*(?=[—,]|$)/g, "").replace(/^\s*[—,]\s*/, "").replace(/\s{2,}/g, " ").trim();
    return t ? `(${t})` : "";
  }).replace(/\s{2,}/g, " ").replace(/^\s+|\s+$/g, "").replace(/^;\s*/, "");
}
function senses(e) {
  if (!e) return null;
  if (e._s) return e._s;
  if (e.detail) e._s = e.detail.senses.map(x => ({ ...x, ko: cleanKo(x.ko) }));
  else if (!e.ko && e.lite) e._s = [{ pos: e.lite.pos, ko: e.lite.ko, main: true, ex: [], lite: true }];
  else if (e.ko) e._s = e.ko.s.map((x, i) => ({ pos: x[0], ko: x[1], main: i === 0, ex: x[2] ? [[x[2], x[3] || ""]] : [] }));
  else return null;
  return e._s;
}
const hasKo = e => !!(e && (e.detail || e.ko || e.lite));
function mainKo(e) { const s = senses(e); if (!s) return ""; return (s.find(x => x.main) || s[0]).ko; }
// 목록·팝업용 짧은 뜻: 첫 ';' 앞까지, 긴 괄호 설명·⚠️ 주의문 빼고 40자 안쪽
function shortKo(k) {
  if (!k) return k;
  let t = k.split(/;\s*/)[0];
  while ((t.match(/\(/g) || []).length > (t.match(/\)/g) || []).length) t = t.slice(0, t.lastIndexOf("("));
  for (let i = 0; i < 3; i++) t = t.replace(/\(([^()]*)\)/g, (m, inner) => inner.length > 14 || /\d{3}|⚠️|—/.test(inner) ? "" : m);
  t = t.replace(/⚠️.*$/, "").replace(/\s{2,}/g, " ").replace(/[\s,·—]+$/, "").trim();
  if (!t) t = k.replace(/\([^()]*\)/g, "").split(/;\s*/)[0].trim();
  return t.length > 40 ? t.slice(0, 39) + "…" : t;
}
// 화면에 쓸 짧은 뜻: 빌드 때 만든 q(낱말 중간에서 자르지 않음)가 있으면 그것
const briefKo = x => x ? x.q || shortKo(x.ko) : "";
const mainBrief = e => { const s = senses(e); return s ? briefKo(s.find(x => x.main) || s[0]) : ""; };
const realSenses = e => (senses(e) || []).filter(x => !x.ref);   // '비슷한 말 구분' 칸은 뜻으로 세지 않음
/* 긴 아하 설명에서 앞부분(①·발음·혼동 안내가 나오기 전까지)만. 나머지는 '더 보기' */
function ahaCut(a) {
  if (!a) return ["", ""];
  const at = a.search(/\s(?=①|발음|철자|혼동|구분|비교|영·미|콩글리시|문화|형용사 |명사 |동사 |부사 |반대 )/); let h = at > 14 ? a.slice(0, at) : a;
  if (h.length > 130) { const m = h.slice(0, 130).match(/^[\s\S]*[.!?](?=\s|$)/); if (m && m[0].length > 24 && (m[0].match(/\(/g) || []).length === (m[0].match(/\)/g) || []).length && (m[0].match(/"/g) || []).length % 2 === 0) h = m[0]; }
  h = h.trim(); return a.length - h.length < 30 ? [a, ""] : [h, a.slice(h.length).trim()];
}
const ahaHtml = (a, w) => { const [h, t] = ahaCut(a); return rich(h, w) + (t ? `<span class="aha-rest" hidden> ${rich(t, w)}</span><button class="more-txt" data-act="aha-more">더 보기</button>` : ""); };
function allKo(e) { const s = senses(e); return s ? s.map(x => x.ko).join(" / ") : ""; }
function exOf(e) { const s = senses(e); return s ? s.flatMap(x => x.ex) : []; }
function catsOf(e) { return CATMAP[e.w] || []; }
function lvOf(e) { if (e.lv) return e.lv; const r = e.rank || 99999; return r <= 1000 ? 1 : r <= 2500 ? 2 : r <= 5000 ? 3 : r <= 10000 ? 4 : 5; }
function freqInfo(e) {
  const r = e.rank || 999999;
  const b = r <= 1000 ? [5, "매일 쓰는 필수 단어"] : r <= 3000 ? [4, "주로 쓰는 단어"] :
            r <= 6000 ? [3, "자주 쓰는 편"] : r <= 12000 ? [2, "글·시험에서 주로 쓰는 단어"] : [1, "드물게 쓰는 단어"];
  return { stars: b[0], label: b[1], hot: r <= 3000, rank: e.rank };
}
const starStr = n => "★".repeat(n) + "☆".repeat(5 - n);

/* ===================== 파일 불러오기 ===================== */
const loaded = {};
function loadScript(src) {
  if (loaded[src]) return loaded[src];
  return loaded[src] = new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = src; s.onload = res; s.onerror = () => { delete loaded[src]; rej(new Error(src)); };
    document.head.appendChild(s);
  });
}
const enChunk = e => e.rank ? `data/en-${String(Math.floor((e.rank - 1) / 2000)).padStart(2, "0")}.js` : null;
async function loadEn(e) { const f = enChunk(e); if (f) { try { await loadScript(f); } catch (x) {} } return VOCAB.en[e.w] || []; }
// 첫 화면은 가벼운 색인(lite.js, 약 0.8MB)만 받고, 상세판 묶음(약 37MB)은 필요한 단어의 묶음만 받음 (2026-12-19)
function applyLite() {
  const L = VOCAB.lite || {};
  for (const w in L) { const e = ensureEntry(w); const x = L[w]; e.lite = { ko: x[0], pos: x[1], p: x[2], emo: x[3] || "", n: x[4], h: x[5] || 0, f: x[6] || 0 }; if (!e.detail) e._s = null; }
}
const detailFile = p => "data/detail-p" + String(p).padStart(2, "0") + ".js";
function needDetail(list, again) {
  // list: 단어 항목 배열. 상세판이 아직 없는 묶음만 받아서 다 받으면 again()으로 다시 그림
  const ps = [...new Set((list || []).filter(e => e && e.lite && !e.detail).map(e => e.lite.p))];
  if (!ps.length) return false;
  Promise.all(ps.map(p => loadScript(detailFile(p)).catch(() => {}))).then(() => { applyDetail(); if (again) again(); });
  return true;
}
let allKoLoaded = false, koSearchWait = false;
async function loadBoot() {
  try { await loadScript("data/ko-files.js"); } catch (e) {}
  await Promise.all([loadScript("data/lite.js").catch(() => {}), ...(VOCAB.koFiles || []).map(f => loadScript("data/" + f).catch(() => {}))]);
  applyKo(); applyLite();
}
async function loadAllKo() {
  if (allKoLoaded) return; allKoLoaded = true;
  try { await loadScript("data/ko-files.js"); } catch (e) {}
  try { await loadScript("data/detail-files.js"); } catch (e) {}
  const all = [...(VOCAB.koFiles || []), ...(VOCAB.detailFiles || [])];
  await Promise.all(all.map(f => loadScript("data/" + f).catch(() => {})));
  applyKo(); applyDetail();
}

/* ===================== 저장소 (이 기기 + Claude 계정 동기화) ===================== */
const local = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
let wb = local.get("vocab.wordbook.v1", {});
const settings = Object.assign({ voice: "", rate: 0.9, clickSpeak: true }, local.get("vocab.settings.v1", {}));
const saveSettings = () => local.set("vocab.settings.v1", settings);
function saveWb() { local.set("vocab.wordbook.v1", wb); Sync.push(); }

function setSyncState(s) {
  const map = {
    local:   ["이 기기", "단어장이 이 기기(브라우저)에만 저장됩니다. Claude에서 열면 PC·폰이 자동으로 동기화돼요."],
    connect: ["연결 중", "계정 저장소에 연결하는 중입니다."],
    cloud:   ["동기화", "단어장이 내 Claude 계정에 저장되어 PC·폰에서 똑같이 보입니다."],
    offline: ["오프라인", "계정 저장소에 연결하지 못했어요. 이 기기에 먼저 저장하고, 연결되면 다시 맞춥니다."]
  };
  const sy = $("#sync");
  if (sy) { sy.textContent = map[s][0]; sy.classList.toggle("cloud", s === "cloud"); }
  $("#syncNote").textContent = NATIVE ? "단어장은 이 기기에만 저장돼요." : map[s][1];
}
const Sync = {
  mode: "local", ref: null, writing: false, dirty: false, timer: null,
  async init() {
    if (!window.claude || typeof window.claude.use !== "function") return;
    try {
      const [db, user] = await Promise.all([claude.use("db"), claude.use("user")]);
      if (!db || !user) return;
      const id = await user.id();
      if (!id) return;
      this.ref = db.doc("data/users/" + id + "/vocab");
      EBSync.start(db, id);
      StudySync.start(db, id);
      SrsSync.start(db, id);
      setSyncState("connect");
      let first = true;
      const timeout = setTimeout(() => { if (first) setSyncState("offline"); }, 10000);
      this.ref.onSnapshot(snap => {
        if (snap.metadata.hasPendingWrites || snap.metadata.fromCache) return;
        const remote = snap.exists ? JSON.parse(JSON.stringify(snap.data().words || {})) : {};
        if (first) {
          first = false; clearTimeout(timeout); this.mode = "cloud"; setSyncState("cloud");
          let changed = !snap.exists;
          for (const k in wb) if (!remote[k]) { remote[k] = wb[k]; changed = true; }
          wb = remote; local.set("vocab.wordbook.v1", wb); refreshSaved();
          if (changed) this.push();
          return;
        }
        if (this.dirty || this.writing) return;
        wb = remote; local.set("vocab.wordbook.v1", wb); refreshSaved();
      }, err => {
        clearTimeout(timeout); this.mode = "local";
        setSyncState(err && err.code === "unavailable" ? "offline" : "local");
      });
    } catch (e) {}
  },
  push() {
    if (this.mode !== "cloud") return;
    this.dirty = true; clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), 500);
  },
  async flush() {
    if (this.writing || !this.dirty) return;
    this.writing = true; this.dirty = false;
    try { await this.ref.set({ words: wb, updatedAt: Date.now() }); }
    catch (e) {
      if (e && e.code === "unavailable") { this.dirty = true; setTimeout(() => this.flush(), 1500 + Math.random() * 1500); }
      else if (e && e.code === "quota_exceeded") toast("계정 저장 공간이 가득 찼어요. 외운 단어를 정리해 주세요.");
      else { this.mode = "local"; setSyncState("offline"); }
    }
    this.writing = false;
    if (this.dirty) this.flush();
  }
};

/* ===================== 유틸 ===================== */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* 변화형 → 기본형 */
function lemma(raw) {
  let w = raw.toLowerCase().replace(/’/g, "'");
  if (w.endsWith("'s")) w = w.slice(0, -2);
  if (w.includes("'")) { // 줄임말: don't→do, can't→can, won't→will, I'm→i, you're→you
    const SP = { "won't": "will", "can't": "can", "shan't": "shall", "ain't": "be" };
    if (SP[w]) return SP[w];
    w = w.endsWith("n't") ? w.slice(0, -3) : w.split("'")[0];
  }
  const ex = VOCAB.exc[w];
  if (ex && MAP.has(ex)) { const a = MAP.get(ex), b = MAP.get(w); if (!b || (a.rank || 1e9) < (b.rank || 1e9)) return ex; }
  if (MAP.has(w)) return w;
  const c = [];
  if (w.endsWith("ies") || w.endsWith("ied")) c.push(w.slice(0, -3) + "y");
  if (w.endsWith("ves")) c.push(w.slice(0, -3) + "f", w.slice(0, -3) + "fe");
  if (w.endsWith("es")) c.push(w.slice(0, -2));
  if (w.endsWith("s")) c.push(w.slice(0, -1));
  if (w.endsWith("ed")) c.push(w.slice(0, -2), w.slice(0, -1));
  if (w.endsWith("ing")) c.push(w.slice(0, -3), w.slice(0, -3) + "e");
  if (w.endsWith("ier") || w.endsWith("iest")) c.push(w.replace(/i(er|est)$/, "y"));
  if (w.endsWith("er")) c.push(w.slice(0, -2), w.slice(0, -1));
  if (w.endsWith("est")) c.push(w.slice(0, -3), w.slice(0, -2));
  if (w.endsWith("ly")) c.push(w.slice(0, -2));
  const m = w.match(/^(.*?)([bcdfgklmnprstvz])\2(ed|ing|er|est)$/);
  if (m) c.push(m[1] + m[2]);
  for (const x of c) if (MAP.has(x)) return x;
  return w;
}

const TOK_RE = /[A-Za-z]+(?:['’][A-Za-z]+)*(?:-[A-Za-z]+)*/g;
function tok(text, hl) {
  text = String(text);
  let out = "", last = 0;
  text.replace(TOK_RE, (m, off) => {
    out += esc(text.slice(last, off));
    const lw = hl && m.toLowerCase() === hl ? hl : lemma(m);   // fitting처럼 fit의 변화형이기도 한 표제어
    const cls = ["tok"];
    if (wb[lw]) cls.push("saved");
    if (hl && lw === hl) cls.push("hl");
    out += `<span class="${cls.join(" ")}" data-w="${esc(lw)}">${esc(m)}</span>`;
    last = off + m.length;
    return m;
  });
  return out + esc(text.slice(last));
}
function rich(text, hl) {
  return String(text).split(/\*([^*]+)\*/).map((s, i) => i % 2 ? `<i class="orig">${esc(s)}</i>` : tok(s, hl)).join("");
}

let toastTimer;
/* 스토어 앱(Capacitor) 안에서 열렸는지. 웹에서는 항상 false */
const NATIVE = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform() && Capacitor.Plugins);
// 스토어 앱에서 파일 내보내기: 임시 파일을 만들고 폰의 공유 창을 띄움(드라이브·메일·파일 앱에 저장). 취소하면 false
async function nativeSave(name, text) {
  const { Filesystem, Share } = Capacitor.Plugins;
  const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: "CACHE", encoding: "utf8" });
  try { await Share.share({ title: name, files: [uri] }); return true; }
  catch (e) { if (/cancel/i.test((e && e.message) || "")) return false; throw e; }
}
function toast(msg, actLabel, fn) {
  const t = $("#toast");
  t.innerHTML = `<span>${esc(msg)}</span>${actLabel ? `<button>${esc(actLabel)}</button>` : ""}`;
  if (actLabel) t.querySelector("button").onclick = () => { fn(); t.classList.remove("show"); };
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 3000);
}

/* ===================== 음성 ===================== */
const TTS = {
  /* 스토어 앱(Capacitor)으로 포장하면 @capacitor-community/text-to-speech로 폰에 내려받은 고음질 목소리까지 씀. 웹에서는 nat이 없어 예전 방식 그대로 */
  nat: window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform() && Capacitor.Plugins ? Capacitor.Plugins.TextToSpeech || null : null,
  run: 0, raw: null,
  ok: "speechSynthesis" in window || !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform() && Capacitor.Plugins && Capacitor.Plugins.TextToSpeech),
  voices: [],
  /* 장난 목소리·옛날 기계음은 빼고, 자연스러운 순서로 정렬 */
  FUN: /albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|fred|good news|hysterical|jester|junior|kathy|organ|pipe|princess|ralph|superstar|trinoids|whisper|wobble|zarvox|bruce|agnes|vicki|victoria|novelty|espeak/i,
  OLD: /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b|eloquence/i,
  score(v) {
    const n = v.name + " " + v.voiceURI; let p = 0;
    if (/^[a-z]{2,3}[-_][a-z]{2,3}[-_]/i.test(v.voiceURI || v.name) && /-(local|network)$|-language$/i.test(n.trim())) return (/network/i.test(n) ? navigator.onLine === false ? 5 : 72 : /-language$/i.test(n.trim()) ? 60 : 66) + (/^en[-_]US/i.test(v.lang) ? 12 : /^en[-_]GB/i.test(v.lang) ? 8 : 0);   // 안드로이드 Google 음성: 인터넷 > 내려받은 것
    if (/natural|neural/i.test(n)) p += 100; else if (/premium/i.test(n)) p += 90; else if (/enhanced/i.test(n)) p += 80; else if (/siri/i.test(n)) p += 75;
    else if (/google/i.test(n)) p += 70; else if (/samantha|\bava|\balex\b|allison|susan|zoe|nicky|aaron|evan|joelle|noelle|nathan|tom\b/i.test(n)) p += 50; else if (/daniel|serena|kate|karen|moira|tessa|arthur|martha|catherine|gordon/i.test(n)) p += 40;
    if (/^en[-_]US/i.test(v.lang)) p += 12; else if (/^en[-_]GB/i.test(v.lang)) p += 8;
    if (/aria|jenny|ava\b|emma|andrew|brian/i.test(n)) p += 3;
    return p;
  },
  async loadNative() {   // 번호(idx)는 폰이 준 목록의 순서. 설정에서 목소리를 받고 돌아오면 다시 읽음
    try { this.raw = (await this.nat.getSupportedVoices()).voices.map((v, idx) => ({ name: /-(local|network|language)$/i.test(v.voiceURI || "") ? v.voiceURI : v.name, lang: v.lang, voiceURI: v.voiceURI || "", idx })); } catch (e) { this.raw = []; }
    if (!this.raw.length && (this.tries = (this.tries || 0) + 1) < 8) setTimeout(() => this.loadNative(), 500);   // 안드로이드는 음성 엔진이 켜지는 데 잠깐 걸림
    this.fill();
  },
  load() { if (!this.ok) return; if (this.nat) this.loadNative(); else this.fill(); },
  fill() {
    const seen = new Set();
    this.voices = (this.nat ? this.raw || [] : speechSynthesis.getVoices()).filter(v => /^en(-|_|$)/i.test(v.lang) && !this.FUN.test(v.name) && !this.OLD.test(v.name) && !/eloquence|speech\.synthesis\.voice\.(?!compact)[A-Z]/.test(v.voiceURI) && !seen.has(v.name + v.lang) && seen.add(v.name + v.lang))
      .sort((a, b) => this.score(b) - this.score(a)).slice(0, 6);
    const sel = $("#voiceSel"), nat = { US: "미국", GB: "영국", AU: "호주", IE: "아일랜드", IN: "인도", ZA: "남아공", CA: "캐나다" };
    const best = this.voices[0], cnt = {};
    const label = v => { const c = nat[v.lang.slice(3, 5).toUpperCase()] || v.lang; if (!/-(local|network|language)$/i.test(v.name)) return v.name.replace(/ Online.*| - English.*/g, ""); cnt[c] = (cnt[c] || 0) + 1; return `Google 음성 ${cnt[c]}`; };
    sel.innerHTML = `<option value="">가장 자연스러운 목소리${best ? ` (${esc(label(best))})` : ""}</option>` +
      this.voices.slice(1).map(v => `<option value="${esc(v.name)}">${esc(label(v))} · ${nat[v.lang.slice(3, 5).toUpperCase()] || esc(v.lang)}</option>`).join("");
    sel.value = this.voices.some((v, i) => i && v.name === settings.voice) ? settings.voice : "";
    // 더 좋은 목소리를 받는 법: 실제로 효과가 있는 기기에만 안내(아이폰·아이패드는 내려받은 고음질 음성을 웹앱에 열어 주지 않음)
    const ua = navigator.userAgent, ios = /iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), tip = $("#voiceTip"), good = best && this.score(best) >= (this.nat ? 80 : 100);
    const msg = this.nat && ios && !good ? "더 자연스럽게 들으려면: 아이폰 설정 → 손쉬운 사용 → 읽기 및 말하기 → 음성 → 영어에서 Ava나 Allison의 '프리미엄' 또는 '고품질'을 내려받으세요(무료). 받고 돌아오면 자동으로 바뀌어요" : ios || good ? "" : /Android/.test(ua) ? "더 자연스럽게 들으려면: 휴대폰 설정에서 '텍스트 음성 변환'을 찾아 Google 음성의 영어 목소리를 내려받으세요" : /Windows/.test(ua) ? "더 자연스럽게 들으려면: 이 앱을 Edge 브라우저로 여세요. 사람 같은 영어 목소리가 들어 있어요(인터넷 연결 필요)" : "";
    if (tip) { tip.textContent = msg; tip.hidden = !msg; }
  },
  voice() { return this.voices.find(v => v.name === settings.voice) || this.voices[0]; },   // 고를 만한 것이 없으면 기기 기본 영어 음성
  utter(text) {
    const u = new SpeechSynthesisUtterance(text);
    const v = this.voice();
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-US";
    u.rate = settings.rate;
    return u;
  },
  say(text) { const v = this.voice(), o = { text, lang: v ? v.lang : "en-US", rate: settings.rate, category: "playback" }; if (v) o.voice = v.idx; clearTimeout(this.tk); this.talking = 1; this.tk = setTimeout(() => { this.talking = 0; }, 2000 + text.length * 120); return this.nat.speak(o); },
  speak(text) {
    readEnd();
    if (!this.ok) { toast("이 브라우저는 음성 읽기를 지원하지 않아요"); return; }
    if (this.nat) { this.run++; this.say(text).catch(() => {}); return; }
    this.run++; speechSynthesis.cancel(); speechSynthesis.speak(this.utter(text));
  },
  async readNative(list, onEach) {
    const run = ++this.run;
    for (let i = 0; i < list.length; i++) { onEach && onEach(i); try { await this.say(list[i]); } catch (e) {} if (run !== this.run) return; }
    onEach && onEach(-1);
  },
  one(text, done, keep) {   // 한 문장 읽고 끝나면 알림(이어 듣기). 그 사이 멈추거나 다른 것을 읽으면 알리지 않음
    if (!keep) readEnd();
    const run = ++this.run, end = () => { if (run === this.run) done(); };
    if (this.nat) { this.say(text).catch(() => {}).then(end); return; }
    speechSynthesis.cancel(); const u = this.cur = this.utter(text); u.onend = u.onerror = end; speechSynthesis.speak(u);
  },
  get busy() { return this.nat ? this.talking > 0 : this.ok && speechSynthesis.speaking; }, talking: 0,
  speakAll(list, onEach) {
    readEnd();
    if (!this.ok) { toast("이 브라우저는 음성 읽기를 지원하지 않아요"); return; }
    if (this.nat) { this.readNative(list, onEach); return; }
    speechSynthesis.cancel();
    list.forEach((text, i) => {
      const u = this.utter(text);
      u.onstart = () => onEach && onEach(i);
      if (i === list.length - 1) u.onend = () => onEach && onEach(-1);
      speechSynthesis.speak(u);
    });
  },
  stop() { readEnd(); this.run++; if (this.nat) { this.talking = 0; this.nat.stop().catch(() => {}); } else if (this.ok) speechSynthesis.cancel(); }
};

/* ===================== 단어장 ===================== */
function addWord(w, ctx, extra) { wb[w] = Object.assign({ w, ctx: ctx || "", at: Date.now(), known: false }, extra || {}); saveWb(); refreshSaved(); }
function removeWord(w) { delete wb[w]; saveWb(); refreshSaved(); }
function refreshSaved() {
  document.querySelectorAll(".tok").forEach(t => t.classList.toggle("saved", !!wb[t.dataset.w]));
  document.querySelectorAll(".wbCount").forEach(b => b.textContent = Object.keys(wb).length);
  const hb = $("#addHead");
  if (hb && S.sel) { hb.textContent = wb[S.sel] ? "단어장에 있음" : "단어장에 담기"; hb.classList.toggle("primary", !wb[S.sel]); }
  if (S.tab === "wb") renderWordbook();
  if (S.tab === "home" && typeof Home !== "undefined") Home.saved();
}
/* ===================== 단어 설명 창 ===================== */
let POP = null; // { w, ctx, raw }
function onWordClick(w, ctx, raw, anchor) {
  if (settings.clickSpeak) TTS.speak(raw);
  POP = { w, ctx, raw, k: anchor && anchor.closest && anchor.closest("#reader") ? anchor.dataset.k : null };
  sentOff(); wordMark(POP.k ? anchor : null);
  renderPop(anchor);
}
const wordMark = el => { document.querySelectorAll("#reader .tok.sel").forEach(x => x.classList.remove("sel")); if (el) el.classList.add("sel"); };
function closePop() { POP = null; wordMark(null); $("#pop").classList.remove("on"); $("#popBg").classList.remove("on"); }
function renderPop(anchor) {
  if (!POP) return;
  const pe = MAP.get(POP.w); if (pe) needDetail([pe], () => { if (POP && POP.w === pe.w) renderPop(anchor); });
  const pop = $("#pop"), e = MAP.get(POP.w), ss = e && senses(e) ? realSenses(e) : null, f = e ? freqInfo(e) : null;
  const saved = !!wb[POP.w];
  pop.innerHTML = `
    <div class="pop-head">
      <span class="pop-word">${esc(POP.w)}</span>
      <button class="icon-btn sm" data-say="${esc(POP.w)}" title="발음 듣기">${ic("vol")}</button>
      <span class="ipa">${esc(e && e.ipa || "")}</span>
      <button class="pop-x" data-act="pop-close" title="닫기">${ic("x")}</button>
    </div>
    ${POP.raw.toLowerCase().replace(/’/g, "'") !== POP.w ? `<div class="pop-form">'${esc(POP.raw)}'${/['’]/.test(POP.raw) ? " (줄임말)" : ""}의 기본형</div>` : ""}
    ${f ? `<div class="pop-freq">${f.label}${f.rank ? ` · ${f.rank.toLocaleString()}위` : ""}</div>` : ""}
    ${hlBtns(POP.k)}
    <div class="pop-body">
      ${ss ? `<ol class="pop-senses">${ss.slice(0, 4).map(s => `<li><span class="pos">${esc(s.pos)}</span> ${esc(briefKo(s))}${s.main ? ` <span class="main-badge">주로</span>` : ""}</li>`).join("")}</ol>
        ${ss.length > 4 ? `<div class="muted pop-more">외 ${ss.length - 4}개 뜻은 '자세히 보기'에서</div>` : ""}
        ${ss[0].ex[0] ? `<div class="pop-ex"><b>예문</b> ${esc(ss[0].ex[0][0])}<br><span class="muted">${esc(ss[0].ex[0][1])}</span></div>` : ""}`
      : `<div id="popEn" class="muted">${e ? "한국어 뜻은 준비 중이에요. 영어 뜻풀이 불러오는 중…" : "단어 목록(2만 개)에 없는 단어예요."}</div>`}
      ${ST.popHtml(e)}
    </div>
    ${POP.ctx ? `<div class="pop-ctx"><b>이 문장에서</b> ${esc(POP.ctx)} <button class="icon-btn sm" data-say="${esc(POP.ctx)}" title="문장 듣기">${ic("vol")}</button></div>` : ""}
    <div class="pop-actions">
      <button class="btn ${saved ? "" : "primary"}" data-act="pop-add">${saved ? "단어장에서 빼기" : "단어장에 담기"}</button>
      ${e ? `<button class="btn" data-act="pop-detail">자세히 보기</button>`
          : `<a class="btn" href="https://en.dict.naver.com/#/search?query=${encodeURIComponent(POP.w)}" target="_blank" rel="noopener">네이버 사전 ↗</a>`}
    </div>
    ${e && e.rank ? `<div class="pop-sub">${ST.popBtn(POP.w)}</div>` : ""}`;
  pop.classList.add("on");
  if (isMobile()) { $("#popBg").classList.add("on"); pop.style.left = pop.style.top = ""; }
  else if (anchor) {
    const r = anchor.getBoundingClientRect(), W = Math.min(360, window.innerWidth - 24);
    pop.style.width = W + "px";
    let left = Math.min(Math.max(12, r.left), window.innerWidth - W - 12);
    const h = pop.offsetHeight;
    let top = r.bottom + 8;
    if (top + h > window.innerHeight - 12 && r.top - h - 8 > 12) top = r.top - h - 8;
    pop.style.left = left + "px"; pop.style.top = Math.max(12, top) + "px";
  }
  if (!ss && e) loadEn(e).then(defs => {
    if (!POP || POP.w !== e.w) return;
    const b = $("#popEn"); if (!b) return;
    b.innerHTML = defs.length
      ? `한국어 뜻은 준비 중이에요. 영어 뜻풀이:<ol class="pop-senses">${defs.slice(0, 3).map(([p, d]) => `<li><span class="pos">${esc(p)}</span> ${esc(d)}</li>`).join("")}</ol>`
      : "한국어 뜻은 준비 중이에요.";
  });
}
document.addEventListener("click", e => {
  const t = e.target.closest(".tok");
  if (!t) return;
  e.preventDefault(); e.stopPropagation();
  if (ST.mode && t.closest("#reader")) { const s = t.closest(".sent"); if (s) ST.pick(s); return; }   // 문장 구조 모드: 단어 대신 문장 고르기
  const ctxEl = t.closest("[data-ctx]");
  onWordClick(t.dataset.w, ctxEl ? ctxEl.dataset.ctx : "", t.textContent.replace(/’/g, "'"), t);
}, true);

/* ===================== 상태 ===================== */
const S = { tab: "home", cat: "all", tier: "all", lv: "all", q: "", sel: null, showKo: true, wbFilter: "all", sort: "abc", koOnly: false, shown: 100 };
let LIST = [];

/* ===================== 학습: 목록 ===================== */
function filtered() {
  const q = S.q.trim().toLowerCase();
  const isKoQ = /[가-힣]/.test(q);
  if (isKoQ && !allKoLoaded) { koSearchWait = true; loadAllKo().then(() => { koSearchWait = false; renderList(); }); }
  const lim = S.tier === "all" ? Infinity : +S.tier;
  let list = ENTRIES.filter(e =>
    (S.cat === "all" || catsOf(e).includes(S.cat)) &&
    (S.lv === "all" || S.lv.includes(String(lvOf(e)))) &&
    ((e.rank || 1e9) <= lim) &&
    (!S.koOnly || hasKo(e)) &&
    (!q || (isKoQ ? allKo(e).includes(q) : e.w.includes(q))));
  if (S.sort === "abc") list.sort((a, b) => a.w.localeCompare(b.w));
  else if (S.sort === "lvAsc") list.sort((a, b) => lvOf(a) - lvOf(b) || (a.rank || 1e9) - (b.rank || 1e9));
  else if (S.sort === "lvDesc") list.sort((a, b) => lvOf(b) - lvOf(a) || (a.rank || 1e9) - (b.rank || 1e9));
  else list.sort((a, b) => (a.rank || 1e9) - (b.rank || 1e9));
  if (q && !isKoQ) list.sort((a, b) => (b.w === q) - (a.w === q) || (b.w.startsWith(q)) - (a.w.startsWith(q)));
  else if (!q) list.sort((a, b) => hasKo(b) - hasKo(a));   // 한국어 뜻이 있는 단어 먼저, '준비 중' 단어는 맨 뒤로(같은 순서 유지)
  return list;
}
function renderChips() {
  // 범위(빈도)와 분류(회화·토익·초등·중등·고등)를 한 선택 상자로
  const tiers = TIERS.map(([k, n]) => `<option value="t:${k}">${n}</option>`).join("");
  const cats = CATS.filter(([k]) => k !== "all").map(([k, n]) => {
    const c = ENTRIES.filter(e => catsOf(e).includes(k)).length;
    return c ? `<option value="c:${k}">${n} ${c.toLocaleString()}</option>` : "";
  }).join("");
  const el = $("#tier");
  el.innerHTML = `<optgroup label="빈도 범위">${tiers}</optgroup>` + (cats ? `<optgroup label="분류">${cats}</optgroup>` : "");
  el.value = S.cat !== "all" ? "c:" + S.cat : "t:" + S.tier;
}
// 단어 그림: 관사·전치사·대명사 같은 말은 그림이 뜻과 맞지 않아서 글자로 보여 줌
const FUNC_POS = /^(관사|한정사|전치사|접속사|대명사|조동사|부정사|감탄사)/;
function picOf(e) {
  if (!e) return "";
  const pos = e.lite ? e.lite.pos : ((senses(e) || [])[0] || {}).pos || "";
  const sc = e.detail && e.detail.scene, raw = e.lite && e.lite.emo ? e.lite.emo : sc ? (sc.find(x => x[0] !== "🔁") || sc[0] || [""])[0].split(" ")[0] : "";
  return !raw || FUNC_POS.test(pos) ? (e.w.length <= 4 ? esc(e.w) : esc(e.w[0])) : esc(raw);
}
const boxOf = w => Math.max((srs[w] || {}).b || 0, wb[w] && wb[w].known ? 4 : 0);
function itemHtml(e) {
  const ko = mainBrief(e), b = boxOf(e.w), byLv = /^lv/.test($("#sort").value);
  return `<li class="item ${S.sel === e.w ? "on" : ""}" data-id="${esc(e.w)}" data-ctx="">
      ${ring(b, picOf(e))}
      <span class="txt"><span class="hw">${esc(e.w)}</span>
        <span class="ko">${ko ? esc(ko) : `<span class="pending">한국어 뜻 준비 중</span>`}</span></span>
      <span class="side">${byLv ? `<span>${lvOf(e)}단계</span>` : ""}${b >= 4 ? `<b>외움</b>` : ""}</span><span class="chev">${ic("next")}</span>
    </li>`;
}
function renderList(reset = true) {
  if (reset) { LIST = filtered(); S.shown = 100; }
  $("#count").textContent = "";
  $("#list").innerHTML = LIST.slice(0, S.shown).map(itemHtml).join("") +
    (LIST.length > S.shown ? `<li class="more"><button class="btn" data-act="more">더 보기 (${(LIST.length - S.shown).toLocaleString()}개 남음)</button></li>` : "") ||
    `<li class="empty">검색 결과가 없어요</li>`;
  if (!LIST.length) $("#list").innerHTML = `<li class="empty">검색 결과가 없어요</li>`;
  if (!isMobile() && reset && LIST.length && !LIST.some(e => e.w === S.sel)) select(LIST[0].w, false);
}
function select(w, open = true) {
  S.sel = w;
  TTS.stop();
  document.querySelectorAll("#list .item").forEach(li => li.classList.toggle("on", li.dataset.id === w));
  renderDetail();
  if (isMobile() && open) { document.body.classList.add("m-detail"); window.scrollTo(0, 0); }
}
/* 홈·퀴즈 문제의 '자세히 보기'로 연 단어 화면은 뒤로 가면 풀던 문제로 돌아감 */
let DET_FROM = "";
function openFromQ(tab, w) { setTab("study"); DET_FROM = tab; select(w); }
function detailBack() { if (!DET_FROM) { closeDetail(); return; } const t = DET_FROM; DET_FROM = ""; TAB_HIST.pop(); setTab(t, true); }
function closeDetail() { document.body.classList.remove("m-detail"); TTS.stop(); }

function sceneHtml(scene) {
  if (!scene) return "";
  return `<div class="scene">${scene.map((f, i) => `
    ${i ? `<span class="arrow" style="animation-delay:${i * .35 - .1}s">${ic("next")}</span>` : ""}
    <div class="frame" style="animation-delay:${i * .35}s"><span class="em">${esc(f[0])}</span><span class="cap">${esc(f[1])}</span></div>`).join("")}</div>`;
}

/* ===================== 학습: 상세 ===================== */
function heroHtml(e) {
  const f = freqInfo(e), b = boxOf(e.w);
  const meta = [`난이도 ${lvOf(e)}단계`, f.rank ? `빈도 ${f.rank.toLocaleString()}위` : "", b >= 4 ? "외운 단어" : b ? `복습 ${b} / 4칸` : ""].filter(Boolean).join(" · ");
  return `
    <div class="d-bar"><button class="back${DET_FROM ? " keep" : ""}" data-act="back">${ic("prev")}${DET_FROM ? "문제로 돌아가기" : "단어 목록"}</button>
      <button class="btn ${wb[e.w] ? "" : "primary"}" id="addHead" data-act="add-head">${wb[e.w] ? "단어장에 있음" : "단어장에 담기"}</button></div>
    <div class="hero">
      <div class="d-top">${ring(b, picOf(e), "m")}
        <div>
          <div class="d-head" data-ctx=""><div class="d-word${e.w.length > 9 ? " long" : ""}">${tok(e.w)}</div>
            <button class="icon-btn" data-say="${esc(e.w)}" title="발음 듣기">${ic("vol")}</button></div>
          <div class="ipa">${esc(e.ipa || "")}</div>
          <div class="d-meta">${esc(meta)}</div>
        </div>
      </div>
    </div>`;
}
const exLi = (x, n, w, hide) => `<li data-ctx="${esc(x[0])}" data-n="${n}" ${hide ? "hidden" : ""}>
                <div class="en" lang="en">${tok(x[0], w)}</div>
                <button class="icon-btn sm" data-say="${esc(x[0])}" title="문장 듣기">${ic("vol")}</button>
                <div class="ko-tr" data-act="peek">${esc(x[1])}</div>
              </li>`;
function sensesHtml(e) {
  const all = senses(e), ss = all.map((s, i) => [s, i]).filter(([s]) => !s.ref), d = e.detail; let n = 0;
  const has = x => { const k = e.w.toLowerCase().slice(0, Math.max(3, e.w.length - 2)); return x[0].toLowerCase().includes(k); };
  return `<div class="sec d-mean">
      <h3>뜻과 예문 <span class="d-tools"><button class="icon-btn sm" data-act="play-all" aria-label="예문 전체 듣기">${ic("play")}</button><button class="icon-btn sm d-stop" data-act="stop" aria-label="정지">${ic("stop")}</button>
        <label class="toggle"><input type="checkbox" id="showKo" ${S.showKo ? "checked" : ""}> 해석</label></span></h3>
      <div id="exList" class="${S.showKo ? "" : "hide-ko"}">
      ${ss.map(([s, i], k) => {
        const good = x => has(x) - (/[\[ˈə]|\bUK\b|\bUS\b|"|\bmeans?\b/.test(x[0]) ? .5 : 0) - (x[0].length > 100 ? .3 : 0), ex = [...s.ex].sort((a, b) => good(b) - good(a)),   // 말의 차이·발음을 설명하는 문장은 뒤로
          show = ss.length > 2 || !s.main || (ex[1] && good(ex[1]) < 1) ? 1 : 2, story = s.feel && s.feel.length > 70, long = !s.lite && (story || s.ko.length > briefKo(s).length + 24);
        return `<div class="sense ${s.main ? "is-main" : ""}" id="sense-${i}">
          <div class="sense-ko">${ss.length > 1 ? `<span class="sense-no">${k + 1}</span>` : ""}<span>${esc(long ? briefKo(s) : s.ko)}</span><small>${esc(s.pos.replace(/\s*[—-]\s*뜻만/, "").replace(/\(⛔\s*/, "("))}</small></div>
          ${s.feel && !story ? `<div class="feel" data-ctx=""><span>${rich(s.feel, e.w)}</span></div>` : ""}
          <ol class="ex">${ex.map((x, q) => exLi(x, n++, e.w, q >= show)).join("")}</ol>
          ${s.also ? `<div class="d-also"><b>이런 뜻도 있어요</b>${s.also.map(a => `<span>${esc(a)}</span>`).join("")}</div>` : ""}
          <div class="d-more">${ex.length > show ? `<button class="linkbtn" data-act="ex-more">예문 ${ex.length - show}개 더</button>` : ""}${long ? `<button class="linkbtn" data-act="d-open">뜻 자세히</button>` : ""}</div>
          ${long ? `<p class="d-full" data-ctx="" hidden>${rich(s.ko, e.w)}${story ? `<br><br>${rich(s.feel, e.w)}` : ""}</p>` : ""}
        </div>`; }).join("")}
      </div>
      ${d ? "" : `<p class="soon">이 단어는 <b>간단판</b>이에요. 단서와 예문이 있는 상세판은 자주 쓰는 단어부터 차례로 추가됩니다.</p>`}
    </div>`;
}
/* 함께 쓰는 표현: 그 단어가 실제로 들어간 것만 */
function collUse(e) {
  const w = e.w.toLowerCase(), k = w.length > 5 ? w.slice(0, w.length - 2) : w, c = (e.detail.coll || []).filter(x => x.toLowerCase() !== w);
  const use = c.filter(x => x.toLowerCase().includes(k) && x.includes(" ")), one = c.filter(x => x.toLowerCase().includes(k) && !x.includes(" "));
  return use.length ? [...use, ...one] : [];
}
/* 헷갈리는 말: 차이 설명의 '비교: a = 뜻, b = 뜻' → 한 줄씩. 없으면 '구분' 칸의 a(뜻) / b(뜻) */
function splitTop(t, re) { const o = []; let d = 0, c = ""; for (const ch of t) { if (ch === "(" || ch === "[") d++; else if (ch === ")" || ch === "]") d = Math.max(0, d - 1); if (!d && re.test(ch)) { o.push(c.trim()); c = ""; } else c += ch; } return [...o, c.trim()].filter(Boolean); }
function similar(e) {
  const d = e.detail, out = [], seen = new Set([e.w.toLowerCase()]), nz = d.nuance || "", at = nz.search(/비교(?:\([^)]*\))?:/);
  const add = (w, m) => { w = w.trim(); m = m.replace(/\s*\(반대\)/, " — 반대말").replace(/\.$/, "").trim(); if (!w || !m || seen.has(w.toLowerCase()) || w.length > 26 || !/[가-힣]/.test(m) || m.length > 70) return; seen.add(w.toLowerCase()); out.push([w, m]); };
  const cut = at < 0 ? [] : splitTop(nz.slice(at).replace(/^비교(?:\([^)]*\))?:\s*/, ""), /[,;]/).reduce((o, x) => { if (o.length && /^[가-힣~]/.test(x) && x.length < 16) o[o.length - 1] += ", " + x; else o.push(x); return o; }, []);   // "argue = 언쟁하다, 주장하다"의 뒤쪽 뜻을 붙임
  for (const x of cut) { const m = x.match(/^([A-Za-z][A-Za-z' /-]*?)\s*=\s*(.+)$/); if (m) add(m[1], m[2]); }
  if (out.length < 2) for (const s of (d.senses || []).filter(x => x.ref)) for (const x of splitTop(s.ko.replace(/\s*(?:구분|비교)\s*$/, ""), /[/·,;]/)) { const m = x.match(/^([A-Za-z][A-Za-z' -]*?)\s*\((.+)\)$/); if (m) add(m[1], m[2]); }
  return out;
}
function partSplit(s) {
  s = s.trim();
  if (s[0] === "(" && s.endsWith(")")) { const u = s.slice(1, -1), k = u.search(/\s—\s|;/); if (k > 0) return [u.slice(0, k).trim(), u.slice(k).replace(/^[\s—;]+/, "")]; return [u, ""]; }   // "(동사 꼬리 — …)"처럼 통째로 괄호인 것
  const i = s.indexOf("(");
  if (i <= 0) return [s.trim(), ""];
  let t = s.slice(i).trim();
  if (t.startsWith("(") && t.endsWith(")")) t = t.slice(1, -1);
  return [s.slice(0, i).trim(), t];
}
function partMean(s) { return esc(partSplit(s)[0]); }
function partsDetail(parts) {
  if (!parts.some(p => partSplit(p[1])[1])) return "";
  return `<ul class="parts-detail">${parts.map(p => { const [m, t] = partSplit(p[1]);
    return `<li><b lang="en">${esc(p[0])}</b><span><em>${esc(m)}</em>${t ? ` — ${esc(t)}` : ""}</span></li>`; }).join("")}</ul>`;
}
/* 단서: 조각 + 왜 그 뜻이 되었는지 한 칸에 (전의 '아하!'와 '어원으로 쪼개 보기'를 합침, 2026-12-25) */
const FORMULA = /^[A-Za-z' -]+?\s*=\s*([A-Za-z'\/-]+(?:\s*\((?:[^()]|\([^()]*\))*\))?(?:\s*\+\s*[A-Za-z'\/-]+(?:\s*\((?:[^()]|\([^()]*\))*\))?)+)\.\s+/;
// 글 첫머리의 'confound = con(함께) + found(붓다).'는 위에 조각으로 보이므로 뺌. 조각 수가 다르거나 남는 글이 어색하면 그대로 둠
function dropFormula(t, parts) {
  const m = (t || "").match(FORMULA); if (!m || !parts) return t;
  const n = m[1].replace(/\((?:[^()]|\([^()]*\))*\)/g, "").split("+").length, rest = t.slice(m[0].length);
  return n === parts.length && rest.length > 14 && !/^(?:→|=|그래서|그러니|그러면|하지만|그런데|이게|이것|둘|즉|곧|여기|\(|발음|철자|혼동)/.test(rest) ? rest : t;
}
function clueHtml(e) {
  const d = e.detail, P = d.parts || [], story = d.scene && d.scene.length > 2 && !d.scene.some(x => /\([A-Za-z]/.test(x[1]));   // 이야기로 이어지는 그림만(초반 단어). 뜻을 나열한 그림은 뺌
  const tiles = P.length > 1 || (P.length === 1 && P[0][0].replace(/[^A-Za-z]/g, "").toLowerCase() !== e.w.toLowerCase());   // 조각이 단어 자신뿐이면 칸을 안 보임
  const more = (d.parts ? partsDetail(P) : "") + (d.ety ? `<p class="ety" data-ctx="">${rich(d.ety)}</p>` : "");
  return `<div class="sec"><h3>단서${story ? `<button class="replay" data-act="replay">${ic("replay")}다시 보기</button>` : ""}</h3>
      <div class="aha-card" id="ahaCard">${story ? sceneHtml(d.scene) : ""}${tiles ? `<div class="parts">${P.map((p, i) => `${i ? `<span class="plus">+</span>` : ""}<div class="part"><span class="p">${esc(p[0])}</span><span class="m">${partMean(p[1])}</span></div>`).join("")}</div>` : ""}
      ${d.aha ? `<p class="d-aha" data-ctx="">${ahaHtml(tiles ? dropFormula(d.aha, d.parts) : d.aha, e.w)}</p>` : ""}</div>
      ${more ? `<div class="d-more"><button class="linkbtn" data-act="d-open">어원 자세히</button></div><div class="d-full" hidden>${more}</div>` : ""}</div>`;
}
/* 긴 단어의 끝 글자만 다음 줄로 떨어지지 않게, 한 줄에 들어갈 때까지 제목을 줄임(16pt로도 안 들어가면 원래 크기로 둠) */
function fitWord() {
  const h = document.querySelector("#detail .d-word"); if (!h) return;
  const cut = () => [...h.querySelectorAll(".tok")].some(t => t.getClientRects().length > 1);
  h.style.fontSize = "";
  let r = parseFloat(getComputedStyle(h).fontSize) / parseFloat(getComputedStyle(document.documentElement).fontSize);
  while (cut() && r - .0625 >= 1) { r -= .0625; h.style.fontSize = r + "rem"; }
  if (cut()) h.style.fontSize = "";
}
window.addEventListener("resize", fitWord);
function renderDetail() {
  const el = $("#detail");
  const e = MAP.get(S.sel);
  if (!e) { el.innerHTML = `<div class="empty">목록에서 단어를 골라 보세요 </div>`; return; }
  if (needDetail([e], () => { if (S.sel === e.w) renderDetail(); })) { el.innerHTML = `<div class="empty">상세판 불러오는 중…</div>`; return; }
  const d = e.detail, ss = senses(e);
  let html = heroHtml(e);
  if (ss) html += sensesHtml(e);
  else html += `<div class="sec"><p class="soon">이 단어의 한국어 뜻·예문은 아직 준비 중이에요. 자주 쓰는 단어부터 차례로 채우고 있어요.<br>
      <a href="https://en.dict.naver.com/#/search?query=${encodeURIComponent(e.w)}" target="_blank" rel="noopener">네이버 사전에서 바로 보기 ↗</a></p></div>`;
  if (d && (d.aha || d.parts)) html += clueHtml(e);
  if (d && d.coll) { const c = collUse(e), li = (x, i) => `<span class="coll" data-ctx="${esc(x)}" ${i > 5 ? "hidden" : ""}><span>${tok(x, e.w)}</span><button class="icon-btn sm" data-say="${esc(x)}">${ic("vol")}</button></span>`;
    if (c.length) html += `<div class="sec"><h3>함께 쓰는 표현</h3><div class="colls">${c.map(li).join("")}</div>${c.length > 6 ? `<div class="d-more"><button class="linkbtn" data-act="coll-more">${c.length - 6}개 더</button></div>` : ""}</div>`; }
  if (d && d.nuance) { const sm = similar(e), refs = (ss || []).filter(x => x.ref).flatMap(x => x.ex), at = d.nuance.search(/비교(?:\([^)]*\))?:/), pre = at > 0 ? d.nuance.slice(0, at).trim() : "", brief = sm.length && pre && pre.length <= 140 && !refs.length, short = !sm.length && d.nuance.length < 170;   // 짧게 쓴 설명은 접지 않고 바로 보임
    const syn = d.syn && d.syn.length ? `<p class="syn" data-ctx=""><small>비슷한 말</small> ${d.syn.map(s => tok(s)).join(", ")}</p>` : "";
    html += `<div class="sec"><h3>${sm.length ? "헷갈리는 말" : "더 알아 두기"}</h3>
      ${brief ? `<p class="nuance d-pre" data-ctx="">${rich(pre, e.w)}</p>` : ""}${sm.length ? `<dl class="d-sim">${sm.slice(0, 4).map(([a, b]) => `<div data-ctx=""><dt lang="en">${tok(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>` : ""}
      ${brief ? syn : short ? `<p class="nuance" data-ctx="">${rich(d.nuance, e.w)}</p>${syn}` : `${sm.length ? "" : syn}<div class="d-more"><button class="linkbtn" data-act="d-open">차이 자세히</button></div>
      <div class="d-full" hidden><p class="nuance" data-ctx="">${rich(d.nuance, e.w)}</p>${sm.length ? syn : ""}${refs.length ? `<ol class="ex">${refs.map((x, i) => exLi(x, "r" + i, "", false)).join("")}</ol>` : ""}</div>`}</div>`; }
  if (!d) html += `<div class="sec"><h3>영어 뜻풀이 <small>WordNet 영영사전</small></h3><div id="enDefs" class="endefs muted">불러오는 중…</div></div>`;
  el.innerHTML = html;
  requestAnimationFrame(fitWord);
  if (!d) loadEn(e).then(defs => {
    if (S.sel !== e.w) return;
    const box = $("#enDefs"); if (!box) return;
    box.classList.remove("muted");
    box.innerHTML = defs.length
      ? `<ol>${defs.map(([p, def]) => `<li data-ctx="${esc(def)}"><span class="pos">${esc(p)}</span> ${tok(def)}</li>`).join("")}</ol>`
      : `<span class="muted">이 단어는 기능어(관사·전치사·대명사 등)라 영영사전 뜻풀이가 없어요.</span>`;
  });
}

/* 복습 기록 동기화: data/users/<id>/srs 한 문서 (단어별 최신 기록이 이김) */
const SrsSync = {
  ref: null, timer: null, writing: false,
  async start(db, uid) {
    try {
      this.ref = db.doc("data/users/" + uid + "/srs");
      const d = await this.ref.get();
      const remote = d.exists ? JSON.parse(JSON.stringify(d.data().s || {})) : {};
      let changed = !d.exists;
      for (const [w, x] of Object.entries(remote)) if (!srs[w] || (srs[w].t || 0) < (x.t || 0)) srs[w] = x;
      for (const [w, x] of Object.entries(srs)) if (!remote[w] || (remote[w].t || 0) < (x.t || 0)) changed = true;
      local.set("vocab.srs.v1", srs);
      if (changed) this.push();
      if (S.tab === "flash") renderFlash();
    } catch (e) { this.ref = null; }
  },
  push() {
    if (!this.ref) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(async () => {
      if (this.writing) return this.push();
      this.writing = true;
      try { await this.ref.set({ s: srs, updatedAt: Date.now() }); } catch (e) {}
      this.writing = false;
    }, 2000);
  }
};

/* ===================== 플래시카드 ===================== */
const FC = { src: "filter", list: [], i: 0, flip: false };
function cardsFrom(src) {
  if (src === "wb") return Object.values(wb).sort((a, b) => b.at - a.at).map(x => MAP.get(x.w) || { w: x.w, ipa: "", ctx: x.ctx }).filter(e => lvOk(e, S.lv));
  return filtered().filter(hasKo).slice(0, 300);
}
function startFlash() {
  const now = Date.now(), cards = cardsFrom(FC.src);
  const due = cards.filter(c => !srs[c.w] || srs[c.w].d <= now), later = cards.filter(c => srs[c.w] && srs[c.w].d > now);
  later.sort((a, b) => srs[a.w].d - srs[b.w].d);
  FC.list = [...due, ...later]; FC.due = due.length; FC.i = 0; FC.flip = false; FC.known = 0; renderFlash();
}
function srcLabel() { return `분류: ${CAT_NAME[S.cat]} · ${TIERS.find(t => t[0] === S.tier)[1]}${S.lv !== "all" ? " · " + LVS.find(t => t[0] === S.lv)[1] : ""}`; }
const lvSelHtml = id => `<select id="${id}" title="난이도">${LVS.map(([k, n]) => `<option value="${k}" ${S.lv === k ? "selected" : ""}>${n}</option>`).join("")}</select>`;
function setLv(v) { S.lv = v; const s = $("#lvSel"); if (s) s.value = v; renderList(); }

/* ===== 펼침 선택 버튼 (플래시카드): 버튼을 누르면 아래로 목록이 펼쳐짐 ===== */
let DD = null;
const lvOk = (e, k) => k === "all" || k.includes(String(lvOf(e)));
function lvCounts(src) {
  const saved = S.lv; S.lv = "all";
  const base = (src === "wb" ? Object.keys(wb).map(k => MAP.get(k)).filter(Boolean) : filtered()).filter(hasKo);
  S.lv = saved;
  const out = {}; for (const [k] of LVS) out[k] = base.filter(e => lvOk(e, k)).length;
  return out;
}
function ddHtml(id, label, opts, cur) {
  return `<div class="dd ${DD === id ? "open" : ""}">
    <button class="btn dd-btn" data-act="dd-toggle" data-dd="${id}">${label} <span class="dd-car">▾</span></button>
    ${DD === id ? `<div class="dd-menu">${opts.map(([v, t, n]) => `<button class="dd-opt ${v === cur ? "on" : ""} ${n === 0 ? "empty" : ""}" data-act="dd-pick" data-dd="${id}" data-v="${v}">
      <span>${v === cur ? "" : ""}${esc(t)}</span>${n != null ? `<small>${n === 0 ? "카드 없음" : n.toLocaleString() + "장"}</small>` : ""}</button>`).join("")}</div>` : ""}
  </div>`;
}
function srcDd(id, src) {
  const opts = [["filter", "단어 학습 탭의 분류·빈도 필터"], ["wb", "내 단어장"]];
  const label = src === "wb" ? "내 단어장" : srcLabel().replace(/ · [1-5~]+단계.*$/, "");
  return ddHtml(id, label, opts, src);
}
function lvDd(id, src) {
  const cnt = lvCounts(src);
  return ddHtml(id, LVS.find(t => t[0] === S.lv)[1], LVS.map(([k, n]) => [k, n, Math.min(cnt[k], src === "wb" ? 1e9 : 300)]), S.lv);
}
function ddPick(id, v) {
  DD = null;
  if (id === "fcSrc") { FC.src = v; startFlash(); }
  else if (id === "fcLv") { setLv(v); startFlash(); }
}
function ddRerender() { if (S.tab === "flash") renderFlash(); }

/* ===== 복습 간격 (몰라요·헷갈려요·알아요) — 이 기기 + 계정 동기화 ===== */
const SRS_DAYS = [0, 1, 3, 7, 14, 30, 60];
let srs = local.get("vocab.srs.v1", {});
function srsSave() { local.set("vocab.srs.v1", srs); SrsSync.push(); }
// 플래시카드 기록. 틀리면 홈과 같이 칸을 절반만 줄이고, 복습 날이 아닌 단어는 같은 날 여러 번 '알아요'를 눌러도 칸이 더 차지 않음
function srsRate(w, r) {
  const now = Date.now(), cur = srs[w] || { b: 0, n: 0 };
  if (cur.k && cur.d > now) return;                          // '이미 알아요' 확인 날짜는 그대로
  if (r === 2 && srs[w] && cur.d > now && cur.b > 0) return;   // 아직 복습 날이 아님
  let b = cur.b;
  if (r === 0) b = Math.floor(b / 2); else if (r === 2) b = Math.min(b + 1, SRS_DAYS.length - 1);
  srs[w] = { b, d: r === 0 ? now + 60e3 : r === 1 ? now + 10 * 60e3 : now + SRS_DAYS[b] * 864e5, n: cur.n + 1, t: now }; srsSave();
}
const srsLabel = w => { const x = srs[w]; if (!x) return "처음 보는 카드"; if (x.b === 0) return "다시 볼 카드"; if (x.d - Date.now() > 3e11) return "외운 단어"; return `복습 ${x.b}단계 · ${x.d > Date.now() ? Math.ceil((x.d - Date.now()) / 864e5) + "일 뒤 복습" : "복습할 때"}`; };
function renderFlash() {
  const el = $("#view-flash");
  const srcSel = srcDd("fcSrc", FC.src) + lvDd("fcLv", FC.src);
  if (!FC.list.length) {
    el.innerHTML = `<div class="bar">${srcSel}</div><div class="panel empty">카드가 없어요. ${FC.src === "wb" ? "먼저 영어 단어를 눌러 단어장에 담아 보세요." : S.lv !== "all" ? "이 단계에는 아직 한국어 뜻이 있는 단어가 없어요(상세판·한국어 뜻을 빈도순으로 채우는 중이라 높은 단계는 나중에 늘어나요). 다른 단계를 골라 보세요." : "다른 분류를 골라 보세요."}</div>`;
    return;
  }
  const c = FC.list[FC.i];
  needDetail(FC.list.slice(FC.i + 1, FC.i + 4));
  if (needDetail([c], () => { if (FC.list[FC.i] === c) renderFlash(); })) { el.innerHTML = `<div class="panel empty">카드 불러오는 중…</div>`; return; }
  const ss = senses(c), d = c.detail;
  const ex = exOf(c)[0] || (c.ctx ? [c.ctx, ""] : null);
  el.innerHTML = `
    <div class="bar">${srcSel}
      <button class="btn sm" data-act="fc-shuffle">${ic("shuffle")}섞기</button>
      <span class="grow"></span><span class="muted fc-due">오늘 볼 카드 ${FC.due}장 · 알아요 ${FC.known || 0}</span>&nbsp;<b>${FC.i + 1}</b>&nbsp;/ ${FC.list.length}
    </div>
    <div class="progress"><i style="width:${(FC.i + 1) / FC.list.length * 100}%"></i></div>
    <div class="panel fc-card" data-act="${FC.flip ? "" : "fc-flip"}" data-ctx="">
      <div class="fc-meta"><span class="muted">${srsLabel(c.w)}</span></div>
      ${FC.flip ? ring(boxOf(c.w), picOf(c), "m") : ""}
      <div class="fc-word">${FC.flip ? tok(c.w) : esc(c.w)}</div>
      <div style="display:flex;gap:10px;align-items:center">
        <span class="ipa">${esc(c.ipa || "")}</span>
        <button class="icon-btn" data-say="${esc(c.w)}">${ic("vol")}</button>
      </div>
      ${FC.flip ? `
        <div class="fc-back">
          ${ss ? `<ol class="sense-sum fc-sum">${ss.filter(s => !s.ref).map((s, i) => `<li><span class="n">${i + 1}</span><span class="t">${esc(briefKo(s))}</span><span class="pos">${esc(s.pos)}${s.main ? " · 가장 많이 씀" : ""}</span></li>`).join("")}</ol>`
            : `<p class="d-ko"><span class="muted">한국어 뜻 준비 중</span></p>`}
          ${d && d.scene ? sceneHtml(d.scene) : ""}
          ${d && d.aha ? `<div class="aha-text" data-ctx=""><b>단서</b><span>${ahaHtml(d.aha, c.w)}</span></div>` : ""}
          ${ex ? `<div class="fc-ex" data-ctx="${esc(ex[0])}">
              <div style="flex:1"><div class="en" lang="en">${tok(ex[0], c.w)}</div><div class="ko-tr">${esc(ex[1] || "")}</div></div>
              <button class="icon-btn sm" data-say="${esc(ex[0])}">${ic("vol")}</button></div>` : ""}
        </div>` : `<p class="muted" style="margin-top:14px">카드를 누르면 뜻이 나와요</p>`}
    </div>
    ${FC.flip ? `<div class="fc-rate">
      <button class="btn r0" data-act="fc-rate" data-r="0">몰라요<small>1분 뒤 다시</small></button>
      <button class="btn r1" data-act="fc-rate" data-r="1">헷갈려요<small>10분 뒤 다시</small></button>
      <button class="btn r2" data-act="fc-rate" data-r="2">알아요<small>${SRS_DAYS[Math.min(((srs[c.w] || {}).b || 0) + 1, SRS_DAYS.length - 1)]}일 뒤 복습</small></button>
    </div>` : ""}
    <div class="fc-nav">
      <button class="btn" data-act="fc-prev">이전</button>
      ${FC.flip ? `<button class="btn" data-act="fc-next">건너뛰기</button>` : `<button class="btn primary" data-act="fc-flip">뜻 보기</button>`}
    </div>
    <div class="kbd">키보드: Space 뒤집기 · 1 몰라요 · 2 헷갈려요 · 3 알아요 · ← → 이동 · Enter 발음${FC.src === "filter" ? " · 학습 탭의 분류·빈도 필터를 따라요 (최대 300장)" : ""}</div>`;
}

function fcRate(r) {
  const c = FC.list[FC.i]; if (!c) return;
  srsRate(c.w, r);
  if (r === 2) FC.known = (FC.known || 0) + 1;
  else { const again = FC.list.splice(FC.i, 1)[0]; FC.list.splice(Math.min(FC.i + (r === 0 ? 3 : 8), FC.list.length), 0, again); FC.i--; }
  if (FC.due > 0 && r === 2) FC.due--;
  FC.i = (FC.i + 1) % FC.list.length; FC.flip = false; renderFlash();
}
/* ===================== 퀴즈: 기본 단어 빈칸 (화면은 home.js의 Quiz) =====================
   기본 단어(in, because, my …)는 뜻을 묻지 않고 예문 빈칸으로만. 보기는 넣어도 말이 되는 것이 없도록 묶음을 손으로 정함 */
const GAP_SETS = [["what", "who", "where", "why", "how", "when"], ["my", "your", "his", "our", "their"], ["me", "him", "us", "them"], ["and", "but", "because", "if"],
  ["from", "with", "about", "of"]];
const GAP_BAD = { in: ["of", "from", "about"], on: ["of", "from", "about"], at: ["of", "with", "about"], for: ["in", "of", "by"], with: ["of", "from", "into"], about: ["at", "by", "into"], of: ["with", "at", "by"], to: ["of", "with", "about"], by: ["in", "about", "of"], into: ["of", "about", "for"], off: ["of", "in", "to"], more: ["very", "too", "much"], every: ["many", "all", "both"], many: ["much", "every", "a"], both: ["every", "each", "much"], or: ["because", "but", "if"], should: ["did", "was", "has"], her: ["my", "your", "our"], these: ["this", "that", "a"], those: ["this", "that", "a"], this: ["these", "those", "many"] };
function gapSet(w) { if (GAP_BAD[w]) return GAP_BAD[w]; const g = GAP_SETS.find(x => x.includes(w) && x.length > 3); return g ? g.filter(x => x !== w) : null; }
function gapQ(e) {
  const re = new RegExp("(^|[^A-Za-z'’])" + e.w + "(?![A-Za-z'’])", "gi"), exs = exOf(e).filter(x => x[1] && (x[0].match(re) || []).length === 1);
  if (!exs.length) return null;
  const ex = exs[Math.floor(Math.random() * exs.length)], choices = shuffle([e.w, ...shuffle([...gapSet(e.w)]).slice(0, 3)]);
  return { e, type: "gap", choices, ans: choices.indexOf(e.w), ex, sent: ex[0].replace(re, "$1_____") };
}

/* ===================== 내 단어장 ===================== */
let clearArmed = false;
const wbTabs = () => { const n = Object.values(HL.all()).reduce((a, b) => a + b.l.length, 0), t = S.wbTab === "hl";
  return `<div class="st-seg wb-tabs"><button data-act="wb-tab" data-v="w" class="${t ? "" : "on"}" aria-pressed="${!t}">단어 ${Object.keys(wb).length}</button><button data-act="wb-tab" data-v="hl" class="${t ? "on" : ""}" aria-pressed="${t}">형광펜 ${n}</button></div>`; };
function renderHl() {
  if (!EB.libLoaded) { $("#view-wb").innerHTML = wbTabs(); ebLib().then(() => { if (S.tab === "wb" && S.wbTab === "hl") renderHl(); }); return; }
  const all = HL.all(), ids = Object.keys(all).sort((a, b) => all[b].at - all[a].at);
  $("#view-wb").innerHTML = wbTabs() + (ids.length ? ids.map(id => {
    const o = all[id], m = bookById(id) || { id, title: o.t }, k = bookMeta(m);
    return `<section class="hl-book"><button class="hl-bk" data-act="hl-go" data-b="${esc(id)}" data-i="0">${coverHtml(m)}<span><b>${esc(o.t)}</b>${k ? `<small>${esc(k.ko)}</small>` : ""}<small>${o.l.length}곳</small></span></button>
      ${o.l.map((x, i) => `<div class="hl-it" data-ctx="${esc(x.x)}"><p><mark>${tok(x.x)}</mark></p><div>
        <button class="btn sm" data-say="${esc(x.x)}">${ic("vol")}듣기</button><button class="btn sm" data-act="hl-go" data-b="${esc(id)}" data-i="${i}">${ic("book")}책에서 보기</button><button class="btn sm hl-x" data-act="hl-del" data-b="${esc(id)}" data-i="${i}">지우기</button></div></div>`).join("")}</section>`;
  }).join("") : `<div class="panel"><div class="empty">아직 칠한 곳이 없어요.<br>E북에서 문장을 길게 누르면 형광펜을 칠할 수 있어요.</div></div>`);
  HL.fill();
}
function renderWordbook() {
  if (S.wbTab === "hl") return renderHl();
  const all = Object.values(wb).sort((a, b) => b.at - a.at);
  const isK = x => boxOf(x.w) >= 4;   // 원이 다 찬 단어 = 외운 단어(직접 표시한 것 포함)
  const known = all.filter(isK).length;
  const list = all.filter(x => S.wbFilter === "all" || (S.wbFilter === "known") === isK(x));
  const chip = (k, n, c) => `<button class="chip ${S.wbFilter === k ? "on" : ""}" data-wbf="${k}">${n}<small>${c}</small></button>`;
  $("#view-wb").innerHTML = `${wbTabs()}
    <div class="wb-head">
      <div class="chips">${chip("all", "전체", all.length)}${chip("learning", "외우는 중", all.length - known)}${chip("known", "외움", known)}</div>
      <details class="more-menu" ${clearArmed ? "open" : ""}><summary aria-label="더 보기">${ic("more")}</summary><div>
        <button class="btn" data-act="wb-csv">${ic("save")}목록을 파일로 저장(CSV)</button>
        <button class="btn danger ${clearArmed ? "armed" : ""}" data-act="wb-clear">${clearArmed ? "한 번 더 누르면 전체 삭제" : "단어장 비우기"}</button></div></details>
    </div>
    <div class="panel">
      ${list.length ? list.map(x => {
        const e = MAP.get(x.w), ko = mainBrief(e);
        return `<div class="wb-row ${x.known ? "known" : ""}" data-ctx="${esc(x.ctx || "")}">
          ${ring(boxOf(x.w), e ? picOf(e) : esc(x.w[0] || ""))}
          <div class="w"><span>${tok(x.w)}</span><button class="icon-btn sm" data-say="${esc(x.w)}" title="발음 듣기">${ic("vol")}</button></div>
          <details class="more-menu"><summary aria-label="${esc(x.w)} 더 보기">${ic("more")}</summary><div>
            ${e ? `<button class="btn" data-goto="${esc(x.w)}">자세히 보기</button>` : ""}
            ${((srs[x.w] || {}).b || 0) >= 4 ? "" : `<label class="btn"><input type="checkbox" data-known="${esc(x.w)}" ${x.known ? "checked" : ""}> 외운 단어로 표시</label>`}
            <button class="btn danger" data-del="${esc(x.w)}">단어장에서 빼기</button></div></details>
          <div class="m">${ko ? esc(ko)
            : `${e ? "뜻 준비 중" : "목록에 없는 단어"} <a href="https://en.dict.naver.com/#/search?query=${encodeURIComponent(x.w)}" target="_blank" rel="noopener">네이버 사전</a>`}</div>
          ${x.ctx ? `<div class="c"><span>${tok(x.ctx, x.w)}</span><button class="icon-btn sm" data-say="${esc(x.ctx)}" title="문장 듣기">${ic("vol")}</button></div>` : ""}
        </div>`;
      }).join("") : `<div class="empty">아직 담긴 단어가 없어요.<br>영어 단어를 누르면 뜨는 창에서 담을 수 있어요.</div>`}
    </div>
    ${list.length ? `<button class="btn primary wb-go" data-act="wb-flash">카드로 복습하기</button>` : ""}`;
}
function wordbookCsv() {
  const rows = [["단어", "뜻", "저장한 문장", "외움", "추가일"]];
  Object.values(wb).sort((a, b) => a.at - b.at).forEach(x => {
    const e = MAP.get(x.w);
    rows.push([x.w, e ? allKo(e) : "", x.ctx || "", x.known ? "O" : "", new Date(x.at).toLocaleDateString("ko-KR")]);
  });
  return rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");
}
async function exportCsv() {
  const csv = wordbookCsv();
  if (window.claude) {
    try { await navigator.clipboard.writeText(csv); toast("CSV를 복사했어요. 엑셀에 붙여넣기 하세요."); }
    catch (e) { toast("복사가 막혀 있어요. PC의 로컬 파일 버전에서 내보내 주세요."); }
    return;
  }
  const name = `내단어장_${new Date().toISOString().slice(0, 10)}.csv`;
  if (NATIVE) { try { await nativeSave(name, "﻿" + csv); } catch (e) { toast("내보내지 못했어요"); } return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ===================== E북 ===================== */
VOCAB.books = VOCAB.books || {};
VOCAB.addBook = (id, paras) => { VOCAB.books[id] = paras; };
const EB_DIR = "영어 문서/_ebook/";
const EB = { mode: "lib", book: null, paras: [], pages: [], page: 0, q: "", myBooks: [], libLoaded: false, busy: "",
  ann: null, paste: false, secs: [], cum: [0], pos: { pi: 0, ti: 0 }, atEnd: false };
const ebPos = () => local.get("vocab.ebook.pos", {});
function saveEbPos() { if (EB.back) return;   // 형광펜 자리를 잠깐 보러 간 동안은 읽던 곳을 바꾸지 않음
  const p = ebPos(); p[EB.book.id] = { ...(p[EB.book.id] || {}), page: EB.page, total: EB.pages.length, at: Date.now(), pi: EB.pos.pi, ti: EB.pos.ti }; local.set("vocab.ebook.pos", p); }
const EB_FONTS = [.75, .8125, .875, 1, 1.125, 1.25, 1.375, 1.5, 1.75];   // 순번이 저장되므로 새 크기는 끝에만 추가
// E북 글씨체 (영문 + 한글 짝)
const EB_FAMS = [   // [키, 이름, 글꼴 목록, fonts/eb/<키>.css가 있으면 1, 분류] — 모두 SIL 오픈 폰트 라이선스(OFL) 무료 글꼴. 파일은 _build/build_fonts.py로 앱 안에 넣음(인터넷 연결 없이 나옴)
  ["serif", "명조 (기본)", `"Literata",Georgia,"Noto Serif KR",serif`, 0, "명조"],
  ["batang", "고운 바탕", `"Lora","Gowun Batang",Georgia,serif`, 1, "명조"],
  ["nmyeongjo", "나눔명조", `"EB Garamond","Nanum Myeongjo",Georgia,serif`, 1, "명조"],
  ["hahmlet", "함렛", `"Merriweather","Hahmlet",Georgia,serif`, 1, "명조"],
  ["songmyung", "송명", `"Crimson Pro","Song Myung",Georgia,serif`, 1, "명조"],
  ["sans", "고딕", `"Inter","Noto Sans KR",sans-serif`, 1, "고딕"],
  ["ngothic", "나눔고딕", `"Source Sans 3","Nanum Gothic",sans-serif`, 1, "고딕"],
  ["plex", "IBM 플렉스", `"IBM Plex Sans","IBM Plex Sans KR",sans-serif`, 1, "고딕"],
  ["easy", "읽기 쉬운 고딕", `"Atkinson Hyperlegible","Noto Sans KR",sans-serif`, 1, "고딕"],
  ["round", "둥근 고딕", `"Nunito","Gowun Dodum",sans-serif`, 1, "둥근·귀여운"],
  ["jua", "주아", `"Fredoka","Jua",sans-serif`, 1, "둥근·귀여운"],
  ["dongle", "동글", `"Quicksand","Dongle",sans-serif`, 1, "둥근·귀여운"],
  ["yeonsung", "연성", `"Comic Neue","Yeon Sung",sans-serif`, 1, "둥근·귀여운"],
  ["hand", "손글씨", `"Patrick Hand","Gaegu",cursive`, 1, "손글씨"],
  ["npen", "나눔펜", `"Kalam","Nanum Pen Script",cursive`, 1, "손글씨"],
  ["poorstory", "푸어 스토리", `"Short Stack","Poor Story",cursive`, 1, "손글씨"],
  ["himelody", "하이 멜로디", `"Indie Flower","Hi Melody",cursive`, 1, "손글씨"],
  ["brush", "붓글씨", `"Caveat","Nanum Brush Script",cursive`, 1, "손글씨"]
];
/* ----- 본문 모양 '책처럼' -----
   장 제목·시 찾기, 문장부호 다듬기. 화면 표시만 바꾸고 원문·저장 문장은 그대로 */
const HD_RE = /^(?:(?:chapter|letter|stave|canto|act|scene)\s+(?:[\divxlc]+\b|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)|(?:book|part|volume)\s+(?:the\s+\w+|[\divxlc]+\b|one|two|three|four|five|six|seven|eight)|(?:contents|preface|introduction|prologue|epilogue|postscript)\W*$|[IVXLC]+\.?$|(?:[IVXLC]+|\d{1,2})\.\s+[A-Z][^.]{2,60}$)/i;
const isHead = p => p.length <= 90 && !/^["“'‘*]/.test(p) && (HD_RE.test(p) || (/[A-Z]{3}/.test(p) && !/[a-z]/.test(p)));
const isVerse = list => list.length >= 10 && list.filter(p => p.length < 70 && !/["”.!?]$/.test(p)).length / list.length > .55;
// 화면에서만 문장부호를 책처럼(-- → —, 곧은 따옴표 → 둥근 따옴표). 원문·저장 문장은 그대로
function prettyMarks(pEl) {
  const w = document.createTreeWalker(pEl, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest(".ko,.kom") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  let n, prev = " ", open = false; const list = [];
  while ((n = w.nextNode())) list.push(n);
  list.forEach((t, i) => {
    const next = () => (list[i + 1] ? list[i + 1].data[0] : " ") || " ";
    let out = "", d = t.data.replace(/-{2,}/g, "\u2060\u2014");
    for (let k = 0; k < d.length; k++) {
      const c = d[k], nx = d[k + 1] || next();
      if (c === '"') { const o = /[\s(\[\u2014\u2018\u2060]/.test(prev) ? true : /\s/.test(nx) ? false : !open; out += o ? "\u201c" : "\u201d"; open = o; }
      else if (c === "'") out += /[\s(\[\u2014\u201c]/.test(prev) && /[A-Za-z]/.test(nx) && !/^(?:tis|twas|twere|twill|em|til|bout|cause)\b/i.test(d.slice(k + 1) || (list[i + 1] || {}).data || "") ? "\u2018" : "\u2019";
      else out += c;
      prev = out[out.length - 1];
    }
    if (out !== t.data) t.data = out;
  });
}
const ebFam = () => EB_FAMS.find(f => f[0] === settings.ebFam) || EB_FAMS[0];
const FAM_CSS = {};   // 글씨체 css를 한 번만 불러옴(앱 안의 파일)
const famCss = name => FAM_CSS[name] = FAM_CSS[name] || new Promise(res => {
  const l = document.createElement("link");
  l.rel = "stylesheet"; l.href = `fonts/eb/${name}.css`; l.onload = res;
  l.onerror = () => { delete FAM_CSS[name]; l.remove(); res(); };
  document.head.appendChild(l);
});
const loadEbFam = f => f[3] ? famCss(f[0]) : Promise.resolve();
const loadEbFamPreview = () => famCss("pv");   // 메뉴 미리보기: 이름 글자만 든 작은 글꼴
const FAM_FRONT = ["serif", "sans", "easy", "batang"];   // 앞에 보이는 4종, 나머지는 '더 보기'
let famMore = false;
function ebFamMenuHtml() {
  const cur = ebFam()[0], front = EB_FAMS.filter(f => FAM_FRONT.includes(f[0]) || f[0] === cur), rest = EB_FAMS.filter(f => !front.includes(f));
  const opt = f => `<button class="dd-opt ebf-opt ${f[0] === cur ? "on" : ""}" data-act="eb-fam-pick" data-f="${f[0]}" style="font-family:'PV ${f[0]}',${f[2].replace(/"/g, "'")}">
      <span>${f[1]}</span>${f[0] === cur ? "<small>✓</small>" : ""}</button>`;
  return front.map(opt).join("") + (famMore ? [...new Set(rest.map(f => f[4]))].map(c => `<div class="ebf-cat">${c}</div>` + rest.filter(f => f[4] === c).map(opt).join("")).join("")
    : `<button class="dd-opt ebf-more" data-act="eb-fam-more">글씨체 더 보기 (${rest.length})</button>`);
}
function toggleEbFamMenu(open) {
  const box = $("#ebFamDD"); if (!box) return;
  const menu = $("#rdSheet .ebf-menu"); if (!menu) return;
  open = open ?? !box.classList.contains("open");
  if (open) famMore = false;
  box.classList.toggle("open", open);
  if (!open) { menu.hidden = true; return; }
  loadEbFamPreview();
  menu.innerHTML = ebFamMenuHtml(); menu.hidden = false; menu.style.left = "0px";
  const r = menu.getBoundingClientRect(), over = r.right - (innerWidth - 8);
  if (over > 0) menu.style.left = Math.max(-r.left + 8, -over) + "px";
  const on = menu.querySelector(".on"); if (on) on.scrollIntoView({ block: "nearest" });
}
/* 책 표지: 실제 출판사 표지(저작권) 대신 책마다 색과 상징을 정해 직접 그린 표지 */
const COVER_MOTIFS = [
  [/1984/, "👁️"], [/christmas carol/, "🕯️"], [/huckleberry/, "🛶"], [/alice/, "🐇"], [/animal farm/, "🐷"], [/anna karenina/, "🚂"],
  [/owen meany/, "⚾"], [/two cities/, "🗼"], [/town like alice/, "🦘"], [/artemis/, "🧚"], [/black beauty/, "🐴"], [/brave new/, "🧪"],
  [/brideshead/, "🏰"], [/bridget/, "📔"], [/corelli/, "🪕"], [/catcher/, "🧢"], [/chocolate/, "🍫"], [/crime and punishment/, "⚖️"],
  [/copperfield/, "✒️"], [/quixote/, "🐎"], [/dracula/, "🦇"], [/dubliners/, "🍀"], [/^emma/, "💌"], [/grandet/, "💰"],
  [/frankenstein/, "⚡"], [/gone with/, "🌪️"], [/mister tom/, "🧒"], [/good omens/, "😇"], [/great expectations/, "🕰️"], [/grimm|household tales/, "🍎"],
  [/gulliver/, "⛵"], [/heidi/, "⛰️"], [/holes/, "🕳️"], [/jane eyre/, "🔥"], [/kane and abel/, "👬"], [/mis[eé]rables/, "🥖"],
  [/little women/, "👭"], [/lord of the rings/, "💍"], [/cholera/, "🌺"], [/bovary/, "🌹"], [/geisha/, "🌸"], [/sherlock/, "🔍"],
  [/metamorphosis/, "🪲"], [/middlemarch/, "🏘️"], [/midnight/, "🕛"], [/moby/, "🐋"], [/northanger/, "🏚️"], [/nostromo/, "⛏️"],
  [/underground/, "📝"], [/mice and men/, "🐁"], [/oliver twist/, "🎩"], [/solitude/, "🦋"], [/paradise lost/, "🐍"], [/persuasion/, "⚓"],
  [/pinocchio/, "🤥"], [/pride and prejudice/, "💃"], [/rebecca/, "🌊"], [/siddhartha/, "🪷"], [/terror and mystery/, "👻"], [/tess/, "🌾"],
  [/tom sawyer/, "🎣"], [/call of the wild/, "🐺"], [/colou?r of magic/, "🐢"], [/monte cristo/, "🗝️"], [/da vinci/, "🖼️"], [/gatsby/, "🍸"],
  [/jungle book/, "🐯"], [/the jungle/, "🏭"], [/mohicans/, "🏹"], [/sleepy hollow/, "🎃"], [/wardrobe/, "🦁"], [/lord of the flies/, "🐚"],
  [/lost world/, "🦕"], [/moonstone/, "💎"], [/phantom/, "🎭"], [/dorian/, "🖼️"], [/pilgrim/, "🚶"], [/pillars/, "⛪"], [/provost/, "🏛️"],
  [/ragged/, "🖌️"], [/scarlet letter/, "🅰️"], [/the stand/, "🌐"], [/jekyll/, "🧪"], [/thirty-?nine/, "🪜"], [/thorn birds/, "🌵"],
  [/turn of the screw/, "🕯️"], [/war of the worlds/, "🛸"], [/willows/, "🐸"], [/wizard of oz/, "🌈"], [/mockingbird/, "🐦"],
  [/treasure island/, "🏴‍☠️"], [/leagues/, "🐙"], [/ulysses/, "🌊"], [/vanity fair/, "🎪"], [/war and peace/, "❄️"], [/watership/, "🐇"],
  [/wuthering/, "🌬️"], [/hitchhiker/, "🌌"], [/game of thrones|clash of kings|storm of swords|feast for crows/, "👑"]
];
const COVER_PAL = [["#1f3b4d", "#3f7c8c"], ["#5b2333", "#b04a4a"], ["#2d3a2e", "#5f8a5a"], ["#3b2f5c", "#8268b8"], ["#6b3e1e", "#c9853a"],
  ["#1e2a44", "#4a63a8"], ["#4a1f3d", "#a8487a"], ["#2b4b4a", "#5aa39a"], ["#3d3a33", "#8d8270"], ["#5a2a1a", "#d06a3c"], ["#203040", "#6a8fb0"], ["#3a3046", "#9a7fa8"]];
function coverLabel(t) {
  const w = t.replace(/\(.*?\)/g, "").replace(/^(the|a|an) /i, "").replace(/^(adventures of|the adventures of|the strange case of|the memoirs of|memoirs of|the return of|return of) /i, "").split(/\s+/);
  let out = ""; for (const x of w) { if ((out + " " + x).trim().length > 16) break; out = (out + " " + x).trim(); }
  return out || w[0].slice(0, 12);
}
function coverHtml(b) {
  const at = (VOCAB.classics || []).findIndex(x => x.id === b.id);   // 고전 60권: classics/covers.webp(10칸×6줄, 순서는 library.js와 같음)
  if (at >= 0) return `<div class="eb-cover art" style="background-position:${(at % 10) / 9 * 100}% ${Math.floor(at / 10) / 5 * 100}%"></div>`;
  if (b.mine) return `<div class="eb-cover own">${ic(b.ocr || /^사진/.test(b.title || "") ? "cam" : "file")}<span>${esc(b.title || "")}</span></div>`;
  const t = (b.title || "").toLowerCase();
  const m = COVER_MOTIFS.find(([re]) => re.test(t));
  let h = 0; for (const c of b.title || "") h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [c1, c2] = COVER_PAL[h % COVER_PAL.length];
  const icon = m ? m[1] : "";
  return `<div class="eb-cover" style="background:linear-gradient(160deg,${c1},${c2})">${icon ? `<span class="cv-ic">${icon}</span>` : `<span class="cv-ch">${esc((b.title || "?").slice(0, 1))}</span>`}<span class="cv-t">${esc(coverLabel(b.title || ""))}</span></div>`;
}
const absUrl = p => new URL(p, location.href).href;
const HANGUL = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;
const OCR_BLOCKED = location.protocol === "file:";   // PC에서 index.html을 파일로 직접 열면 브라우저 보안상 글자 인식 작업자를 못 띄움
const OCR_BLOCKED_MSG = "PC에서 프로그램 파일을 직접 연 화면에서는 브라우저 보안 때문에 글자 인식이 안 돼요. 웹 버전(폰·태블릿·PC 브라우저)에서 넣어 주세요";
const isTablet = () => matchMedia(TABLET_MQ).matches;

/* 이 기기 저장소 (IndexedDB): books = 내가 넣은 책, ann = 형광펜·필기, src = 글자 인식 대기 중인 원본 */
const IDB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      try {
        const r = indexedDB.open("vocab-ebooks", 2);
        r.onupgradeneeded = () => { for (const s of ["books", "ann", "src"]) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: "id" }); };
        r.onsuccess = () => { this.db = r.result; res(this.db); };
        r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    });
  },
  async tx(store, mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction(store, mode); const r = fn(t.objectStore(store)); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }); },
  put(b, store = "books") { return this.tx(store, "readwrite", s => s.put(b)).catch(() => false); },
  get(id, store = "books") { return this.tx(store, "readonly", s => s.get(id)).catch(() => null); },
  del(id, store = "books") { return this.tx(store, "readwrite", s => s.delete(id)).catch(() => {}); },
  async all(store = "books") { try { return await this.tx(store, "readonly", s => s.getAll()) || []; } catch (e) { return []; } },
  async list() { return (await this.all()).map(v => ({ id: v.id, title: v.title, words: v.words, cat: v.cat || "내가 넣은 책", mine: true, ocr: v.ocr || null, updatedAt: v.updatedAt || 0, addedAt: v.addedAt || 0, pdf: v.pdf || 0, pdfScan: !!v.pdfScan, view: v.view || "text", ...(v.prob ? { prob: true, done: v.done || 0, th: v.th || "" } : {}) })); }
};

let ebLibP = null;
const ebLib = () => ebLibP || (ebLibP = (async () => {   // 책 목록(단어장의 형광펜 화면에서도 씀)
  try { await loadScript(encodeURI(EB_DIR + "library.js")); } catch (e) {}
  try { await loadScript("classics/library.js"); } catch (e) {}
  try { await loadScript("classics/meta.js"); } catch (e) {}
  EB.myBooks = await IDB.list().catch(() => []); EB.libLoaded = true;
})());
async function ebInit() {
  if (!EB.libLoaded) await ebLib();
  OCRQ.start();
  renderEbook();
}

/* 문단 → 페이지 */
function paginate(paras, target = 1800) {
  const pages = []; let start = 0, size = 0;
  paras.forEach((p, i) => {
    if (size > 0 && size + p.length > target) { pages.push([start, i]); start = i; size = 0; }
    size += p.length;
  });
  if (start < paras.length) pages.push([start, paras.length]);
  return pages.length ? pages : [[0, 0]];
}

/* 글자 → 문단 정리 (PDF·TXT·글자 인식 결과) */
function reflowText(text) {
  const pages = text.split("\f");
  const lines = pages.flatMap(p => p.split("\n")).map(l => l.trim());
  const lens = lines.filter(l => l.length > 40).map(l => l.length).sort((a, b) => a - b);
  const typical = lens.length ? lens[Math.floor(lens.length / 2)] : 70;
  const paras = []; let cur = "", prevLen = typical;
  for (const l of lines) {
    if (!l) { if (cur && (/[.!?:;"”’')\]다요]$/.test(cur) || cur.length < 80)) { paras.push(cur); cur = ""; } continue; }
    if (/^[\divxlcIVXLC\-–— .]{1,8}$/.test(l)) continue;
    if (cur && prevLen < typical * 0.78 && /[.!?:;"”’')\]다요]$/.test(cur)) { paras.push(cur); cur = ""; }
    if (cur) cur = (cur.endsWith("-") && /^[a-z]/.test(l)) ? cur.slice(0, -1) + l : cur + " " + l;
    else cur = l;
    prevLen = l.length;
  }
  if (cur) paras.push(cur);
  return splitLong(paras);
}
function splitLong(paras) {
  const out = [];
  for (let p of paras) {
    p = p.replace(/\s+/g, " ").trim();
    while (p.length > 1800) { let cut = Math.max(p.lastIndexOf(". ", 1500), p.lastIndexOf("? ", 1500), p.lastIndexOf("! ", 1500)); if (cut < 400) cut = p.lastIndexOf(" ", 1500); if (cut < 1) cut = 1500; out.push(p.slice(0, cut + 1).trim()); p = p.slice(cut + 1).trim(); }
    if (p) out.push(p);
  }
  return out;
}
/* 붙여넣은 글: 짧은 줄이 많으면(카톡 대화 등) 줄마다 문단, 아니면 빈 줄 기준 */
function pasteParas(text) {
  const lines = text.replace(/\r/g, "").split("\n").map(l => l.trim()).filter(Boolean);
  const avg = lines.reduce((a, l) => a + l.length, 0) / Math.max(lines.length, 1);
  if (avg < 60) return splitLong(lines);
  return splitLong(text.replace(/\r/g, "").split(/\n\s*\n/).map(b => b.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean));
}
const countWords = paras => paras.reduce((a, p) => a + (p.match(/[A-Za-z]+/g) || []).length, 0);

async function loadPdfJs() {
  if (!window.pdfjsLib) {
    await loadScript("lib/pdf.min.js");
    pdfjsLib.GlobalWorkerOptions.workerSrc = absUrl("lib/pdf.worker.min.js");
  }
}
/* PDF: 글자층이 있으면 바로 읽고, 거의 없으면(스캔) 글자 인식으로 넘김 */
async function readPdf(file) {
  await loadPdfJs();
  const pdf = await pdfjsLib.getDocument(PDF_OPT(await file.arrayBuffer())).promise;
  let text = "", chars = 0;
  for (let i = 1; i <= pdf.numPages; i++) {
    const tc = await (await pdf.getPage(i)).getTextContent();
    const t = tc.items.map(it => it.str + (it.hasEOL ? "\n" : "")).join("");
    chars += (t.match(/[A-Za-z가-힣]/g) || []).length;
    text += t + "\f";
    if (i % 10 === 0) { EB.busy = `PDF 읽는 중… ${i} / ${pdf.numPages}쪽`; renderEbook(); }
  }
  return { paras: reflowText(text), scanned: chars / pdf.numPages < 40, pages: pdf.numPages };
}
async function readEpub(file) {
  if (!window.JSZip) await loadScript("lib/jszip.min.js");
  const zip = await JSZip.loadAsync(file);
  const xml = s => new DOMParser().parseFromString(s, "application/xml");
  const cont = xml(await zip.file("META-INF/container.xml").async("string"));
  const opfPath = cont.querySelector("rootfile").getAttribute("full-path");
  const base = opfPath.includes("/") ? opfPath.slice(0, opfPath.lastIndexOf("/") + 1) : "";
  const opf = xml(await zip.file(opfPath).async("string"));
  const items = {}; opf.querySelectorAll("manifest > item").forEach(it => items[it.getAttribute("id")] = it.getAttribute("href"));
  const paras = [];
  for (const ref of opf.querySelectorAll("spine > itemref")) {
    const href = items[ref.getAttribute("idref")]; if (!href) continue;
    const f = zip.file(decodeURIComponent(base + href)); if (!f) continue;
    paras.push(...htmlParas(await f.async("string")));
  }
  return splitLong(paras);
}
function htmlParas(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const out = [];
  doc.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li,blockquote,pre,td").forEach(el => {
    if (el.querySelector("p,li,blockquote")) return;
    const t = el.textContent.replace(/\s+/g, " ").trim(); if (t) out.push(t);
  });
  if (!out.length && doc.body) return pasteParas(doc.body.innerText || doc.body.textContent || "");
  return out;
}
async function readDocx(file) {
  if (!window.JSZip) await loadScript("lib/jszip.min.js");
  const zip = await JSZip.loadAsync(file);
  const x = await zip.file("word/document.xml").async("string");
  const doc = new DOMParser().parseFromString(x, "application/xml");
  const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const paras = [];
  for (const p of doc.getElementsByTagNameNS(W, "p")) {
    let t = "";
    for (const n of p.getElementsByTagNameNS(W, "*")) {
      if (n.localName === "t") t += n.textContent;
      else if (n.localName === "tab") t += " ";
      else if (n.localName === "br") t += " ";
    }
    t = t.replace(/\s+/g, " ").trim(); if (t) paras.push(t);
  }
  return splitLong(paras);
}
function mdParas(text) {
  return pasteParas(text.replace(/^#{1,6}\s*/gm, "").replace(/^\s*[-*+>]\s+/gm, "").replace(/[*_`]{1,3}([^*_`]+)[*_`]{1,3}/g, "$1").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1"));
}

/* 책 저장 공통 */
async function saveMyBook(book, open = true) {
  book.updatedAt = Date.now();
  book.cat = book.cat || "내가 넣은 책";
  book.mine = true;
  if (!book.addedAt) book.addedAt = Date.now();   // 홈에서 '새로 넣은 자료'로 먼저 보여 줌
  await IDB.put(book);
  EB.myBooks = await IDB.list();
  EBSync.pushBook(book);
  if (open) { const f = EB.addFrom || null; EB.addFrom = null; if (S.tab !== "ebook") setTab("ebook"); if (book.view === "pdf") await PV.open(book); else await openBook(book, book.paras); EB.from = f; }
  else if (S.tab === "home") Home.render(); else renderEbook();
}
const bookId = (name, size) => "my-" + (name.replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9가-힣]+/g, "-").toLowerCase().slice(0, 60) || "book") + "-" + (size || Date.now());

/* 여러 파일 한 번에: 사진은 한 권으로 묶고, 나머지는 파일마다 한 권 */
async function importFiles(files) {
  files = [...files]; if (!files.length) return;
  const imgs = files.filter(f => /^image\//.test(f.type) || /\.(png|jpe?g|webp|gif|bmp|heic)$/i.test(f.name));
  const others = files.filter(f => !imgs.includes(f));
  const pdfs = others.filter(f => /\.pdf$/i.test(f.name) || f.type === "application/pdf").length;
  const view = pdfs ? await askPdf(pdfs) : "text"; if (!view) return;
  for (const f of others) await importFile(f, others.length === 1 && !imgs.length, view);
  if (imgs.length && OCR_BLOCKED) toast(OCR_BLOCKED_MSG);
  else if (imgs.length) {
    imgs.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    const title = imgs.length === 1 ? imgs[0].name.replace(/\.[^.]+$/, "") : `사진 ${imgs.length}장 (${new Date().toLocaleDateString("ko-KR")})`;
    const id = bookId(title, imgs.reduce((a, f) => a + f.size, 0));
    await IDB.put({ id, kind: "images", files: imgs }, "src");
    await saveMyBook({ id, title, words: 0, paras: [], ocr: { done: 0, total: imgs.length, kind: "images" } }, false);
    toast(`사진 ${imgs.length}장 글자 인식을 시작해요`);
    OCRQ.add(id);
  }
}
/* ===== 📷 사진 찍어 문서로: 여러 장 → 한 문서(또는 기존 문서 뒤에 이어 붙이기), 기기 안에서 글자 인식 ===== */
const CAM = { open: false, shots: [], title: "", target: "" };
async function camPrep(file, color) {   // color: 문제 사진은 눈으로 볼 것이라 색을 그대로 둠
  // 폰 사진(1200만 화소 이상)은 줄이고, 흑백·명암을 넓혀 인식을 빠르고 정확하게
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"); g.drawImage(bmp, 0, 0, w, h); if (bmp.close) bmp.close();
    if (color) return await new Promise(r => c.toBlob(b => r(b || file), "image/jpeg", 0.85));
    const im = g.getImageData(0, 0, w, h), d = im.data, hist = new Uint32Array(256);
    for (let i = 0; i < d.length; i += 4) { const y = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000 | 0; d[i] = y; hist[y]++; }
    const n = w * h; let lo = 0, hi = 255, acc = 0;
    for (; lo < 254 && (acc += hist[lo]) < n * 0.01; lo++);
    acc = 0; for (; hi > lo + 1 && (acc += hist[hi]) < n * 0.01; hi--);
    const span = Math.max(1, hi - lo);
    for (let i = 0; i < d.length; i += 4) { const v = Math.max(0, Math.min(255, (d[i] - lo) * 255 / span)); d[i] = d[i + 1] = d[i + 2] = v; }
    g.putImageData(im, 0, 0);
    return await new Promise(r => c.toBlob(b => r(b || file), "image/jpeg", 0.9));
  } catch (e) { return file; }
}
/* 파일 고르기 칸을 화면 밖에 한 번만 만들어 둠: 카메라를 여는 동안 화면이 다시 그려져도 사진을 놓치지 않게(아이폰) */
const CAM_IN = {};
function camInput(kind) {
  if (CAM_IN[kind]) return CAM_IN[kind];
  const i = document.createElement("input");
  i.type = "file"; i.accept = kind === "file" ? ".pdf,.epub,.txt,.docx,.html,.htm,.md,image/*" : "image/*";
  if (kind === "shot") i.setAttribute("capture", "environment"); else i.multiple = true;
  i.dataset.kind = kind;
  i.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0";
  i.addEventListener("change", () => { const fs = [...(i.files || [])]; i.value = ""; if (!fs.length) return; if (kind !== "file") return camAdd(fs); EB.addFrom = S.tab === "home" ? "home" : null; importFiles(fs); });
  document.body.appendChild(i);
  return (CAM_IN[kind] = i);
}
async function camAdd(files) {
  try {
    files = [...files].filter(f => !f.type || /^image\//.test(f.type) || /\.(png|jpe?g|webp|gif|bmp|heic|heif)$/i.test(f.name));
    if (!files.length) { toast("사진 파일이 아니에요"); return; }
    camOpen(); camThumbs(`사진 ${files.length}장 정리 중…`);
    for (const f of files) { const b = await camPrep(f, CAM.prob); CAM.shots.push({ blob: b, url: URL.createObjectURL(b) }); camThumbs(); }
    toast(`사진 ${CAM.shots.length}장이 모였어요. 사진을 누르면 자를 수 있어요`);
  } catch (e) { toast("사진을 넣지 못했어요: " + (e.message || e)); }
  camThumbs();
}
function camReset() { CAM.shots.forEach(x => URL.revokeObjectURL(x.url)); Object.assign(CAM, { open: false, shots: [], title: "", target: "", prob: false }); ovClose("camBox"); }
/* ===== 문제 사진(2026-12-27): 틀린 문제를 찍어 넣으면 '다 풀었어요'를 누를 때까지 홈에 보임 =====
   - 책 기록에 prob: true, done: 다 푼 시각(0이면 아직), th: 작은 그림. 사진은 src의 'id#img', 단어 자리는 'id#box'
   - 화면은 PDF 보기(PV)를 그대로 씀: 사진 위에서 단어를 누르고, 글자로도 볼 수 있음. 이 기기에만 두고 계정 동기화도 안 함 */
const probList = done => EB.myBooks.filter(b => b.prob && !!b.done === !!done).sort((a, b) => done ? b.done - a.done : a.addedAt - b.addedAt);
const probStrip = (list, attr) => `<div class="pb-strip">${list.map(b => `<button class="pb" ${attr(b)}><img src="${esc(b.th)}" alt=""><span>${esc(b.title)}</span></button>`).join("")}</div>`;
function probAdd() { camReset(); CAM.prob = true; camOpen(); camThumbs(); }
async function probThumb(blob) {
  const m = await createImageBitmap(blob), w = 240, h = Math.round(Math.min(m.height / m.width * w, 320)), c = document.createElement("canvas"); c.width = w; c.height = h;
  c.getContext("2d").drawImage(m, 0, 0, w, m.height / m.width * w); if (m.close) m.close();
  return c.toDataURL("image/jpeg", 0.7);
}
async function probSave() {
  const btn = $("#camSaveBtn"), name = (($("#camTitle") || {}).value || "").trim(), one = ($("#camSplit") || {}).value === "one", shots = CAM.shots.map(x => x.blob);
  if (btn) { btn.disabled = true; btn.textContent = "넣는 중…"; }
  const sets = one ? [shots] : shots.map(x => [x]), now = new Date(), base = name || `${now.getMonth() + 1}월 ${now.getDate()}일 문제`;
  const used = new Set(EB.myBooks.map(b => b.title)), ids = [];
  try {
    for (const [i, set] of sets.entries()) {
      let title = base; for (let k = 2; used.has(title); k++) title = `${base} ${k}`; used.add(title);
      const id = `my-prob-${now.getTime()}-${i}`, n = set.length;
      if (await IDB.put({ id: id + "#img", files: set }, "src") === false) throw new Error("저장 공간이 모자라요");
      const ocr = OCR_BLOCKED ? null : { done: 0, total: n, kind: "images" };
      if (ocr) await IDB.put({ id, kind: "images", files: await Promise.all(set.map(b => camPrep(b))) }, "src");
      await IDB.put({ id, title, words: 0, paras: [], cat: "문제", mine: true, prob: true, done: 0, th: await probThumb(set[0]), pdf: n, pdfScan: true, view: "pdf", ocr, addedAt: now.getTime() + i, updatedAt: now.getTime() });
      ids.push(id);
    }
  } catch (e) { toast("문제를 넣지 못했어요: " + (e.message || e)); }
  EB.myBooks = await IDB.list();
  if (!ids.length) { if (btn) { btn.disabled = false; btn.textContent = "문제 넣기"; } return; }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  camReset(); if (S.tab === "home") Home.render(); else if (S.tab === "ebook") renderEbook(); else setTab("home");
  toast(OCR_BLOCKED ? "문제를 넣었어요. 이 화면에서는 사진만 볼 수 있어요" : `문제 ${ids.length}개를 넣었어요. 다 풀 때까지 홈에 보여요`);
  if (!OCR_BLOCKED) ids.forEach(id => OCRQ.add(id));
}
async function probDone(id, on) {
  const at = on ? Date.now() : 0, m = EB.myBooks.find(b => b.id === id); if (m) m.done = at;   // 글자를 읽는 중이면 OCRQ가 이 값을 가져가 저장함
  const b = await IDB.get(id); if (b) { b.done = at; await IDB.put(b); }
}
async function camSave() {
  if (!CAM.shots.length) return;
  if (CAM.prob) return probSave();
  CAM.title = ($("#camTitle") || {}).value || ""; CAM.target = ($("#camTarget") || {}).value || "";
  if (OCR_BLOCKED) { toast(OCR_BLOCKED_MSG); return; }
  const files = CAM.shots.map((x, i) => new File([x.blob], `p${i + 1}.jpg`, { type: "image/jpeg" }));
  const n = files.length; let id;
  if (CAM.target) {
    const book = await IDB.get(CAM.target);
    if (!book) { toast("이어 붙일 문서를 찾지 못했어요"); return; }
    id = book.id;
    await IDB.put({ id, kind: "images", files }, "src");
    book.ocrBase = book.paras || []; book.ocr = { done: 0, total: n, kind: "images" };
    await saveMyBook(book, false);
  } else {
    const title = CAM.title.trim() || `사진 문서 ${new Date().toLocaleString("ko-KR")}`;
    id = bookId(title, Date.now());
    await IDB.put({ id, kind: "images", files }, "src");
    await saveMyBook({ id, title, words: 0, paras: [], ocr: { done: 0, total: n, kind: "images" } }, false);
  }
  camReset(); if (S.tab === "home") Home.render(); else if (S.tab !== "ebook") setTab("ebook"); else renderEbook();
  toast(`사진 ${n}장 글자 인식을 시작해요. 끝나면 알려 드릴게요`);
  OCRQ.add(id);
}
/* 화면 위에 따로 띄우는 창(카메라·자르기·글 고치기): 서재 화면이 다시 그려져도 입력 중인 글자·자판이 사라지지 않게 */
function ovOpen(id, cls, html) {
  let box = document.getElementById(id);
  if (!box) { box = document.createElement("div"); box.id = id; box.className = "ov-bg " + (cls || ""); box.innerHTML = html; document.body.appendChild(box); }
  document.body.classList.add("ov-open");
  return box;
}
function ovClose(id) { const b = document.getElementById(id); if (b) b.remove(); if (!document.querySelector(".ov-bg")) document.body.classList.remove("ov-open"); }
function camHtml() { return ""; }
function camOpen() {
  CAM.open = true;
  ovOpen("camBox", "", `<div class="ov-card">
    <div class="ov-top"><b>${CAM.prob ? "문제 넣기" : "사진으로 문서 만들기"}</b><span class="muted" id="camN"></span><span class="sp"></span><button class="btn sm" data-act="cam-cancel">닫기</button></div>
    <div class="cam-grid" id="camGrid"></div>
    <div class="bar"><button class="btn" data-act="cam-shot">${CAM.prob ? "사진 찍기" : "한 장 더 찍기"}</button><button class="btn" data-act="cam-pick">앨범에서 고르기</button></div>
    ${CAM.prob ? `<input id="camTitle" placeholder="이름 (예: 모의고사 23번). 비워 두면 날짜로" maxlength="40" autocomplete="off">
    <select id="camSplit" hidden><option value="each">사진마다 한 문제씩 넣기</option><option value="one">모두 한 문제로 묶기</option></select>
    <button class="btn primary" data-act="cam-save" id="camSaveBtn">문제 넣기</button>
    <p class="muted cam-tip">사진을 누르면 <b>필요한 부분만 자를 수</b> 있어요. 넣은 문제는 <b>다 풀었어요</b>를 누를 때까지 홈에 보여요. 사진은 이 기기에만 저장돼요. 기록 파일에는 들어가지 않으니, 앱을 지우거나 기기를 바꾸면 사라져요.</p>` : `<input id="camTitle" placeholder="문서 제목 (비워 두면 날짜로 저장)" maxlength="80" autocomplete="off">
    <select id="camTarget"><option value="">새 문서로 저장</option>${EB.myBooks.filter(b => !b.ocr && !b.prob).map(b => `<option value="${esc(b.id)}">'${esc(b.title)}' 뒤에 이어 붙이기</option>`).join("")}</select>
    <button class="btn primary" data-act="cam-save" id="camSaveBtn">글자 인식해서 E북에 저장</button>
    <p class="muted cam-tip">사진을 누르면 <b>필요한 부분만 자르기·회전</b>을 할 수 있어요. 글자 인식은 이 기기 안에서 처리돼요(사진을 인터넷으로 보내지 않아요). 한 장에 10~30초쯤 걸리고, 앱을 닫았다 열면 이어서 해요. 다 되면 책을 열어 <b>고치기</b>·<b>내보내기</b>를 쓸 수 있어요.</p>`}
  </div>`);
}
function camThumbs(busy) {
  const g = $("#camGrid"); if (!g) return;
  const n = CAM.shots.length;
  g.innerHTML = CAM.shots.map((x, i) => `<div class="cam-shot"><img src="${x.url}" alt="${i + 1}번째 사진" data-act="cam-crop" data-i="${i}"><span class="cam-no">${i + 1}</span>${x.orig ? `<span class="cam-cut">자름</span>` : ""}
      <div class="cam-ctl"><button class="btn sm" data-act="cam-move" data-i="${i}" data-d="-1" ${i ? "" : "disabled"} title="앞으로">${ic("prev")}</button><button class="btn sm" data-act="cam-del" data-i="${i}" title="빼기">${ic("x")}</button><button class="btn sm" data-act="cam-move" data-i="${i}" data-d="1" ${i < n - 1 ? "" : "disabled"} title="뒤로">${ic("next")}</button></div></div>`).join("")
    || `<p class="muted cam-tip">글자가 화면에 꽉 차게, 그림자 없이 반듯하게 찍어 주세요.${CAM.prob ? "" : " 여러 장을 찍으면 순서대로 한 문서가 돼요."}</p>`;
  const sp = $("#camSplit"); if (sp) sp.hidden = n < 2;
  const nEl = $("#camN"); if (nEl) nEl.textContent = busy || (n ? n + "장" : "");
  const sb = $("#camSaveBtn"); if (sb) sb.disabled = !n || !!busy;
}
/* ✂️ 자르기·회전 */
const CROP = { i: -1, W: 0, H: 0, r: null, drag: null };
function cropOpen(i) {
  const x = CAM.shots[i]; if (!x) return;
  CROP.i = i;
  ovOpen("cropBox", "crop", `<div class="crop-top"><button class="btn sm" data-act="crop-cancel">취소</button><button class="btn sm" data-act="crop-rot">${ic("replay")}회전</button><button class="btn sm" data-act="crop-reset" ${x.orig ? "" : "disabled"}>원본으로</button><button class="btn sm primary" data-act="crop-ok">자르기</button></div>
    <div class="crop-stage" id="cropStage"><img id="cropImg" alt=""><div class="crop-rect" id="cropRect"><i data-h="nw"></i><i data-h="ne"></i><i data-h="sw"></i><i data-h="se"></i></div></div>
    <p class="crop-tip">네 모서리의 노란 점을 끌어 남길 부분을 고르세요. 상자 가운데를 끌면 통째로 움직여요.</p>`);
  cropLoad(x.url);
}
function cropLoad(url) {
  const img = $("#cropImg"); if (!img) return;
  img.onload = () => { CROP.W = img.naturalWidth; CROP.H = img.naturalHeight; const m = Math.round(Math.min(CROP.W, CROP.H) * 0.03); CROP.r = { x: m, y: m, w: CROP.W - 2 * m, h: CROP.H - 2 * m }; cropDraw(); };
  img.src = url;
}
function cropDraw() {
  const img = $("#cropImg"), rect = $("#cropRect"); if (!img || !rect || !CROP.W) return;
  const s = img.clientWidth / CROP.W, r = CROP.r;
  Object.assign(rect.style, { left: img.offsetLeft + r.x * s + "px", top: img.offsetTop + r.y * s + "px", width: r.w * s + "px", height: r.h * s + "px" });
}
async function cropApply(rot) {
  const x = CAM.shots[CROP.i], img = $("#cropImg"); if (!x || !img || !CROP.W) return;
  const c = document.createElement("canvas"), g = c.getContext("2d");
  if (rot) { c.width = CROP.H; c.height = CROP.W; g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(img, 0, 0); }
  else { const r = { x: Math.round(CROP.r.x), y: Math.round(CROP.r.y), w: Math.round(CROP.r.w), h: Math.round(CROP.r.h) }; c.width = r.w; c.height = r.h; g.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h); }
  const b = await new Promise(res => c.toBlob(res, "image/jpeg", 0.92)); if (!b) return;
  if (!x.orig) x.orig = x.blob;
  URL.revokeObjectURL(x.url); x.blob = b; x.url = URL.createObjectURL(b);
  camThumbs();
  if (rot) { const rb = $("[data-act=crop-reset]"); if (rb) rb.disabled = false; cropLoad(x.url); } else ovClose("cropBox");
}
document.addEventListener("pointerdown", ev => {
  const rect = ev.target.closest && ev.target.closest("#cropRect"); if (!rect) return;
  ev.preventDefault();
  const img = $("#cropImg");
  CROP.drag = { h: ev.target.dataset.h || "move", x0: ev.clientX, y0: ev.clientY, r0: { ...CROP.r }, s: img.clientWidth / CROP.W, id: ev.pointerId };
  try { rect.setPointerCapture(ev.pointerId); } catch (e) {}
}, { passive: false });
document.addEventListener("pointermove", ev => {
  const d = CROP.drag; if (!d || ev.pointerId !== d.id) return;
  ev.preventDefault();
  const dx = (ev.clientX - d.x0) / d.s, dy = (ev.clientY - d.y0) / d.s, MIN = Math.max(40, Math.min(CROP.W, CROP.H) * 0.06);
  let { x, y, w, h } = d.r0;
  if (d.h === "move") { x = Math.min(Math.max(0, x + dx), CROP.W - w); y = Math.min(Math.max(0, y + dy), CROP.H - h); }
  else {
    if (d.h.includes("w")) { const nx = Math.min(Math.max(0, x + dx), x + w - MIN); w += x - nx; x = nx; }
    if (d.h.includes("e")) w = Math.min(Math.max(MIN, w + dx), CROP.W - x);
    if (d.h.includes("n")) { const ny = Math.min(Math.max(0, y + dy), y + h - MIN); h += y - ny; y = ny; }
    if (d.h.includes("s")) h = Math.min(Math.max(MIN, h + dy), CROP.H - y);
  }
  CROP.r = { x, y, w, h }; cropDraw();
}, { passive: false });
document.addEventListener("pointerup", ev => { if (CROP.drag && ev.pointerId === CROP.drag.id) CROP.drag = null; });
document.addEventListener("pointercancel", ev => { if (CROP.drag && ev.pointerId === CROP.drag.id) CROP.drag = null; });
/* 글 고치기: 화면 위 창 */
function edOpen() {
  ovOpen("edBox", "", `<div class="ov-card ed-card">
    <div class="ov-top"><b>글 고치기</b><span class="sp"></span><button class="btn sm" data-act="ed-cancel">취소</button><button class="btn sm primary" data-act="ed-save">저장</button></div>
    <input id="edTitle" maxlength="80" placeholder="제목" autocomplete="off">
    <textarea id="edText" spellcheck="false"></textarea>
    <p class="muted cam-tip">문단 사이는 빈 줄로 나눠요. 글을 고치면 이 책에 해 둔 형광펜 위치가 어긋날 수 있어요.</p>
  </div>`);
  $("#edTitle").value = EB.book.title; $("#edText").value = EB.paras.join("\n\n");
}
/* 내가 넣은 책: 글 고치기·텍스트로 내보내기 */
function edParas(text) {
  return splitLong(text.replace(/\r/g, "").split(/\n\s*\n/).map(b => b.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean));
}
async function ebExport() {
  const t = EB.book.title, name = (t.replace(/[\\/:*?"<>|]+/g, " ").trim() || "문서") + ".txt";
  const txt = "﻿" + t + "\n\n" + EB.paras.join("\n\n") + "\n";
  if (NATIVE) { try { await nativeSave(name, txt); } catch (e) { toast("내보내지 못했어요"); } return; }
  const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
  const file = new File([blob], name, { type: "text/plain" });
  if (isMobile() && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: t }); return; } catch (e) { if (e.name === "AbortError") return; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast(`'${name}' 파일로 저장했어요`);
}

async function importFile(file, open, view) {
  EB.busy = `'${file.name}' 여는 중…`; if (S.tab === "home") toast(EB.busy); else renderEbook();
  try {
    const ext = file.type === "application/pdf" ? "pdf" : file.name.toLowerCase().split(".").pop();
    const title = file.name.replace(/\.[^.]+$/, "");
    const id = bookId(file.name, file.size);
    let paras, pdf = {};
    if (ext === "pdf") {
      const r = await readPdf(file);
      if (await IDB.put({ id: id + "#pdf", file }, "src") !== false) pdf = { pdf: r.pages, view, pdfScan: r.scanned };
      else if (view === "pdf") toast("저장 공간이 모자라 원본 PDF를 보관하지 못했어요. 글자로 넣을게요");
      if (r.scanned) {
        EB.busy = "";
        const asPdf = pdf.view === "pdf";
        if (OCR_BLOCKED && !asPdf) { IDB.del(id + "#pdf", "src"); toast(OCR_BLOCKED_MSG); if (S.tab === "ebook") renderEbook(); return; }
        if (OCR_BLOCKED) { await saveMyBook({ id, title, words: 0, paras: [], ...pdf }, open); toast("스캔한 PDF라 이 화면에서는 단어를 누를 수 없어요. 웹 버전에서 넣으면 돼요"); return; }
        await IDB.put({ id, kind: "pdf", files: [file] }, "src");
        await saveMyBook({ id, title, words: 0, paras: [], ...pdf, ocr: { done: 0, total: r.pages, kind: "pdf" } }, open && asPdf);
        toast(`스캔 PDF예요. ${r.pages}쪽 글자 인식을 시작해요`);
        OCRQ.add(id);
        return;
      }
      paras = r.paras;
    }
    else if (ext === "epub") paras = await readEpub(file);
    else if (ext === "docx") paras = await readDocx(file);
    else if (ext === "html" || ext === "htm") paras = htmlParas(await file.text());
    else if (ext === "md") paras = mdParas(await file.text());
    else if (ext === "txt") { const t = await file.text(); paras = /\n\s*\n/.test(t) || t.length > 3000 ? reflowText(t) : pasteParas(t); }
    else { EB.busy = ""; toast(`'${file.name}'은(는) 열 수 없는 형식이에요`); renderEbook(); return; }
    EB.busy = "";
    if (!paras.length && pdf.view !== "pdf") { toast(`'${file.name}'에서 글자를 찾지 못했어요`); renderEbook(); return; }
    await saveMyBook({ id, title, words: countWords(paras), paras, ...pdf }, open);
  } catch (e) { EB.busy = ""; toast("파일을 열지 못했어요: " + (e.message || e)); renderEbook(); }
}

/* ===== 글자 인식 (Tesseract, 영어+한국어, 기기 안에서 처리) ===== */
const OCR = {
  worker: null, loading: null,
  get() {
    if (this.worker) return Promise.resolve(this.worker);
    if (this.loading) return this.loading;
    this.loading = (async () => {
      await loadScript("lib/tesseract/tesseract.min.js");
      await Promise.all(["eng", "kor"].map(l => (window.OCR_LANG || {})[l] ? 0 : loadScript(`lib/tesseract/lang/${l}.js`)));
      const bin = b64 => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
      const langs = ["eng", "kor"].map(code => ({ code, data: bin(OCR_LANG[code]) }));
      this.worker = await Tesseract.createWorker(langs, 1, {
        workerPath: absUrl("lib/tesseract/worker.min.js"),
        corePath: absUrl("lib/tesseract/core"),
        cacheMethod: "none"   // worker.min.js는 tesseract.js 6.0.1의 {code,data} 버그(l.data→l.code)를 한 곳 고친 판
      });
      return this.worker;
    })();
    this.loading.catch(() => { this.loading = null; });
    return this.loading;
  },
  boxes: null,   // 마지막으로 읽은 그림의 단어 자리 [글자, x, y, 폭, 높이, 줄 처음인지]
  async text(img) {
    this.boxes = [];
    const w = await this.get();
    const { data } = await w.recognize(img, {}, { text: true, blocks: true });
    if (!data.blocks) return data.text || "";
    // 한글은 글자 사이에 띄어쓰기가 잘못 들어가기 쉬워서, 실제 간격(픽셀)을 보고 다시 붙임
    const out = [];
    for (const bl of data.blocks) {
      for (const par of bl.paragraphs || []) {
        for (const ln of par.lines || []) {
          const ws = ln.words || []; if (!ws.length) continue;
          ws.forEach((w, i) => { const m = w.text.match(/[A-Za-z][A-Za-z'’-]*/); if (m && (w.confidence ?? 100) > 30) this.boxes.push([m[0], w.bbox.x0, w.bbox.y0, w.bbox.x1 - w.bbox.x0, w.bbox.y1 - w.bbox.y0, i ? 0 : 1, w.text.slice(m.index + m[0].length)]); else if (/[가-힣]/.test(w.text)) this.boxes.push(0); });   // 0 = 한글(문장이 끊기는 곳)
          const h = Math.max(1, ln.bbox.y1 - ln.bbox.y0);
          let t = ws[0].text;
          for (let i = 1; i < ws.length; i++) {
            const a = ws[i - 1], b = ws[i], gap = b.bbox.x0 - a.bbox.x1;
            const ko = /[가-힣]$/.test(a.text) && /^[가-힣]/.test(b.text);
            t += (ko && gap < h * 0.33) ? b.text : " " + b.text;
          }
          out.push(t);
        }
        out.push("");
      }
    }
    return out.join("\n");
  }
};
/* 인식 대기열: 한 번에 한 권, 쪽마다 저장 → 앱을 닫았다 열면 이어서 */
const OCRQ = {
  queue: [], running: false,
  start() { if (!EB.ocrOn) { EB.ocrOn = true; this.resume(); } },   // 앱을 켠 뒤 한 번: 홈이든 E북이든 먼저 여는 쪽에서
  add(id) { if (!this.queue.includes(id)) this.queue.push(id); this.run(); },
  async resume() { for (const b of EB.myBooks) if (b.ocr && b.ocr.done < b.ocr.total && await IDB.get(b.id, "src")) this.add(b.id); },
  async run() {
    if (this.running) return; this.running = true;
    while (this.queue.length) {
      const id = this.queue[0];
      try { await this.process(id); }
      catch (e) { toast("글자 인식 중 문제가 생겼어요: " + (e.message || e)); }
      this.queue.shift();
    }
    this.running = false;
  },
  async process(id) {
    const src = await IDB.get(id, "src"); let book = await IDB.get(id);
    if (!src || !book || !book.ocr) return;
    let pdf = null;
    if (src.kind === "pdf") { await loadPdfJs(); pdf = await pdfjsLib.getDocument(PDF_OPT(await src.files[0].arrayBuffer())).promise; }
    book.ocrText = book.ocrText || [];
    for (let i = book.ocr.done; i < book.ocr.total; i++) {
      if (!(await IDB.get(id, "src"))) return;   // 도중에 삭제됨
      let img;
      if (pdf) {
        const page = await pdf.getPage(i + 1);
        const vp = page.getViewport({ scale: 2 });
        img = document.createElement("canvas"); img.width = vp.width; img.height = vp.height;
        await page.render({ canvasContext: img.getContext("2d"), viewport: vp }).promise;
      } else img = src.files[i];
      book.ocrText[i] = await OCR.text(img);
      if (book.prob) book.ocrText[i] = book.ocrText[i].replace(/^[ \t]*(?:[①-⑳]|[@®©●•°*¢])[ \t]*(?=[A-Za-z가-힣])/gm, "\n• ");   // 보기 번호 ①②는 글자 인식이 @, ®로 읽어서 점으로 바꾸고 한 줄씩 나눔
      if (book.pdf && (pdf || book.prob)) { const bx = await IDB.get(id + "#box", "src") || { id: id + "#box", pages: [] }; bx.pages[i] = OCR.boxes.map(b => b && [b[0], b[1] / 2, b[2] / 2, b[3] / 2, b[4] / 2, b[5], b[6]]); await IDB.put(bx, "src"); PV.boxed(id, i); }
      book.ocr.done = i + 1;
      book.paras = (book.ocrBase || []).concat(reflowText(book.ocrText.join("\f")));
      book.words = countWords(book.paras);
      { const m0 = EB.myBooks.find(b => b.id === id); if (m0 && m0.view) book.view = m0.view; if (m0 && book.prob) book.done = m0.done; }   // 읽는 동안 보기 방식을 바꿨으면 지킴
      await IDB.put(book);
      const m = EB.myBooks.find(b => b.id === id); if (m) { m.ocr = { ...book.ocr }; m.words = book.words; }
      if (S.tab === "ebook" && EB.mode === "lib") renderEbook(); else if (S.tab === "home") Home.books();
      if (EB.mode === "read" && !EB.edit && EB.book && EB.book.id === id && (i % 5 === 4 || i + 1 === book.ocr.total)) { EB.paras = book.paras; rdPrepare(); renderReader(); }
    }
    { const m0 = book.prob && EB.myBooks.find(b => b.id === id); if (m0) book.done = m0.done; }
    delete book.ocrText; delete book.ocrBase; book.ocr = null; book.updatedAt = Date.now();
    await IDB.put(book); await IDB.del(id, "src");
    EB.myBooks = await IDB.list();
    EBSync.pushBook(book);
    if (!book.prob) toast(`'${book.title}' 글자 인식을 마쳤어요`); else if (EB.mode === "pdf" && PV.id === id) toast("글자를 다 읽었어요. 사진에서 단어를 눌러 보세요");
    if (S.tab === "ebook" && EB.mode === "lib") renderEbook(); else if (S.tab === "home") Home.books();
  }
};

/* ===== PDF 그대로 보기 (2026-12-25) =====
   원본 쪽 그림 위에 보이지 않는 글자 자리를 얹어, 단어를 누르면 설명 창이 열림. 두 번 누르면 그 단이 화면 폭에 맞게 커짐
   - 원본은 이 기기의 IndexedDB src에 'id#pdf', 스캔본의 단어 자리는 'id#box'로 둠(다른 기기로는 안 감)
   - 책 기록: book.pdf = 쪽 수, book.view = "pdf" | "text". 읽던 쪽은 ebPos의 pg/pgn */
const PDF_OPT = data => ({ data, cMapUrl: absUrl("lib/cmaps/"), cMapPacked: true });
const PV = {
  doc: null, id: "", n: 0, i: 0, z: 1, fit: 1, page: null, v0: null, words: [], text: "", box: null, seq: 0, ocr: false,
  async open(meta) {
    const src = await IDB.get(meta.id + (meta.prob ? "#img" : "#pdf"), "src");
    if (!src && meta.prob) { toast("이 기기에 문제 사진이 없어요"); return false; }
    if (!src) { toast("이 기기에 원본 PDF가 없어서 글자로 열어요"); return false; }
    EB.busy = `'${meta.title}' 여는 중…`; EB.mode = "lib"; renderEbook();
    try {
      if (!meta.prob) await loadPdfJs();
      if (this.doc) this.doc.destroy();
      this.doc = meta.prob ? this.photos(src.files) : await pdfjsLib.getDocument(PDF_OPT(await src.file.arrayBuffer())).promise;
    } catch (e) { EB.busy = ""; toast("열지 못했어요: " + (e.message || e)); renderEbook(); return true; }
    EB.busy = ""; EB.book = meta; EB.mode = "pdf"; EB.back = null;
    const p = ebPos()[meta.id]; this.id = meta.id; this.n = this.doc.numPages; this.i = Math.min((p && p.pg) || 0, this.n - 1); this.z = 0;
    this.wordsOf = ""; this.render(); return true;
  },
  photos(files) {   // 사진을 PDF 쪽처럼 다룸(크기는 단어 자리와 맞춰 절반)
    const maps = {};
    return { numPages: files.length, destroy() { Object.values(maps).forEach(m => m.close && m.close()); },
      async getPage(n) { const m = maps[n] = maps[n] || await createImageBitmap(files[n - 1]);
        return { getViewport: ({ scale }) => ({ width: m.width / 2 * scale, height: m.height / 2 * scale }), render: ({ canvasContext, viewport }) => { canvasContext.drawImage(m, 0, 0, viewport.width, viewport.height); return { promise: Promise.resolve() }; } }; } };
  },
  save() { const a = ebPos(); a[this.id] = { page: 0, total: 0, ...(a[this.id] || {}), at: Date.now(), pg: this.i, pgn: this.n }; local.set("vocab.ebook.pos", a); },
  close() { this.seq++; if (this.doc) { this.doc.destroy(); this.doc = null; } this.page = null; },
  render() {
    if (!this.doc) { EB.mode = "lib"; renderEbook(); return; }
    document.body.classList.add("rd-full"); document.body.dataset.rdbg = "white";
    $("#view-ebook").innerHTML = `<div class="rd pv" id="pv">
      <div class="pv-top"><button class="pv-b" data-act="pv-close" aria-label="뒤로">${ic("back")}</button><b>${esc(EB.book.title)}</b><button class="btn sm" data-act="pv-text">${EB.book.prob ? "글자로 보기" : "E북으로 보기"}</button></div>
      <div class="pv-s" id="pvS"><div class="pv-p" id="pvP"><canvas></canvas><div class="textLayer" aria-hidden="true"></div><div id="pvM"></div></div></div>
      <div class="rd-foot"><button data-act="pv-go" data-d="-1" aria-label="이전 쪽">${ic("prev")}</button><span class="eb-pg" id="pvN"></span><button data-act="pv-go" data-d="1" aria-label="다음 쪽">${ic("next")}</button>${EB.book.prob ? `<button class="pb-done" data-act="prob-done">${EB.book.done ? "다시 풀기" : "다 풀었어요"}</button>` : ""}</div></div>`;
    if (EB.book.prob) $("#pv").classList.add("pq", this.n === 1 ? "one" : "many");
    this.bind(); this.show(this.i);
  },
  async show(i, keepZoom) {
    if (i < 0 || i >= this.n) return;
    const q = ++this.seq; this.i = i; this.save(); closePop();
    $("#pvN").textContent = `${i + 1} / ${this.n}쪽`;
    const page = await this.doc.getPage(i + 1); if (q !== this.seq) return;
    this.page = page; this.v0 = page.getViewport({ scale: 1 });
    const s = $("#pvS"); if (!s) return;
    this.fit = s.clientWidth / this.v0.width;
    const wide = this.fit * this.v0.height > s.clientHeight * 1.6 && !isMobile();   // PC 넓은 창: 폭을 다 채우면 너무 커서 폭을 줄임
    if (wide) this.fit = Math.min(this.fit, 1.45);
    const z = keepZoom && this.z > this.fit * 1.15 ? this.z : this.fit, x = s.scrollLeft;
    await this.draw(z); if (q !== this.seq) return;
    s.scrollTo(keepZoom ? Math.min(x, this.left()) : 0, 0);
  },
  left() { return this.col(0)[2] * this.z; },
  async draw(z) {
    const q = this.seq, page = this.page, p = $("#pvP"); if (!p || !page) return;
    const v = page.getViewport({ scale: z }), old = p.querySelector("canvas");
    let d = Math.min(3, Math.max(2, devicePixelRatio || 1)); d = Math.min(d, Math.sqrt(12e6 / (v.width * v.height)));   // 아이폰 그림판 크기 제한
    const cv = document.createElement("canvas"); cv.width = Math.floor(v.width * d); cv.height = Math.floor(v.height * d);
    await page.render({ canvasContext: cv.getContext("2d"), viewport: page.getViewport({ scale: z * d }) }).promise;
    if (q !== this.seq || !p.isConnected) return;
    this.z = z; p.style.transform = ""; p.style.width = v.width + "px"; p.style.height = v.height + "px";
    old.replaceWith(cv); old.width = old.height = 0; $("#pvM").innerHTML = "";
    if (this.wordsOf !== this.id + ":" + this.i) await this.readWords(v, q);
  },
  /* 단어 자리: 글자가 든 PDF는 글자층에서, 스캔본은 글자 인식 결과에서. 크기는 원본 기준이라 확대해도 다시 재지 않음 */
  async readWords(v, q) {
    const p = $("#pvP"), tl = p.querySelector(".textLayer"), key = this.id + ":" + this.i, z = this.z;
    tl.innerHTML = ""; tl.style.setProperty("--scale-factor", z);
    if (!EB.book.prob) { const tc = await this.page.getTextContent(); await pdfjsLib.renderTextLayer({ textContentSource: tc, container: tl, viewport: v, textDivs: [] }).promise; }
    if (q !== this.seq) return;
    const o = p.getBoundingClientRect(), words = []; let text = "";
    for (const n of tl.childNodes) {
      if (n.nodeName === "BR") { text += "\n"; continue; }
      const t = n.firstChild; if (!t || t.nodeType !== 3) continue;
      for (const m of t.data.matchAll(/[A-Za-z][A-Za-z'’-]*/g)) {
        const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length);
        const b = r.getBoundingClientRect(); words.push({ t: m[0], x: (b.left - o.left) / z, y: (b.top - o.top) / z, w: b.width / z, h: b.height / z, at: text.length + m.index });
      }
      text += t.data;
    }
    tl.innerHTML = "";
    if (words.length < 3) {
      const bx = await IDB.get(this.id + "#box", "src"), pg = bx && bx.pages[this.i];
      if (q !== this.seq) return;
      if (pg) { words.length = 0; text = ""; for (const bx of this.order(pg)) { if (!bx) { text += " 가 "; continue; } const [t, x, y, w, h, nl, tail] = bx; text += nl ? "\n" : " "; words.push({ t, x, y, w, h, at: text.length }); text += t + (tail || ""); } }
      else if (EB.book.pdfScan && this.told !== this.id) { this.told = this.id; toast(EB.book.prob ? (EB.book.ocr ? "사진의 글자를 읽는 중이에요. 조금 뒤부터 단어를 누를 수 있어요" : "이 사진에서는 단어를 누를 수 없어요") : "스캔한 PDF라 글자를 읽는 중이에요. 다 읽은 쪽부터 단어를 누를 수 있어요"); }
    }
    this.words = words; this.text = text; this.wordsOf = key;
  },
  /* 글자 인식은 2단 쪽의 두 단을 한 줄로 읽기도 해서, 단을 나눠 위에서 아래로 다시 늘어놓음 */
  order(pg) {
    const ws = pg.filter(Boolean), mid = this.v0.width / 2, H = this.v0.height, body = ws.filter(b => b[2] > H * .1 && b[2] < H * .95);
    if (body.length < 40 || body.filter(b => b[1] < mid - 2 && b[1] + b[3] > mid + 2).length > body.length * .03 || body.filter(b => b[1] >= mid).length < 15) return pg;
    const hs = ws.map(b => b[4]).sort((a, b) => a - b), h = hs[hs.length >> 1] || 10, out = [];
    for (const side of [0, 1]) {
      const list = ws.filter(b => (b[1] + b[3] / 2 >= mid) === !!side).map(b => ({ b, c: b[2] + b[4] / 2 })).sort((a, b) => a.c - b.c), lines = [];
      for (const x of list) { const l = lines[lines.length - 1]; if (l && x.c - l.c < h * .7) { l.w.push(x.b); l.c = (l.c * (l.w.length - 1) + x.c) / l.w.length; } else lines.push({ c: x.c, w: [x.b] }); }
      lines.forEach((l, i) => { if (i && l.c - lines[i - 1].c > h * 2.6) out.push(0); l.w.sort((a, b) => a[1] - b[1]).forEach((b, k) => out.push([...b.slice(0, 5), k ? 0 : 1, b[6]])); });
      out.push(0);
    }
    return out;
  },
  boxed(id, i) { if (EB.mode === "pdf" && id === this.id && i === this.i && this.page) { this.wordsOf = ""; this.draw(this.z); } },
  at(cx, cy) {
    const o = $("#pvP").getBoundingClientRect(), x = (cx - o.left) / this.z, y = (cy - o.top) / this.z;
    let best = null, bd = 6 / this.z;   // 손가락이 조금 빗나가도 가장 가까운 단어
    for (const w of this.words) { const dx = Math.max(w.x - x, 0, x - w.x - w.w), dy = Math.max(w.y - y, 0, y - w.y - w.h), k = Math.hypot(dx, dy); if (k < bd) { bd = k; best = w; } }
    return { x, y, w: best };
  },
  ctx(w) {   // 그 단어가 든 문장. 한글·보기 번호·빈 줄에서 끊음
    const T = this.text, cut = /[가-힣]|\n\s*(?=[①-⑮]|\(?\d{1,2}[.)]\s)|\n\s*\n/g; let a = 0, b = T.length, m;
    while ((m = cut.exec(T))) { if (m.index < w.at) a = m.index + m[0].length; else { b = m.index; break; } }
    const part = T.slice(a, b), clean = s => s.replace(/[①-⑮]|\(\s*\)/g, " ").replace(/-\n(?=[a-z])/g, "").replace(/\s+/g, " ").replace(/ ([,.;:!?])/g, "$1").trim();
    let pos = a;
    for (const s of splitSentences(part)) { if (w.at < pos + s.length) { const c = clean(s); return c.length <= 320 && c.split(" ").length > 1 ? c : ""; } pos += s.length; }
    return "";
  },
  /* 이 자리가 든 단의 [왼쪽, 오른쪽, 왼쪽 여백 뺀 시작] — 가운데 세로 띠를 지나는 글자가 거의 없으면 2단 */
  col(x) {
    const W = this.v0.width, H = this.v0.height, mid = W / 2, body = this.words.filter(w => w.y > H * .1 && w.y < H * .95);
    const L = body.length ? Math.min(...body.map(w => w.x)) : W * .05, R = body.length ? Math.max(...body.map(w => w.x + w.w)) : W * .95;
    const cross = body.filter(w => w.x < mid - 2 && w.x + w.w > mid + 2).length, lefts = body.filter(w => w.x + w.w <= mid), rights = body.filter(w => w.x >= mid);
    const two = body.length > 40 && cross <= body.length * .01 && lefts.length > 15 && rights.length > 8;
    if (!two) return [L, R, Math.max(0, L - 8)];
    const list = x < mid ? lefts : rights, l = Math.min(...list.map(w => w.x)), r = Math.max(...list.map(w => w.x + w.w));
    return [l, r, Math.max(0, l - 8)];
  },
  async zoom(x, y, cy) {
    const s = $("#pvS"); this.seq++;
    if (this.z > this.fit * 1.15) { await this.draw(this.fit); s.scrollTo(0, Math.max(0, y * this.z - s.clientHeight / 2)); return; }
    const c = this.col(x), z = Math.min(this.fit * 4, s.clientWidth / (c[1] - c[0] + 16));
    await this.draw(z > this.fit * 1.15 ? z : this.fit * 1.8);
    s.scrollTo((z > this.fit * 1.15 ? c[2] : x - s.clientWidth / 2 / this.z) * this.z, Math.max(0, y * this.z - cy));
  },
  bind() {
    const s = $("#pvS"), p = $("#pvP"); let last = 0, tm = 0, g = null, pin = null;
    p.addEventListener("click", ev => {
      ev.stopPropagation();   // 바깥 누르기 처리와 겹치지 않게 여기서 끝냄
      if (POP) { closePop(); $("#pvM").innerHTML = ""; return; }
      if (g && g.moved) return;
      const h = this.at(ev.clientX, ev.clientY), now = Date.now(), cy = ev.clientY - s.getBoundingClientRect().top;
      if (now - last < 300) { clearTimeout(tm); last = 0; this.zoom(h.x, h.y, cy); return; }
      last = now; clearTimeout(tm);
      tm = setTimeout(() => {
        if (!h.w || EB.mode !== "pdf") return; const w = h.w, z = this.z;
        $("#pvM").innerHTML = `<i style="left:${w.x * z - 2}px;top:${w.y * z - 1}px;width:${w.w * z + 4}px;height:${w.h * z + 2}px"></i>`;
        onWordClick(lemma(w.t.replace(/[-'’]+$/, "")), this.ctx(w), w.t, $("#pvM").firstChild);
      }, 300);
    });
    const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    s.addEventListener("touchstart", ev => {
      if (ev.touches.length === 2) {
        const b = s.getBoundingClientRect(), o = p.getBoundingClientRect(), cx = (ev.touches[0].clientX + ev.touches[1].clientX) / 2, cy = (ev.touches[0].clientY + ev.touches[1].clientY) / 2;
        pin = { d: dist(ev.touches), k: 1, cx: cx - b.left, cy: cy - b.top, x: (cx - o.left) / this.z, y: (cy - o.top) / this.z }; g = null;
        p.style.transformOrigin = `${cx - o.left}px ${cy - o.top}px`; return;
      }
      g = { x: ev.touches[0].clientX, y: ev.touches[0].clientY, moved: false };
    }, { passive: true });
    s.addEventListener("touchmove", ev => {
      if (pin && ev.touches.length === 2) { pin.k = Math.min(Math.max(dist(ev.touches) / pin.d, this.fit / this.z), this.fit * 5 / this.z); p.style.transform = `scale(${pin.k})`; return; }
      if (g) { const t = ev.touches[0]; if (Math.hypot(t.clientX - g.x, t.clientY - g.y) > 10) g.moved = true; }
    }, { passive: true });
    s.addEventListener("touchend", async ev => {
      if (pin && ev.touches.length < 2) { const a = pin; pin = null; g = { moved: true }; if (Math.abs(a.k - 1) < .04) { p.style.transform = ""; return; }
        this.seq++; await this.draw(this.z * a.k); s.scrollTo(a.x * this.z - a.cx, a.y * this.z - a.cy); return; }
      if (!g || !g.moved || this.z > this.fit * 1.15) return;
      const t = ev.changedTouches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
      if (g.x > 28 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) this.show(this.i + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }
};
async function pvClose() { const f = EB.from; EB.from = null; closePop(); PV.close(); EB.mode = "lib"; if (f) setTab(f, true); else { renderEbook(); window.scrollTo(0, 0); } }
async function setBookView(id, view) {   // 같은 자료를 PDF로 볼지 글자로 볼지. 메뉴에서 언제든 바꿈
  const b = await IDB.get(id); if (!b) return; b.view = view; await IDB.put(b);
  const m = EB.myBooks.find(x => x.id === id); if (m) m.view = view;
  const from = EB.from; if (view === "text") PV.close(); TTS.stop(); await openBookById(id); EB.from = from;
}
/* PDF를 넣을 때 한 번 묻기 */
function askPdf(n) {
  return new Promise(res => {
    const box = ovOpen("pdfBox", "low", `<div class="ov-card low-card"><div class="ov-top"><b>${n > 1 ? `PDF ${n}개를 ` : "PDF를 "}어떻게 볼까요?</b><span class="sp"></span><button class="btn sm" data-r="">닫기</button></div>
      <button class="low-row" data-r="pdf"><b>PDF 그대로 보기</b><small>시험지, 교재처럼 모양이 중요할 때</small></button>
      <button class="low-row" data-r="text"><b>E북으로 보기</b><small>글자만 뽑아 책처럼 크게 읽을 때</small></button>
      <p class="muted cam-tip">나중에 읽는 화면에서 바꿀 수 있어요.</p></div>`);
    box.addEventListener("click", ev => { const b = ev.target.closest("[data-r]"); if (!b && ev.target !== box) return; ev.stopPropagation(); ovClose("pdfBox"); res(b ? b.dataset.r : ""); });
  });
}
/* 홈의 '+ 넣기' */
function addOpen() {
  const box = ovOpen("addBox", "low", `<div class="ov-card low-card"><div class="ov-top"><b>내 자료 넣기</b><span class="sp"></span><button class="btn sm" data-r="">닫기</button></div>
    <button class="low-row" data-r="shot"><b>사진 찍기</b><small>책, 프린트를 E북으로</small></button>
    <button class="low-row" data-r="prob"><b>문제 넣기</b><small>문제집에서 틀린 문제. 다 풀 때까지 홈에 보여요</small></button>
    <button class="low-row" data-r="file"><b>파일 고르기</b><small>PDF, 워드(docx), EPUB, 앨범 사진</small></button>
    <button class="low-row" data-r="paste"><b>글 붙여넣기</b><small>복사한 영어 글</small></button>
    <p class="muted cam-tip">${NATIVE && Capacitor.Plugins.DanseoShare ? "카톡 같은 다른 앱에서 파일을 열고 <b>공유 → 단서</b>를 눌러도 들어와요." : "카톡으로 받은 파일은 카톡에서 '파일에 저장'한 다음 파일 고르기에서 고르세요."}</p></div>`);
  box.addEventListener("click", ev => {
    const b = ev.target.closest("[data-r]"); if (!b && ev.target !== box) return; ev.stopPropagation(); ovClose("addBox");
    const r = b && b.dataset.r; if (r === "shot" || r === "file") camInput(r).click();
    else if (r === "prob") probAdd();
    else if (r === "paste") { EB.from = S.tab === "home" ? "home" : null; EB.addFrom = EB.from; EB.paste = true; EB.mode = "lib"; setTab("ebook"); setTimeout(() => { const t = $("#pasteText"); if (t) t.focus(); }, 60); }
  });
}

/* 서재 목록: 저작권 만료 고전(어디서나) + PC 전용 책 + 내가 넣은 책
   같은 책이 PC에도 있으면 고전판을 보여 주고, PC판은 읽던 기록이 있을 때만 남긴다 */
function libBooks() {
  const pc = VOCAB.library || [], cl = VOCAB.classics || [], pos = ebPos();
  const stem = b => (b.src || "").split("/").pop().replace(/\.[a-z]+$/i, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const clStems = new Set(cl.map(b => b.pc));
  const pcShown = pc.filter(b => !clStems.has(stem(b)) || pos[b.id]).map(b => clStems.has(stem(b)) ? { ...b, title: b.title + " (PC 원본)" } : b);
  return [...cl, ...pcShown];
}
const bookById = id => libBooks().find(b => b.id === id) || EB.myBooks.find(b => b.id === id);
async function bookParas(meta) {
  let paras = VOCAB.books[meta.id];
  if (!paras && meta.mine) { const b = await IDB.get(meta.id); paras = b && b.paras; }
  if (!paras) { try { await loadScript(meta.pd ? "classics/books/" + meta.id + ".js" : encodeURI(EB_DIR + "books/" + meta.id + ".js")); paras = VOCAB.books[meta.id]; } catch (e) {} }
  return paras;
}
async function openBookById(id) {
  await ebLib();
  const meta = bookById(id);
  if (!meta) { toast("이 기기에 없는 책이에요"); return; }
  if (meta.view === "pdf" && meta.pdf) { const f = EB.from; if (await PV.open(meta)) { EB.from = f; return; } }
  EB.busy = `'${meta.title}' 불러오는 중…`; EB.mode = "lib"; renderEbook();
  const paras = await bookParas(meta);
  EB.busy = "";
  if (!paras || (!paras.length && !(meta.ocr))) { toast(meta.pdf ? "이 PDF에서는 글자를 찾지 못했어요" : "책을 불러오지 못했어요"); renderEbook(); return; }
  if (!paras.length) { toast("아직 글자 인식 중이에요. 조금 뒤에 다시 열어 주세요"); renderEbook(); return; }
  openBook(meta, paras);
}
async function openBook(meta, paras) {
  EB.book = meta; EB.paras = paras; rdPrepare();
  EB.hasKo = paras.some(p => HANGUL.test(p));
  const p = ebPos()[meta.id];
  EB.page = p ? Math.min(p.page, EB.pages.length - 1) : 0;
  EB.pos = p && p.pi != null && p.pi < paras.length ? { pi: p.pi, ti: p.ti || 0 } : { pi: EB.pages[EB.page][0], ti: 0 };   // 예전 기록(쪽만 있음)은 그 쪽 첫 문단부터
  EB.atEnd = false; RD.menu = false; RD.sheet = null; RD.key = ""; EB.back = null;
  EB.ann = await ANN.load(meta.id); EB.ann.und = EB.ann.und || {};
  ST.mode = null; ST.panel = null; ST.sel = -1; ST.coverage(meta.id, paras);
  HL.opened();
  EB.mode = "read"; renderEbook(); window.scrollTo(0, 0);
  if (EB.goto) { const g = EB.goto; EB.goto = null; if (g.pi < paras.length) HL.show(g.pi, g.ti, g.n); }
  EBSync.pullAnn(meta.id);
}

/* ===== 문장·한국어 해설 ===== */
const ABBR = /^(Mr|Mrs|Ms|Dr|St|Jr|Sr|Mt|Prof|Capt|Col|Gen|Lt|Sgt|Rev|Hon|vs|etc|No|Co|Inc|Ltd|[A-Z])\.$/;
function splitSentences(p) {
  const out = []; let start = 0, m;
  const re = /[.!?…]+["'”’)\]]*(\s+|$)/g;
  while ((m = re.exec(p))) {
    const end = m.index + m[0].length;
    const before = p.slice(start, m.index + m[0].trimEnd().length);
    const last = (before.match(/(\S+)$/) || [""])[1];
    const next = p.slice(end, end + 1);
    if (ABBR.test(last.replace(/["'”’)\]]+$/, "")) || (next && /[a-z]/.test(next))) continue;
    out.push(p.slice(start, end)); start = end;
  }
  if (start < p.length) out.push(p.slice(start));
  return out.length ? out : [p];
}
// 한글 덩어리(한글 + 그 사이 숫자·문장부호·공백)를 찾아 해설로 감쌈
const KO_RUN = /[가-힣ㄱ-ㅎㅏ-ㅣ][가-힣ㄱ-ㅎㅏ-ㅣ0-9\s.,!?~'"“”‘’()\[\]\-:;·…%/=]*/g;
const koWrap = t => `<span class="kow"><button class="kom" data-act="ko-peek" title="한국어 해설 보기">가</button><span class="ko">${esc(t)}</span></span>`;
function sentHtml(p) {
  if (HANGUL.test(p) && !/[A-Za-z]{2,}/.test(p)) return koWrap(p);           // 문단 전체가 한국어
  return splitSentences(p).map(s => {
    const en = s.replace(KO_RUN, " ").replace(/\s+/g, " ").trim();
    let html = "", last = 0;
    s.replace(KO_RUN, (m, off) => { html += tok(s.slice(last, off)); const t = m.trimEnd(); html += koWrap(t) + esc(m.slice(t.length)); last = off + m.length; return m; });
    html += tok(s.slice(last));
    return `<span class="sent" data-ctx="${esc(en)}">${html}</span>`;
  }).join("");
}
const koHidden = () => !!(local.get("vocab.ebook.ko", {})[EB.book.id]);

/* ===== 형광펜·필기 저장 (책마다) ===== */
const ANN = {
  async load(id) { return (await IDB.get(id, "ann")) || { id, hl: {}, ink: {}, und: {}, updatedAt: 0 }; },
  save() { if (!EB.ann) return; EB.ann.updatedAt = Date.now(); IDB.put(EB.ann, "ann"); EBSync.pushAnn(EB.ann); }
};

/* ===== 서재 화면 =====
   난이도는 말로만: 술술 읽혀요 / 딱 좋은 도전 / 사전과 함께 (classics/meta.js, _build/build_bookmeta.py) */
const DIFF = { 1: "술술 읽혀요", 2: "딱 좋은 도전", 3: "사전과 함께" };
const bookMeta = b => (VOCAB.bookMeta || {})[b.id] || null;
const LIB_FILTS = [["all", "전체"], ["d1", "술술 읽히는 책"], ["short", "짧은 책"], ["동화", "동화"], ["모험", "모험"], ["추리·공포", "추리·공포"], ["소설", "소설"], ["mine", "내 파일"]];
const readTime = n => { const m = Math.round((n || 0) / 150 / 10) * 10; return m < 60 ? `약 ${Math.max(10, m)}분` : `약 ${Math.floor(m / 60)}시간${m % 60 >= 10 && m < 600 ? " " + m % 60 + "분" : ""}`; };   // 천천히 읽는 속도(1분 150단어)
function renderEbook() {
  const el = $("#view-ebook");
  if (!el) return;
  if (EB.mode === "read" && EB.book) return renderReader();
  if (EB.mode === "pdf") return PV.render();
  document.body.classList.remove("rd-full");
  const pos = ebPos(), q = EB.q.trim().toLowerCase(), filt = EB.filt || "all";
  const every = [...libBooks(), ...EB.myBooks];
  const all = every.filter(b => { const m = bookMeta(b);
    if (q && !(b.title.toLowerCase().includes(q) || (b.author || "").toLowerCase().includes(q) || (m && m.ko.includes(q)))) return false;
    return filt === "all" ? true : filt === "mine" ? !b.pd : filt === "short" ? (b.words || 0) <= 45000 : filt === "d1" ? !!(m && m.lv === 1) : !!(m && m.g === filt); });
  const pctOf = b => { const p = pos[b.id]; return p ? b.view === "pdf" ? (p.pgn ? Math.round((p.pg + 1) / p.pgn * 100) : 0) : p.total ? Math.round((p.page + 1) / p.total * 100) : 0 : 0; };
  const card = b => { if (b.prob) return `<div class="eb-card" data-book="${esc(b.id)}"><div class="eb-cover pb-c"><img src="${esc(b.th)}" alt=""></div><div class="eb-info"><b>${esc(b.title)}</b><span class="muted">${b.done ? `${new Date(b.done).toLocaleDateString("ko-KR", { month: "long", day: "numeric" })}에 다 풀었어요` : "아직 푸는 중"}</span></div><button class="pop-x" data-ebdel="${esc(b.id)}" title="삭제">${ic("x")}</button></div>`;
    const p = pos[b.id], pct = pctOf(b), m = bookMeta(b);
    const ocr = b.ocr && b.ocr.done < b.ocr.total;
    return `<div class="eb-card" data-book="${esc(b.id)}">
      ${coverHtml(b)}
      <div class="eb-info"><b>${esc(b.title)}</b>${m ? `<span class="kt">${esc(m.ko)}</span><span class="muted">${esc(m.d)}</span>` : b.author ? `<span class="eb-author">${esc(b.author)}${b.year ? " · " + b.year : ""}</span>` : ""}
        <span class="muted">${ocr ? `글자 인식 중 ${b.ocr.done} / ${b.ocr.total}${b.ocr.kind === "pdf" ? "쪽" : "장"}` : `${m ? `<span class="dfc d${m.lv}">${DIFF[m.lv]}</span> · ` : ""}${b.view === "pdf" ? `PDF ${b.pdf}쪽` : readTime(b.words)}${p ? ` · ${pct}% 읽음` : ""}`}</span>
      ${ocr ? "" : `<span class="st-badges">${ST.cardBadge(b)}</span>`}
      ${ocr ? `<span class="eb-prog ocr"><i style="width:${Math.round(b.ocr.done / b.ocr.total * 100)}%"></i></span>` : p ? `<span class="eb-prog"><i style="width:${pct}%"></i></span>` : ""}</div>
      ${b.mine ? `<button class="pop-x" data-ebdel="${esc(b.id)}" title="삭제">${ic("x")}</button>` : ""}</div>`; };
  // 읽던 책
  const nowId = Object.keys(pos).sort((a, b) => (pos[b].at || 0) - (pos[a].at || 0)).find(id => { const b = every.find(b => b.id === id); return b && !b.prob && (b.mine || pctOf(b) < 100); });
  const now = !q && filt === "all" && nowId ? every.find(b => b.id === nowId) : null;
  const saved = now ? Object.values(wb).filter(x => x.book === now.id).length : 0;
  const sec = (t, list, sub) => list.length ? `<h3 class="eb-cat">${t} <small>${sub || list.length + "권"}</small></h3><div class="eb-grid">${list.map(card).join("")}</div>` : "";
  const byEase = (a, b) => ((bookMeta(a) || {}).s || 99) - ((bookMeta(b) || {}).s || 99);
  const cl = all.filter(b => bookMeta(b)).sort(byEase), probs = all.filter(b => b.prob), rest = all.filter(b => !bookMeta(b) && !b.prob);
  const todo = probList(false), did = probList(true), pbHtml = q || !(filt === "all" || filt === "mine") ? "" : (todo.length ? `<h3 class="eb-cat">풀 문제 <small>${todo.length}개</small></h3>${probStrip(todo, b => `data-book="${esc(b.id)}"`)}` : "") + (did.length ? `<details class="lib-help"><summary>다 푼 문제 ${did.length}개</summary><div class="eb-grid">${did.map(card).join("")}</div></details>` : "");
  const cats = [...new Set(rest.map(b => b.cat))];
  el.innerHTML = `
    <div class="lib-top">
      <input type="search" id="ebQ" placeholder="책 제목이나 지은이" value="${esc(EB.q)}">
      <details class="more-menu" ${EB.paste ? "" : ""}><summary aria-label="책 넣기" class="btn" style="width:46px;height:46px;padding:0">${ic("plus")}</summary><div>
        <label class="btn">${ic("file")}파일 넣기<input type="file" id="ebFile" multiple accept=".pdf,.epub,.txt,.docx,.html,.htm,.md,image/*" hidden></label>
        <button class="btn" data-act="cam-shot">${ic("cam")}사진 찍기</button>
        <button class="btn" data-act="prob-add">${ic("edit")}문제 넣기</button>
        <button class="btn" data-act="eb-paste">${ic("paste")}글 붙여넣기</button></div></details>
    </div>
    ${camHtml()}
    ${EB.paste ? `<div class="panel eb-paste">
      <input id="pasteTitle" placeholder="제목 (예: 카톡 대화, 기사 제목)" maxlength="80">
      <textarea id="pasteText" placeholder="카톡 대화, SNS 글, 기사 등을 여기에 붙여넣으세요"></textarea>
      <div class="bar"><button class="btn primary" data-act="eb-paste-save">E북으로 저장</button><button class="btn" data-act="eb-paste">취소</button></div>
    </div>` : ""}
    ${EB.busy ? `<div class="tip">${esc(EB.busy)}</div>` : ""}
    ${now ? `<button class="lib-now" data-book="${esc(now.id)}">${coverHtml(now)}<div><small>읽던 책</small><b>${esc(now.title)}</b>${bookMeta(now) ? `<span>${esc(bookMeta(now).ko)}</span>` : ""}
      <div class="hd-track"><i style="width:${pctOf(now)}%"></i></div><small>${pctOf(now)}%${saved ? ` · 담은 단어 ${saved}개` : ""}</small><span class="go">이어 읽기</span></div></button>` : ""}
    ${pbHtml}
    ${q ? "" : ST.libHtml()}
    <div class="lib-chips">${LIB_FILTS.filter(([k]) => k !== "mine" || every.some(b => !b.pd)).map(([k, n]) => `<button class="chip ${filt === k ? "on" : ""}" data-act="eb-filt" data-f="${k}">${n}</button>`).join("")}</div>
    ${filt === "all" && !q ? sec("술술 읽히는 책", cl.filter(b => bookMeta(b).lv === 1)) + cats.map(c => sec(esc(c), rest.filter(b => b.cat === c))).join("") + sec("딱 좋은 도전", cl.filter(b => bookMeta(b).lv === 2)) + sec("사전과 함께 읽는 책", cl.filter(b => bookMeta(b).lv === 3))
      : sec(q ? "찾은 책" : LIB_FILTS.find(x => x[0] === filt)[1], [...cl, ...rest, ...(q ? probs : [])])}
    ${all.length ? "" : `<div class="panel empty">${q ? "검색 결과가 없어요" : "아직 책이 없어요"}</div>`}
    <details class="lib-help"><summary>책 넣는 법과 난이도 기준</summary>
      <div class="drop-hint">PDF·EPUB·TXT·워드(.docx)·웹페이지·사진을 넣을 수 있어요. PC에서는 이 화면에 끌어다 놓아도 돼요. 스캔 PDF와 사진은 글자 인식으로 자동 변환돼요(영어+한국어).</div>
      <div class="drop-hint">난이도는 책에 나오는 어려운 단어의 비율, 문장 길이, 옛말, 책 길이로 정했어요. 문장이 유난히 까다로운 책은 손으로 조금 올렸어요. 읽는 시간은 천천히 읽을 때 기준이에요.</div>
      ${!(VOCAB.library || []).length ? `<div class="drop-hint">PC의 '영어 문서' 폴더에 있는 책은 PC에서 프로그램(index.html)을 열면 서재에 나타나요. 여기서 넣은 책은 ${EBSync.on ? "PC·폰·태블릿에 함께 저장돼요." : "이 기기에 저장돼요."}</div>` : ""}
      ${(VOCAB.libraryNoText || []).length ? `<div class="drop-hint">스캔 이미지로 된 PDF라 글자를 읽을 수 없는 책: ${VOCAB.libraryNoText.map(esc).join(", ")}</div>` : ""}
    </details>`;
}

/* ===== 읽기 화면: 전체 화면 · 화면에 들어가는 만큼만 한 쪽 =====
   - 책을 장(제목) 단위 묶음 EB.secs로 나누고, 묶음 하나만 화면에 올려 CSS 단(column)으로 쪽을 나눔 → 글자 크기·화면이 바뀌면 쪽 수도 바뀜
   - 읽던 위치는 쪽 번호가 아니라 EB.pos = { pi: 문단, ti: 문단 안 단어 순번 }. 저장 기록에는 예전처럼 page/total(1,800자 기준)도 함께 둠(서재·홈 진행률)
   - 전체 쪽 수는 뒤에서 조금씩 세어 RD.cnt에 둠(그동안은 %로 보임) */
const RD = { art: null, units: [], sec: 0, pg: 0, n: 1, W: 0, menu: false, cnt: {}, job: 0, key: "", swallow: 0 };
/* 보기 설정: 배경·줄 간격·여백·정렬(기본은 모두 1안 '책처럼') */
const RD_BG = [["white", "흰색", "#ffffff"], ["paper", "종이", "#f8f3e7"], ["green", "연녹", "#e9efe6"], ["night", "밤", "#17191c"]];
const rdOpt = k => settings[k] ?? { ebBg: "white", ebLh: 1, ebPad: 1, ebAl: "left" }[k];
const rdTwo = () => settings.ebSpread !== false && innerWidth >= 1000 && innerWidth > innerHeight;   // 넓은 화면은 두 쪽
const rdSize = () => { const v = EB_FONTS[Math.min(Math.max(settings.ebFont ?? 2, 0), EB_FONTS.length - 1)]; return v * parseFloat(getComputedStyle(document.documentElement).fontSize) * (matchMedia("(min-width:821px) and (pointer:fine)").matches ? 1.0714 : 1); };
/* ===================== 목차 =====================
   장 제목을 본문에서 찾음. 규칙으로 안 잡히는 책만 TOC_FIX에 시작 문단(s)·제목 모양(re)을 적음 */
const TOC_NUM = "one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty";
const TOC_PART = new RegExp(`^(?:(?:book|part|volume)\\s+(?:the\\s+\\w+|[\\divxlc]+\\b|(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|${TOC_NUM})\\b)|(?:first|second|third|fourth|fifth|sixth|seventh|eighth)\\s+(?:book|part|epilogue|period|narrative)\\b)`, "i");
const TOC_CH = new RegExp(`^(?:(?:chapter|letter|stave|canto|act|scene|adventure)\\s+(?:[\\divxlc]+\\b|(?:the|${TOC_NUM})\\b)|(?:preface|introduction|prologue|epilogue|postscript|conclusion|finale|etymology)\\W*$|[IVXLC]+\\.?$|(?:[IVXLC]+|\\d{1,2})\\.\\s+[A-Z‘][^.]{2,60}\\.?$)`, "i");
const TOC_BARE = new RegExp(`^(?:chapter\\s+\\S+|[IVXLC]+|\\d+|(?:book|part|volume)\\s+(?:the\\s+)?\\S+|stave \\S+)\\.?$`, "i");
const TOC_FIX = {
  "pd-huckleberryfinn": { s: 50 }, "pd-tomsawyer": { s: 39 }, "pd-donquixote": { s: 218 }, "pd-lesmiserables": { s: 100 }, "pd-littlewomen": { s: 7 }, "pd-middlemarch": { s: 27 }, "pd-mobydick": { s: 142 }, "pd-nostromo": { s: 35 }, "pd-themoonstone": { s: 16 },
  "pd-scarletletter": { s: 40 }, "pd-ataleoftwocities": { s: 10 }, "pd-waroftheworlds": { s: 8 }, "pd-crimeandpunishment": { s: 14 }, "pd-warandpeace": { s: 385 },
  "pd-blackbeauty": { s: 14, re: /^\d\d [A-Z]/ }, "pd-dubliners": { s: 19, re: /^[A-Z][A-Z ]{3,40}$/ }, "pd-grimm": { s: 4, re: /^\d{1,3} [A-Z]/ },
  "pd-junglebook": { s: 4, re: /^(?:Mowgli’s Brothers|Kaa’s Hunting|“?Tiger! Tiger!”?|The White Seal|“?Rikki-Tikki-Tavi”?|Toomai of the Elephants|Her Majesty’s Servants)$/i },
  "pd-memoirsofsherlockholmes": { s: 2, re: /^Adventure [IVX]+\./ }, "pd-returnofsherlockholmes": { s: 17, re: /^THE ADVENTURE OF/ }, "pd-sleepyhollow": { s: 0, re: /^POSTSCRIPT/ },
  "pd-pilgrimsprogress": { s: 6, re: /^(?:The Author's Apology for his Book|In the Similitude of a Dream|THE CONCLUSION\.?|CONCLUSION\.?)$/i },
  "pd-talesofterrorandmystery": { s: 8, re: /^(?:Tales of (?:Terror|Mystery)|The (?:Horror of the Heights|Leather Funnel|New Catacomb|Case of Lady Sannox|Terror of Blue John Gap|Brazilian Cat|Lost Special|Beetle-Hunter|Man with the Watches|Japanned Box|Black Doctor|Jew's Breastplate))$/, part: /^Tales of/ },
  "pd-treasureisland": { s: 21, re: /^(?:PART [A-Z]+--|\d{1,2}$)/, part: /^PART/ }, "pd-ulysses": { s: 2, re: /^(?:— I+ —|\[ \d+ \])$/, part: /^—/, name: t => t.replace(/^\[ (\d+) \]$/, "Episode $1").replace(/^— (I+) —$/, "Part $1") },
  "pd-wizardofoz": { s: 3, re: /^(?:Introduction$|\d+\. )/ }, "pd-windinthewillows": { s: 5, re: /^[IVX]+\. / }
};
function tocOf(id, title, paras) {
  const fix = TOC_FIX[id] || {}, key = s => s.toLowerCase().replace(/^the /, "").replace(/[^a-z0-9가-힣]/g, ""), bt = key(title || "");
  const caps = p => /[A-Z]{3}/.test(p) && !/[a-z]/.test(p), NOISE = /^(?:contents|by |illustrat|new york|london|the end\b|end of|table of|finis\b|enlarge|dedication)/i;
  const find = loose => {
    const h = [], out = [];
    for (let i = fix.s || 0; i < paras.length; i++) {
      const t = paras[i].trim(); if (!t || t.length > 150) continue;
      if (fix.re) { if (fix.re.test(t)) h.push({ i, t, part: !!(fix.part && fix.part.test(t)), len: 1e4 }); continue; }
      if (/^["“'(*[]/.test(t) || /\bpart\b.*\bpart\b/i.test(t) || NOISE.test(t) || key(t) === bt || !key(t)) continue;
      const part = TOC_PART.test(t); if (part || TOC_CH.test(t) || (loose && t.length <= 90 && caps(t))) h.push({ i, t, part });
    }
    h.forEach((x, a) => {
      const nx = h[a + 1], end = nx ? nx.i : paras.length; if (!x.len) { x.len = 0; for (let q = x.i + 1; q < end && x.len < 400; q++) x.len += paras[q].length; }
    });
    h.forEach((x, a) => { const y = h[a + 1]; if (x.len >= 400) out.push(x); else if (y && y.i - x.i <= 5 && (x.part || /^(?:pro|epi)logue/i.test(x.t)) && (h.slice(a + 1, a + 4).some(z => z.len >= 400))) out.push({ ...x, part: true }); });
    return out;
  };
  let r = find(false); if (!fix.re && r.filter(x => !x.part).length < 3) r = find(true);
  const cap = w => /^[A-Z“‘'"(]/.test(w);
  return r.map(x => {
    let t = x.t; const y = (paras[x.i + 1] || "").trim(), ws = y.split(" ");
    if (TOC_BARE.test(t) && y && y.length <= 110 && !/^["“]/.test(y) && !NOISE.test(y) && !TOC_PART.test(y) && !TOC_CH.test(y) && (caps(y) || (!/["”!?,;:]$/.test(y) && ws.filter(cap).length >= ws.length / 2))) t = t.replace(/\.$/, "") + ". " + y;
    t = t.replace(/\s*-{2,}\s*/g, " — ");
    return { pi: x.i, t: fix.name ? fix.name(t) : t, part: x.part };
  });
}
function makeSecs(paras) {
  const secs = [], LIM = 45000; let start = 0, size = 0, prose = false;
  const cut = i => { if (i > start) { secs.push([start, i]); start = i; size = 0; prose = false; } };
  for (let i = 0; i < paras.length; i++) {
    if (isHead(paras[i]) && !(i && isHead(paras[i - 1]) && !prose)) {
      let j = i; while (j < paras.length && isHead(paras[j])) j++;          // 제목이 이어진 묶음 i..j-1
      if (j < paras.length && j - i > 3) { if (prose && size > 1500) cut(i); size += paras.slice(i, j - 1).join("").length; i = j - 2; prose = false; if (size > 60) { cut(j - 1); } continue; }   // 차례처럼 긴 묶음은 앞쪽에 남기고 마지막 제목부터 새 장
      if (size > 0 && (!prose || size > 1500)) cut(i);
    } else if (size > LIM) cut(i);
    if (!isHead(paras[i])) prose = true;
    size += paras[i].length;
  }
  cut(paras.length);
  return secs.length ? secs : [[0, paras.length]];
}
function rdPrepare() {   // 책을 열거나 본문이 바뀌었을 때
  EB.pages = paginate(EB.paras); EB.secs = makeSecs(EB.paras);
  EB.cum = [0]; EB.paras.forEach((p, i) => EB.cum.push(EB.cum[i] + p.length + 1));
  RD.cnt = {}; RD.job++;
  EB.toc = tocOf(EB.book.id, EB.book.title, EB.paras);
}
const chunkOf = pi => { const n = EB.pages.findIndex(([a, b]) => pi >= a && pi < b); return n < 0 ? 0 : n; };
const secOf = pi => { const n = EB.secs.findIndex(([a, b]) => pi >= a && pi < b); return n < 0 ? 0 : n; };
function paraHtml(i, plain) {
  const p = EB.paras[i], kop = HANGUL.test(p) && !/[A-Za-z]{2,}/.test(p);
  return `<p data-p="${i}" class="${kop ? "kop" : isHead(p) ? "hd" : ""}">${plain && !HANGUL.test(p) ? esc(p) : sentHtml(p)}</p>`;
}
const secHtml = (s, plain) => { const [a, b] = EB.secs[s]; let h = ""; for (let i = a; i < b; i++) h += paraHtml(i, plain); return h; };
function rdStyle(art, s) {   // 쪽 나누기에 필요한 크기를 정하고 묶음에 입힘
  const v = $("#rdView"), W = v.clientWidth, H = v.clientHeight, two = rdTwo(), fs = rdSize(), lh = Math.round(fs * ([1.42, 1.6, 1.85][rdOpt("ebLh")] + (W < 600 ? 0 : .05))), pd = rdOpt("ebPad");
  const pad = W < 600 ? [14, 22, 34][pd] : two ? Math.round(W * [.02, .035, .055][pd]) + 12 : Math.max(44, Math.round((W - Math.min(W - 88, fs * [40, 34, 28][pd])) / 2));
  const [a, b] = EB.secs[s];
  art.className = "reader" + (isVerse(EB.paras.slice(a, b)) ? " verse" : "");
  Object.assign(art.style, { fontSize: fs + "px", lineHeight: lh + "px", fontFamily: ebFam()[2], width: W - pad * 2 + "px", height: Math.max(lh * 3, Math.floor(H / lh) * lh) + "px", marginLeft: pad + "px", columnCount: two ? 2 : 1, columnGap: pad * 2 + "px" });
  return { W, key: [ebFam()[0], fs, W, H, two, EB.hasKo && koHidden() ? 1 : 0, lh, pd, rdOpt("ebAl")].join("|") };
}
function rdPages(art, W) {   // 마지막 글자가 있는 단으로 쪽 수를 앎
  const last = art.lastElementChild; if (!last) return 1;
  const rs = last.getClientRects(), r = rs[rs.length - 1]; if (!r) return 1;
  return Math.max(1, Math.floor((r.left - art.getBoundingClientRect().left + 2) / W) + 1);
}
const rdPageOf = el => { const r = el.getClientRects()[0]; return r ? Math.floor((r.left - RD.art.getBoundingClientRect().left + 2) / RD.W) : 0; };
function rdFirstUnit(pg) {   // 그 쪽의 첫 단어(쪽 번호가 앞에서부터 커지므로 반으로 나눠 찾음)
  let lo = 0, hi = RD.units.length - 1, ans = hi;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (rdPageOf(RD.units[m]) >= pg) { ans = m; hi = m - 1; } else lo = m + 1; }
  return ans;
}
const unitKey = u => u.dataset.k ? u.dataset.k.split(":").map(Number) : [+u.dataset.p, 0];
function rdKeepPos() {   // 지금 쪽의 첫 단어를 읽던 위치로
  const u = RD.units[rdFirstUnit(RD.pg)]; if (!u) return;
  const [pi, ti] = unitKey(u); EB.pos = { pi, ti }; EB.page = chunkOf(pi);
  EB.atEnd = RD.sec === EB.secs.length - 1 && RD.pg === RD.n - 1;
  if (EB.atEnd) EB.page = EB.pages.length - 1;
  saveEbPos();
}
const onPage = el => { const v = $("#rdView"); if (!v) return false; const b = v.getBoundingClientRect(); return [...el.getClientRects()].some(r => r.width && r.left >= b.left - 2 && r.left < b.right - 2); };

const tocNow = () => { let k = -1; EB.toc.forEach((x, i) => { if (x.pi <= EB.pos.pi) k = i; }); return k; };
function rdSheetHtml(fam, wide) {   // 아래에서 올라오는 창: 목차 / 보기
  if (!RD.sheet) return "";
  const x = `<button class="pop-x" data-act="rd-sheet" data-p="" aria-label="닫기">${ic("x")}</button>`;
  if (RD.sheet === "toc") {
    const now = tocNow(), T = EB.cum[EB.cum.length - 1] || 1;
    return `<div class="rd-shade" data-act="rd-sheet" data-p=""></div><div class="rd-sheet toc" id="rdSheet" role="dialog" aria-label="목차"><div class="rd-sh"><b>목차</b>${x}</div>
      <div class="rd-toc" lang="en">${EB.toc.map((c, i) => `<button class="${c.part ? "part" : ""} ${i === now ? "on" : ""}" data-act="toc-go" data-i="${i}" ${i === now ? 'aria-current="true"' : ""}><span>${esc(c.t)}</span><small>${Math.round(EB.cum[c.pi] / T * 100)}%</small></button>`).join("")}</div></div>`;
  }
  const seg = (k, opts) => `<div class="st-seg" role="group">${opts.map(([v, l]) => `<button data-act="rd-opt" data-k="${k}" data-v="${v}" class="${String(rdOpt(k)) === String(v) ? "on" : ""}" aria-pressed="${String(rdOpt(k)) === String(v)}">${l}</button>`).join("")}</div>`;
  return `<div class="rd-shade clear" data-act="rd-sheet" data-p=""></div><div class="rd-sheet" id="rdSheet" role="dialog" aria-label="보기"><div class="rd-sh"><b>보기</b>${x}</div>
    <div class="rd-vr"><span>글자</span><div class="rd-fs"><div class="dd eb-fam-dd" id="ebFamDD"><button class="btn sm dd-btn eb-fam" data-act="eb-fam-menu" title="글씨체 고르기" style="font-family:${fam[2].replace(/"/g, "'")}"><span class="fam-nm">${fam[1].replace(" (기본)", "")}</span> <span class="dd-car">▾</span></button></div>
      <button class="btn sm" data-act="eb-font" data-d="-1" aria-label="글자 작게">A−</button><button class="btn sm" data-act="eb-font" data-d="1" aria-label="글자 크게">A+</button></div></div>
    <div class="dd-menu ebf-menu" hidden></div>
    <div class="rd-vr"><span>배경</span><div class="rd-bgs" role="group">${RD_BG.map(([k, l, c]) => `<button data-act="rd-opt" data-k="ebBg" data-v="${k}" class="${rdOpt("ebBg") === k ? "on" : ""}" aria-pressed="${rdOpt("ebBg") === k}"><i style="background:${c}"></i>${l}</button>`).join("")}</div></div>
    <div class="rd-vr"><span>줄 간격</span>${seg("ebLh", [[0, "좁게"], [1, "보통"], [2, "넓게"]])}</div>
    <div class="rd-vr"><span>여백</span>${seg("ebPad", [[0, "좁게"], [1, "보통"], [2, "넓게"]])}</div>
    <div class="rd-vr"><span>정렬</span>${seg("ebAl", [["left", "왼쪽"], ["just", "양쪽"]])}</div>
    ${wide ? `<div class="rd-vr"><span>펼침</span><div class="st-seg"><button data-act="eb-spread" data-v="1" class="${rdTwo() ? "" : "on"}">한 쪽</button><button data-act="eb-spread" data-v="2" class="${rdTwo() ? "on" : ""}">두 쪽</button></div></div>` : ""}
  </div>`;
}
function renderReader() {
  const el = $("#view-ebook");
  if (EB.edit) {
    document.body.classList.remove("rd-full");
    el.innerHTML = `<div class="eb-top"><button class="btn sm" data-act="eb-edit-cancel">${ic("prev")}돌아가기</button><b class="eb-title">글 고치기</b></div>
    <div class="panel eb-paste eb-edit">
      <input id="edTitle" value="${esc(EB.book.title)}" maxlength="80" placeholder="제목">
      <textarea id="edText">${esc(EB.paras.join("\n\n"))}</textarea>
      <p class="muted cam-tip">문단 사이는 빈 줄로 나눠요. 글을 고치면 이 책에 해 둔 형광펜 위치가 어긋날 수 있어요.</p>
      <div class="bar"><button class="btn primary" data-act="eb-edit-save">저장</button><button class="btn" data-act="eb-edit-cancel">취소</button></div>
    </div>`;
    return;
  }
  document.body.classList.add("rd-full"); document.body.dataset.rdbg = rdOpt("ebBg"); sentOff();
  const fam = ebFam(); loadEbFam(fam);
  const hide = EB.hasKo && koHidden(), wide = innerWidth >= 1000 && innerWidth > innerHeight;
  RD.sec = secOf(EB.pos.pi);
  el.innerHTML = `<div class="rd ${ST.mode ? "docked" : ""}" id="rd">
    <div class="rd-head" data-act="rd-menu"><span>${esc(EB.book.title)}</span><button class="rd-more" data-act="rd-menu" aria-label="메뉴 열기">${ic("set")}</button></div>
    <div class="rd-view" id="rdView"><div id="reader" class="eb-pages look-new ${rdOpt("ebAl") === "just" ? "just" : ""} ${EB.book.mine ? "gap" : ""} fam-${fam[0]} ${hide ? "hideko" : ""}"><article class="reader" lang="en">${secHtml(RD.sec)}</article></div></div>
    ${ST.mode ? `<div class="rd-dock">${ST.dockHtml()}</div>` : ""}
    <div class="rd-foot">${EB.back ? `<button class="rd-back" id="rdBack" data-act="rd-back">읽던 곳</button>` : ""}<button data-act="eb-prev" aria-label="이전 쪽">${ic("prev")}</button><span class="eb-pg" id="rdPg" data-act="rd-menu"></span><button data-act="eb-next" aria-label="다음 쪽">${ic("next")}</button><button class="rd-stop" id="rdStop" data-act="eb-read" ${READ.on ? "" : "hidden"}>${ic("stop")}멈추기</button></div>
    <div class="rd-shade" data-act="rd-menu" ${RD.menu ? "" : "hidden"}></div>
    <div class="rd-menu" id="rdMenu" ${RD.menu ? "" : "hidden"}>
      <div class="eb-top"><button class="btn sm" data-act="eb-lib">${ic("prev")}서재</button><b class="eb-title">${esc(EB.book.title)}</b><button class="pop-x" data-act="rd-menu" title="메뉴 닫기">${ic("x")}</button></div>
      <div class="rd-seek"><input type="range" id="ebSlider" min="0" max="1000" value="${rdPermil()}" aria-label="책 안에서 이동"><span class="eb-pg" id="rdPct">${Math.round(rdPermil() / 10)}%</span></div>
      <div class="eb-top eb-more rd-row">
        <button class="btn sm ${READ.on ? "on" : ""}" data-act="eb-read" id="rdRead" aria-pressed="${READ.on}">${ic("vol")}듣기</button>
        ${EB.toc.length ? `<button class="btn sm" data-act="rd-sheet" data-p="toc">${ic("toc")}목차</button>` : ""}
        <button class="btn sm" data-act="rd-sheet" data-p="view"><span class="aa">가</span>보기</button>
      </div>
      ${EB.book.pdf ? `<div class="eb-top rd-row"><button class="btn sm" data-act="eb-pdf">${EB.book.prob ? "사진으로 보기" : "PDF 그대로 보기"}</button></div>` : ""}
      ${EB.hasKo || (EB.book.mine && !EB.book.ocr) ? `<div class="eb-top">
        ${EB.hasKo ? `<button class="btn sm ${hide ? "" : "on"}" data-act="eb-ko" title="한국어 해설 보이기/숨기기">가 해설 ${hide ? "숨김" : "보임"}</button>` : ""}
        ${EB.book.mine && !EB.book.ocr ? `<button class="btn sm" data-act="eb-edit" title="인식된 글 고치기">고치기</button><button class="btn sm" data-act="eb-export" title="텍스트 파일로 내보내기">내보내기</button>` : ""}
      </div>` : ""}
      ${ST.barHtml()}
    </div>
    ${rdSheetHtml(fam, wide)}
  </div>`;
  if (RD.sheet === "toc") { const c = $("#rdSheet .on"); if (c) c.scrollIntoView({ block: "center" }); }
  RD.art = $("#reader article");
  RD.art.querySelectorAll("p[data-p]").forEach(p => { p.querySelectorAll(".tok").forEach((t, i) => { t.dataset.k = p.dataset.p + ":" + i; }); prettyMarks(p); });
  applyHl(RD.art);
  rdLayout();
  if (READ.on) { const x = readSents()[READ.i]; if (x && rdPageOf(x) >= 0) x.classList.add("playing"); }
  ST.afterRender();
  rdFonts();
  if (!local.get("vocab.rd.hint2", 0)) { local.set("vocab.rd.hint2", 1); setTimeout(() => toast("옆으로 밀면 다음 쪽 · 누르면 단어, 길게 누르면 문장 · 위쪽 제목은 메뉴"), 500); }
}
function rdLayout() {   // 크기를 다시 재고 읽던 위치의 쪽으로
  const { W, key } = rdStyle(RD.art, RD.sec); RD.W = W;
  if (key !== RD.key) { RD.key = key; RD.job++; }
  RD.units = [...RD.art.querySelectorAll(".tok[data-k], p.kop")];
  RD.n = rdPages(RD.art, W); (RD.cnt[key] = RD.cnt[key] || [])[RD.sec] = RD.n;
  const { pi, ti, end } = EB.pos;
  if (end) RD.pg = RD.n - 1;
  else { let u = RD.units.find(x => { const [p, t] = unitKey(x); return p > pi || (p === pi && t >= ti); }); RD.pg = u && !(pi === EB.secs[RD.sec][0] && !ti) ? Math.min(rdPageOf(u), RD.n - 1) : 0; }
  RD.art.style.transition = "none"; rdMove(0);
  if (end) rdKeepPos(); else { EB.page = chunkOf(pi); EB.atEnd = RD.sec === EB.secs.length - 1 && RD.pg === RD.n - 1; if (EB.atEnd) EB.page = EB.pages.length - 1; saveEbPos(); }
  rdLabel(); rdCount();
}
const rdMove = dx => { RD.art.style.transform = `translate3d(${-RD.pg * RD.W + dx}px,0,0)`; };
const rdPermil = () => { const T = EB.cum[EB.cum.length - 1] || 1; return EB.atEnd ? 1000 : Math.round(EB.cum[EB.pos.pi] / T * 1000); };
function rdLabel() {
  const c = RD.cnt[RD.key] || [], done = EB.secs.every((_, i) => c[i]), lab = $("#rdPg"); if (!lab) return;
  const two = rdTwo() ? 2 : 1;
  if (done) { const before = c.slice(0, RD.sec).reduce((a, x) => a + x, 0), tot = c.reduce((a, x) => a + x, 0); lab.innerHTML = `<b>${(before + RD.pg) * two + 1}</b> / ${tot * two}`; }
  else lab.innerHTML = `<b>${Math.round(rdPermil() / 10)}%</b>`;
  const p = $("#rdPct"), s = $("#ebSlider"); if (p) p.textContent = Math.round(rdPermil() / 10) + "%"; if (s && document.activeElement !== s) s.value = rdPermil();
}
function rdCount() {   // 나머지 묶음의 쪽 수를 틈틈이 셈
  const job = ++RD.job, key = RD.key, c = RD.cnt[key];
  const todo = EB.secs.map((_, i) => i).filter(i => !c[i]); if (!todo.length) return;
  const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 400 }) : f => setTimeout(f, 30);
  const step = () => {
    if (job !== RD.job || EB.mode !== "read" || S.tab !== "ebook" || !$("#rdView")) return;
    const t0 = performance.now(), box = $("#reader");
    while (todo.length && performance.now() - t0 < 14) {
      const s = todo.shift(), a = document.createElement("article"); a.lang = "en"; a.setAttribute("aria-hidden", "true");
      const { W } = rdStyle(a, s); a.classList.add("rd-meas"); a.innerHTML = secHtml(s, true); box.appendChild(a);
      a.querySelectorAll("p").forEach(prettyMarks); c[s] = rdPages(a, W); a.remove();
    }
    if (todo.length) idle(step); else rdLabel();
  };
  setTimeout(() => idle(step), 500);
}
let rdFamOk = "";
function rdFonts() {   // 글꼴이 늦게 도착하면 줄 길이가 바뀌므로 한 번 더 나눔
  const f = ebFam(); if (rdFamOk === f[0] || !document.fonts) return;
  const names = f[2].match(/"[^"]+"/g) || [];
  loadEbFam(f).then(() => Promise.all(names.map(n => document.fonts.load(`400 20px ${n}`, "a가")))).then(l => {
    if (ebFam() !== f || rdFamOk === f[0]) return;
    rdFamOk = f[0];
    if (l.some(x => x.length) && EB.mode === "read" && RD.art && RD.art.isConnected) { RD.cnt = {}; rdLayout(); }
  }).catch(() => {});
}
/* 쪽 넘기기 */
function rdFlip(d) {   // 손으로 넘김. 듣는 중이면 넘긴 쪽부터 이어서 읽음
  if (!RD.art || !RD.art.isConnected) return;
  const edge = (d > 0 && RD.pg === RD.n - 1 && RD.sec === EB.secs.length - 1) || (d < 0 && !RD.pg && !RD.sec), on = READ.on;
  if (!edge) TTS.stop();
  rdGo(d);
  if (on && !edge) readStart();
}
function rdGo(d) {
  sentOff(); HL.moved();
  ST.sel = -1;
  const EASE = "transform .24s cubic-bezier(.2,.7,.3,1)", to = RD.pg + d;
  if (to >= 0 && to < RD.n) { RD.pg = to; RD.art.style.transition = EASE; rdMove(0); rdKeepPos(); rdLabel(); ST.afterPage(); return; }
  const s = RD.sec + d;
  if (s < 0 || s >= EB.secs.length) { RD.art.style.transition = EASE; rdMove(0); toast(d > 0 ? "마지막 쪽이에요" : "첫 쪽이에요"); return; }
  EB.pos = d > 0 ? { pi: EB.secs[s][0], ti: 0 } : { pi: EB.secs[s][0], ti: 0, end: true };
  renderReader();
  RD.art.style.transition = "none"; rdMove(d * RD.W * .6); RD.art.style.opacity = .2; RD.art.getBoundingClientRect();
  RD.art.style.transition = EASE + ",opacity .2s"; RD.art.style.opacity = ""; rdMove(0);
}
function rdTo(pi, ti = 0) { TTS.stop(); ST.sel = -1; EB.pos = { pi: Math.min(Math.max(pi, 0), EB.paras.length - 1), ti }; renderReader(); }
const rdSeek = v => { const T = EB.cum[EB.cum.length - 1] * v / 1000; let i = EB.cum.findIndex(c => c > T) - 1; if (i < 0) i = v ? EB.paras.length - 1 : 0; rdTo(i); };
/* 듣기: 지금 쪽부터 책 끝까지 문장을 하나씩 이어 읽고, 쪽도 따라 넘어감 */
const READ = { on: false, i: 0, short: 0, t: 0, lock: null };
const readSents = () => RD.art ? [...RD.art.querySelectorAll(".sent")].filter(x => /[A-Za-z]/.test(x.dataset.ctx)) : [];
function readUi() { const a = $("#rdRead"), b = $("#rdStop"); if (a) { a.classList.toggle("on", READ.on); a.setAttribute("aria-pressed", READ.on); } if (b) b.hidden = !READ.on; }
const readMark = el => document.querySelectorAll("#reader .sent.playing").forEach(x => x !== el && x.classList.remove("playing"));
function readEnd() { if (!READ.on) return; READ.on = false; clearTimeout(READ.t); readMark(null); readUi(); if (READ.lock) { READ.lock.release().catch(() => {}); READ.lock = null; } }
function readStart() {
  if (!TTS.ok) { toast("이 브라우저는 음성 읽기를 지원하지 않아요"); return; }
  const ss = readSents(); let i = ss.findIndex(x => rdPageOf(x) >= RD.pg);   // 이 쪽에서 시작하는 첫 문장
  if (i < 0) i = ss.length;
  READ.on = true; READ.i = i; READ.short = 0; readUi(); readLock(); readStep();
}
function readLock() { if (navigator.wakeLock && !READ.lock) navigator.wakeLock.request("screen").then(l => { if (READ.on) READ.lock = l; else l.release(); }).catch(() => {}); }   // 듣는 동안 화면이 꺼지면 소리도 끊기므로 켜 둠
function readShow(pg) { if (pg === RD.pg || pg < 0 || pg >= RD.n) return; sentOff(); HL.moved(); RD.pg = pg; RD.art.style.transition = "transform .24s cubic-bezier(.2,.7,.3,1)"; rdMove(0); rdKeepPos(); rdLabel(); ST.afterPage(); }
function readStep() {
  if (!READ.on || !RD.art || !RD.art.isConnected) { readEnd(); return; }
  const el = readSents()[READ.i];
  if (!el) {   // 이 장이 끝남 → 다음 장
    if (RD.sec >= EB.secs.length - 1) { TTS.stop(); readShow(RD.n - 1); toast("책 끝까지 읽었어요"); return; }
    EB.pos = { pi: EB.secs[RD.sec + 1][0], ti: 0 }; renderReader(); READ.i = 0; readStep(); return;
  }
  const pg = rdPageOf(el), text = el.dataset.ctx, t0 = Date.now(), toks = [...el.querySelectorAll(".tok")];
  readShow(pg); el.classList.add("playing"); readMark(el);
  const here = toks.filter(t => rdPageOf(t) <= pg).length;   // 다음 쪽까지 이어진 문장은 읽는 도중에 넘김
  clearTimeout(READ.t); if (toks.length && here < toks.length) { const sec = RD.sec; READ.t = setTimeout(() => { if (READ.on && RD.sec === sec) readShow(rdPageOf(readSents()[READ.i]) + 1); }, text.length * 68 / settings.rate * here / toks.length); }
  TTS.one(text, () => {
    READ.short = text.length > 20 && Date.now() - t0 < 80 ? READ.short + 1 : 0;
    if (READ.short > 2) { TTS.stop(); toast("소리를 낼 수 없어요. 잠시 뒤 다시 눌러 주세요"); return; }   // 소리 없이 책 끝까지 넘어가는 일을 막음
    READ.i++; readStep();
  }, true);
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && READ.on) { READ.lock = null; readLock(); } });
function rdMenu(on) { sentOff(); RD.menu = on ?? !RD.menu; const m = $("#rdMenu"), s = $(".rd-shade"); if (!m) return; m.hidden = s.hidden = !RD.menu; if (!RD.menu) toggleEbFamMenu(false); }
function rdFont(d) { const o = EB_FONTS.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).map(x => x[1]), at = o.indexOf(settings.ebFont ?? 2), n = o[Math.min(Math.max(at + d, 0), o.length - 1)]; if (n === (settings.ebFont ?? 2)) { toast(d > 0 ? "가장 큰 글자예요" : "가장 작은 글자예요"); return; } settings.ebFont = n; saveSettings(); renderReader(); }

/* 손가락: 옆으로 밀면 넘기기, 두 손가락으로 벌리면 글자 크게. 왼쪽 끝 28px에서 시작한 밀기는 '뒤로 가기'라 건드리지 않음 */
(function () {
  let g = null, z = null;
  const inView = t => t && t.closest && t.closest("#rdView");
  const dist = ts => Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
  document.addEventListener("touchstart", ev => {
    if (!inView(ev.target)) return;
    if (ev.touches.length === 2) { if (g && g.on) { RD.art.style.transition = ""; rdMove(0); } g = null; z = { d: dist(ev.touches), r: 1 }; return; }
    const t = ev.touches[0]; g = t.clientX < 28 ? null : { x: t.clientX, y: t.clientY, t: Date.now(), on: false };
  }, { passive: true });
  document.addEventListener("touchmove", ev => {
    if (z && ev.touches.length === 2) { ev.preventDefault(); z.r = dist(ev.touches) / z.d; return; }
    if (!g) return;
    const t = ev.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.on) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; if (Math.abs(dy) > Math.abs(dx) * 1.2) { g = null; return; } g.on = true; RD.art.style.transition = "none"; }
    ev.preventDefault(); g.dx = dx;
    const wall = (dx > 0 && RD.pg === 0) || (dx < 0 && RD.pg === RD.n - 1);
    rdMove(wall ? dx * .35 : dx);
  }, { passive: false });
  const end = ev => {
    if (z) { if (ev.touches.length < 2) { const s = Math.round(Math.log(z.r) / Math.log(1.18)); z = null; RD.swallow = Date.now(); if (s) rdFont(Math.max(-3, Math.min(3, s))); } g = null; return; }
    if (!g) return;
    const s = g; g = null; if (!s.on) return;
    RD.swallow = Date.now();
    const fast = Date.now() - s.t < 260 && Math.abs(s.dx) > 28;
    if (ev.type !== "touchcancel" && (fast || Math.abs(s.dx) > RD.W * .22)) rdFlip(s.dx < 0 ? 1 : -1);
    else { RD.art.style.transition = "transform .2s"; rdMove(0); }
  };
  document.addEventListener("touchend", end); document.addEventListener("touchcancel", end);
  // 앱 화면 전체가 확대되지 않게(아이폰은 viewport 설정을 무시할 때가 있어 직접 막음). 책 안에서 벌리면 글자 크기만 바뀜
  ["gesturestart", "gesturechange", "gestureend"].forEach(t => document.addEventListener(t, ev => ev.preventDefault(), { passive: false }));
  document.addEventListener("touchmove", ev => { if (ev.touches.length > 1 && ev.cancelable) ev.preventDefault(); }, { passive: false });
  // 길게 누르기
  let lp = null; const lpOff = () => { if (lp) clearTimeout(lp.t); lp = null; };
  document.addEventListener("pointerdown", ev => {
    if (!ev.isPrimary || ev.button || !inView(ev.target) || ST.mode) { lpOff(); return; }
    const x = ev.clientX, y = ev.clientY, t = ev.target; lpOff();
    lp = { x, y, hit: false, t: setTimeout(() => { const s = lp && sentAt(x, y, t); if (s && /[A-Za-z]/.test(s.dataset.ctx)) { lp.hit = true; g = null; const q = getSelection(); if (q) q.removeAllRanges(); sentPick(s); } }, 450) };
  });
  document.addEventListener("pointermove", ev => { if (lp && !lp.hit && Math.hypot(ev.clientX - lp.x, ev.clientY - lp.y) > 9) lpOff(); });
  document.addEventListener("pointerup", () => { if (lp && lp.hit) RD.swallow = Date.now(); lpOff(); });
  document.addEventListener("pointercancel", lpOff);
  document.addEventListener("contextmenu", ev => { if (inView(ev.target) && matchMedia("(pointer:coarse)").matches) ev.preventDefault(); });
  // 다른 곳을 누르면 문장 고르기 풀기(글자가 아닌 곳이면 풀기만 하고 끝)
  window.addEventListener("click", ev => { if (!SENT.el || (RD.swallow && Date.now() - RD.swallow < 400) || (ev.target.closest && ev.target.closest("#sentBar"))) return; sentOff(); if (inView(ev.target) && !ev.target.closest(".tok")) { ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
  // 밀어 넘긴 직후의 click이 단어 창을 열지 않게
  window.addEventListener("click", ev => { if (ev.isTrusted && RD.swallow && Date.now() - RD.swallow < 400) { RD.swallow = 0; ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
  // 글이 없는 여백을 누르면 메뉴
  document.addEventListener("click", ev => { if (inView(ev.target) && !ev.target.closest("p,button") && !ST.mode) rdMenu(); });
  // PC 휠
  let wt = 0;
  document.addEventListener("wheel", ev => { if (!inView(ev.target) || ev.ctrlKey) return; const d = Math.abs(ev.deltaY) > Math.abs(ev.deltaX) ? ev.deltaY : ev.deltaX; if (Math.abs(d) < 12 || Date.now() - wt < 380) return; wt = Date.now(); rdFlip(d > 0 ? 1 : -1); }, { passive: true });
})();
/* 형광펜: 단어 설명 창에서 문장·단어 단위로 칠함 */
function applyHl(art) {
  const hl = (EB.ann && EB.ann.hl) || {};
  art.querySelectorAll(".tok[data-k]").forEach(t => {
    const v = hl[t.dataset.k];
    t.classList.remove("mk-hl", "mk-ul"); t.style.removeProperty("--mk");
    if (v) { t.classList.add(v.t === "ul" ? "mk-ul" : "mk-hl"); t.style.setProperty("--mk", v.c); }
  });
  art.querySelectorAll(".sent").forEach(x => {   // 문장 전체를 칠했으면 낱말 사이도 이어서
    const ts = [...x.querySelectorAll(".tok[data-k]")], v = ts.length > 1 && hl[ts[0].dataset.k], all = v && v.t !== "ul" && ts.every(t => { const h = hl[t.dataset.k]; return h && h.t !== "ul" && h.c === v.c; });
    x.classList.toggle("mk-sent", !!all); if (all) x.style.setProperty("--mk", v.c); else x.style.removeProperty("--mk");
  });
}
function hlToggle(ks) {
  const off = hlOn(ks); ks.forEach(k => { if (off) delete EB.ann.hl[k]; else EB.ann.hl[k] = { t: "hl", c: "#fde68a" }; });
  ANN.save(); HL.keep(); applyHl(RD.art);
  const b = $("#stHlBtn b"), q = $("#stPanel"); if (b) b.textContent = ST.hlList().length; if (q && ST.panel === "hl") q.outerHTML = ST.panelHtml();
}
/* 형광펜 모아 보기(단어장 탭): 칠한 글을 책별로 vocab.hl.v1에 따로 적어 둠 → 책을 열지 않아도 보이고 '기록 내보내기'에도 들어감
   { 책id: { t: 제목, at: 마지막으로 칠한 때, l: [{ pi: 문단, ti: 첫 단어 순번, n: 단어 수, x: 글 }] } } */
const HL = {
  all: () => local.get("vocab.hl.v1", {}),
  put(id, title, list, at) {
    const a = this.all(); if (list.length) a[id] = { t: title, at: at || Date.now(), l: list.map(x => { const [pi, ti] = x.ks[0].split(":").map(Number); return { pi, ti, n: x.ks.length, x: x.t }; }) }; else delete a[id];
    local.set("vocab.hl.v1", a);
  },
  keep(at) { if (EB.book && EB.ann) this.put(EB.book.id, EB.book.title, ST.hlList(), at); },
  opened() {   // 책을 열었을 때: 기록을 가져온 기기라 칠한 표시가 없으면 되살리고, 있으면 목록을 맞춤
    const o = this.all()[EB.book.id];
    if (o && !Object.keys(EB.ann.hl).length) { o.l.forEach(x => { for (let i = 0; i < x.n; i++) EB.ann.hl[x.pi + ":" + (x.ti + i)] = { t: "hl", c: "#fde68a" }; }); ANN.save(); }
    else if (Object.keys(EB.ann.hl).length || o) this.keep(o ? o.at : EB.ann.updatedAt);
  },
  filled: false,
  async fill() {   // 이 기능이 생기기 전에 칠한 책들을 한 번만 찾아 넣음
    if (this.filled) return; this.filled = true;
    let anns = []; try { anns = await IDB.tx("ann", "readonly", st => st.getAll()) || []; } catch (e) {}
    const have = this.all(); let add = 0;
    for (const a of anns) {
      if (have[a.id] || !Object.keys(a.hl || {}).length) continue;
      const m = bookById(a.id); if (!m) continue;
      const paras = await bookParas(m); if (!paras || !paras.length) continue;
      this.put(a.id, m.title, ST.hlList(paras, a), a.updatedAt); add++;
    }
    if (add && S.tab === "wb") renderWordbook();
  },
  async del(id, i) {
    const o = this.all()[id], x = o && o.l[i]; if (!x) return;
    const cur = EB.book && EB.book.id === id && EB.ann, ann = cur ? EB.ann : await ANN.load(id);
    for (let k = 0; k < x.n; k++) delete ann.hl[x.pi + ":" + (x.ti + k)];
    ann.updatedAt = Date.now(); IDB.put(ann, "ann"); EBSync.pushAnn(ann);
    const a = this.all(); if (a[id]) { a[id].l.splice(i, 1); if (!a[id].l.length) delete a[id]; local.set("vocab.hl.v1", a); }
    renderWordbook();
  },
  pick(prev) {   // 홈의 '칠한 문장': 볼 때마다 다음 것으로(단어 몇 개만 칠한 것은 빼고)
    const a = this.all(), l = [];
    for (const id in a) if (bookById(id)) a[id].l.forEach((x, i) => { if (x.x.split(/\s+/).length >= 4) l.push({ id, i, x: x.x, k: id + x.pi + ":" + x.ti }); });
    if (!l.length) return null;
    const at = l.findIndex(x => x.k === prev), r = l.length > 2 ? 1 + Math.floor(Math.random() * (l.length - 1)) : 1;
    return at < 0 ? l[Math.floor(Math.random() * l.length)] : l[(at + r) % l.length];
  },
  go(id, i, from) { const x = (this.all()[id] || { l: [] }).l[i]; TTS.stop(); EB.goto = x ? { pi: x.pi, ti: x.ti, n: x.n } : null; EB.from = from || "wb"; setTab("ebook"); openBookById(id); },
  show(pi, ti, n) {   // 그 자리로 옮기고 잠깐 테두리. 읽던 곳은 기억해 두고 '읽던 곳' 단추로 돌아감
    if (!EB.back && (EB.pos.pi || EB.pos.ti)) EB.back = { pi: EB.pos.pi, ti: EB.pos.ti, n: 0 };
    rdTo(pi, ti);
    for (let k = 0; k < n; k++) { const t = document.querySelector(`#reader .tok[data-k="${pi}:${ti + k}"]`); if (t) { t.classList.add("flash"); setTimeout(() => t.classList.remove("flash"), 1600); } }
  },
  moved() { if (EB.back && ++EB.back.n >= 3) { EB.back = null; const b = $("#rdBack"); if (b) b.remove(); } }   // 세 쪽 넘게 읽어 나가면 여기를 새 읽던 곳으로
};
/* 길게 누르기(0.45초) = 문장 고르기: 고른 문장에 색을 입히고 문장 듣기·문장 형광펜 막대를 띄움. 짧게 누르면 단어 */
const SENT = { el: null, ks: [], say: false };
function sentOff() { if (!SENT.el) return false; if (SENT.say) TTS.stop(); SENT.el.classList.remove("selsent"); SENT.el = null; SENT.say = false; const b = $("#sentBar"); if (b) b.remove(); return true; }
function sentPick(el) {
  sentOff(); closePop(); SENT.el = el; SENT.ks = [...el.querySelectorAll(".tok[data-k]")].map(x => x.dataset.k); el.classList.add("selsent");
  if (navigator.vibrate) navigator.vibrate(12);
  sentBar();
}
function sentBar() {
  if (!SENT.el || !SENT.el.isConnected) { sentOff(); return; }
  let b = $("#sentBar"); if (!b) { b = document.createElement("div"); b.id = "sentBar"; b.setAttribute("role", "toolbar"); $("#rd").appendChild(b); }
  const hl = hlOn(SENT.ks);
  b.innerHTML = `<button data-act="sent-say" class="${SENT.say ? "on" : ""}" aria-pressed="${SENT.say}">${ic("vol")}문장 듣기</button><button data-act="sent-hl" class="${hl ? "on" : ""}" aria-pressed="${!!hl}">${ic("edit")}문장 형광펜</button>`;
  const v = $("#rdView").getBoundingClientRect(), rs = [...SENT.el.getClientRects()].filter(r => r.width && r.left >= v.left - 2 && r.left < v.right - 2); if (!rs.length) return;
  const low = rs.reduce((a, r) => r.bottom > a.bottom ? r : a), top = Math.min(...rs.map(r => r.top)), w = b.offsetWidth, h = b.offsetHeight;
  let y = low.bottom + 10; if (y + h > innerHeight - 8) y = top - h - 10; if (y < 8) y = Math.max(8, innerHeight - h - 60);   // 아래에 자리가 없으면 위로
  b.style.left = Math.min(Math.max(8, (low.left + low.right) / 2 - w / 2), innerWidth - w - 8) + "px"; b.style.top = y + "px";
}
function sentAt(x, y, t) {   // 누른 자리의 문장(줄 사이를 눌러도 가장 가까운 문장)
  const s = t.closest(".sent"); if (s) return s; const p = t.closest("p[data-p]"); if (!p) return null;
  let best = null, d = 40; p.querySelectorAll(".sent").forEach(q => { for (const r of q.getClientRects()) { const k = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); if (k < d) { d = k; best = q; } } }); return best;
}
const hlKeys = (k, sent) => { const t = document.querySelector(`#reader .tok[data-k="${k}"]`); if (!t) return []; return sent ? [...t.closest(".sent").querySelectorAll(".tok[data-k]")].map(x => x.dataset.k) : [k]; };
const hlOn = ks => ks.length && ks.every(k => EB.ann.hl[k]);
const hlBtn = (k, sent, t) => { const on = hlOn(hlKeys(k, sent)); return `<button class="btn sm ${on ? "on" : ""}" data-act="pop-hl" data-s="${sent}" aria-pressed="${!!on}">${t}</button>`; };
const hlBtns = k => k && EB.ann && S.tab === "ebook" && EB.mode === "read" ? `<div class="pop-quick">${hlBtn(k, "", "단어 형광펜")}</div>` : "";   // 문장 것은 길게 누르면 나오는 막대(SENT)에

/* ===== PC·폰·태블릿 동기화 (웹 버전에서만): 내가 넣은 책 + 형광펜·필기 ===== */
const EBSync = {
  on: false, base: null, annTimer: {},
  sid: id => String(id).replace(/[^A-Za-z0-9_\-.~:@+]/g, "_").slice(0, 150),
  col(n) { return this.base.collection(n); },
  async start(db, uid) {
    try { this.base = db.doc("data/users/" + uid + "/ebooks"); this.on = true; await this.pull(); }
    catch (e) { this.on = false; }
  },
  async pull() {
    const snap = await this.col("books").get();
    const remote = {}; snap.docs.forEach(d => { remote[d.id] = d.data(); });
    const locals = await IDB.list();
    for (const [sid, m] of Object.entries(remote)) {
      if (m.ocr) continue;
      const loc = locals.find(b => this.sid(b.id) === sid);
      if (loc && (loc.updatedAt || 0) >= (m.updatedAt || 0)) continue;
      const paras = [];
      for (let i = 0; i < m.parts; i++) { const p = await this.col("parts").doc(sid + "_" + i).get(); if (p.exists) paras.push(...p.data().paras); }
      await IDB.put({ id: m.id, title: m.title, words: m.words, paras, cat: m.cat || "내가 넣은 책", mine: true, updatedAt: m.updatedAt, ...(loc && loc.pdf ? { pdf: loc.pdf, pdfScan: loc.pdfScan, view: loc.view, addedAt: loc.addedAt } : {}) });
    }
    for (const b of locals) if (!b.ocr && !remote[this.sid(b.id)]) await this.pushBook(await IDB.get(b.id));
    EB.myBooks = await IDB.list();
    if (S.tab === "ebook" && EB.mode === "lib") renderEbook();
  },
  async pushBook(b) {
    if (!this.on || !b || b.ocr || b.prob) return;
    try {
      const sid = this.sid(b.id), parts = []; let cur = [], size = 0;
      for (const p of b.paras) { const n = p.length * 3 + 8; if (size + n > 180000 && cur.length) { parts.push(cur); cur = []; size = 0; } cur.push(p); size += n; }
      if (cur.length || !parts.length) parts.push(cur);
      for (let i = 0; i < parts.length; i++) await this.col("parts").doc(sid + "_" + i).set({ paras: parts[i] });
      await this.col("books").doc(sid).set({ id: b.id, title: b.title, words: b.words || 0, cat: b.cat || "내가 넣은 책", parts: parts.length, updatedAt: b.updatedAt || Date.now() });
    } catch (e) { if (e && e.code === "quota_exceeded") toast("계정 저장 공간이 가득 차서 책을 동기화하지 못했어요"); }
  },
  async delBook(id) {
    if (!this.on) return;
    try {
      const sid = this.sid(id), m = await this.col("books").doc(sid).get();
      const n = m.exists ? m.data().parts : 0;
      await this.col("books").doc(sid).delete();
      for (let i = 0; i < n; i++) await this.col("parts").doc(sid + "_" + i).delete();
      await this.col("ann").doc(sid).delete();
    } catch (e) {}
  },
  pushAnn(ann) {
    if (!this.on) return;
    clearTimeout(this.annTimer[ann.id]);
    this.annTimer[ann.id] = setTimeout(async () => {
      try {
        const body = JSON.stringify({ hl: ann.hl, ink: ann.ink, und: ann.und || {} });
        if (body.length > 250000) { toast("표시가 많아 이 책의 형광펜은 이 기기에만 저장돼요"); await this.col("ann").doc(this.sid(ann.id)).set({ hl: ann.hl, ink: {}, und: ann.und || {}, updatedAt: ann.updatedAt }); return; }
        await this.col("ann").doc(this.sid(ann.id)).set({ hl: ann.hl, ink: ann.ink, und: ann.und || {}, updatedAt: ann.updatedAt });
      } catch (e) {}
    }, 1500);
  },
  async pullAnn(id) {
    if (!this.on) return;
    try {
      const d = await this.col("ann").doc(this.sid(id)).get();
      if (!d.exists) return;
      const r = d.data();
      if ((r.updatedAt || 0) > ((EB.ann && EB.ann.updatedAt) || 0) && EB.book && EB.book.id === id) {
        EB.ann = { id, hl: JSON.parse(JSON.stringify(r.hl || {})), ink: JSON.parse(JSON.stringify(r.ink || {})), und: JSON.parse(JSON.stringify(r.und || {})), updatedAt: r.updatedAt };
        IDB.put(EB.ann, "ann"); HL.keep(r.updatedAt);
        if (EB.mode === "read") renderReader();
      }
    } catch (e) {}
  }
};

/* ===================== 탭 ===================== */
const TAB_HIST = [];   // 밀어서 뒤로 가기용 — 지나온 탭
function setTab(tab, fromBack) {
  if (!fromBack && S.tab && S.tab !== tab) { TAB_HIST.push(S.tab); if (TAB_HIST.length > 20) TAB_HIST.shift(); }
  S.tab = tab;
  document.body.dataset.tab = tab;
  if (tab !== "home") document.body.classList.remove("hq-on");
  if (tab !== "ebook") document.body.classList.remove("rd-full");
  TTS.stop();
  document.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("on", b.dataset.tab === tab || b.dataset.also === tab));
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("on", v.id === "view-" + tab));
  DET_FROM = "";
  if (tab !== "study") closeDetail();
  if (tab === "flash") startFlash();
  if (tab === "quiz") Home.quiz.open();
  if (tab === "wb") { clearArmed = false; renderWordbook(); }
  if (tab === "study") { renderList(false); renderDetail(); }
  if (tab === "ebook") ebInit();
  if (tab === "home" && typeof Home !== "undefined") { Home.fresh(); Home.render(); }
  window.scrollTo(0, 0);
}

/* ===================== 이벤트 ===================== */
document.addEventListener("click", ev => {
  if (ev.target.closest("#setX") || (ev.target.isConnected && !ev.target.closest("#settings,[data-act=settings]"))) $("#settings").classList.remove("on");
  if (DD && !ev.target.closest(".dd")) { DD = null; ddRerender(); }
  if (!ev.target.closest("#ebFamDD,.ebf-menu")) toggleEbFamMenu(false);
  if (POP && !ev.target.closest("#pop")) { closePop(); if (!ev.target.closest("[data-say]")) return; }
  const el = ev.target.closest("[data-say],[data-act],[data-cat],[data-tab],[data-wbf],[data-goto],[data-del],[data-book],[data-ebdel],.item");
  if (!el || el === document.body) return;   // body의 data-tab(현재 탭 표시)에 걸려 아무 곳이나 눌러도 탭을 다시 그리던 문제 막음
  const d = el.dataset;
  if (d.say !== undefined) return TTS.speak(d.say);
  if (d.tab) return setTab(d.tab);
  if (d.cat) { S.cat = d.cat; renderChips(); renderList(); return; }
  if (d.wbf) { S.wbFilter = d.wbf; return renderWordbook(); }
  if (d.goto) { setTab("study"); select(d.goto); return; }
  if (d.del) {
    const w = d.del, saved = wb[w];
    removeWord(w);
    toast(`'${w}' 삭제했어요`, "되돌리기", () => { wb[w] = saved; saveWb(); refreshSaved(); });
    return;
  }
  if (el.classList.contains("item")) return select(d.id);
  if (d.ebdel) {
    if (EB.delArmed !== d.ebdel) { EB.delArmed = d.ebdel; toast("한 번 더 누르면 삭제해요"); setTimeout(() => { if (EB.delArmed === d.ebdel) EB.delArmed = null; }, 4000); return; }
    EB.delArmed = null; const id = d.ebdel; OCRQ.queue = OCRQ.queue.filter(x => x !== id || OCRQ.queue[0] === x);
    Promise.all([IDB.del(id), IDB.del(id, "src"), IDB.del(id + "#pdf", "src"), IDB.del(id + "#box", "src"), IDB.del(id + "#img", "src"), IDB.del(id, "ann"), EBSync.delBook(id)]).then(async () => { HL.put(id, "", []); EB.myBooks = await IDB.list(); renderEbook(); toast("삭제했어요"); });
    return;
  }
  if (d.book) { EB.from = null; return openBookById(d.book); }
  const e = MAP.get(S.sel);
  switch (d.act) {
    case "settings": $("#settings").classList.toggle("on"); if ($("#settings").classList.contains("on")) { Backup.state(); Home.renderSet(); $("#settings").scrollTop = 0; } break;
    case "bkExport": Backup.exportFile(); break;
    case "bkImport": $("#bkFile").click(); break;
    case "bkApply": Backup.apply(); break;
    case "bkBannerX": Backup.hideBanner(); break;
    case "pop-close": closePop(); break;
    case "eb-lib": EB.edit = false; TTS.stop(); ST.mode = null; ST.closeModal(); EB.mode = "lib"; renderEbook(); window.scrollTo(0, 0); break;
    case "pv-close": pvClose(); break;
    case "pv-go": PV.show(PV.i + +d.d, true); break;
    case "pv-text": { const b = bookById(EB.book.id); if (b && b.ocr && !b.words) { toast("아직 글자를 읽는 중이에요. 조금 뒤에 눌러 주세요"); break; } if (b && b.prob && !b.words) { toast("이 사진에서는 읽은 글자가 없어요"); break; } setBookView(EB.book.id, "text"); break; }
    case "eb-pdf": setBookView(EB.book.id, "pdf"); break;
    case "add-open": addOpen(); break;
    case "prob-add": probAdd(); break;
    case "prob-done": { const b = EB.book, on = !b.done; probDone(b.id, on).then(() => { pvClose(); toast(on ? "다 푼 문제로 옮겼어요" : "다시 홈에 보여요", "되돌리기", () => probDone(b.id, !on).then(() => { if (S.tab === "home") Home.render(); else if (EB.mode === "lib") renderEbook(); })); }); break; }
    case "eb-prev": rdFlip(-1); break;
    case "eb-next": rdFlip(1); break;
    case "rd-menu": rdMenu(); break;
    case "rd-sheet": RD.sheet = d.p || null; RD.menu = false; renderReader(); break;
    case "rd-opt": settings[d.k] = /^\d$/.test(d.v) ? +d.v : d.v; saveSettings(); renderReader(); break;
    case "toc-go": { const c = EB.toc[+d.i]; if (!c) break; RD.sheet = null; if (!EB.back && (EB.pos.pi || EB.pos.ti)) EB.back = { pi: EB.pos.pi, ti: EB.pos.ti, n: 0 }; rdTo(c.pi); break; }
    case "rd-back": { const b = EB.back; EB.back = null; if (b) rdTo(b.pi, b.ti); break; }
    case "wb-tab": S.wbTab = d.v; clearArmed = false; renderWordbook(); break;
    case "hl-go": HL.go(d.b, +d.i); break;
    case "hl-del": HL.del(d.b, +d.i); break;
    case "eb-fam-menu": toggleEbFamMenu(); break;
    case "eb-fam-pick": settings.ebFam = d.f; saveSettings(); renderReader(); break;
    case "eb-fam-more": { famMore = true; const m = $("#rdSheet .ebf-menu"); if (m) m.innerHTML = ebFamMenuHtml(); break; }
    case "eb-font": rdFont(+d.d); break;
    case "cam-shot": camInput("shot").click(); break;
    case "cam-pick": camInput("pick").click(); break;
    case "cam-move": { const i = +d.i, j = i + (+d.d); if (CAM.shots[j]) { [CAM.shots[i], CAM.shots[j]] = [CAM.shots[j], CAM.shots[i]]; camThumbs(); } break; }
    case "cam-del": { const [x] = CAM.shots.splice(+d.i, 1); if (x) URL.revokeObjectURL(x.url); camThumbs(); break; }
    case "cam-cancel": camReset(); break;
    case "cam-crop": cropOpen(+d.i); break;
    case "crop-cancel": CROP.drag = null; ovClose("cropBox"); break;
    case "crop-ok": cropApply(false); break;
    case "crop-rot": cropApply(true); break;
    case "crop-reset": { const x = CAM.shots[CROP.i]; if (x && x.orig) { URL.revokeObjectURL(x.url); x.blob = x.orig; delete x.orig; x.url = URL.createObjectURL(x.blob); camThumbs(); } ovClose("cropBox"); break; }
    case "ed-cancel": ovClose("edBox"); break;
    case "ed-save": {
      const paras = edParas(($("#edText") || {}).value || ""), title = (($("#edTitle") || {}).value || "").trim() || EB.book.title;
      if (!paras.length) { toast("글이 비어 있어요"); break; }
      (async () => { const b = await IDB.get(EB.book.id); if (!b) { toast("저장된 문서를 찾지 못했어요"); return; }
        Object.assign(b, { title, paras, words: countWords(paras) }); ovClose("edBox");
        await saveMyBook(b, true); toast("고친 내용을 저장했어요"); })();
      break;
    }
    case "cam-save": camSave(); break;
    case "eb-edit": if (EB.book && EB.book.mine) { TTS.stop(); edOpen(); } break;
    case "eb-edit-cancel": EB.edit = false; renderReader(); break;
    case "eb-edit-save": {
      const paras = edParas(($("#edText") || {}).value || ""), title = (($("#edTitle") || {}).value || "").trim() || EB.book.title;
      if (!paras.length) { toast("글이 비어 있어요"); break; }
      (async () => { const b = await IDB.get(EB.book.id); if (!b) { toast("저장된 문서를 찾지 못했어요"); return; }
        Object.assign(b, { title, paras, words: countWords(paras) }); EB.edit = false;
        await saveMyBook(b, true); toast("고친 내용을 저장했어요"); })();
      break;
    }
    case "eb-export": if (EB.book && EB.book.mine) ebExport(); break;
    case "eb-paste": EB.paste = !EB.paste; renderEbook(); if (EB.paste) setTimeout(() => { const t = $("#pasteText"); if (t) t.focus(); }, 0); break;
    case "eb-paste-save": {
      const text = ($("#pasteText") || {}).value || "", title = (($("#pasteTitle") || {}).value || "").trim() || "붙여넣은 글 " + new Date().toLocaleString("ko-KR");
      const paras = pasteParas(text);
      if (!paras.length) { toast("붙여넣은 글이 없어요"); break; }
      EB.paste = false; saveMyBook({ id: bookId(title, Date.now()), title, words: countWords(paras), paras });
      break;
    }
    case "eb-ko": { const m = local.get("vocab.ebook.ko", {}); m[EB.book.id] = !m[EB.book.id]; local.set("vocab.ebook.ko", m); renderReader(); break; }
    case "ko-peek": el.closest(".kow").classList.toggle("peek"); break;
    case "eb-filt": EB.filt = el.dataset.f; renderEbook(); { const on = $(".lib-chips .on"); if (on) on.parentNode.scrollLeft = on.offsetLeft - 60; } break;
    case "pop-hl": hlToggle(hlKeys(POP.k, d.s)); renderPop(null); break;
    case "sent-hl": { if (!SENT.el) break; hlToggle(SENT.ks); sentBar(); break; }
    case "sent-say": {
      const el2 = SENT.el; if (!el2) break;
      if (SENT.say) { TTS.stop(); SENT.say = false; sentBar(); break; }
      TTS.one(el2.dataset.ctx, () => { SENT.say = false; sentBar(); }); SENT.say = true; sentBar(); break;
    }
    case "eb-spread": settings.ebSpread = d.v === "2"; saveSettings(); renderReader(); break;
    case "eb-read": { if (READ.on) TTS.stop(); else readStart(); break; }   // 메뉴는 열어 둬서 켜짐(색)을 보여 줌
    case "pop-add": {
      const w = POP.w;
      if (wb[w]) { removeWord(w); toast(`'${w}' 단어장에서 뺐어요`); }
      else { addWord(w, POP.ctx, S.tab === "ebook" && (EB.mode === "read" || EB.mode === "pdf") && EB.book ? { book: EB.book.id, bt: EB.book.title } : null); toast(`'${w}' 단어장에 담았어요`); if (S.tab === "ebook" && EB.mode === "read") ST.refreshMarks(); }
      renderPop(null); break;
    }
    case "pop-detail": { const w = POP.w; closePop(); setTab("study"); select(w); break; }
    case "back": detailBack(); break;
    case "more": S.shown += 100; renderList(false); break;
    case "add-head":
      if (!wb[S.sel]) { const w = S.sel, ex = exOf(e)[0]; addWord(w, ex ? ex[0] : ""); toast(`'${w}' 단어장에 담았어요`, "취소", () => removeWord(w)); }
      else toast(`'${S.sel}' 이미 단어장에 있어요`);
      break;
    case "aha-more": { const x = el.previousElementSibling; x.hidden = !x.hidden; el.textContent = x.hidden ? "더 보기" : "접기"; break; }
    case "ex-more": el.closest(".sense").querySelectorAll(".ex li").forEach(x => { x.hidden = false; }); el.remove(); break;
    case "coll-more": el.closest(".sec").querySelectorAll(".coll").forEach(x => { x.hidden = false; }); el.parentNode.remove(); break;
    case "d-open": { const x = el.closest(".sense,.sec").querySelector(".d-full"); x.hidden = !x.hidden; if (!el.dataset.t) el.dataset.t = el.textContent; el.textContent = x.hidden ? el.dataset.t : "접기"; break; }
    case "replay": { const c = $("#ahaCard"); c.querySelector(".scene").outerHTML = sceneHtml(e.detail.scene); break; }
    case "more-txt": { const t = el.previousElementSibling; el.textContent = t.classList.toggle("clamp") ? "더 보기" : "접기 ▴"; break; }
    case "peek": el.classList.toggle("peek"); break;
    case "play-all": {
      const items = [...document.querySelectorAll("#exList .ex li:not([hidden])")];   // 지금 보이는 예문만
      TTS.speakAll(items.map(li => li.dataset.ctx), i => items.forEach((li, k) => li.classList.toggle("playing", k === i)));
      break;
    }
    case "play-sense": {
      const items = [...document.querySelectorAll(`#sense-${d.i} li`)];
      TTS.speakAll(senses(e)[+d.i].ex.map(x => x[0]), i => items.forEach((li, k) => li.classList.toggle("playing", k === i)));
      break;
    }
    case "jump": { const t = document.getElementById("sense-" + d.i); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); break; }
    case "stop": TTS.stop(); document.querySelectorAll("#exList li, #reader .sent").forEach(li => li.classList.remove("playing")); break;
    case "fc-flip": FC.flip = !FC.flip; renderFlash(); break;
    case "fc-next": FC.i = (FC.i + 1) % FC.list.length; FC.flip = false; renderFlash(); break;
    case "fc-prev": FC.i = (FC.i - 1 + FC.list.length) % FC.list.length; FC.flip = false; renderFlash(); break;
    case "fc-shuffle": shuffle(FC.list); FC.i = 0; FC.flip = false; renderFlash(); break;
    case "fc-rate": fcRate(+d.r); break;
    case "dd-toggle": DD = DD === d.dd ? null : d.dd; ddRerender(); break;
    case "dd-pick": ddPick(d.dd, d.v); break;
    case "wb-flash": FC.src = "wb"; setTab("flash"); break;
    case "wb-csv": exportCsv(); break;
    case "wb-clear":
      if (!Object.keys(wb).length) break;
      if (!clearArmed) { clearArmed = true; renderWordbook(); setTimeout(() => { if (clearArmed) { clearArmed = false; if (S.tab === "wb") renderWordbook(); } }, 4000); }
      else { clearArmed = false; wb = {}; saveWb(); refreshSaved(); toast("단어장을 비웠어요"); }
      break;
  }
});
document.addEventListener("change", ev => {
  const t = ev.target;
  if (t.id === "showKo") { S.showKo = t.checked; $("#exList").classList.toggle("hide-ko", !S.showKo); }
  else if (t.id === "fcSrc") { FC.src = t.value; startFlash(); }
  else if (t.dataset.known) { wb[t.dataset.known].known = t.checked; saveWb(); renderWordbook(); }
  else if (t.id === "tier") {
    const [kind, k] = t.value.split(":");
    if (kind === "c") { S.cat = k; S.tier = "all"; } else { S.tier = k; S.cat = "all"; }
    renderList();
  }
  else if (t.id === "lvSel") setLv(t.value);
  else if (t.id === "ebFam") { settings.ebFam = t.value; saveSettings(); renderReader(); }
  else if (t.id === "fcLv") { setLv(t.value); FC.src = "filter"; startFlash(); }
  else if (t.id === "sort") { S.sort = t.value; renderList(); }
  else if (t.id === "koOnly") { S.koOnly = t.checked; renderList(); }
  else if (t.id === "voiceSel") { settings.voice = t.value; saveSettings(); TTS.speak("Hello, nice to meet you."); }
  else if (t.id === "clickSpeak") { settings.clickSpeak = t.checked; saveSettings(); }
  else if (t.id === "ebFile" && t.files.length) { const fs = [...t.files]; t.value = ""; importFiles(fs); }
  else if ((t.id === "camShot" || t.id === "camPick") && t.files.length) { const fs = [...t.files]; t.value = ""; camAdd(fs); }
  else if (t.id === "camTarget") CAM.target = t.value;
  else if (t.id === "ebSlider") rdSeek(+t.value);
});
let qTimer;
document.addEventListener("input", ev => {
  if (ev.target.id === "camTitle") CAM.title = ev.target.value;
  if (ev.target.id === "ebQ") { EB.q = ev.target.value; const pos = ev.target.selectionStart; renderEbook(); const n = $("#ebQ"); n.focus(); n.setSelectionRange(pos, pos); }
  if (ev.target.id === "ebSlider") { const pg = $("#rdPct"); if (pg) pg.textContent = Math.round(ev.target.value / 10) + "%"; }
});
$("#q").addEventListener("input", ev => { clearTimeout(qTimer); qTimer = setTimeout(() => { S.q = ev.target.value; renderList(); }, 150); });
$("#rate").addEventListener("input", ev => { settings.rate = +ev.target.value; $("#rateVal").textContent = settings.rate.toFixed(1) + "x"; saveSettings(); const r = $("#stRate"); if (r) r.textContent = settings.rate.toFixed(1) + "x"; });
document.addEventListener("dragover", ev => { if (S.tab === "ebook" && EB.mode === "lib" && ev.dataTransfer && [...ev.dataTransfer.types].includes("Files")) { ev.preventDefault(); document.body.classList.add("dragover"); } });
document.addEventListener("dragleave", ev => { if (!ev.relatedTarget) document.body.classList.remove("dragover"); });
document.addEventListener("drop", ev => { document.body.classList.remove("dragover"); if (S.tab === "ebook" && EB.mode === "lib" && ev.dataTransfer && ev.dataTransfer.files.length) { ev.preventDefault(); importFiles(ev.dataTransfer.files); } });
let rsTimer;
window.addEventListener("resize", () => { clearTimeout(rsTimer); rsTimer = setTimeout(() => {
  if (document.querySelector(".ov-bg") || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "")) return;   // 자판이 열려 화면 크기가 바뀐 경우엔 다시 그리지 않음
  if (S.tab === "ebook" && EB.mode === "read" && !EB.edit && $("#rdView")) renderReader();
  if (S.tab === "ebook" && EB.mode === "pdf" && $("#pv")) PV.show(PV.i);
}, 250); });
document.addEventListener("keydown", ev => {
  if (ev.key === "Escape" && $("#ebFamDD.open")) { toggleEbFamMenu(false); return; }
  if (ev.key === "Escape" && POP) { closePop(); return; }
  if (ev.key === "Escape" && $("#stModal")) { ST.closeModal(); return; }
  if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (S.tab === "ebook" && EB.mode === "pdf") {
    if (ev.key === "Escape") pvClose(); else if (["ArrowRight", "PageDown"].includes(ev.key)) PV.show(PV.i + 1, true); else if (["ArrowLeft", "PageUp"].includes(ev.key)) PV.show(PV.i - 1, true);
  }
  if (S.tab === "ebook" && EB.mode === "read") {
    if (ev.key === "Escape") { if (RD.menu) rdMenu(false); return; }
    if (["ArrowRight", "PageDown", " "].includes(ev.key)) { ev.preventDefault(); rdFlip(1); }
    else if (["ArrowLeft", "PageUp"].includes(ev.key)) { ev.preventDefault(); rdFlip(-1); }
    else if (ev.key === "+" || ev.key === "=") rdFont(1);
    else if (ev.key === "-") rdFont(-1);
  }
  if (S.tab === "flash" && FC.list.length) {
    if (ev.code === "Space") { ev.preventDefault(); FC.flip = !FC.flip; renderFlash(); }
    else if (ev.key === "ArrowRight") { FC.i = (FC.i + 1) % FC.list.length; FC.flip = false; renderFlash(); }
    else if (ev.key === "ArrowLeft") { FC.i = (FC.i - 1 + FC.list.length) % FC.list.length; FC.flip = false; renderFlash(); }
    else if (ev.key === "Enter") TTS.speak(FC.list[FC.i].w);
    else if (FC.flip && ["1", "2", "3"].includes(ev.key)) fcRate(+ev.key - 1);
  }
  if (S.tab === "quiz") Home.quiz.key(ev);
});

/* ===================== 시작 ===================== */
ST.init();
{ const lv = $("#lvSel"); if (lv) lv.innerHTML = LVS.map(([k, n]) => `<option value="${k}">${n}</option>`).join(""); }
$("#rate").value = settings.rate;
$("#rateVal").textContent = settings.rate.toFixed(1) + "x";
$("#clickSpeak").checked = settings.clickSpeak;
if (TTS.ok) { TTS.load(); if (TTS.nat) document.addEventListener("visibilitychange", () => { if (!document.hidden) TTS.load(); }); else speechSynthesis.onvoiceschanged = () => TTS.load(); }
setSyncState("local");
document.querySelectorAll(".wbCount").forEach(b => b.textContent = Object.keys(wb).length);
renderChips();
renderList();
loadBoot().then(() => { if (S.tab === "home" && typeof Home !== "undefined") Home.render(); renderChips(); renderList(); if (S.sel) renderDetail(); if (S.tab === "wb") renderWordbook(); });
Sync.init();

/* 학습 기록 지키기: 저장소 보존 요청 + 백업 내보내기/가져오기 + 아이폰 안내 (2026-12-19)
   - 기록은 이 기기 브라우저 안(localStorage)에만 있음. 아이폰 사파리는 7일 동안 열지 않으면 지울 수 있음.
   - 홈 화면에 추가한 앱(standalone)은 사파리와 저장 공간이 따로라, 옮길 때 이 백업 파일을 씀. */
const Backup = (function () {
  const KEY_LAST = "vocab.backup.last", KEY_BANNER = "vocab.backup.banner";
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
  let pending = null, persisted = null;
  const keys = () => Object.keys(localStorage).filter(k => k.startsWith("vocab.") && k !== "vocab.dev");
  const daysAgo = t => t ? Math.floor((Date.now() - t) / 864e5) : null;
  function count() {
    const n = k => { try { return Object.keys(JSON.parse(localStorage.getItem(k)) || {}).length; } catch (e) { return 0; } };
    return { wb: n("vocab.wordbook.v1"), srs: n("vocab.srs.v1"), known: n("vocab.known.v1") };
  }
  async function ask() {
    try {
      if (navigator.storage && navigator.storage.persisted) persisted = await navigator.storage.persisted();
      if (!persisted && navigator.storage && navigator.storage.persist) persisted = await navigator.storage.persist();
    } catch (e) {}
    state();
  }
  function state() {
    const el = $("#bkState"); if (!el) return;
    const c = count(), d = daysAgo(Number(localStorage.getItem(KEY_LAST)) || 0);
    const where = NATIVE ? "앱" : standalone ? "홈 화면 앱" : isIOS ? "사파리(홈 화면에 추가 안 함 — 7일 동안 안 열면 지워질 수 있어요)" : "브라우저";
    el.innerHTML = `지금 기록: 단어장 ${c.wb} · 복습 ${c.srs} · 아는 단어 표시 ${c.known}<br>저장 위치: ${where}` +
      (persisted === true ? " · 보존 요청 허용됨" : "") +
      `<br>마지막 내보내기: ${d === null ? "아직 없음" : d === 0 ? "오늘" : d + "일 전"}` +
      (pending ? `<br><b>가져올 파일:</b> ${pending.keys}개 항목 (${pending.at.slice(0, 10)}) <button class="btn sm" data-act="bkApply">이 파일로 합치기</button>` : "");
  }
  async function exportFile() {
    const data = {}; keys().forEach(k => data[k] = localStorage.getItem(k));
    const json = JSON.stringify({ app: "vocab-aha", v: 1, at: new Date().toISOString(), data });
    const blob = new Blob([json], { type: "application/json" });
    const d = new Date(), name = `단서_기록_${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}.json`;
    const file = new File([blob], name, { type: "application/json" });
    try {
      if (NATIVE) { if (!await nativeSave(name, json)) return; }
      else if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); }
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; ($("#settings") || document.body).appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
      localStorage.setItem(KEY_LAST, String(Date.now())); toast("기록 파일을 만들었어요. 파일 앱이나 메일에 보관해 두세요"); state(); hideBanner(true);
    } catch (e) { if (e && e.name !== "AbortError") toast("내보내기에 실패했어요"); }
  }
  function readFile(f) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const j = JSON.parse(r.result);
        if (j.app !== "vocab-aha" || !j.data) throw 0;
        pending = { data: j.data, at: j.at || "", keys: Object.keys(j.data).length }; $("#settings").classList.add("on"); state();
        toast("파일을 읽었어요. '이 파일로 합치기'를 누르세요");
      } catch (e) { pending = null; toast("단서 기록 파일이 아니에요"); state(); }
    };
    r.readAsText(f);
  }
  function apply() {
    if (!pending) return;
    // 객체로 된 기록(단어장·복습·외운 단어 등)은 합치고(같은 단어는 파일 쪽 값), 나머지는 파일 값으로 바꿈
    for (const [k, raw] of Object.entries(pending.data)) {
      if (!k.startsWith("vocab.") || k === "vocab.dev") continue;
      let v = raw;
      try {
        const nv = JSON.parse(raw), cur = JSON.parse(localStorage.getItem(k));
        if (nv && cur && typeof nv === "object" && typeof cur === "object" && !Array.isArray(nv) && !Array.isArray(cur)) v = JSON.stringify({ ...cur, ...nv });
      } catch (e) {}
      try { localStorage.setItem(k, v); } catch (e) {}
    }
    pending = null; toast("기록을 합쳤어요. 화면을 새로 불러와요"); setTimeout(() => location.reload(), 900);
  }
  function banner() {
    const el = $("#bkBanner"); if (!el) return;
    const hid = Number(localStorage.getItem(KEY_BANNER)) || 0;
    if (Date.now() - hid < 7 * 864e5) return;
    const c = count(), have = c.wb + c.srs + c.known;
    let msg = "";
    if (isIOS && !standalone && !NATIVE) msg = `<div><b>아이폰 사파리는 7일 동안 열지 않으면 학습 기록을 지울 수 있어요.</b> 공유 버튼 → <b>홈 화면에 추가</b>로 앱처럼 쓰면 안전해요.` + (have ? ` 홈 화면 앱은 기록이 따로라서, 먼저 설정에서 <b>기록 내보내기</b> 후 앱에서 <b>가져오기</b> 하세요.` : "") + `</div>`;
    else if (have >= 20) { const d = daysAgo(Number(localStorage.getItem(KEY_LAST)) || 0); if (d === null || d >= 30) msg = `<div>기록이 이 기기에만 저장돼 있어요. 설정에서 <b>기록 내보내기</b>로 한 번 보관해 두세요.</div>`; }
    if (!msg) return;
    el.innerHTML = msg + `<button class="x" data-act="bkBannerX" title="닫기">${ic("x")}</button>`; el.hidden = false;
  }
  function hideBanner(quiet) { localStorage.setItem(KEY_BANNER, String(Date.now())); const el = $("#bkBanner"); if (el) el.hidden = true; }
  document.addEventListener("change", ev => { if (ev.target && ev.target.id === "bkFile" && ev.target.files[0]) { readFile(ev.target.files[0]); ev.target.value = ""; } });
  ask(); banner();
  return { state, exportFile, apply, hideBanner };
})();

/* ===== 화면을 왼쪽에서 오른쪽으로 밀면 이전 화면 (2026-12-20) =====
   순서: 단어 풀이 창 → 설정 → 홈 문제 풀기 → E북 읽기 → 단어 상세(폰) → 지나온 탭 → 홈
   E북 읽는 중에는 펜·손가락 필기와 겹치지 않게 화면 왼쪽 끝(28px 안)에서 시작할 때만 */
function goBack() {
  if (POP) { closePop(); return true; }
  if ($("#settings").classList.contains("on")) { $("#settings").classList.remove("on"); return true; }
  if (S.tab === "home" && typeof Home !== "undefined" && Home.back()) return true;
  if (S.tab === "quiz" && Home.quiz.back()) return true;
  if (document.querySelector("#addBox,#pdfBox")) { const x = document.querySelector("#addBox [data-r=''],#pdfBox [data-r='']"); if (x) x.click(); return true; }
  if (S.tab === "ebook" && EB.mode === "pdf") { pvClose(); return true; }
  if (S.tab === "ebook" && EB.mode === "read" && RD.sheet && !EB.edit) { RD.sheet = null; renderReader(); return true; }
  if (S.tab === "ebook" && EB.mode === "read" && RD.menu && !EB.edit) { rdMenu(false); return true; }
  if (S.tab === "ebook" && EB.mode === "read" && EB.from) { const f = EB.from; EB.from = null; EB.mode = "lib"; TTS.stop(); setTab(f, true); return true; }
  if (S.tab === "ebook" && EB.mode === "read") { EB.edit = false; TTS.stop(); ST.mode = null; ST.closeModal(); EB.mode = "lib"; renderEbook(); window.scrollTo(0, 0); return true; }
  if (DET_FROM || document.body.classList.contains("m-detail")) { detailBack(); return true; }
  while (TAB_HIST.length) { const t = TAB_HIST.pop(); if (t !== S.tab) { setTab(t, true); return true; } }
  if (S.tab !== "home") { setTab("home", true); return true; }
  return false;
}
if (NATIVE) {   // 스토어 앱: 안드로이드 뒤로 가기 단추, 앱 안 문서는 같은 창에서 열기
  document.querySelectorAll('a[target][href$=".html"]').forEach(a => a.removeAttribute("target"));
  const App = Capacitor.Plugins.App;
  if (App) App.addListener("backButton", () => { if ($("#stModal")) ST.closeModal(); else if (!goBack()) App.exitApp(); });
}
(function () {
  let g = null;
  const hint = document.createElement("div");
  hint.className = "swipe-back"; hint.setAttribute("aria-hidden", "true"); hint.textContent = "‹";
  document.body.appendChild(hint);
  const blocked = el => el && el.closest && el.closest("input,textarea,select,canvas,.ink,[contenteditable],.chips,.cat-chips,.hscroll,#cropBox,.eb-page,.pen-on");
  function scrollsX(el) {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (n.scrollWidth > n.clientWidth + 4) { const o = getComputedStyle(n).overflowX; if (o === "auto" || o === "scroll") return true; }
    }
    return false;
  }
  document.addEventListener("touchstart", ev => {
    g = null;
    if (ev.touches.length !== 1) return;
    const t = ev.touches[0], edge = t.clientX < 28;
    const reading = S.tab === "ebook" && (EB.mode === "read" || EB.mode === "pdf");
    if (!edge && (reading || blocked(ev.target) || scrollsX(ev.target))) return;
    g = { x: t.clientX, y: t.clientY, t: Date.now(), on: false };
  }, { passive: true });
  document.addEventListener("touchmove", ev => {
    if (!g) return;
    const t = ev.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.on) {
      if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) { g = null; return; }   // 세로 스크롤이면 취소
      if (dx > 18 && dx > Math.abs(dy) * 1.5) g.on = true; else return;
    }
    hint.style.opacity = Math.min(1, dx / 90);
    hint.style.transform = `translate(${Math.min(dx, 90) - 44}px, -50%)`;
    hint.classList.toggle("ready", dx > 80);
  }, { passive: true });
  function end(ev) {
    if (!g) return;
    const t = ev.changedTouches && ev.changedTouches[0], dx = t ? t.clientX - g.x : 0, dy = t ? t.clientY - g.y : 0;
    const ok = g.on && dx > 80 && Math.abs(dy) < dx * 0.6 && Date.now() - g.t < 900;
    hint.style.opacity = 0; hint.style.transform = ""; hint.classList.remove("ready");
    g = null;
    if (ok) goBack();
  }
  document.addEventListener("touchend", end, { passive: true });
  document.addEventListener("touchcancel", end, { passive: true });
})();

document.addEventListener("click", ev => { if (ev.target.closest("#tutAgain")) { $("#settings").classList.remove("on"); if (typeof Home !== "undefined") Home.tutorial(); } });

/* 설정 창이 열려 있는 동안 뒤 화면이 따라 움직이지 않게 */
(function () {
  const p = $("#settings"); $("#setX").innerHTML = ic("x");
  new MutationObserver(() => document.documentElement.classList.toggle("set-open", p.classList.contains("on"))).observe(p, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("touchmove", ev => {
    if (!p.classList.contains("on") || !ev.cancelable) return;
    const t = ev.target;
    if (!p.contains(t) || (p.scrollHeight <= p.clientHeight + 1 && t.type !== "range")) ev.preventDefault();
  }, { passive: false });
})();

/* 다른 앱에서 '공유'로 넣기 (2026-12-26)
   - 스토어 앱(안드로이드): DanseoSharePlugin이 받아 둔 파일·글을 꺼냄
   - 안드로이드 크롬에 설치한 웹 앱: manifest의 share_target → sw.js가 'aha-share' 저장칸에 담고 ?shared=1로 엶
   - 아이폰은 스토어 앱의 공유 확장에서 같은 receive()를 쓰면 됨 */
const SHARE = {
  q: Promise.resolve(),
  EXT: { "application/pdf": "pdf", "application/epub+zip": "epub", "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx", "text/plain": "txt", "text/html": "html", "text/markdown": "md" },
  file(blob, name, type) {   // 이름에 확장자가 없으면 파일 종류로 붙임(카톡·드라이브 등에서 가끔 빠짐)
    name = (name || "").trim() || "공유한 파일"; type = (type || "").split(";")[0].trim().toLowerCase();
    if (!/\.(pdf|epub|docx|txt|html?|md|png|jpe?g|webp|gif|bmp|heic|heif)$/i.test(name) && (this.EXT[type] || /^image\//.test(type))) name += "." + (this.EXT[type] || type.slice(6).replace("jpeg", "jpg"));
    return new File([blob], name, { type });
  },
  receive(o) { return this.q = this.q.then(() => this.run(o)).catch(e => { EB.busy = ""; toast("공유한 것을 넣지 못했어요: " + ((e && e.message) || e)); }); },
  leave() {   // 읽던 책·열린 창을 정리하고 서재로
    if (POP) closePop(); $("#settings").classList.remove("on"); TTS.stop();
    if ($("#stModal")) ST.closeModal(); ST.mode = null;
    ["addBox", "pdfBox"].forEach(id => { const x = document.querySelector(`#${id} [data-r='']`); if (x) x.click(); });
    if (EB.mode === "pdf") PV.close();
    Object.assign(EB, { mode: "lib", edit: false, from: null, addFrom: null, back: null }); RD.sheet = null; RD.menu = false;
    document.body.classList.remove("rd-full");
  },
  async run({ files = [], text = "", title = "", failed = 0 }) {
    text = text.trim();
    if (!files.length && !text) { toast(failed ? "공유한 파일을 읽지 못했어요. 파일 앱에 저장한 다음 '파일 넣기'로 골라 주세요" : "공유한 내용이 비어 있어요"); return; }
    if (!files.length) {
      const w = text.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "").toLowerCase();
      if (/^[a-z][a-z'-]*$/.test(w) && MAP.get(w)) { this.leave(); setTab("study"); select(w); return; }   // 영어 단어 하나면 바로 찾아 줌
      if (/^https?:\/\/\S+$/.test(text)) { toast("주소만 왔어요. 그 화면에서 글을 복사해 '글 붙여넣기'로 넣어 주세요"); return; }
    }
    this.leave(); setTab("ebook"); if (!EB.libLoaded) await ebLib();
    if (files.length) { if (failed) toast(`${failed}개는 읽지 못했어요`); await importFiles(files); return; }
    EB.paste = true; renderEbook();
    const t = $("#pasteText"), n = $("#pasteTitle"); if (t) t.value = text; if (n) n.value = title.trim().slice(0, 80);
    toast("공유한 글이에요. 확인하고 'E북으로 저장'을 누르세요");
  },
  async native() {
    const P = Capacitor.Plugins.DanseoShare; if (!P) return;
    const { items } = await P.take();
    for (const it of items || []) {
      const files = []; let failed = it.failed || 0;
      for (const f of it.files || []) {
        try { const r = await fetch(Capacitor.convertFileSrc(f.path)); if (!r.ok) throw 0; files.push(this.file(await r.blob(), f.name, f.type)); } catch (e) { failed++; }
        P.done({ path: f.path }).catch(() => {});
      }
      await this.receive({ files, text: it.text || "", title: it.title || "", failed });
    }
  },
  async web() {
    history.replaceState(null, "", location.pathname);
    const c = await caches.open("aha-share"), m = await c.match("share-meta"); if (!m) return;
    const o = await m.json(), files = [];
    for (let i = 0; i < o.files.length; i++) { const r = await c.match("share-" + i); if (r) files.push(this.file(await r.blob(), o.files[i].name, o.files[i].type)); }
    await caches.delete("aha-share");
    await this.receive({ files, text: [o.text, o.url].filter(Boolean).join("\n"), title: o.title });
  }
};
if (NATIVE && Capacitor.Plugins.DanseoShare) {
  Capacitor.Plugins.DanseoShare.addListener("shared", () => SHARE.native().catch(() => {}));
  addEventListener("load", () => SHARE.native().catch(() => {}));
} else if (/[?&]shared=1/.test(location.search) && window.caches) addEventListener("load", () => SHARE.web().catch(() => {}));

/* 책 배경에 맞춰 휴대폰 위쪽 상태 막대 색도 바꿈 */
(function () {
  const m = document.querySelector('meta[name="theme-color"]'), base = m && m.content; if (!m) return;
  new MutationObserver(() => { const b = document.body, c = b.classList.contains("rd-full") ? (RD_BG.find(x => x[0] === b.dataset.rdbg) || RD_BG[0])[2] : base; if (m.content !== c) m.content = c; }).observe(document.body, { attributes: true, attributeFilter: ["class", "data-rdbg"] });
})();
