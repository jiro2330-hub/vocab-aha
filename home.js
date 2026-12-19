/* ===================== 홈: 오늘의 학습 (2026-12-20) =====================
   - 하루 시작은 새벽 4시. 복습은 날짜 기준(오늘 안에 예정된 것), 하루 최대 20개(오래 밀린 것부터).
   - 새 단어 기본 7개(5/7/10/20). 복습이 20개 넘게 밀려 있으면 새 단어 0.
   - 문제 유형은 복습 단계로 올라감: 0~1 뜻 고르기 → 2 예문 빈칸 → 3~4 뜻 보고 영어 쓰기 → 5+ 듣고 뜻 고르기
   - 확실해요 = 한 단계 올림 / 찍었어요 = 단계 유지(내일) / 몰랐어요·틀림 = 단계 절반(내일), 틀린 건 끝에 한 번 더
   - 기록: localStorage "vocab.home.v1" (백업 파일에 자동 포함 — vocab.* 키)
   - 복습 단계는 플래시카드와 같은 "vocab.srs.v1"을 씀(외운 단어 = 4단계 이상)
*/
VOCAB.home = VOCAB.home || {};
VOCAB.addHome = o => Object.assign(VOCAB.home, o);

const Home = (function () {
  const KEY = "vocab.home.v1";
  const DAY = 864e5, CUT = 4 * 3600e3;          // 새벽 4시
  const LEVELS = [
    { k: "elem", t: "초등", lv: 1 }, { k: "mid", t: "중등", lv: 2 }, { k: "high", t: "고등", lv: 3 },
    { k: "toeic", t: "토익 핵심", cat: "toeic" }, { k: "talk", t: "회화", cat: "talk" }];
  const NEW_OPTS = [5, 7, 10, 20];
  let H = local.get(KEY, {});
  H.hist = H.hist || {}; H.log = H.log || [];
  if (!H.level) H.level = "mid";
  if (!NEW_OPTS.includes(H.newN)) H.newN = 7;
  const save = () => local.set(KEY, H);
  const SEG = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("ko", { granularity: "grapheme" }) : null;
  const em1 = t => { t = t || "✨"; return SEG ? ([...SEG.segment(t)][0] || { segment: t }).segment : [...t][0]; };

  /* ---------- 날짜 ---------- */
  const dayStart = ts => { const d = new Date(ts - CUT); d.setHours(0, 0, 0, 0); return d.getTime() + CUT; };
  const dayKey = ts => { const d = new Date(dayStart(ts) - CUT); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const today = () => dayKey(Date.now());
  const addDays = (ts, n) => { const d = new Date(dayStart(ts) - CUT); d.setDate(d.getDate() + n); return d.getTime() + CUT; };
  const tomorrowStart = () => addDays(Date.now(), 1);

  /* ---------- 단어 자료 ---------- */
  const hd = w => VOCAB.home[w];
  const chunkOf = w => { const e = MAP.get(w); return e && e.lite && e.lite.h; };
  const homeFile = c => "data/home-" + String(c).padStart(2, "0") + ".js";
  const loadedChunks = new Set();
  function needHome(words) {
    const cs = [...new Set(words.map(chunkOf).filter(c => c && !loadedChunks.has(c)))];
    return Promise.all(cs.map(c => loadScript(homeFile(c)).then(() => loadedChunks.add(c)).catch(() => {})));
  }
  const knownW = w => !!(wb[w] && wb[w].known);
  const posKey = p => (p || "").split(/[·(]/)[0];
  const box = w => (srs[w] ? srs[w].b : 0);

  function levelPool(levelK) {
    const L = LEVELS.find(x => x.k === levelK) || LEVELS[1];
    const ok = e => e.lite && e.lite.h && !srs[e.w] && !knownW(e.w);
    let list;
    if (L.cat) list = ENTRIES.filter(e => ok(e) && catsOf(e).includes(L.cat));
    else {
      list = ENTRIES.filter(e => ok(e) && lvOf(e) === L.lv);
      if (list.length < 30) list = list.concat(ENTRIES.filter(e => ok(e) && lvOf(e) > L.lv));   // 수준 단어가 거의 다 떨어지면 다음 단계
    }
    return list.sort((a, b) => (a.rank || 1e9) - (b.rank || 1e9));
  }
  function levelLeft(levelK) { return levelPool(levelK).length; }

  /* ---------- 오늘 세트 ---------- */
  function buildSet(newOverride) {
    const end = tomorrowStart();
    const due = Object.keys(srs).filter(w => srs[w].d < end && chunkOf(w)).sort((a, b) => srs[a].d - srs[b].d);
    const rev = due.slice(0, 20);
    const nNew = due.length > 20 ? 0 : (newOverride != null ? newOverride : H.newN);
    const fresh = levelPool(H.level).slice(0, nNew).map(e => e.w);
    H.set = { day: today(), items: [...rev, ...fresh], kinds: Object.fromEntries([...rev.map(w => [w, "r"]), ...fresh.map(w => [w, "n"])]),
      done: {}, retry: [], retryDone: {}, ms: 0, overdue: Math.max(0, due.length - 20) };
    save();
  }
  function ensureSet() { if (!H.set || H.set.day !== today()) buildSet(); return H.set; }
  const queue = () => { const s = H.set; return [...s.items.filter(w => !s.done[w]), ...s.retry.filter(w => !s.retryDone[w])]; };
  const firstPassLeft = () => H.set.items.filter(w => !H.set.done[w]).length;
  const finished = () => H.set && H.set.items.length > 0 && !queue().length;

  /* ---------- 복습 단계 기록 ---------- */
  function rate(w, r) {            // r: 2 확실해요, 1 찍었어요, 0 몰랐어요/틀림
    const now = Date.now(), cur = srs[w] || { b: 0, n: 0 };
    let b = cur.b, days = 1;
    if (r === 2) { b = Math.min(b + 1, SRS_DAYS.length - 1); days = Math.max(1, SRS_DAYS[b]); }
    else if (r === 0) b = Math.floor(b / 2);
    srs[w] = { b, d: addDays(now, days), n: (cur.n || 0) + 1, t: now }; srsSave();
  }

  /* ---------- 문제 만들기 ---------- */
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const koToks = q => new Set((q.replace(/\([^)]*\)/g, " ").match(/[가-힣]{2,}/g) || []).map(t => t.slice(0, 2)));
  // 보기용 짧은 뜻(20자 이내) — _build/build_home.py의 qmean과 같은 규칙. 홈 조각이 아직 없는 단어는 lite의 짧은 뜻으로
  function trim20(t) {
    t = (t || "").replace(/\s*—.*$/, "").trim();
    if (t.length > 20) t = t.replace(/\([^()]*\)/g, "").replace(/\s{2,}/g, " ").trim();
    if (t.length > 20) { let acc = ""; for (const part of t.split(/,\s*/)) { const nx = acc ? acc + ", " + part : part; if (nx.length > 20) break; acc = nx; } t = acc || t.slice(0, 20); }
    return t.replace(/^[\s,·]+|[\s,·]+$/g, "");
  }
  const qOf = x => { const o = VOCAB.home[x]; if (o) return o.q; const e = MAP.get(x); return e && e.lite ? trim20(e.lite.ko) : ""; };
  const posOf = x => { const o = VOCAB.home[x]; if (o) return o.pos; const e = MAP.get(x); return e && e.lite ? e.lite.pos : ""; };
  // 품사 묶음: 같은 품사가 모자라면 같은 묶음에서 — 기능어(한정사·조동사·접속사 등)끼리 섞어 명사 사이에 혼자 튀지 않게
  const FAM = { 명사: "N", 동사: "V", 형용사: "A", 부사: "D" };
  const famOf = p => FAM[posKey(p)] || "F";
  const core = q => q.replace(/\([^)]*\)/g, "").split(/[,;]/)[0].trim();
  const formOf = q => { const c = core(q); return /다$/.test(c) ? "다" : /^~|~$/.test(c) ? "~" : "x"; };   // '~하다'형·'~에서'형·그 밖
  let POOL = null;   // 홈 문제에 쓸 수 있는 단어(토목·민감어 거른 홈 조각 단어) — lite에 조각 번호가 있는 것
  function candidates(w) {
    if (!POOL) POOL = ENTRIES.filter(e => e.lite && e.lite.h).map(e => e.w);
    const dq = qOf(w), dp = posOf(w), e = MAP.get(w), r = (e && e.rank) || 5000, pk = posKey(dp), fam = famOf(dp), form = formOf(dq);
    const d = hd(w) || {};
    const syn = new Set((d.syn || []).map(s => s.toLowerCase()));
    const mine = koToks(dq);
    const ok = x => {
      if (x === w || syn.has(x)) return false;
      const q = qOf(x); if (!q || q === dq) return false;
      const o = VOCAB.home[x]; if (o && (o.syn || []).includes(w)) return false;
      for (const t of koToks(q)) if (mine.has(t)) return false;   // 뜻이 겹치는 보기 제외
      return true;
    };
    const near = list => list.map(x => ({ x, dr: Math.abs(((MAP.get(x) || {}).rank || 5000) - r) })).sort((a, b) => a.dr - b.dr).slice(0, 40).map(o => o.x);
    // 1순위: 같은 품사 + 같은 뜻 모양  2순위: 같은 품사 묶음 + 같은 뜻 모양  3순위: 같은 품사 묶음
    const tiers = [
      x => posKey(posOf(x)) === pk && formOf(qOf(x)) === form,
      x => famOf(posOf(x)) === fam && formOf(qOf(x)) === form,
      x => famOf(posOf(x)) === fam];
    let out = [];
    for (const t of tiers) {
      if (out.length >= 12) break;
      out = out.concat(near(POOL.filter(x => !out.includes(x) && t(x) && ok(x))));
    }
    return out.slice(0, 40);
  }
  // 빈칸 오답 거르기: ① 빈칸 바로 뒤가 전치사면 그 전치사와 자주 붙는 단어는 '넣어도 말이 되는 오답'이라 뺌 (afraid of / proud of)
  //                ② 빈칸 앞이 a / an 이면 첫소리가 같은 단어만 (안 그러면 an ___ 에서 모음 단어 하나만 남아 정답이 드러남)
  const PCODE = { of: "o", to: "T", with: "w", about: "A", for: "f", in: "i", on: "n", at: "X", from: "F", by: "b", into: "I", than: "N", that: "H", as: "S" };
  const vowel = x => /^[aeiou]/i.test(x);
  function clozePool(w, sent, fallback) {
    const m = sent.match(/([A-Za-z']+)?[^A-Za-z_]*_____[^A-Za-z]*([A-Za-z']+)?/) || [];
    const prev = (m[1] || "").toLowerCase(), next = (m[2] || "").toLowerCase();
    const code = PCODE[next];
    const art = x => !(prev === "a" && vowel(x)) && !(prev === "an" && !vowel(x));
    const ok = x => {
      if (!art(x)) return false;
      if (code) { const o = VOCAB.home[x]; if (!o || (o.pp || "").includes(code)) return false; }   // 붙는 전치사를 모르는 단어도 뺌
      return true;
    };
    const cand = candidates(w);
    const good = shuffle(cand.filter(ok)).slice(0, 3);
    if (good.length >= 3) return good;
    const more = shuffle(cand.filter(x => art(x) && !good.includes(x)));
    return [...good, ...more, ...fallback.filter(x => !good.includes(x) && !more.includes(x))].slice(0, 3);
  }
  function pickType(w) {
    const b = box(w), d = hd(w);
    if (b >= 5 && TTS.ok) return "listen";
    if (b >= 3) return "type";
    if (b === 2 && d.cz) return "cloze";
    return "mean";
  }
  function makeQ(w, retry) {
    const d = hd(w), type = retry ? "mean" : pickType(w);
    const pool = shuffle(candidates(w).slice(0, 12)).slice(0, 3);
    const q = { w, type, retry: !!retry };
    if (type === "cloze") {
      const ex = d.ex[0];
      // 예전 아이폰(iOS 16.3 이하)은 뒤쪽 확인(?<!) 정규식을 몰라서 앞 글자를 따로 잡음
      const re = new RegExp("(^|[^A-Za-z])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![A-Za-z])", "i");
      q.sent = ex[0].replace(re, "$1_____"); q.sentKo = ex[1];
      q.choices = shuffle([w, ...clozePool(w, q.sent, pool)]); q.ans = q.choices.indexOf(w);
    } else if (type === "type") {
      q.hint = w[0] + " " + "_ ".repeat(Math.max(0, w.length - 1)).trim();
    } else {
      const right = d.q;
      q.choices = shuffle([right, ...pool.map(qOf)]); q.ans = q.choices.indexOf(right);
    }
    return q;
  }

  /* ---------- 화면 상태 ---------- */
  const V = { mode: "home", q: null, picked: null, typed: "", result: null, t0: 0, teaser: null };

  function streak() {
    let n = 0, ts = Date.now();
    if (!(H.hist[dayKey(ts)] && H.hist[dayKey(ts)].fin)) ts = addDays(ts, -1);
    while (H.hist[dayKey(ts)] && H.hist[dayKey(ts)].fin) { n++; ts = addDays(ts, -1); }
    return n;
  }
  function week() {
    const out = [];
    for (let i = 6; i >= 0; i--) { const ts = addDays(Date.now(), -i), k = dayKey(ts), h = H.hist[k]; out.push({ k, d: "일월화수목금토"[new Date(ts - CUT).getDay()], fin: !!(h && h.fin), n: h ? h.n : 0, today: i === 0 }); }
    return out;
  }
  const collected = () => Object.keys(srs).filter(w => srs[w].b >= 2).length;
  const dueTomorrow = () => { const a = tomorrowStart(), b = addDays(Date.now(), 2); return Object.keys(srs).filter(w => srs[w].d >= a && srs[w].d < b).length; };
  const estMin = n => { const per = H.perQ || 17000; return Math.max(1, Math.round(n * per / 60000)); };
  const fmtMs = ms => { const s = Math.round(ms / 1000); return s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`; };

  /* ---------- 홈 ---------- */
  let preparing = null;
  function prepare() {
    if (preparing) return preparing;
    const s = ensureSet();
    preparing = needHome([...s.items, ...s.retry]).then(() => {
      // 자료가 없는 단어는 오늘 세트에서 뺌(드묾)
      const miss = s.items.filter(w => !hd(w));
      if (miss.length) { s.items = s.items.filter(w => hd(w)); save(); }
      preparing = null;
    });
    return preparing;
  }

  function render() {
    try { renderInner(); }
    catch (err) {
      const el = $("#view-home");
      if (el) el.innerHTML = `<div class="panel empty">홈을 그리다 오류가 났어요.<br><small>${esc(String(err && err.message || err))}</small><br><button class="btn" onclick="location.reload()">다시 열기</button></div>`;
    }
  }
  function renderInner() {
    const el = $("#view-home");
    if (!el) return;
    if (!VOCAB.lite) { el.innerHTML = `<div class="panel empty">단어 불러오는 중…</div>`; return; }
    if (V.mode === "tut" || needTut()) return Tut.render();
    const s = ensureSet();
    if (s.items.some(w => !hd(w)) || s.retry.some(w => !hd(w))) { el.innerHTML = `<div class="panel empty">오늘의 단어 준비 중…</div>`; prepare().then(render); return; }
    if (V.mode === "q") return renderQ();
    if (V.mode === "done") return renderDone();
    el.innerHTML = homeHtml();
  }

  function teaserWord() {
    const s = H.set;
    return s.items.find(w => s.kinds[w] === "n" && !s.done[w]) || null;
  }
  function homeHtml() {
    const s = H.set, total = s.items.length, doneN = s.items.filter(w => s.done[w]).length, left = queue().length;
    const st = streak();
    const dots = s.items.map(w => `<i class="hd-dot ${s.done[w] ? "ok" : s.kinds[w] === "r" ? "rev" : "new"}" aria-hidden="true"></i>`).join("");
    // 오늘의 아하(맞혀 보기): 첫 새 단어 — 정답을 미리 보여 주지 않고 먼저 맞혀 보게 함
    const tw = teaserWord();
    let teaser = "";
    if (tw && hd(tw)) {
      if (!V.teaser || V.teaser.w !== tw) {
        // 보기를 오늘 세트에 저장 — 다시 열어도 같은 보기(새로 열어서 보기를 바꿔 보는 일 방지)
        let tq = H.set.tz && H.set.tz.w === tw && H.set.tz.v === 2 ? H.set.tz : null;   // v2: 보기 고르는 규칙 바꾼 뒤 새로 만듦
        if (!tq) { tq = makeQ(tw); tq.v = 2; H.set.tz = tq; save(); }
        V.teaser = { w: tw, q: tq, picked: null };
      }
      const T = V.teaser, d = hd(tw), sc = d.sc;
      teaser = `<section class="hd-card hd-teaser" aria-label="오늘의 아하 맞혀 보기">
        <div class="hd-kicker">💡 오늘의 아하 · 맞혀 보세요</div>
        <div class="hd-tw"><span class="hd-em" aria-hidden="true">${esc(em1(sc && sc[0]))}</span>
          <span><b class="en-font">${esc(tw)}</b> <button class="hd-say" data-say="${esc(tw)}" aria-label="${esc(tw)} 발음 듣기">🔊</button><br><small>${esc(d.pos)} · 무슨 뜻일까요?</small></span></div>
        <div class="hd-choices">${T.q.choices.map((c, i) => `<button data-h="tz" data-i="${i}">${esc(c)}</button>`).join("")}</div>
      </section>`;
    }
    const yh = H.hist[dayKey(addDays(Date.now(), -1))];
    const yWrong = yh && yh.wrong ? yh.wrong.filter(w => s.items.includes(w) && !s.done[w]).slice(0, 2) : [];
    const tutLine = H.tut === "migrated" && !H.tutLineX ? `<p class="hd-pers hd-tutline"><button class="linkbtn" data-h="t-again">✨ 새 홈 둘러보기</button><button class="linkbtn" data-h="t-linex" aria-label="닫기">✕</button></p>` : "";
    const pers = tutLine + (yWrong.length ? `<p class="hd-pers">👀 어제 헷갈린 <b class="en-font">${yWrong.map(esc).join(" · ")}</b> 다시 볼까요?</p>` : "");
    const ebc = ebCard();
    const lvl = LEVELS.find(x => x.k === H.level) || LEVELS[1];
    const lvLeft = levelLeft(H.level);
    const nextLv = lvLeft > 0 && lvLeft <= H.newN * 7 ? `<p class="hd-note">'${esc(lvl.t)}' 새 단어가 ${lvLeft}개 남았어요. 다 보면 다음 단계 단어가 이어서 나와요.</p>` : "";
    const wk = week();
    let btn;
    if (!total) btn = `<button class="hd-start" disabled>오늘은 복습할 단어가 없어요</button>`;
    else if (finished()) btn = `<button class="hd-start done" data-h="summary">✓ 오늘 완료 · 내일 또 만나요</button>`;
    else if (doneN > 0) btn = `<button class="hd-start" data-h="start">▶ 이어서 하기 · ${left}개 남음</button>`;
    else btn = `<button class="hd-start" data-h="start">▶ 시작하기 · ${total}개 · 약 ${estMin(total)}분</button>`;
    return `<div class="hd">
      <div class="hd-top"><b>오늘의 학습</b><span>${H.plan ? `<small class="hd-plan-t">⏰ ${fmtT(H.plan)}</small> ` : ""}<span class="hd-streak" aria-label="${st}일 연속 학습">🔥 ${st}일</span></span></div>
      ${teaser}
      <div class="hd-prog"><div class="hd-dots">${dots}</div><span>${doneN} / ${total}</span></div>
      <p class="hd-legend"><i class="hd-dot rev"></i>복습 ${s.items.filter(w => s.kinds[w] === "r").length} <i class="hd-dot new"></i>새 단어 ${s.items.filter(w => s.kinds[w] === "n").length} <i class="hd-dot ok"></i>끝${s.overdue ? ` · 밀린 복습 ${s.overdue}개는 내일 이어서` : ""}</p>
      ${pers}
      ${ebc}
      <div class="hd-start-wrap">${btn}</div>
      <section class="hd-card hd-more">
        <div class="hd-row"><span>🃏 모은 아하 카드</span><b>${collected()}장</b></div>
        <div class="hd-row"><span>🧠 외운 단어 <small>(복습 4단계 이상)</small></span><b>${Object.keys(srs).filter(w => srs[w].b >= 4).length}개</b></div>
        <div class="hd-week" aria-label="이번 주 기록">${wk.map(x => `<div class="${x.fin ? "fin" : ""} ${x.today ? "today" : ""}"><i>${x.fin ? "✓" : x.n ? "·" : ""}</i><small>${x.d}</small></div>`).join("")}</div>
      </section>
      <details class="hd-card hd-set"><summary>⚙️ 학습 설정 · ${esc(lvl.t)} · 새 단어 ${H.newN}개</summary>
        <div class="hd-opt"><span>수준</span>${LEVELS.map(L => `<button class="chip ${H.level === L.k ? "on" : ""}" data-h="lv" data-v="${L.k}">${L.t}</button>`).join("")}</div>
        <div class="hd-opt"><span>하루 새 단어</span>${NEW_OPTS.map(n => `<button class="chip ${H.newN === n ? "on" : ""}" data-h="nn" data-v="${n}">${n}개</button>`).join("")}</div>
        <div class="hd-opt"><span>⏰ 매일 공부 시간 알림</span></div>${planHtml(true)}
        <p class="hd-note">바꾼 설정은 내일 세트부터 적용돼요.${doneN === 0 ? ` <button class="linkbtn" data-h="rebuild">오늘 세트에 바로 적용</button>` : ""}</p>
      </details>
      ${nextLv}
    </div>`;
  }
  function ebCard() {
    try {
      const pos = ebPos(); const ids = Object.keys(pos).sort((a, b) => (pos[b].at || 0) - (pos[a].at || 0));
      if (!ids.length) return "";
      const id = ids[0], p = pos[id];
      const meta = (typeof libBooks === "function" ? libBooks() : []).find(b => b.id === id) || ((EB && EB.myBooks) || []).find(b => b.id === id);
      if (!meta) return "";
      const pct = p.total ? Math.round((p.page + 1) / p.total * 100) : 0;
      return `<button class="hd-card hd-eb" data-h="eb" data-v="${esc(id)}"><span aria-hidden="true">📚</span><span><small>이어 읽기</small><br><b>${esc(meta.title)}</b></span><span class="hd-pct">${pct}%</span></button>`;
    } catch (e) { return ""; }
  }

  /* ---------- 공부 시간 정하기(실행 의도) + 캘린더 알림 ---------- */
  const PLAN_T = ["0700", "0730", "0800", "1230", "1800", "1900", "2000", "2100", "2130"];
  const fmtT = t => `${+t.slice(0, 2) < 12 ? "오전" : "오후"} ${((+t.slice(0, 2) + 11) % 12) + 1}:${t.slice(2)}`;
  function planHtml(inSettings) {
    const sel = H.plan;
    return `<div class="hd-plan">
      ${inSettings ? "" : `<b>⏰ 매일 언제 할까요?</b><p class="hd-note">시간을 정해 두면 잊지 않고 하기 쉬워요. 밤 10시 이후는 잠을 방해할 수 있어 넣지 않았어요.</p>`}
      <div class="hd-opt">${PLAN_T.map(t => `<button class="chip ${sel === t ? "on" : ""}" data-h="plan" data-v="${t}">${fmtT(t)}</button>`).join("")}</div>
      ${sel ? `<p class="hd-note">매일 <b>${fmtT(sel)}</b>에 하기로 했어요. <a class="btn sm" href="data/ics/aha-${sel}.ics" target="_blank" rel="noopener">📅 캘린더에 매일 알림 넣기</a></p>
        <p class="hd-note">아이폰: 열리면 <b>추가</b>를 누르세요. 알림을 끄려면 캘린더에서 그 일정을 지우면 돼요.</p>` : ""}
      ${inSettings ? (sel ? `<button class="linkbtn" data-h="plan" data-v="">시간 정하지 않기</button>` : "") : `<button class="linkbtn" data-h="t-ask" data-v="plan">${sel ? "닫기" : "나중에"}</button>`}
    </div>`;
  }
  // 완료 화면 요청(한 번에 하나): 두 번째 완료 → 공부 시간 / 30단어 또는 7일 → 백업
  function doneAsk() {
    const fins = Object.values(H.hist).filter(h => h.fin).length;
    if (V.planOpen || (fins >= 2 && !H.plan && !asked("plan") && !(H.ask && H.ask.planDone))) { V.planOpen = true; return `<section class="hd-card tu-ask">${planHtml(false)}</section>`; }
    let lastBk = 0; try { lastBk = +localStorage.getItem("vocab.backup.last") || 0; } catch (e) {}
    if ((Object.keys(srs).length >= 30 || fins >= 7) && !lastBk && !asked("backup")) return `<section class="hd-card tu-ask"><b>💾 기록을 파일로 한 번 저장해 둘까요?</b>
      <p class="hd-note">폰을 바꾸거나 사파리 기록을 지워도, 이 파일로 단어장·복습 단계를 그대로 되살릴 수 있어요.</p>
      <div class="hq-acts"><button class="btn" data-act="bkExport">기록 내보내기</button><button class="btn ghost" data-h="t-ask" data-v="backup">나중에</button></div></section>`;
    return "";
  }

  /* ---------- 문제 화면 ---------- */
  function nextQ() {
    const qu = queue();
    if (!qu.length) { finish(); return; }
    const w = qu[0], retry = !!H.set.done[w];
    V.q = makeQ(w, retry); V.picked = null; V.typed = ""; V.result = null; V.mode = "q"; V.t0 = Date.now();
    renderQ();
    if (V.q.type === "listen") TTS.speak(w);   // 아이폰은 누른 순간에만 소리를 냄 — 바로 재생
  }
  function renderQ() {
    const el = $("#view-home"), q = V.q, d = hd(q.w), s = H.set;
    const total = q.retry ? s.retry.length : s.items.length, at = (q.retry ? Object.keys(s.retryDone).length : s.items.filter(w => s.done[w]).length) + (V.result ? 0 : 1);
    const lab = { mean: "뜻 고르기", cloze: "빈칸 채우기", type: "영어로 쓰기", listen: "듣고 뜻 고르기" }[q.type];
    const up = { cloze: "🆙 2단계 — 이제 문장 속에서 찾아요", type: "🆙 3단계 — 이제 직접 써 봐요", listen: "🆙 5단계 — 이제 듣고 알아들어요" }[q.type];
    const showUp = up && !q.retry && !(H.seenUp || {})[q.type];
    let body;
    if (q.type === "type") {
      body = `<div class="hq-prompt"><small>${esc(d.pos)}</small><div class="hq-mean">${esc(d.q)}</div><div class="hq-hint en-font" aria-label="첫 글자 ${esc(q.w[0])}, ${q.w.length}글자">${esc(q.hint)}</div></div>
        <form class="hq-type" data-h-form="1"><input id="hqIn" class="en-font" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(V.typed)}" ${V.result ? "disabled" : ""} aria-label="영어 단어 쓰기"><button class="btn" ${V.result ? "disabled" : ""}>확인</button></form>`;
    } else {
      const head = q.type === "cloze"
        ? `<div class="hq-sent en-font">${esc(q.sent)}</div>${V.result ? `<div class="hq-sent-ko">${esc(q.sentKo)}</div>` : `<div class="hq-sent-ko">빈칸에 들어갈 단어는?</div>`}`
        : q.type === "listen"
          ? `<button class="hq-listen" data-say="${esc(q.w)}" aria-label="다시 듣기">🔊<small>다시 듣기</small></button>`
          : `<div class="hq-word en-font">${esc(q.w)} <button class="hd-say" data-say="${esc(q.w)}" aria-label="발음 듣기">🔊</button></div><small>${esc(d.pos)}</small>`;
      body = `<div class="hq-prompt">${head}</div>
        <div class="hd-choices big ${q.type === "cloze" ? "en-font" : ""}">${q.choices.map((c, i) => {
          const cls = V.result ? (i === q.ans ? "right" : i === V.picked ? "wrong" : "") : "";
          return `<button data-h="pick" data-i="${i}" ${V.result ? "disabled" : ""} class="${cls}">${esc(c)}</button>`; }).join("")}</div>
        ${V.result ? "" : `<button class="hq-idk" data-h="idk">🤔 몰라요</button>`}`;
    }
    el.innerHTML = `<div class="hq">
      <div class="hq-top"><button class="linkbtn" data-h="quit">✕ 그만하기</button><span>${q.retry ? "다시 한 번 · " : ""}${lab}</span><span>${Math.max(1, Math.min(at, total))} / ${total}</span></div>
      <div class="hq-bar"><i style="width:${Math.round((V.result ? at : at - 1) / total * 100)}%"></i></div>
      ${showUp ? `<div class="hq-up">${up}</div>` : ""}
      ${body}
      ${V.result ? fbHtml() : ""}
    </div>`;
    if (q.type === "type" && !V.result) { const i = $("#hqIn"); if (i) setTimeout(() => i.focus(), 30); }
    if (V.result) { const f = $(".hq-fb"); if (f) f.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
  }
  function fbHtml() {
    const q = V.q, d = hd(q.w), ok = V.result === "ok", ex = d.ex && d.ex[0];
    const acts = ok && !q.retry && q.type !== "type"
      ? `<button class="btn" data-h="conf" data-v="2">✓ 확실했어요</button><button class="btn ghost" data-h="conf" data-v="1">🎲 찍었어요</button>`
      : `<button class="btn" data-h="next">다음 ▶</button>`;
    return `<div class="hq-fb ${ok ? "ok" : "no"}" role="status">
      <div class="hq-verdict">${ok ? "⭕ 맞았어요" : V.result === "idk" ? "🌱 지금 알면 돼요" : "❌ 아쉬워요"}</div>
      <div class="hq-ans"><span class="hd-em" aria-hidden="true">${esc(em1(d.sc && d.sc[0]))}</span><b class="en-font">${esc(q.w)}</b> <button class="hd-say" data-say="${esc(q.w)}" aria-label="발음 듣기">🔊</button> <span>${esc(d.q)}</span></div>
      ${!ok && q.type === "type" && V.typed ? `<div class="hq-yours">내가 쓴 답: <span class="en-font">${esc(V.typed)}</span></div>` : ""}
      ${d.aha ? `<div class="hq-aha" data-ctx=""><b>💡 아하!</b> ${rich(d.aha, q.w)}</div>` : ""}
      ${ex && q.type !== "cloze" ? `<div class="hq-ex" data-ctx=""><span class="en-font">${rich(ex[0], q.w)}</span><small>${esc(ex[1])}</small></div>` : ""}
      <div class="hq-acts">${acts}</div>
      <button class="linkbtn hq-more" data-h="detail">자세히 보기</button>
    </div>`;
  }
  function answer(kind, picked) {          // kind: ok / no / idk
    if (V.result) return;
    const q = V.q, s = H.set, ms = Date.now() - V.t0;
    V.result = kind; V.picked = picked;
    s.ms += Math.min(ms, 90000);
    if (["cloze", "type", "listen"].includes(q.type)) { H.seenUp = H.seenUp || {}; H.seenUp[q.type] = 1; }
    if (q.retry) { s.retryDone[q.w] = 1; }
    else {
      s.done[q.w] = { ok: kind === "ok", t: q.type };
      if (kind !== "ok") { rate(q.w, 0); if (!s.retry.includes(q.w)) s.retry.push(q.w); }
      else if (q.type === "type") rate(q.w, 2);       // 직접 쓴 건 찍을 수 없으니 확실해요로 봄
      else { V.prev = srs[q.w] ? { ...srs[q.w] } : null; rate(q.w, 1); }   // 일단 '찍었어요'로 저장 → 확실했어요를 누르면 고쳐 씀(중간에 꺼도 기록 유지)
      H.log.push([today(), box(q.w), q.type, kind === "ok" ? 1 : 0, s.kinds[q.w]]);
      if (H.log.length > 3000) H.log = H.log.slice(-3000);
    }
    save();
    renderQ();
  }
  function conf(v) {
    const q = V.q;
    if (!q.retry && V.result === "ok" && q.type !== "type" && v === 2) {
      if (V.prev) srs[q.w] = V.prev; else delete srs[q.w];
      rate(q.w, 2);
    }
    if (v === 1) { const s = H.set; s.done[q.w].guess = 1; save(); }
    nextQ();
  }
  function finish() {
    const s = H.set, first = s.items.map(w => s.done[w]).filter(Boolean);
    const ok = first.filter(x => x.ok).length;
    const h = H.hist[s.day] = H.hist[s.day] || {};
    h.fin = 1; h.n = s.items.length; h.ok = ok; h.ms = s.ms;
    h.wrong = s.items.filter(w => s.done[w] && !s.done[w].ok);
    if (s.items.length) H.perQ = Math.round(0.7 * (H.perQ || 17000) + 0.3 * (s.ms / (s.items.length + s.retry.length)));
    save();
    V.mode = "done"; renderDone();
  }
  function renderDone() {
    const s = H.set, h = H.hist[s.day] || {};
    const y = H.hist[dayKey(addDays(Date.now(), -1))];
    let cmp = "";
    if (y && y.fin && h.ok > y.ok) cmp = `어제보다 ${h.ok - y.ok}개 더 기억했어요`;
    else if (y && y.fin) cmp = `어제 ${y.ok}개 · 오늘 ${h.ok}개 기억`;
    const dt = dueTomorrow();
    $("#view-home").innerHTML = `<div class="hd hd-done">
      <div class="hd-big">✓</div>
      <h2>오늘 끝!</h2>
      <p class="hd-stat">${s.items.length}개 · ${fmtMs(h.ms || s.ms)}</p>
      <p>처음에 바로 맞힌 단어 <b>${h.ok}개</b>${h.wrong && h.wrong.length ? ` · 다시 본 단어 ${h.wrong.length}개` : ""}</p>
      ${cmp ? `<p>${cmp}</p>` : ""}
      <p class="hd-note">다음 복습: 내일 ${dt}개</p>
      ${h.wrong && h.wrong.length ? `<p class="hd-pers">내일 다시 볼 단어: <span class="en-font">${h.wrong.slice(0, 6).map(esc).join(" · ")}</span></p>` : ""}
      ${doneAsk()}
      <div class="hd-start-wrap"><button class="hd-start" data-h="home">홈으로</button></div>
    </div>`;
  }


  /* ===================== 첫 실행 튜토리얼 (O1~O4) =====================
     O1 아하 맛보기 → O2 수준 고르기 → O3 미니 라운드 3문제(설명 없이 해 보며 배움) → O4 첫 성공 + 요청 1개
     - 오른쪽 위 '기록 가져오기 · 건너뛰기'는 항상 보임
     - 이미 기록이 있는 사용자는 튜토리얼 없이 "기록 N단어 그대로 옮겼어요" 안내만
     - 요청(홈 화면에 추가 / 기록 가져오기)은 한 번에 하나, '나중에' 누르면 7일 동안 안 물음 */
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = () => !!(navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches));
  const hasRecords = () => Object.keys(srs).length > 0 || Object.keys(wb).length > 0 || Object.keys(H.hist).length > 0;
  function needTut() {
    if (H.tut) return false;
    if (hasRecords()) {     // 기존 사용자: 튜토리얼 대신 안내만
      H.tut = "migrated"; save();
      const n = new Set([...Object.keys(srs), ...Object.keys(wb)]).size;
      setTimeout(() => toast(`기록 ${n}단어 그대로 옮겼어요`, "새 홈 둘러보기", () => Tut.start()), 600);
      return false;
    }
    return true;
  }
  const asked = k => H.ask && H.ask[k] && Date.now() - H.ask[k] < 7 * DAY;
  const Tut = (function () {
    const T = { step: "o1", easy: null, hard: null, i: 0, q: null, result: null, picked: null, cards: [], loading: false, replay: false };
    function pickWords() {
      if (T.easy && T.hard) return Promise.resolve();
      const L = levelOrder();
      const easyC = L.filter(e => e.lite.h && lvOf(e) === 1).slice(0, 60).map(e => e.w);
      const hardC = L.filter(e => e.lite.h && lvOf(e) === 4 && (e.rank || 0) > 5000).slice(0, 40).map(e => e.w);
      return needHome([...easyC, ...hardC]).then(() => {
        const good = w => { const d = hd(w); return d && d.aha && d.sc && d.q; };
        T.easy = (["run", "light", "sweet", "kind", "fast"].find(w => good(w) && hd(w).cz) || easyC.find(w => good(w) && hd(w).cz) || easyC.find(good));
        T.hard = hardC.find(good) || hardC[0];
      });
    }
    function levelOrder() { return ENTRIES.filter(e => e.lite && e.lite.h).sort((a, b) => (a.rank || 1e9) - (b.rank || 1e9)); }
    function start(replay) { V.mode = "tut"; T.step = "o1"; T.i = 0; T.cards = []; T.replay = !!replay; if (S.tab !== "home") setTab("home"); else render(); }
    function finishTut(how) { H.tut = how; save(); V.mode = "home"; render(); window.scrollTo(0, 0); }
    const top = () => `<div class="tu-top"><span class="tu-dots" aria-label="${["o1", "o2", "o3", "o4"].indexOf(T.step) + 1} / 4단계">${["o1", "o2", "o3", "o4"].map(k => `<i class="${k === T.step ? "on" : ""}"></i>`).join("")}</span>
      ${T.step === "o4" ? "" : `<span class="tu-skip"><button class="tu-link" data-h="t-import">기록 가져오기</button> · <button class="tu-link" data-h="t-skip">건너뛰기</button></span>`}</div>`;
    function render() {
      const el = $("#view-home");
      if (!T.easy) { el.innerHTML = `<div class="panel empty">준비 중…</div>`; if (!T.loading) { T.loading = true; pickWords().then(() => { T.loading = false; render(); }); } return; }
      if (T.step === "o1") el.innerHTML = o1();
      else if (T.step === "o2") el.innerHTML = o2();
      else if (T.step === "o3") el.innerHTML = o3();
      else el.innerHTML = o4();
    }
    function o1() {
      const d = hd(T.easy);
      return `<div class="tu">${top()}
        <h2 class="tu-h">단어마다 '아하 그림'이 있어요</h2>
        <p class="tu-sub">뜻을 외우기 전에, 왜 그런 뜻인지 먼저 알면 오래 가요.</p>
        <button class="hd-card tu-card" data-say="${esc(T.easy)}" aria-label="${esc(T.easy)} 발음 듣기">
          <span class="tu-em" aria-hidden="true">${esc(em1(d.sc[0]))}</span>
          <b class="en-font tu-word">${esc(T.easy)} <span class="tu-spk" aria-hidden="true">🔊</span></b>
          <span class="tu-mean">${esc(d.pos)} · ${esc(d.q)}</span>
          <span class="tu-aha" data-ctx=""><b>💡 아하!</b> ${rich(d.aha, T.easy)}</span>
          <small class="tu-tap">카드를 누르면 발음이 나와요</small>
        </button>
        <div class="hd-start-wrap"><button class="hd-start" data-h="t-next">다음</button></div></div>`;
    }
    function o2() {
      const opts = [["elem", "초등", "기초 생활 단어"], ["mid", "중등", "학교 기본 단어"], ["high", "고등", "수능·독해 단어"], ["toeic", "토익 핵심", "직장·시험 단어"], ["talk", "회화", "말할 때 자주 쓰는 단어"], ["mid", "잘 모르겠어요", "중등부터 시작해요"]];
      return `<div class="tu">${top()}
        <h2 class="tu-h">어디서부터 시작할까요?</h2>
        <p class="tu-sub">나중에 홈의 학습 설정에서 언제든 바꿀 수 있어요.</p>
        <div class="tu-lv">${opts.map(([k, t, sub]) => `<button data-h="t-lv" data-v="${k}"><b>${t}</b><small>${sub}</small></button>`).join("")}</div></div>`;
    }
    function o3q() {
      // ① 방금 본 단어 뜻 고르기 ② 어려운 단어(모르면 '몰라요') ③ ① 단어 빈칸형
      if (T.q && T.q.k === T.i) return T.q;
      const w = T.i === 1 ? T.hard : T.easy;
      let q;
      if (T.i === 2 && hd(T.easy).cz) { const save0 = srs[T.easy]; srs[T.easy] = { b: 2, d: 0 }; q = makeQ(T.easy); if (save0) srs[T.easy] = save0; else delete srs[T.easy]; q.type = "cloze"; }
      else { q = makeQ(w, true); q.type = "mean"; }
      q.k = T.i; T.q = q; T.result = null; T.picked = null; return q;
    }
    function o3() {
      const q = o3q(), d = hd(q.w);
      const tips = [
        "", "처음 보는 단어 같으면 '몰라요'를 눌러도 괜찮아요. 모르면 바로 배워요.",
        ""];
      const head = q.type === "cloze"
        ? `<div class="hq-up">🆙 한 단계 올라가면 문제가 바뀌어요 — 이번엔 문장 속 빈칸!</div><div class="hq-prompt"><div class="hq-sent en-font">${esc(q.sent)}</div><div class="hq-sent-ko">${T.result ? esc(q.sentKo) : "빈칸에 들어갈 단어는?"}</div></div>`
        : `<div class="hq-prompt"><div class="hq-word en-font">${esc(q.w)} <button class="hd-say" data-say="${esc(q.w)}" aria-label="발음 듣기">🔊</button></div><small>${esc(d.pos)}</small></div>`;
      const choices = `<div class="hd-choices big ${q.type === "cloze" ? "en-font" : ""}">${q.choices.map((c, i) => {
        const cls = T.result ? (i === q.ans ? "right" : i === T.picked ? "wrong" : "") : "";
        return `<button data-h="t-pick" data-i="${i}" ${T.result ? "disabled" : ""} class="${cls}">${esc(c)}</button>`; }).join("")}</div>`;
      let fb = "";
      if (T.result) {
        const ok = T.result === "ok";
        let acts;
        if (T.i === 0 && ok) acts = `<p class="tu-tip">💡 확실히 알았으면 <b>확실했어요</b>, 감으로 맞혔으면 <b>찍었어요</b>. 찍은 단어는 내일 한 번 더 나와요.</p>
          <div class="hq-acts"><button class="btn" data-h="t-conf" data-v="2">✓ 확실했어요</button><button class="btn ghost" data-h="t-conf" data-v="1">🎲 찍었어요</button></div>`;
        else acts = `<div class="hq-acts"><button class="btn" data-h="t-conf" data-v="${ok ? 2 : 0}">다음 ▶</button></div>`;
        fb = `<div class="hq-fb ${ok ? "ok" : "no"}" role="status">
          <div class="hq-verdict">${ok ? "⭕ 맞았어요" : T.result === "idk" ? "🌱 지금 알면 돼요" : "❌ 아쉬워요"}</div>
          <div class="hq-ans"><span class="hd-em" aria-hidden="true">${esc(em1(d.sc && d.sc[0]))}</span><b class="en-font">${esc(q.w)}</b> <button class="hd-say" data-say="${esc(q.w)}" aria-label="발음 듣기">🔊</button> <span>${esc(d.q)}</span></div>
          ${d.aha && !(T.i === 0 || T.i === 2) ? `<div class="hq-aha" data-ctx=""><b>💡 아하!</b> ${rich(d.aha, q.w)}</div>` : ""}
          ${acts}</div>`;
      }
      return `<div class="tu hq">${top()}
        <div class="hq-top"><span>연습 ${T.i + 1} / 3</span><span>${q.type === "cloze" ? "빈칸 채우기" : "뜻 고르기"}</span></div>
        <div class="hq-bar"><i style="width:${Math.round((T.i + (T.result ? 1 : 0)) / 3 * 100)}%"></i></div>
        ${head}${choices}
        ${T.result ? "" : `${tips[T.i] ? `<p class="tu-tip">${tips[T.i]}</p>` : ""}<button class="hq-idk" data-h="t-idk">🤔 몰라요</button>`}
        ${fb}</div>`;
    }
    function o4() {
      const s = H.set ? H.set : null;
      const left = s ? s.items.filter(w => !s.done[w]).length : 0;
      let ask = "";
      if (isIOS && !standalone() && !asked("a2hs")) ask = `<section class="hd-card tu-ask"><b>📲 홈 화면에 추가해 두면 앱처럼 써요</b>
        <ol><li>아래쪽 공유 버튼 <span aria-hidden="true">⬆️</span>을 누르고</li><li><b>홈 화면에 추가</b>를 고르세요</li></ol>
        <p class="tu-tip">사파리와 홈 화면 앱은 기록을 따로 저장해요. 지금은 기록이 거의 없어서 옮기기 쉬워요 — 설정 ⚙️ → 기록 내보내기 → 앱에서 기록 가져오기.</p>
        <div class="hq-acts"><button class="btn ghost" data-h="t-ask" data-v="a2hs">나중에</button></div></section>`;
      else if (standalone() && !asked("import")) ask = `<section class="hd-card tu-ask"><b>📥 사파리나 다른 기기에서 쓰던 기록이 있나요?</b>
        <p class="tu-tip">기록 파일(설정 ⚙️ → 기록 내보내기로 만든 파일)을 가져오면 단어장·복습 단계가 그대로 이어져요.</p>
        <div class="hq-acts"><button class="btn" data-h="t-import">기록 가져오기</button><button class="btn ghost" data-h="t-ask" data-v="import">처음이에요</button></div></section>`;
      return `<div class="tu hd-done">${top()}
        <div class="hd-big">🎉</div>
        <h2>첫 아하 카드 ${T.cards.length}장!</h2>
        <p class="en-font tu-cards">${T.cards.map(esc).join(" · ")}</p>
        <p>${left ? `오늘 남은 단어 ${left}개 · 약 ${estMin(left)}분` : "오늘 분량을 다 했어요"}</p>
        ${ask}
        <div class="hd-start-wrap">${left ? `<button class="hd-start" data-h="t-go">▶ 이어서 오늘 학습</button>` : ""}<button class="linkbtn tu-home" data-h="t-home">홈으로</button></div></div>`;
    }
    function answer(kind, picked) {
      if (T.result) return;
      T.result = kind; T.picked = picked; render();
    }
    function conf(v) {
      const q = T.q;
      if (T.i < 2 && !T.replay) rate(q.w, T.result === "ok" ? v : 0);      // ③(같은 단어 빈칸)은 연습만
      if (T.i < 2 && !T.cards.includes(q.w)) T.cards.push(q.w);
      T.i++; T.q = null;
      if (T.i >= 3) {
        // 미니 라운드 단어는 오늘 세트에서 차감: 새 단어 수를 그만큼 줄여 세트를 다시 만듦
        if (!H.set || !Object.keys(H.set.done || {}).length) buildSet(Math.max(0, H.newN - T.cards.length));
        H.tut = "done"; save();
        T.step = "o4";
        prepare().then(render);
        return;
      }
      render();
    }
    function click(a, el) {
      const v = el.dataset.v;
      if (a === "t-next") { T.step = "o2"; render(); }
      else if (a === "t-lv") { H.level = v; save(); T.step = "o3"; T.i = 0; T.q = null; render(); }
      else if (a === "t-pick") { const i = +el.dataset.i; answer(i === T.q.ans ? "ok" : "no", i); }
      else if (a === "t-idk") answer("idk", null);
      else if (a === "t-conf") conf(+v);
      else if (a === "t-skip") finishTut("skip");
      else if (a === "t-import") { H.tut = H.tut || "skip"; save(); $("#bkFile").click(); }
      else if (a === "t-ask") { H.ask = H.ask || {}; H.ask[v] = Date.now(); save(); render(); }
      else if (a === "t-go") { V.mode = "q"; nextQ(); }
      else if (a === "t-home") { V.mode = "home"; Home.render(); window.scrollTo(0, 0); }
      else return false;
      return true;
    }
    return { render, start, click };
  })();

  /* ---------- 이벤트 ---------- */
  document.addEventListener("click", ev => {
    const el = ev.target.closest("[data-h]");
    if (!el || !el.closest("#view-home")) return;
    const a = el.dataset.h, v = el.dataset.v;
    if (a === "plan") { H.plan = v || null; H.ask = H.ask || {}; if (v) H.ask.planDone = Date.now(); save(); render(); return; }
    if (a === "t-ask" && V.mode !== "tut") { H.ask = H.ask || {}; H.ask[v] = Date.now(); if (v === "plan") V.planOpen = false; save(); render(); return; }
    if (a.startsWith("t-") && a !== "t-again" && a !== "t-linex") { Tut.click(a, el); return; }
    if (a === "t-again") { Tut.start(true); return; }
    if (a === "t-linex") { H.tutLineX = 1; save(); render(); return; }
    if (a === "start") { V.mode = "q"; nextQ(); }
    else if (a === "tz") {
      const T = V.teaser; if (!T || T.picked !== null) return;
      // 맞혀 보기 답 = 오늘 세트 첫 문제의 답으로 기록하고 문제 화면으로 넘어감
      V.q = T.q; V.mode = "q"; V.t0 = Date.now() - 4000; V.picked = null; V.result = null; V.teaser = null;
      const i = +el.dataset.i; answer(i === V.q.ans ? "ok" : "no", i);
    }
    else if (a === "pick") { const i = +el.dataset.i; answer(i === V.q.ans ? "ok" : "no", i); }
    else if (a === "idk") answer("idk", null);
    else if (a === "conf") conf(+v);
    else if (a === "next") nextQ();
    else if (a === "quit") { V.mode = "home"; render(); }
    else if (a === "home" || a === "summary") { V.planOpen = false; V.mode = a === "summary" ? "done" : "home"; render(); }
    else if (a === "detail") { const w = V.q.w; setTab("study"); select(w); }
    else if (a === "eb") { setTab("ebook"); setTimeout(() => openBookById(v), 50); }
    else if (a === "lv") { H.level = v; save(); render(); }
    else if (a === "nn") { H.newN = +v; save(); render(); }
    else if (a === "rebuild") { buildSet(); V.teaser = null; render(); }
  }, true);   // 다른 클릭 처리가 화면을 다시 그리기 전에 먼저 받음
  document.addEventListener("submit", ev => {
    if (!ev.target.matches("[data-h-form]")) return;
    ev.preventDefault();
    const inp = $("#hqIn"); if (!inp || V.result) return;
    V.typed = inp.value.trim();
    if (!V.typed) return;
    answer(V.typed.toLowerCase() === V.q.w.toLowerCase() ? "ok" : "no", null);
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden && V.mode === "q") save(); });

  // 앱 파일이 서로 다른 버전으로 섞여 열렸을 때(폰의 오프라인 저장 때문) 빈 화면 대신 안내
  addEventListener("load", () => setTimeout(() => {
    const el = $("#view-home");
    if (!el || el.innerHTML.trim() || S.tab !== "home") return;
    if (typeof applyLite !== "function" || !VOCAB.lite) {
      el.innerHTML = `<div class="panel empty">새 버전을 받는 중이에요.<br><button class="btn" onclick="location.reload()">다시 열기</button></div>`;
    } else render();
  }, 2500));

  // 밀어서 뒤로: 문제 풀기·완료 화면 → 홈 (진행은 저장돼 있어 '이어서 하기'로 돌아옴)
  function back() { if (V.mode === "tut") { V.mode = "home"; if (!H.tut) { H.tut = "skip"; save(); } render(); return true; }
    if (V.mode === "q" || V.mode === "done") { V.mode = "home"; render(); window.scrollTo(0, 0); return true; } return false; }

  // 연습 탭 퀴즈도 같은 오답 규칙을 씀
  const distract = (w, n) => { const r = qOf(w); return shuffle(candidates(w).slice(0, 12)).map(qOf).filter(q => q && q !== r).slice(0, n); };

  return { render, prepare, back, tutorial: () => Tut.start(true), distract, qOf, state: () => H, dayKey, today };
})();
