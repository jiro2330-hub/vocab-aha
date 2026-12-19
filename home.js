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
  function buildSet() {
    const end = tomorrowStart();
    const due = Object.keys(srs).filter(w => srs[w].d < end && chunkOf(w)).sort((a, b) => srs[a].d - srs[b].d);
    const rev = due.slice(0, 20);
    const nNew = due.length > 20 ? 0 : H.newN;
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
  function candidates(w) {
    const d = hd(w), e = MAP.get(w), r = (e && e.rank) || 5000, pk = posKey(d.pos);
    const syn = new Set((d.syn || []).map(s => s.toLowerCase()));
    const mine = koToks(d.q);
    return Object.keys(VOCAB.home).filter(x => {
      if (x === w || syn.has(x)) return false;
      const o = VOCAB.home[x];
      if (!o || posKey(o.pos) !== pk || o.q === d.q) return false;
      if ((o.syn || []).includes(w)) return false;
      for (const t of koToks(o.q)) if (mine.has(t)) return false;   // 뜻이 겹치는 보기 제외
      return true;
    }).map(x => ({ x, dr: Math.abs(((MAP.get(x) || {}).rank || 5000) - r) }))
      .sort((a, b) => a.dr - b.dr).slice(0, 40).map(o => o.x);   // 빈도가 비슷한 단어 중에서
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
    let cand = candidates(w);
    if (cand.length < 3) cand = cand.concat(Object.keys(VOCAB.home).filter(x => x !== w && !cand.includes(x) && VOCAB.home[x].q !== d.q).slice(0, 40));
    const pool = shuffle(cand).slice(0, 3);
    const q = { w, type, retry: !!retry };
    if (type === "cloze") {
      const ex = d.ex[0];
      // 예전 아이폰(iOS 16.3 이하)은 뒤쪽 확인(?<!) 정규식을 몰라서 앞 글자를 따로 잡음
      const re = new RegExp("(^|[^A-Za-z])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![A-Za-z])", "i");
      q.sent = ex[0].replace(re, "$1_____"); q.sentKo = ex[1];
      q.choices = shuffle([w, ...pool]); q.ans = q.choices.indexOf(w);
    } else if (type === "type") {
      q.hint = w[0] + " " + "_ ".repeat(Math.max(0, w.length - 1)).trim();
    } else {
      const right = d.q;
      q.choices = shuffle([right, ...pool.map(x => VOCAB.home[x].q)]); q.ans = q.choices.indexOf(right);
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
    const el = $("#view-home");
    if (!el) return;
    if (!VOCAB.lite) { el.innerHTML = `<div class="panel empty">단어 불러오는 중…</div>`; return; }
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
        let tq = H.set.tz && H.set.tz.w === tw ? H.set.tz : null;
        if (!tq) { tq = makeQ(tw); H.set.tz = tq; save(); }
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
    const pers = yWrong.length ? `<p class="hd-pers">👀 어제 헷갈린 <b class="en-font">${yWrong.map(esc).join(" · ")}</b> 다시 볼까요?</p>` : "";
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
      <div class="hd-top"><b>오늘의 학습</b><span class="hd-streak" aria-label="${st}일 연속 학습">🔥 ${st}일</span></div>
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
      <div class="hd-start-wrap"><button class="hd-start" data-h="home">홈으로</button></div>
    </div>`;
  }

  /* ---------- 이벤트 ---------- */
  document.addEventListener("click", ev => {
    const el = ev.target.closest("[data-h]");
    if (!el || !el.closest("#view-home")) return;
    const a = el.dataset.h, v = el.dataset.v;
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
    else if (a === "home" || a === "summary") { V.mode = a === "summary" ? "done" : "home"; render(); }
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

  return { render, prepare, state: () => H, dayKey, today };
})();
