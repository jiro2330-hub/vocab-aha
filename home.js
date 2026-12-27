/* ===================== 홈: 오늘의 학습 (2026-12-20) =====================
   - 하루 시작은 새벽 4시. 복습은 날짜 기준(오늘 안에 예정된 것), 오래 밀린 것부터.
   - 하루 전체 문제 수 기본 15개(10/15/20/30/50). 복습 먼저, 남는 자리에 새 단어.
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
  const DAY_OPTS = [10, 15, 20, 30, 50];   // 하루에 할 문제 수(복습 + 새 단어). 기본 15 — 2026-12-24 사용자 결정
  let H = local.get(KEY, {});
  H.hist = H.hist || {}; H.log = H.log || [];
  if (!H.level) H.level = "mid";
  if (!DAY_OPTS.includes(H.dayN)) H.dayN = { 5: 10, 7: 15, 10: 20, 20: 30 }[H.newN] || 15;   // 예전 "하루 새 단어" 설정에서 옮김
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

  // 오늘의 새 단어에서 빼는 기본 단어(2026-12-24 사용자 결정): 뜻을 외우기보다 문장 속에서 익히는 말. 찾기·E북·예문·단어장에서는 그대로 씀
  const BASIC = new Set(("the a an be is am are was were been being do does did have has had to of in on at by for from with as about into than up out off over " +
    "and or but so if because that this these those it its i me my mine you your yours he him his she her hers we us our ours they them their theirs " +
    "myself yourself himself herself itself ourselves themselves who whom whose which what when where why how there here not no nor yes " +
    "can could will would shall should may might must cannot cant ought all any some more most much many both each every either neither such another other " +
    "someone somebody something anyone anybody anything everyone everybody everything nobody nothing none " +
    "just very too also only even then now well still while per " +
    "yeah hey hi bye wow nope oh ooh gee blah ouch cos thou non anti semi vice").split(" "));
  function levelPool(levelK) {
    const L = LEVELS.find(x => x.k === levelK) || LEVELS[1];
    const ok = e => e.lite && e.lite.h && !BASIC.has(e.w) && !srs[e.w] && !knownW(e.w);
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
    // 하루 분량을 복습 먼저, 남는 자리는 새 단어로. 새 단어 자리는 1/5은 남겨 두되, 복습이 하루 분량보다 많이 밀리면 복습만
    const N = newOverride != null ? newOverride : H.dayN, keep = due.length > N ? 0 : Math.ceil(N / 5);
    const rev = due.slice(0, N - keep), nNew = N - rev.length;
    // 새 단어는 내가 담은 단어가 먼저(먼저 담은 것부터), 모자라면 고른 수준에서 많이 쓰는 순으로
    const mine = Object.values(wb).filter(x => !x.known && !srs[x.w] && !BASIC.has(x.w) && chunkOf(x.w)).sort((a, b) => (a.at || 0) - (b.at || 0)).map(x => x.w);
    const fresh = [...new Set([...mine, ...levelPool(H.level).map(e => e.w)])].slice(0, nNew);
    H.set = { day: today(), items: [...rev, ...fresh], kinds: Object.fromEntries([...rev.map(w => [w, "r"]), ...fresh.map(w => [w, "n"])]),
      done: {}, retry: [], retryDone: {}, ms: 0, overdue: due.length - rev.length };
    save();
  }
  function ensureSet() {
    if (!H.set || H.set.day !== today()) buildSet();
    const s = H.set, bad = s.items.filter(w => BASIC.has(w) && s.kinds[w] === "n" && !s.done[w] && !srs[w]);
    if (bad.length && V.mode !== "q") {   // 이미 만들어 둔 오늘 세트에 기본 단어가 있으면 그 자리만 다른 단어로
      const next = levelPool(H.level).map(e => e.w).filter(w => !s.items.includes(w));
      s.items = s.items.map(w => bad.includes(w) ? next.shift() : w).filter(Boolean);
      bad.forEach(w => delete s.kinds[w]); s.items.forEach(w => { if (!s.kinds[w]) s.kinds[w] = "n"; }); save();
    }
    return s;
  }
  const queue = () => { const s = H.set; return [...s.items.filter(w => !s.done[w]), ...s.retry.filter(w => !s.retryDone[w])]; };
  const firstPassLeft = () => H.set.items.filter(w => !H.set.done[w]).length;
  const finished = () => H.set && H.set.items.length > 0 && !queue().length;

  /* ---------- 복습 단계 기록 ---------- */
  function rate(w, r) {            // r: 2 확실해요, 1 찍었어요, 0 몰랐어요/틀림
    const now = Date.now(), cur = srs[w] || { b: 0, n: 0 };
    let b = cur.b, days = 1;
    if (cur.k) {   // '이미 알아요' 확인 문제(한 번만): 확실히 맞히면 다시 안 나옴, 아니면 두 칸부터 보통 복습
      if (r === 2) { b = SRS_DAYS.length - 1; days = 36500; } else b = 2;
    }
    else if (r === 2) { b = Math.min(b + 1, SRS_DAYS.length - 1); days = Math.max(1, SRS_DAYS[b]); }
    else if (r === 0) b = Math.floor(b / 2);
    srs[w] = { b, d: addDays(now, days), n: (cur.n || 0) + 1, t: now }; srsSave();
  }

  /* ---------- 틀린 단어 모음(연습 탭) ----------
     M[w] = { t: 마지막으로 틀린 때, c: 그 뒤 맞힌 날 수, d: 마지막으로 맞힌 날, q: 퀴즈에서 복습을 당긴 날 }
     서로 다른 날 두 번 맞히면 빠짐 */
  const MK = "vocab.miss.v1";
  let M = local.get(MK, null);
  if (!M) {   // 처음 한 번: 홈에서 틀렸던 최근 기록으로 채움
    M = {};
    Object.keys(H.hist).sort().slice(-30).forEach(k => (H.hist[k].wrong || []).forEach(w => { const t = new Date(k + "T12:00:00").getTime(); if (!srs[w] || srs[w].b < 3) M[w] = { t, c: 0 }; }));
    local.set(MK, M);
  }
  const missAdd = w => { M[w] = { ...(M[w] || {}), t: Date.now(), c: 0, d: "" }; local.set(MK, M); };
  const missHit = w => { const m = M[w]; if (!m || m.d === today() || dayKey(m.t) === today()) return; m.c = (m.c || 0) + 1; m.d = today(); if (m.c >= 2) delete M[w]; local.set(MK, M); };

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
  // 보기로 내지 않는 뜻: 몸의 배설·성·종교·죽음·욕 등(찾기와 문제에는 그대로 나옴). 넉넉히 걸러도 보기는 모자라지 않음
  const NO_OPT = /⚠️|알아듣기만|똥|대변(?!인)|소변|오줌|배설|설사|방귀|구토|토하|콧물|가래|뱉|항문|엉덩이|가슴골|유방|생식|정자|정액|난자|자궁|골반|월경|생리(?!학|적)|임신|유산|피임|성병|성적(?!,)|성행|섹시|나체|벌거|알몸|근친|처녀|순결|동성애|이성애|간통|불륜|그리스도|기독|예수|구세주|메시아|하느님|하나님|성모|수녀|교황|주교|목사|성직|종교|이슬람|무슬림|힌두|불교|유대교|유대인|천주|가톨릭|사탄|악마|귀신|지옥|시체|시신|송장|(?:^|[\s,(])암(?:$|[\s,)])|종양|에이즈|매독|학대|참수|처형|살인|테러|나치|노예|바보|멍청|빌어먹|젠장|창자|고름|부검|마리화나|코카인|헤로인|환각/;
  const fieldOf = x => { const e = MAP.get(x); return (e && e.lite && e.lite.f) || 0; };
  let POOL = null;   // 홈 문제에 쓸 수 있는 단어(토목·민감어 거른 홈 조각 단어) — lite에 조각 번호가 있는 것
  // like = 뜻 고르기용: 의미 갈래(음식·사람·움직임 …)가 같은 단어를 먼저. 빈칸 문제는 같은 갈래가 정답이 될 수 있어 쓰지 않음
  function candidates(w, like) {
    if (!POOL) POOL = ENTRIES.filter(e => e.lite && e.lite.h).map(e => e.w).filter(x => !NO_OPT.test(qOf(x)));
    const dq = qOf(w), dp = posOf(w), e = MAP.get(w), r = (e && e.rank) || 5000, pk = posKey(dp), fam = famOf(dp), form = formOf(dq);
    const d = hd(w) || {};
    const syn = new Set([...(d.syn || []), ...(d.sy || [])].map(s => s.toLowerCase())), fld = like ? fieldOf(w) : 0;
    const mine = koToks(dq);
    const ok = x => {
      if (x === w || syn.has(x)) return false;
      const q = qOf(x); if (!q || q === dq) return false;
      const o = VOCAB.home[x]; if (o && ((o.syn || []).includes(w) || (o.sy || []).includes(w))) return false;
      for (const t of koToks(q)) if (mine.has(t)) return false;   // 뜻이 겹치는 보기 제외
      return true;
    };
    const near = list => list.map(x => ({ x, dr: Math.abs(Math.log(((MAP.get(x) || {}).rank || 5000) / r)) + (fld && fieldOf(x) !== fld ? 1.1 : 0) })).sort((a, b) => a.dr - b.dr).slice(0, 40).map(o => o.x);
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
  // 뜻 고르기 보기 3개: 보기끼리도 뜻이 겹치지 않게
  function pick3(w) {
    const out = [], seen = new Set();
    for (const x of shuffle(candidates(w, true).slice(0, 16)).concat(candidates(w).slice(16))) {
      const q = qOf(x), t = [q, ...koToks(q)];
      if (t.some(k => seen.has(k))) continue;
      t.forEach(k => seen.add(k)); out.push(x); if (out.length === 3) break;
    }
    return out;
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
    if ((srs[w] || {}).k) return "mean";
    if (b >= 5 && TTS.ok) return "listen";
    if (b >= 3) return "type";
    if (b === 2 && d.cz) return "cloze";
    return "mean";
  }
  function makeQ(w, retry) {
    const d = hd(w), type = retry ? "mean" : pickType(w);
    const pool = pick3(w);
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
  const V = { mode: "home", q: null, picked: null, typed: "", result: null, t0: 0, moving: false };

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
    try { renderInner(); renderSet(); }
    catch (err) {
      const el = $("#view-home");
      if (el) el.innerHTML = `<div class="panel empty">홈을 그리다 오류가 났어요.<br><small>${esc(String(err && err.message || err))}</small><br><button class="btn" onclick="location.reload()">다시 열기</button></div>`;
    }
  }
  function renderInner() {
    const el = $("#view-home");
    if (!el) return;
    if (!VOCAB.lite) { el.innerHTML = `<div class="panel empty">단어 불러오는 중…</div>`; return; }
    document.body.classList.toggle("hq-on", V.mode === "q");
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
  // 오늘 단어를 소개하는 한 줄: 원래 뜻을 확실히 알면 그 이야기로, 아니면 예문으로. 답이 새는 것은 쓰지 않음
  const ORIGIN = /^[A-Za-z'-]+[은는]\s*(?:옛\s|고대\s|중세\s)?[가-힣]*어\s*'([^']{1,12})'/;
  function originOf(w, d) {
    const a = d.aha || "", m = a.match(ORIGIN);
    if (!m || /확실|추정|설이|아마|여러 설/.test(a)) return null;
    const o = m[1].trim(), q = d.q.replace(/\([^)]*\)/g, "");
    if (/[A-Za-z~…]/.test(o)) return null;
    for (let i = 0; i < o.length - 1; i++) { const p = o.slice(i, i + 2); if (/^[가-힣]{2}$/.test(p) && q.includes(p)) return null; }
    if (o.length === 1 && q.includes(o)) return null;
    return o;
  }
  const hasBatchim = t => { const c = t.charCodeAt(t.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 > 0; };
  // 책에서 담은 단어: 어느 책에서 왔는지와 그 문장. 책 문장의 뜻이 정답 뜻과 다를 수 있어 '여기서'라고 묻지 않음
  function fromBook(w) {
    const x = wb[w]; if (!x || !x.book) return "";
    const b = EB.libLoaded && bookById(x.book), t = b ? (bookMeta(b) || {}).ko || b.title : x.bt; if (!t) return "";
    return `<small class="hd-src">${esc(t)}에서 담은 단어</small>`;
  }
  function hookHtml(w, d) {
    const x = wb[w];
    if (x && x.book && x.ctx && x.ctx.length <= 80) return `<span class="quote" lang="en">${esc(x.ctx)}</span>무슨 뜻일까요?`;
    const o = originOf(w, d);
    if (o) return `원래 뜻은 <b>‘${esc(o)}’</b>${hasBatchim(o) ? "이었어요" : "였어요"}.<br>지금은 무슨 뜻일까요?`;
    const ex = d.cz && d.ex[0] && d.ex[0][0].length <= 60 ? d.ex[0][0] : "";
    return ex ? `<span class="quote" lang="en">${esc(ex)}</span>여기서 무슨 뜻일까요?` : `무슨 뜻일까요?`;
  }
  function teaserQ(tw) {
    // 보기를 오늘 세트에 저장 — 다시 열어도 같은 보기(새로 열어서 보기를 바꿔 보는 일 방지)
    let tq = H.set.tz && H.set.tz.w === tw && H.set.tz.v === 2 ? H.set.tz : null;
    if (!tq) { tq = makeQ(tw); tq.v = 2; H.set.tz = tq; save(); }
    return tq;
  }
  function homeHtml() {
    const s = H.set, total = s.items.length, doneN = s.items.filter(w => s.done[w]).length, left = queue().length;
    const st = streak(), revLeft = s.items.filter(w => s.kinds[w] === "r" && !s.done[w]).length;
    const tw = teaserWord(), fin = finished();
    // 한 화면에 진한 버튼은 하나: 다음 단어 카드 안의 버튼이 곧 시작 버튼
    let main;
    if (!total) main = `<section class="hd-card hd-word"><small>오늘</small><div class="w" style="font-size:1.75rem">쉬어 가는 날이에요</div><p>복습할 단어가 없어요. 책을 읽거나 새 단어를 찾아보세요.</p></section>`;
    else if (fin) main = `<section class="hd-card hd-word"><small>오늘</small><div class="w" style="font-size:1.5rem">${total}개 다 했어요</div><p>내일 복습할 단어는 ${dueTomorrow()}개예요.</p><button class="hd-start soft" data-h="summary">오늘 기록 보기</button></section>`;
    else if (tw && hd(tw)) main = `<section class="hd-card hd-word sm" aria-label="다음 단어">${fromBook(tw)}<div class="w" lang="en">${esc(tw)}</div><p>${hookHtml(tw, hd(tw))}</p><button class="hd-start soft" data-h="tstart">맞혀 보기</button></section>`;
    else main = `<section class="hd-card hd-word"><small>${revLeft ? "복습" : "한 번 더"}</small><div class="w" style="font-size:1.75rem">${left}개 남았어요</div><p>${revLeft ? "잊기 직전에 다시 보면 오래 남아요." : "아까 헷갈린 단어를 한 번 더 봐요."}</p><button class="hd-start soft" data-h="start">이어서 하기</button></section>`;
    const yh = H.hist[dayKey(addDays(Date.now(), -1))];
    const yWrong = yh && yh.wrong ? yh.wrong.filter(w => s.items.includes(w) && !s.done[w]).slice(0, 3) : [];
    const tutLine = H.tut === "migrated" && !H.tutLineX ? `<div class="hd-tutline"><button class="linkbtn" data-h="t-again">새 홈 둘러보기</button><button class="linkbtn" data-h="t-linex" aria-label="닫기">${ic("x")}</button></div>` : "";
    const lines = (yWrong.length && !fin ? `<button class="hd-line" data-h="start">${ic("edit")}<span><b>어제 헷갈린 단어 ${yWrong.length}개</b><small lang="en">${yWrong.map(esc).join(", ")}</small></span>${ic("next")}</button>` : "");
    const lvl = LEVELS.find(x => x.k === H.level) || LEVELS[1];
    const lvLeft = levelLeft(H.level);
    const nextLv = lvLeft > 0 && lvLeft <= H.dayN * 7 ? `<p class="hd-note">'${esc(lvl.t)}' 새 단어가 ${lvLeft}개 남았어요. 다 보면 다음 단계 단어가 이어서 나와요.</p>` : "";
    const wk = week(), any = Object.keys(H.hist || {}).length > 0 || Object.keys(srs).length > 0;   // 한 번도 안 했으면 빈 기록은 안 보여 줌
    return `<div class="hd">
      ${tutLine}
      <div class="hd-nt"><b>E북</b></div>
      ${bookSec()}
      <div class="hd-nt"><b>오늘의 단어</b><small>${doneN} / ${total}${fin ? " · 완료" : total ? ` · 약 ${estMin(left)}분` : ""}</small></div>
      ${main}
      ${lines}
      ${probSec()}
      ${hlCard()}
      ${s.overdue ? `<p class="hd-note">밀린 복습 ${s.overdue}개는 내일부터 나눠서 나와요.</p>` : ""}
      ${any ? `<section class="hd-card hd-more">
        <div class="hd-row"><b>이번 주</b><span class="hd-streak">${st ? `${st}일째 이어 가는 중` : "오늘부터 시작해요"}</span></div>
        <div class="hd-week" aria-label="이번 주 기록">${wk.map(x => `<div class="${x.fin ? "fin" : ""} ${x.today ? "today" : ""}"><i>${x.fin ? ic("check") : ""}</i><small>${x.d}</small></div>`).join("")}</div>
        <div class="hd-row" style="margin-top:14px"><span>외운 단어 <small>네 칸이 다 찬 단어</small></span><b>${new Set([...Object.keys(srs).filter(w => srs[w].b >= 4), ...Object.keys(wb).filter(w => wb[w].known)]).size}개</b></div>
        <div class="hd-row"><span>익히는 중</span><b>${Object.keys(srs).filter(w => srs[w].b > 0 && srs[w].b < 4).length}개</b></div>
      </section>` : ""}
      ${nextLv}
    </div>`;
  }
  /* E북이 이 앱의 중심(2026-12-24 사용자 결정): 홈은 'E북'과 '오늘의 단어' 두 묶음(12-25). 책장은 E북 탭에만 */
  function renderSet() {   // 위쪽 설정 창의 학습 부분
    const el = $("#setLearn"); if (!el || !H.set) return;
    const doneN = Object.keys(H.set.done).length;
    el.innerHTML = `<div class="hd-opt"><span>수준</span>${LEVELS.map(L => `<button class="chip ${H.level === L.k ? "on" : ""}" data-h="lv" data-v="${L.k}">${L.t}</button>`).join("")}</div>
        <div class="hd-opt"><span>하루에 할 문제</span>${DAY_OPTS.map(n => `<button class="chip ${H.dayN === n ? "on" : ""}" data-h="nn" data-v="${n}">${n}개</button>`).join("")}</div>
        <div class="hd-opt"><span>매일 공부 시간 알림</span></div>${planHtml(true)}
        <p class="hd-note">복습할 단어가 먼저 나오고 남는 만큼 새 단어가 나와요. 바꾼 설정은 내일부터 적용돼요.${doneN === 0 ? ` <button class="linkbtn" data-h="rebuild">오늘 세트에 바로 적용</button>` : ""}</p>`;
  }
  /* E북 칸: 위 = 지금 보는 것 하나(책이든 내 자료든 가장 최근 것), 아래 = 넣는 줄 하나 */
  function bookSec() {
    const add = `<div class="hb-add"><span>사진, PDF, 글을 넣을 수 있어요</span><button data-act="add-open">+ 넣기</button></div>`;
    if (!EB.libLoaded) { ebLib().then(() => { OCRQ.start(); if (S.tab === "home" && V.mode === "home") render(); }); return `<section class="hd-card hb-one"><div class="hb-now hb-wait"></div>${add}</section>`; }
    OCRQ.start();
    const pos = ebPos(), all = [...libBooks(), ...EB.myBooks.filter(b => !b.prob)];
    const pctOf = b => { const p = pos[b.id]; return !p ? 0 : b.view === "pdf" ? (p.pgn ? Math.round((p.pg + 1) / p.pgn * 100) : 0) : p.total ? Math.min(100, Math.round((p.page + 1) / p.total * 100)) : 0; };
    const at = b => Math.max((pos[b.id] || {}).at || 0, b.mine ? b.addedAt || 0 : 0);
    const ttl = b => { const m = bookMeta(b); return `<b>${esc(m ? m.ko : b.title)}</b>`; };
    const ease = b => (bookMeta(b) || {}).s || 99;   // 가장 쉬운 책부터 추천
    const seen = all.filter(at).sort((a, b) => at(b) - at(a)), easy = libBooks().filter(b => bookMeta(b) && !pos[b.id]).sort((a, b) => ease(a) - ease(b));
    const now = seen.find(b => b.mine || pctOf(b) < 100) || (easy.length ? null : seen[0]);   // 내 자료는 한 쪽짜리도 있어서 다 봤어도 남겨 둠
    let top = "";
    if (now) {
      const p = pos[now.id], pct = pctOf(now), ocr = now.ocr && now.ocr.done < now.ocr.total, one = now.mine && (now.view === "pdf" ? now.pdf === 1 : p && p.total === 1);
      const wait = ocr && now.view !== "pdf" && !now.words;
      const sub = ocr ? `<small>글자 읽는 중 ${now.ocr.done} / ${now.ocr.total}${now.ocr.kind === "pdf" ? "쪽" : "장"}</small>`
        : p && !one ? `<span class="hb-pr"><span class="hb-bar"><i style="width:${pct}%"></i></span><small>${now.view === "pdf" ? `${(p.pg || 0) + 1} / ${now.pdf}쪽` : pct + "%"}</small></span>`
        : `<small>${now.view === "pdf" ? `PDF ${now.pdf}쪽` : now.mine ? "E북" : ""}</small>`;
      top = `<button class="hb-now" data-h="eb" data-v="${esc(now.id)}" ${wait ? "disabled" : ""}>${coverHtml(now)}
        <span class="hb-in"><small>${now.mine ? p ? "보던 자료" : "새로 넣은 자료" : "읽던 책"}</small>${ttl(now)}${sub}<span class="hb-go">${wait ? "글자를 다 읽으면 열려요" : p ? pct >= 100 ? "다시 보기" : "이어 읽기" : "읽기 시작"}</span></span></button>`;
    } else if (easy.length) top = `<button class="hb-now" data-h="eb" data-v="${esc(easy[0].id)}">${coverHtml(easy[0])}
        <span class="hb-in"><small>${seen.length ? "다음 책으로 추천해요" : "가장 쉬운 책부터 시작해요"}</small>${ttl(easy[0])}<small>${esc((bookMeta(easy[0]) || {}).d || "")}</small><span class="hb-go">읽기 시작</span></span></button>`;
    return `<section class="hd-card hb-one" id="hbOne">${top}${add}</section>`;
  }

  /* 풀 문제: 넣어 둔 문제가 있을 때만 보임. '다 풀었어요'를 누르면 사라짐 */
  function probSec() {
    const l = EB.libLoaded ? probList(false) : []; if (!l.length) return "";
    return `<div class="hd-nt pb-nt"><b>풀 문제</b><small>${l.length}개</small></div>${probStrip(l, b => `data-h="eb" data-v="${esc(b.id)}"`)}`;
  }
  function hlCard() {
    if (V.hl === undefined) { V.hl = HL.pick(local.get("vocab.hl.last", "")); if (V.hl) local.set("vocab.hl.last", V.hl.k); }
    const p = V.hl, b = p && bookById(p.id); if (!b || !((HL.all()[p.id] || { l: [] }).l[p.i])) return "";
    return `<button class="hd-card hb-quote" data-h="hl" data-v="${esc(p.id)}" data-i="${p.i}"><small>내가 칠한 문장</small><q lang="en"><mark>${esc(p.x)}</mark></q>
      <span class="hb-src">${coverHtml(b)}<span>${esc((bookMeta(b) || {}).ko || b.title)}</span>${ic("next")}</span></button>`;
  }

  /* ---------- 공부 시간 정하기(실행 의도) + 캘린더 알림 ---------- */
  const PLAN_T = ["0700", "0730", "0800", "1230", "1800", "1900", "2000", "2100", "2130"];
  const fmtT = t => `${+t.slice(0, 2) < 12 ? "오전" : "오후"} ${((+t.slice(0, 2) + 11) % 12) + 1}:${t.slice(2)}`;
  /* 스토어 앱의 학습 알림: 정한 시간에 폰이 알려 줌. 앞으로 14일치만 걸어 두고 앱을 열 때마다 다시 걺
     → 오늘 이미 공부했으면 오늘 알림은 빠지고, 2주 동안 안 열면 알림도 저절로 멈춤(재촉하지 않기) */
  const Remind = (() => {
    const P = NATIVE ? Capacitor.Plugins.LocalNotifications : null, DAYS = 14, IDS = Array.from({ length: DAYS }, (_, i) => ({ id: 101 + i }));
    let q = Promise.resolve();
    async function run() {
      await P.cancel({ notifications: IDS });
      if (!H.remind || !H.plan) return;
      const list = [], done = H.hist[today()] && H.hist[today()].fin;
      for (let i = 0; i < DAYS; i++) {
        const at = new Date(); at.setDate(at.getDate() + i); at.setHours(+H.plan.slice(0, 2), +H.plan.slice(2), 0, 0);
        if (at <= new Date() || (done && dayKey(at.getTime()) === today())) continue;
        list.push({ id: 101 + i, title: "단서", body: "오늘의 단어를 볼 시간이에요", schedule: { at, allowWhileIdle: true }, isExactNotification: false });
      }
      if (list.length) await P.schedule({ notifications: list });
    }
    const sync = () => { if (P) q = q.then(run).catch(() => {}); return q; };
    async function toggle() {
      if (!H.remind) {
        let r = {}; try { r = await P.requestPermissions(); } catch (e) {}
        if (r.display !== "granted") { toast("알림이 꺼져 있어요. 휴대폰 설정 → 애플리케이션 → 단서 → 알림에서 켜 주세요"); return; }
      }
      H.remind = !H.remind; save(); render(); sync();
      toast(H.remind ? `매일 ${fmtT(H.plan)}쯤 알려 드릴게요` : "알림을 껐어요");
    }
    if (P) { addEventListener("load", () => { if (H.remind) sync(); }); document.addEventListener("visibilitychange", () => { if (document.hidden && H.remind) sync(); }); }
    return { on: !!P, sync, toggle };
  })();
  function planHtml(inSettings) {
    const sel = H.plan;
    return `<div class="hd-plan">
      ${inSettings ? "" : `<b>매일 언제 할까요?</b><p class="hd-note">시간을 정해 두면 잊지 않고 하기 쉬워요. 밤 10시 이후는 잠을 방해할 수 있어 넣지 않았어요.</p>`}
      <div class="hd-opt">${PLAN_T.map(t => `<button class="chip ${sel === t ? "on" : ""}" data-h="plan" data-v="${t}">${fmtT(t)}</button>`).join("")}</div>
      ${sel ? `<p class="hd-note">매일 <b>${fmtT(sel)}</b>에 하기로 했어요. ${Remind.on ? `<button class="btn sm" data-h="remind">${ic("bell")}${H.remind ? "알림 끄기" : "이 시간에 알림 받기"}</button>` : NATIVE ? "" : `<a class="btn sm" href="data/ics/aha-${sel}.ics" target="_blank" rel="noopener">${ic("bell")}캘린더에 매일 알림 넣기</a>`}</p>
        ${Remind.on ? (H.remind ? `<p class="hd-note">그날 공부를 마쳤으면 알리지 않아요.</p>` : "") : NATIVE ? "" : `<p class="hd-note">아이폰: 열리면 <b>추가</b>를 누르세요. 알림을 끄려면 캘린더에서 그 일정을 지우면 돼요.</p>`}` : ""}
      ${inSettings ? (sel ? `<button class="linkbtn" data-h="plan" data-v="">시간 정하지 않기</button>` : "") : `<button class="linkbtn" data-h="t-ask" data-v="plan">${sel ? "닫기" : "나중에"}</button>`}
    </div>`;
  }
  // 완료 화면 요청(한 번에 하나): 두 번째 완료 → 공부 시간 / 30단어 또는 7일 → 백업
  function doneAsk() {
    const fins = Object.values(H.hist).filter(h => h.fin).length;
    if (V.planOpen || (fins >= 2 && !H.plan && !asked("plan") && !(H.ask && H.ask.planDone))) { V.planOpen = true; return `<section class="hd-card tu-ask">${planHtml(false)}</section>`; }
    let lastBk = 0; try { lastBk = +localStorage.getItem("vocab.backup.last") || 0; } catch (e) {}
    if ((Object.keys(srs).length >= 30 || fins >= 7) && !lastBk && !asked("backup")) return `<section class="hd-card tu-ask"><b>기록을 파일로 한 번 저장해 둘까요?</b>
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
    window.scrollTo(0, 0); renderQ();
    if (V.q.type === "listen") TTS.speak(w);   // 아이폰은 누른 순간에만 소리를 냄 — 바로 재생
  }
  const UPT = { cloze: "두 칸 찼어요. 이제 문장 속에서 찾아요", type: "세 칸 찼어요. 이제 직접 써 봐요", listen: "외운 단어예요. 이제 듣고 알아들어 봐요" };
  const LAB = { mean: "뜻 고르기", cloze: "빈칸 채우기", type: "영어로 쓰기", listen: "듣고 뜻 고르기" };
  const qTop = (pct, right, quit) => `<div class="hq-top"><button class="hq-x" data-h="${quit}" aria-label="그만하기">${ic("x")}</button><div class="hq-bar"><i style="width:${pct}%"></i></div><small>${right}</small></div>`;
  const sayBtn = (w, t) => `<button class="icon-btn" data-say="${esc(w)}" aria-label="${t || "발음 듣기"}">${ic("vol")}</button>`;
  function promptHtml(q, d) {
    if (q.type === "type") return `<div class="hq-prompt"><small>${esc(d.pos)}</small><div class="hq-mean">${esc(d.q)}</div><div class="hq-hint" aria-label="첫 글자 ${esc(q.w[0])}, ${q.w.length}글자">${esc(q.hint)}</div></div>`;
    if (q.type === "cloze") return `<div class="hq-prompt"><div class="hq-sent" lang="en">${esc(q.sent)}</div><div class="hq-sent-ko">빈칸에 들어갈 단어는?</div></div>`;
    if (q.type === "listen") return `<div class="hq-prompt"><button class="hq-listen" data-say="${esc(q.w)}" aria-label="다시 듣기">${ic("vol")}<small>다시 듣기</small></button></div>`;
    return `<div class="hq-prompt"><div class="hq-word ${q.w.length > 11 ? "long" : ""}" lang="en">${esc(q.w)}</div><small>${esc(d.pos)}${sayBtn(q.w)}</small></div>`;
  }
  const choicesHtml = (q, h) => `<div class="hd-choices">${q.choices.map((c, i) => `<button data-h="${h}" data-i="${i}">${esc(c)}</button>`).join("")}</div>`;
  // 아하 설명을 '제목 한 줄 + 설명'으로: dis(나쁜) + aster(별) 꼴이면 조각을, 원래 뜻이 있으면 그 뜻을 제목으로
  function storyHtml(d, w) {
    const a = ahaCut(d.aha)[0]; let head = "", body = a, m;   // 나머지는 '자세히 보기'에서
    if ((m = a.match(/^[A-Za-z'-]+\s*=\s*([^.]*?\([^.]*\)[^.]*?)\.\s*([\s\S]*)$/)) && m[1].includes("+") && m[1].length < 60) {
      head = esc(m[1]).replace(/([A-Za-z'-]+)\s*\(([^)]*)\)/g, "<b>$1</b> $2").replace(/\+\s*([A-Za-z'-]+)(?=\s*(\+|$))/g, "+ <b>$1</b>"); body = m[2] || a;
    } else { const o = originOf(w, d); if (o) head = `원래 뜻은 <b>‘${esc(o)}’</b>`; }
    const ex = d.ex && d.ex[0];
    return `<section class="hd-card hq-story" data-ctx="">${head ? `<h4>${head}</h4>` : ""}${body ? `<p>${rich(body, w)}</p>` : ""}
      ${ex ? `<div class="hq-ex" lang="en">${rich(ex[0], w)}<small lang="ko">${esc(ex[1])}</small></div>` : ""}
      <button class="linkbtn" data-h="detail">자세히 보기${ic("next")}</button></section>`;
  }
  // 답한 뒤 화면. b = 지금 단계(찬 칸)
  function resultHtml(q, d, res, b, extra) {
    const sc = d.sc || [], full = sc[0] || "";
    const v = res === "ok" ? `<div class="hq-verdict ok">${ic("check")}맞았어요</div>` : res === "idk" ? `<div class="hq-verdict idk">괜찮아요. 지금 알면 돼요</div>` : `<div class="hq-verdict no">아쉬워요</div>`;
    return `<div class="hq-res" role="status">${ring(b, full.split(" ").length > 2 ? em1(full) : esc(full.replace(/\s/g, "") || q.w[0]), "l")}
      ${v}<div class="w" lang="en">${esc(q.w)}</div><div class="m"><span>${esc(d.q)}</span>${sayBtn(q.w)}</div>${extra || ""}</div>
      ${storyHtml(d, q.w)}`;
  }
  const foot = html => `<div class="hq-foot"><div>${html}</div></div>`;
  function renderQ() {
    const el = $("#view-home"), q = V.q, d = hd(q.w), s = H.set;
    document.body.classList.add("hq-on");
    const total = q.retry ? s.retry.length : s.items.length, at = (q.retry ? Object.keys(s.retryDone).length : s.items.filter(w => s.done[w]).length) + (V.result ? 0 : 1);
    const top = qTop(Math.round((V.result ? at : at - 1) / total * 100), `${q.retry ? "한 번 더 " : ""}${Math.max(1, Math.min(at, total))} / ${total}`, "quit");
    if (V.result) {
      const ok = V.result === "ok", canConf = ok && !q.retry && q.type !== "type";
      const b = canConf && V.prev !== undefined ? ((V.prev || {}).b || 0) : box(q.w);
      const extra = V.result !== "no" ? "" : q.type === "type" ? `<div class="hq-yours">내가 쓴 답: ${esc(V.typed)}</div>` : V.picked != null ? `<div class="hq-yours">내가 고른 답: ${esc(q.choices[V.picked])}</div>` : "";
      el.innerHTML = `<div class="hq">${top}${resultHtml(q, d, V.result, b, extra)}${wb[q.w] && wb[q.w].ctx ? `<section class="hq-mine"><small>내가 담은 문장${wb[q.w].bt ? " · " + esc(wb[q.w].bt) : ""}</small><p lang="en" data-ctx="${esc(wb[q.w].ctx)}">${tok(wb[q.w].ctx, q.w)}</p></section>` : ""}</div>` + foot(canConf
        ? `<button class="g" data-h="conf" data-v="1">찍었어요</button><button class="wide" data-h="conf" data-v="2">확실했어요</button>`
        : `<button data-h="next">다음</button>`);
      window.scrollTo(0, 0);
      return;
    }
    const showUp = UPT[q.type] && !q.retry && !(H.seenUp || {})[q.type];
    el.innerHTML = `<div class="hq">${top}
      ${showUp ? `<div class="hq-up">${UPT[q.type]}</div>` : `<div class="hq-lab">${(srs[q.w] || {}).k ? "이미 안다고 한 단어 확인" : LAB[q.type]}</div>`}
      ${promptHtml(q, d)}
      ${q.type === "type" ? `<form class="hq-type" data-h-form="1"><input id="hqIn" lang="en" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(V.typed)}" aria-label="영어 단어 쓰기"><button class="btn">확인</button></form>` : choicesHtml(q, "pick")}
      <div class="hq-two"><button class="hq-idk" data-h="idk">몰라요</button>${canKnow(q) ? `<button class="hq-idk" data-h="already">이미 알아요</button>` : ""}</div></div>`;
    if (q.type === "type") { const i = $("#hqIn"); if (i) setTimeout(() => i.focus(), 30); }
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
      if (kind !== "ok") { rate(q.w, 0); missAdd(q.w); if (!s.retry.includes(q.w)) s.retry.push(q.w); }
      else if (q.type === "type") { rate(q.w, 2); missHit(q.w); }       // 직접 쓴 건 찍을 수 없으니 확실해요로 봄
      else { V.prev = srs[q.w] ? { ...srs[q.w] } : null; rate(q.w, 1); }   // 일단 '찍었어요'로 저장 → 확실했어요를 누르면 고쳐 씀(중간에 꺼도 기록 유지)
      H.log.push([today(), box(q.w), q.type, kind === "ok" ? 1 : 0, s.kinds[q.w]]);
      if (H.log.length > 3000) H.log = H.log.slice(-3000);
    }
    save();
    renderQ();
  }
  // 이미 알아요: 네 칸을 채우고 7일 뒤 한 번만 확인. 빈 자리는 다른 새 단어로 채움
  const canKnow = q => !q.retry && H.set.kinds[q.w] === "n" && !srs[q.w];
  function already() {
    const s = H.set, w = V.q.w, at = s.items.indexOf(w);
    if (!canKnow(V.q) || at < 0 || V.moving) return;
    V.moving = true;
    srs[w] = { b: 4, d: addDays(Date.now(), 7), n: 1, t: Date.now(), k: 1 }; srsSave();
    const nw = levelPool(H.level).map(e => e.w).find(x => !s.items.includes(x));
    if (nw) { s.items[at] = nw; s.kinds[nw] = "n"; } else s.items.splice(at, 1);
    delete s.kinds[w]; save();
    const undo = () => {
      delete srs[w]; srsSave();
      const j = nw ? s.items.indexOf(nw) : -1;
      if (j >= 0 && !s.done[nw]) { s.items[j] = w; delete s.kinds[nw]; } else s.items.push(w);
      s.kinds[w] = "n"; save(); if (V.mode === "q" && !V.result) nextQ(); else if (S.tab === "home" && V.mode !== "q") { V.mode = "home"; render(); }
    };
    needHome(nw ? [nw] : []).then(() => { V.moving = false; if (nw && !hd(nw)) { s.items = s.items.filter(x => x !== nw); save(); } if (V.mode === "q") nextQ(); toast(`'${w}' 네 칸을 채웠어요. 일주일 뒤 한 번만 확인할게요`, "취소", undo); });
  }
  function conf(v) {
    const q = V.q;
    if (V.moving) return;
    if (!q.retry && V.result === "ok" && q.type !== "type" && v === 2) {
      if (V.prev) srs[q.w] = V.prev; else delete srs[q.w];
      rate(q.w, 2); missHit(q.w);
      // 원이 한 칸 차는 것을 보여 주고 다음으로
      const r = $(".hq-res .ring"), b = Math.min(4, box(q.w));
      if (r) { r.querySelectorAll("path").forEach((p, i) => p.classList.toggle("on", i < b)); r.classList.toggle("q4", b >= 4); r.classList.add("bump"); V.moving = true; setTimeout(() => { V.moving = false; if (V.q === q && V.mode === "q") nextQ(); }, 620); return; }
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
    const y = H.hist[dayKey(addDays(Date.now(), -1))], dt = dueTomorrow();
    const cmp = y && y.fin && h.ok > y.ok ? ` · 어제보다 ${h.ok - y.ok}개 더` : "";
    const up = s.items.filter(w => s.done[w] && s.done[w].ok && !s.done[w].guess && hd(w)).sort((a, b) => box(b) - box(a)).slice(0, 4);
    $("#view-home").innerHTML = `<div class="hd hd-done">
      <h2>오늘 ${s.items.length}개<br>다 했어요</h2>
      <p class="hd-stat">${fmtMs(h.ms || s.ms)} · 바로 맞힌 단어 ${h.ok}개${cmp}</p>
      ${up.length ? `<section class="hd-card"><b>오늘 한 칸씩 찬 단어</b><div class="hd-rings">${up.map(w => `<div>${ring(box(w), picOf(MAP.get(w)), "t")}<b lang="en">${esc(w)}</b></div>`).join("")}</div><div class="hd-note" style="margin:0">매일 ${H.dayN}문제, 약 ${estMin(H.dayN)}분이에요. 설정에서 바꿀 수 있어요.</div></section>` : ""}
      <div class="hd-row"><span>내일 복습할 단어</span><b>${dt}개</b></div>
      ${h.wrong && h.wrong.length ? `<div class="hd-row"><span>내일 다시 볼 단어</span><b lang="en">${h.wrong.slice(0, 3).map(esc).join(", ")}${h.wrong.length > 3 ? ` 외 ${h.wrong.length - 3}개` : ""}</b></div>` : ""}
      <button class="hd-start" data-h="home" style="margin:24px 0 16px">홈으로</button>
      ${doneAsk()}
    </div>`;
  }

  /* ===================== 첫 실행 튜토리얼 (O1~O4) =====================
     O1 아하 맛보기 → O2 수준 고르기 → O3 미니 라운드 3문제(설명 없이 해 보며 배움) → O4 첫 성공 + 요청 1개
     - 오른쪽 위 '기록 가져오기 · 건너뛰기'는 항상 보임
     - 이미 기록이 있는 사용자는 튜토리얼 없이 "기록 N단어 그대로 옮겼어요" 안내만
     - 요청(홈 화면에 추가 / 기록 가져오기)은 한 번에 하나, '나중에' 누르면 7일 동안 안 물음 */
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = () => NATIVE || !!(navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches));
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
    const top = () => `<div class="tu-top"><span class="tu-dots" aria-label="${["o1", "o2", "o3", "rg", "eb", "o4"].indexOf(T.step) + 1} / 6단계">${["o1", "o2", "o3", "rg", "eb", "o4"].map(k => `<i class="${k === T.step ? "on" : ""}"></i>`).join("")}</span>
      ${T.step === "o4" ? "" : `<span class="tu-skip"><button class="tu-link" data-h="t-import">기록 가져오기</button> · <button class="tu-link" data-h="t-skip">건너뛰기</button></span>`}</div>`;
    function render() {
      const el = $("#view-home");
      if (!T.easy) { el.innerHTML = `<div class="panel empty">준비 중…</div>`; if (!T.loading) { T.loading = true; pickWords().then(() => { T.loading = false; render(); }); } return; }
      if (T.step === "rg") el.innerHTML = rg();
      else if (T.step === "eb") { if (!EB.libLoaded) { ebLib().then(() => { if (V.mode !== "q" && T.step === "eb" && S.tab === "home") render(); }); return; } el.innerHTML = eb(); }
      else if (T.step === "o1") el.innerHTML = o1();
      else if (T.step === "o2") el.innerHTML = o2();
      else if (T.step === "o3") el.innerHTML = o3();
      else el.innerHTML = o4();
    }
    function rg() {   // 네 칸 원이 차는 과정(pickType·SRS_DAYS와 같은 내용이어야 함)
      const pic = picOf(MAP.get(T.easy)), row = [["뜻을 맞혀요", "내일 다시"], ["한 번 더 뜻을 맞혀요", `${SRS_DAYS[2]}일 뒤에 다시`], ["문장 빈칸을 채워요", `${SRS_DAYS[3]}일 뒤에 다시`], ["영어로 직접 써요", "외운 단어가 돼요"]];
      return `<div class="tu">${top()}
        <h2 class="tu-h">네 칸을 채우면 외운 단어</h2>
        <p class="tu-sub">맞힐 때마다 한 칸씩 차고, 문제도 조금씩 어려워져요.</p>
        <section class="hd-card tu-rg">${row.map(([t, d], i) => `<div style="animation-delay:${i * .35}s">${ring(i + 1, pic, "t")}<span><b>${t}</b><small>${d}</small></span></div>`).join("")}</section>
        <p class="tu-tip">'찍었어요'를 누르면 그대로, 틀리면 칸이 줄어요.</p>
        <div class="hd-start-wrap"><button class="hd-start" data-h="t-rgn">다음</button></div></div>`;
    }
    const EB_SENT = "Burning with curiosity, she ran across the field after it.", EB_W = "curiosity";
    function eb() {   // 이 앱의 특징: 읽다가 눌러서 담기 → 내일 오늘의 단어
      const got = !!wb[EB_W];
      return `<div class="tu">${top()}
        <h2 class="tu-h">${got ? "담았어요" : "이제 책에서 해 볼까요?"}</h2>
        <p class="tu-sub">${got ? "내일부터 오늘의 단어에 이 문장과 함께 나와요." : "점선 단어를 누르고 단어장에 담아 보세요."}</p>
        <section class="hd-card tu-book"><div class="tu-src">${coverHtml({ id: "pd-aliceinwonderland", title: "Alice" })}<span>이상한 나라의 앨리스</span></div>
          <p class="tu-sent" lang="en" data-ctx="${esc(EB_SENT)}">${tok(EB_SENT)}</p></section>
        <ul class="tu-feat"><li>${ic("book")}<span>영어 소설 60권이 들어 있어요</span></li><li>${ic("cam")}<span>사진을 찍거나 내 파일을 열면 어떤 글이든 이렇게 읽을 수 있어요</span></li></ul>
        <div class="hd-start-wrap"><button class="hd-start ${got ? "" : "soft"}" data-h="t-ebn">다음</button></div></div>`;
    }
    const saved = () => { if (V.mode === "tut" || needTut()) { if (T.step === "eb" && S.tab === "home") render(); } };
    function o1() {
      const d = hd(T.easy);
      return `<div class="tu">${top()}
        <h2 class="tu-h">단어에는 이유가 있어요</h2>
        <p class="tu-sub">왜 그런 뜻인지 먼저 알면 오래 기억해요.</p>
        <button class="hd-card tu-card" data-say="${esc(T.easy)}" aria-label="${esc(T.easy)} 발음 듣기">
          ${ring(0, em1(d.sc[0]), "l")}
          <b class="en-font tu-word">${esc(T.easy)}</b>
          <span class="tu-mean">${esc(d.pos)} · ${esc(d.q)}</span>
          <span class="tu-aha" data-ctx="">${rich(d.aha, T.easy)}</span>
          <small class="tu-tap">카드를 누르면 발음이 나와요</small>
        </button>
        <div class="hd-start-wrap"><button class="hd-start" data-h="t-next">다음</button></div></div>`;
    }
    function o2() {
      const opts = [["elem", "초등", "기초 생활 단어"], ["mid", "중등", "학교 기본 단어"], ["high", "고등", "수능·독해 단어"], ["toeic", "토익 핵심", "직장·시험 단어"], ["talk", "회화", "말할 때 자주 쓰는 단어"], ["mid", "잘 모르겠어요", "중등부터 시작해요"]];
      return `<div class="tu">${top()}
        <h2 class="tu-h">어디서부터 시작할까요?</h2>
        <p class="tu-sub">나중에 설정에서 언제든 바꿀 수 있어요.</p>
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
      const quit = `<div class="hq-top"><div class="hq-bar"><i style="width:${Math.round((T.i + (T.result ? 1 : 0)) / 3 * 100)}%"></i></div><small>연습 ${T.i + 1} / 3</small></div>`;
      if (T.result) {
        const ok = T.result === "ok", b0 = T.replay ? Math.min(3, box(q.w)) : (T.i === 2 ? Math.max(1, box(q.w)) : box(q.w));
        const first = T.i === 0 && ok;
        return `<div class="tu hq">${top()}${quit}${resultHtml(q, d, T.result, b0, "").replace(/<button class="linkbtn" data-h="detail">[\s\S]*?<\/button>/, "")}
          ${first ? `<p class="tu-tip">확실히 알았으면 <b>확실했어요</b>를 누르세요. 원이 한 칸 차요. 감으로 맞혔으면 <b>찍었어요</b>. 내일 한 번 더 나와요.</p>` : ""}
          <div class="hq-acts">${first ? `<button class="btn ghost" data-h="t-conf" data-v="1">찍었어요</button><button class="btn" data-h="t-conf" data-v="2">확실했어요</button>` : `<button class="btn" data-h="t-conf" data-v="${ok ? 2 : 0}">다음</button>`}</div></div>`;
      }
      return `<div class="tu hq">${top()}${quit}
        ${q.type === "cloze" ? `<div class="hq-up">칸이 차면 문제가 바뀌어요. 이번엔 문장 속 빈칸!</div>` : ""}
        ${promptHtml(q, d)}${choicesHtml(q, "t-pick")}
        <button class="hq-idk" data-h="t-idk">몰라요</button>
        ${T.i === 1 ? `<p class="tu-tip" style="text-align:center">처음 보는 단어면 '몰라요'를 눌러도 괜찮아요. 바로 알려 드려요.</p>` : ""}</div>`;
    }
    function o4() {
      const s = H.set ? H.set : null;
      const left = s ? s.items.filter(w => !s.done[w]).length : 0;
      let ask = "";
      if (isIOS && !standalone() && !asked("a2hs")) ask = `<section class="hd-card tu-ask"><b>홈 화면에 추가해 두면 앱처럼 써요</b>
        <ol><li>아래쪽 공유 버튼을 누르고</li><li><b>홈 화면에 추가</b>를 고르세요</li></ol>
        <p class="tu-tip">사파리와 홈 화면 앱은 기록을 따로 저장해요. 지금은 기록이 거의 없어서 옮기기 쉬워요 — 설정 → 기록 내보내기 → 앱에서 기록 가져오기.</p>
        <div class="hq-acts"><button class="btn ghost" data-h="t-ask" data-v="a2hs">나중에</button></div></section>`;
      else if (standalone() && !asked("import")) ask = `<section class="hd-card tu-ask"><b>사파리나 다른 기기에서 쓰던 기록이 있나요?</b>
        <p class="tu-tip">기록 파일(설정 → 기록 내보내기로 만든 파일)을 가져오면 단어장·복습 단계가 그대로 이어져요.</p>
        <div class="hq-acts"><button class="btn" data-h="t-import">기록 가져오기</button><button class="btn ghost" data-h="t-ask" data-v="import">처음이에요</button></div></section>`;
      return `<div class="tu hd-done">${top()}
        <h2>첫 단어 ${T.cards.length}개를<br>배웠어요</h2>
        <p class="hd-stat">${left ? `오늘 남은 단어 ${left}개 · 약 ${estMin(left)}분` : "오늘 분량을 다 했어요"}</p>
        <section class="hd-card"><div class="hd-rings">${T.cards.map(w => `<div>${ring(box(w), picOf(MAP.get(w)), "t")}<b lang="en">${esc(w)}</b></div>`).join("")}</div><div class="hd-note" style="margin:0">네 칸이 다 차면 외운 단어가 돼요.</div></section>
        ${ask}
        <div class="hd-start-wrap">${left ? `<button class="hd-start" data-h="t-go">이어서 하기</button>` : ""}<button class="linkbtn tu-home" data-h="t-home">홈으로</button></div></div>`;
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
        if (!H.set || !Object.keys(H.set.done || {}).length) buildSet(Math.max(0, H.dayN - T.cards.length));
        H.tut = "done"; save(); V.mode = "tut";
        T.step = "rg"; window.scrollTo(0, 0);
        prepare().then(render);
        return;
      }
      render();
    }
    function click(a, el) {
      const v = el.dataset.v;
      if (a === "t-next") { T.step = "o2"; render(); window.scrollTo(0, 0); }
      else if (a === "t-rgn") { T.step = "eb"; render(); window.scrollTo(0, 0); }
      else if (a === "t-ebn") { T.step = "o4"; render(); window.scrollTo(0, 0); }
      else if (a === "t-lv") {
        H.level = v; save(); T.step = "o3"; T.i = 0; T.q = null;
        const c = levelPool(v).slice(0, 40).map(e => e.w);   // 두 번째 연습 단어는 고른 수준에서
        needHome(c).then(() => { T.hard = c.find(w => { const d = hd(w); return w !== T.easy && d && d.aha && d.sc && d.q; }) || T.hard; render(); });
      }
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
    return { render, start, click, saved };
  })();

  /* ===================== 연습 탭 퀴즈 =====================
     홈 = 앱이 정한 오늘 공부, 퀴즈 = 내가 고른 단어를 더 연습하는 곳 (2026-12-25 사용자 결정)
     - 맞혀도 복습 칸·날짜는 그대로. 배우던 단어를 틀리면 칸 절반 + 내일 홈에 다시(하루 한 번), 처음 보는 단어는 단어장에 담음
     - '틀린 것만 다시'는 기록하지 않음 */
  const Quiz = (function () {
    const N = 10, Z = { mode: "pick", src: "", arg: null, qs: [], i: 0, res: null, picked: null, out: [], again: false, away: false, hint: false };
    const el = () => $("#view-quiz");
    const lvT = () => (LEVELS.find(x => x.k === H.level) || LEVELS[1]).t;
    const missWords = () => Object.keys(M).filter(w => MAP.get(w) && qOf(w)).sort((a, b) => (M[a].d === today()) - (M[b].d === today()) || M[b].t - M[a].t);
    const bookPool = id => { const all = ST.ctxPool(id || undefined); return id ? all : all.filter(o => o.x.bt || o.x.book); };
    const wbWords = () => Object.keys(wb).filter(w => MAP.get(w) && qOf(w));
    const hard = "hard";
    // 고른 수준의 단어: 이미 만난 단어 절반쯤, 나머지는 그 수준에서 많이 쓰는 단어
    function levelWords(k) {
      const L = LEVELS.find(x => x.k === k);
      const all = ENTRIES.filter(e => e.lite && e.lite.h && !BASIC.has(e.w) && !NO_OPT.test(qOf(e.w)) && (k === hard ? lvOf(e) >= 4 : L.cat ? catsOf(e).includes(L.cat) : lvOf(e) === L.lv));
      const met = shuffle(all.filter(e => srs[e.w])).slice(0, N / 2);
      const rest = shuffle(all.filter(e => !srs[e.w] && !knownW(e.w)).sort((a, b) => (a.rank || 1e9) - (b.rank || 1e9)).slice(0, 400));
      return shuffle([...met, ...rest.slice(0, N - met.length)].map(e => e.w));
    }

    /* 첫 화면 */
    function pickHtml() {
      const nm = missWords().length, nb = bookPool().length, nw = wbWords().length;
      const rows = [];
      if (nm) rows.push(["miss", "틀린 단어", `최근에 틀린 단어 ${nm}개`]);
      if (nb) rows.push(["book", "책에서 담은 단어", `책 속 문장 빈칸 · ${nb}개`]);
      rows.push(["clue", "단서로 맞히기", `뜻과 어원을 보고 단어 떠올리기 · ${CN}문제`]);
      rows.push(["lv", "내 수준 단어", `${lvT()} · ${N}문제`]);
      const line = (s, v, t, m) => `<button data-q="go" data-s="${s}" data-v="${v || ""}"><span><b>${t}</b>${m ? ` <small>${m}</small>` : ""}</span>${ic("next")}</button>`;
      return `<h2 class="pq-h">무엇을 연습할까요?</h2>
        ${rows.map(([s, t, m], i) => `<button class="pq-row ${i ? "" : "main"}" data-q="go" data-s="${s}"><span><b>${t}</b><small>${m}</small></span>${ic("next")}</button>`).join("")}
        ${!nm || !nb ? `<p class="hd-note">${!nm && !nb ? "틀린 단어와 책에서 담은 단어가 생기면" : !nm ? "틀린 단어가 생기면" : "E북에서 단어를 담으면"} 여기에 나와요.</p>` : ""}
        <details class="pq-more" ${Z.more ? "open" : ""}><summary data-q="more">더 고르기${ic("down")}</summary><div class="pq-list">
          ${nw ? line("wb", "", "단어장", nw + "개") : ""}
          ${LEVELS.filter(x => x.k !== H.level).map(x => line("lv", x.k, x.t)).join("")}
          ${line("lv", hard, "어려운 단어", "4~5단계")}
          ${line("gap", "", "기본 단어 빈칸", "in, because, my …")}
        </div></details>`;
    }

    /* 문제 만들기 */
    function meanQ(w) {
      const ws = shuffle([w, ...pick3(w)]);
      return { w, type: "mean", ws, choices: ws.map(qOf), ans: ws.indexOf(w) };
    }
    function clozeQ(w) {
      const ex = hd(w).ex[0], re = new RegExp("(^|[^A-Za-z])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![A-Za-z])", "i"), sent = ex[0].replace(re, "$1_____");
      const ch = shuffle([w, ...clozePool(w, sent, pick3(w))]);
      return { w, type: "cloze", ex, sent, ko: ex[1], choices: ch, ans: ch.indexOf(w) };
    }
    function bookQ({ x, f }) {
      const sent = x.ctx.slice(0, f.at) + "_____" + x.ctx.slice(f.at + f.form.length), w = x.w;
      const ch = shuffle([w, ...clozePool(w, sent, pick3(w))]);
      return { w, type: "cloze", book: 1, sent, form: f.form, ex: [x.ctx, ""], bt: x.bt || "", choices: ch, ans: ch.indexOf(w) };
    }
    /* 단서로 맞히기: 뜻과 문장 → 단어 속에 든 뜻 → 첫 글자 → 글자 맞추기 (2026-12-25)
       - 자료 data/clue.js(쉬운 단어 100개). 안 풀어 본 단어 먼저, 그중에서도 이미 만난 단어 먼저. 다 풀면 오래된 것부터 다시
       - '한 글자 보기'로 맞힌 단어는 틀린 단어 모음에서 빼지 않음. 다른 기록 규칙은 연습 퀴즈와 같음 */
    const CN = 8, CK = "vocab.clue.v1";
    let CX = null;
    const cx = w => CX.get(w);
    const CW = "abcdefghijklmnopqrstuvwxyz";
    const clueNew = w => ({ w, type: "clue", n: 1, typed: "", msg: "", hn: 0 });
    async function clueBuild() {
      await loadScript("data/clue.js");
      CX = CX || new Map(VOCAB.clue.map(([w, ko, sent, tr, parts, kin, alt, aha]) => [w, { w, ko, sent, tr, parts, kin: kin.split(" · "), alt: alt.split(",").filter(Boolean), aha }]));
      const seen = local.get(CK, {}), met = w => srs[w] || wb[w] || M[w] ? 0 : 1;
      return shuffle(shuffle([...CX.keys()].filter(w => MAP.get(w) && !knownW(w))).sort((a, b) => (seen[a] || 0) - (seen[b] || 0) || met(a) - met(b)).slice(0, CN)).map(clueNew);
    }
    async function build(src, arg) {
      if (src === "clue") return clueBuild();
      if (src === "gap") {
        const es = shuffle(ENTRIES.filter(e => BASIC.has(e.w) && gapSet(e.w) && e.lite)).slice(0, N + 4);
        await new Promise(r => { if (!needDetail(es, r)) r(); });
        return es.map(gapQ).filter(Boolean).slice(0, N).map(g => ({ w: g.e.w, type: "cloze", gap: 1, sent: g.sent, ko: g.ex[1], ex: g.ex, choices: g.choices, ans: g.ans }));
      }
      if (src === "book") {
        const ps = shuffle(bookPool(arg)).slice(0, N);
        await needHome(ps.map(p => p.x.w));
        return ps.map(bookQ);
      }
      const ws = src === "miss" ? shuffle(missWords().slice(0, N)) : src === "wb" ? shuffle(wbWords()).slice(0, N) : levelWords(arg || H.level);
      await needHome(ws);
      return ws.map(w => (src === "miss" || src === "wb") && hd(w) && hd(w).cz && Math.random() < .4 ? clozeQ(w) : meanQ(w));
    }
    let seq = 0;
    function start(src, arg) {
      const my = ++seq;
      Object.assign(Z, { mode: "load", src, arg: arg || null, again: false, away: false }); draw();
      build(src, arg).then(qs => { if (my !== seq || Z.mode !== "load") return; run(qs.filter(q => q.type === "clue" || q.choices.length === 4 && q.choices.every(Boolean)), false); })
        .catch(() => { if (my === seq) { Z.mode = "pick"; draw(); toast("문제를 만들지 못했어요. 인터넷 연결을 확인해 주세요"); } });
    }
    function run(qs, again) {
      if (!qs.length) { Z.mode = "pick"; draw(); toast("낼 수 있는 문제가 아직 없어요"); return; }
      Object.assign(Z, { mode: "q", qs, i: 0, res: null, picked: null, hint: false, again }); if (!again) Z.out = [];
      window.scrollTo(0, 0); draw();
    }
    // 틀린 문제를 다시: 보기 순서만 섞음
    const reshuffle = q => { if (q.type === "clue") return clueNew(q.w); const o = shuffle(q.choices.map((c, i) => i)); return { ...q, choices: o.map(i => q.choices[i]), ws: q.ws && o.map(i => q.ws[i]), ans: o.indexOf(q.ans) }; };

    function answer(kind, picked) {
      if (Z.mode !== "q" || Z.res) return;
      const q = Z.qs[Z.i], w = q.w;
      Z.res = kind; Z.picked = picked;
      if (Z.again) { if (kind === "ok") Z.out.filter(o => o.q.w === w).forEach(o => o.re = 1); }
      else {
        const o = { q, ok: kind === "ok", to: "" };
        if (!q.gap) {
          if (o.ok) { if (!q.hn) missHit(w); }
          else {
            const m = M[w], done = m && m.q === today();
            missAdd(w);
            if (srs[w]) { if (!done) { rate(w, 0); M[w].q = today(); local.set(MK, M); } o.to = chunkOf(w) ? "home" : ""; }
            else if (!wb[w]) { addWord(w, ""); o.to = "wb"; }
          }
        }
        Z.out.push(o);
        if (q.type === "clue") { const seen = local.get(CK, {}); seen[w] = Date.now(); local.set(CK, seen); }
      }
      window.scrollTo(0, 0); draw();
    }
    function next() {
      if (Z.mode !== "q" || !Z.res) return;
      Z.i++; Z.res = null; Z.picked = null; Z.hint = false;
      if (Z.i >= Z.qs.length) Z.mode = "done";
      window.scrollTo(0, 0); draw();
    }

    /* 단서로 맞히기: 답 확인과 글자 칸 */
    const cur = () => Z.qs[Z.i];
    function dist(a, b) { const d = [...Array(a.length + 1).keys()]; for (let j = 1; j <= b.length; j++) { let p = d[0]; d[0] = j; for (let i = 1; i <= a.length; i++) { const t = d[i]; d[i] = Math.min(d[i] + 1, d[i - 1] + 1, p + (a[i - 1] !== b[j - 1])); p = t; } } return d[a.length]; }
    function clueCheck(text) {
      const q = cur(), x = cx(q.w), t = text.trim().toLowerCase(); q.typed = text; if (!t) return;
      if (t === x.w) return answer("ok", null);
      const stem = t.replace(/(ing|ed|es|s)$/, "");
      if (x.alt.includes(t) || x.alt.includes(stem)) {
        q.typed = "";
        if (q.n < 3) { q.n = 3; q.msg = `'${t}'도 뜻이 통해요. ${x.w[0]}로 시작하는 다른 단어예요`; } else q.msg = `'${t}'도 뜻이 통해요. 여기서는 ${x.w.length}글자예요`;
      } else if (stem === x.w || t.replace(/(ing|ed|es|d|s)$/, "e") === x.w) q.msg = "거의 맞았어요. 끝을 떼고 기본형으로 써 보세요";
      else if (dist(t, x.w) <= (x.w.length > 7 ? 2 : 1)) q.msg = "거의 맞았어요. 철자만 다시 보세요";
      else { q.typed = ""; q.msg = q.n < 3 ? "그 단어는 아니에요. 단서를 하나 더 열어 볼까요?" : "그 단어는 아니에요. 글자 맞추기로 풀어도 돼요"; }
      draw(); const i = $("#cqIn"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
    }
    // sl[자리] = 글자판 번호, lk = 굳은 자리
    function clueTiles() {
      const q = cur(), w = q.w, ex = shuffle([..."aeiourstlncmpd"].filter(c => !w.includes(c))).slice(0, 2);
      q.had = q.n; q.n = 4; q.msg = "";
      do q.ti = shuffle([...w, ...ex]); while (q.ti.join("").includes(w));
      q.sl = Array(w.length).fill(null); q.lk = q.sl.map((_, i) => !i); q.sl[0] = q.ti.indexOf(w[0]); q.nw = -1;
      draw(); const e = $(".cq-end"); if (e) e.scrollIntoView({ block: "end" });
    }
    function cluePut() {
      const q = cur();
      if (q.sl.every(t => t != null)) {
        const t = q.sl.map(k => q.ti[k]); if (t.join("") === q.w) return answer("ok", null);
        let k = 0; while (t[k] === q.w[k]) k++;      // 앞에서부터 맞은 데까지는 남김
        q.sl = q.sl.map((v, i) => { if (i < k) q.lk[i] = true; return i < k || q.lk[i] ? v : null; });
        q.msg = `앞의 ${k}글자는 맞아요. 그다음부터 다시 해 보세요`;
      }
      draw();
    }
    function clueTile(i) { const q = cur(), at = q.sl.indexOf(null); if (q.sl.includes(i) || at < 0) return; q.sl[at] = i; q.msg = ""; q.nw = -1; cluePut(); }
    function clueDel() { const q = cur(); for (let i = q.sl.length; i--;) if (q.sl[i] != null && !q.lk[i]) { q.sl[i] = null; break; } q.msg = ""; q.nw = -1; draw(); }
    const canOne = q => q.lk.filter(v => !v).length > 2;     // 마지막 두 글자는 직접
    function clueOne() {
      const q = cur(); if (!canOne(q)) return;
      const open = q.sl.map((t, i) => i).filter(i => !q.lk[i]), un = open.filter(i => q.sl[i] == null), at = shuffle((un.length ? un : open).slice())[0], c = q.w[at];
      let k = q.ti.findIndex((t, j) => t === c && !q.sl.includes(j));
      if (k < 0) { const from = open.find(i => q.sl[i] != null && q.ti[q.sl[i]] === c); k = q.sl[from]; q.sl[from] = null; }
      q.sl[at] = k; q.lk[at] = true; q.hn++; q.nw = at; q.msg = canOne(q) ? "" : "남은 두 글자는 직접 채워 보세요"; cluePut();
    }
    const cluePc = x => `<div class="cq-pc">${x.parts.split(" + ").map(esc).join("<i>+</i>")}</div>`;
    function clueHtmlQ(q, top) {
      const x = cx(q.w), four = q.n === 4, card = (t, h) => `<section class="hd-card cq"><small>${t}</small>${h}</section>`;
      const c = [card("뜻과 문장", `<div class="cq-ko">${esc(x.ko)}</div><div class="cq-sent" lang="en">${esc(x.sent)}</div><div class="cq-tr">${esc(x.tr)}</div>`)];
      if ((four ? q.had : q.n) > 1) c.push(card("단어 속에 든 뜻", cluePc(x) + `<div class="cq-kin">같은 조각이 든 단어${x.kin.map(k => { const s = k.indexOf(" "); return `<div><b lang="en">${esc(k.slice(0, s))}</b><span>${esc(k.slice(s + 1))}</span></div>`; }).join("")}</div>`));
      if (q.n === 3) c.push(card("첫 글자와 글자 수", `<div class="cq-let" aria-label="${x.w[0]}로 시작하는 ${x.w.length}글자">${x.w[0]} ${"_ ".repeat(x.w.length - 1).trim()}</div>`));
      if (four) c.push(card("글자를 눌러 채우세요", `<div class="cq-sl" lang="en">${[...x.w].map((_, i) => `<i class="${q.sl[i] != null ? "on" : ""} ${q.lk[i] ? "fix" : ""} ${q.nw === i ? "pop" : ""}">${q.sl[i] != null ? q.ti[q.sl[i]] : ""}</i>`).join("")}</div>`));
      const msg = `<div class="cq-msg" role="status">${esc(q.msg)}</div>`;
      return `<div class="hq pq">${top}<div class="hq-lab cq-lab">${Z.i || Z.again || q.n > 1 ? "어떤 단어일까요?" : "떠오르면 쓰고, 모르면 단서를 더 열어 보세요"}</div>${c.join("")}
        ${four ? `<div class="cq-ti" lang="en">${q.ti.map((l, i) => `<button data-q="tile" data-i="${i}" ${q.sl.includes(i) ? "disabled" : ""}>${l}</button>`).join("")}</div>${msg}
          <div class="cq-two"><button data-q="one" ${canOne(q) ? "" : "disabled"}>한 글자 보기</button><button data-q="del" ${q.sl.some((t, i) => t != null && !q.lk[i]) ? "" : "disabled"}>지우기</button></div>`
        : `<form class="hq-type" data-q-form="1"><input id="cqIn" lang="en" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="영어로 쓰기" aria-label="영어로 쓰기" value="${esc(q.typed)}"><button class="btn">확인</button></form>${msg}
          <div class="cq-two">${q.n < 3 ? `<button data-q="clue">단서 하나 더</button>` : ""}<button data-q="tiles">글자 맞추기</button></div>`}
        <div class="hq-two cq-end"><button class="hq-idk" data-q="idk">몰라요</button></div></div>`;
    }
    function clueHtmlA(q, top) {
      const x = cx(q.w), ok = Z.res === "ok";
      const how = !ok ? "" : q.n === 4 ? (q.hn ? `글자 ${q.hn}개를 보고 완성했어요` : "글자를 맞춰 완성했어요") : ["", "첫 단서", "두 번째 단서", "세 번째 단서"][q.n] + "에서 떠올렸어요";
      return `<div class="hq pq">${top}<div class="hq-res" role="status">${ok ? `<div class="hq-verdict ok">${ic("check")}맞았어요</div>` : `<div class="hq-verdict idk">괜찮아요. 지금 알면 돼요</div>`}
        <div class="w" lang="en">${esc(x.w)}</div><div class="m"><span>${esc(x.ko)}</span>${sayBtn(x.w)}</div>${how ? `<div class="hq-yours">${how}</div>` : ""}</div>
        <section class="hd-card hq-story" data-ctx="">${cluePc(x)}<p>${esc(x.aha)}</p>
          <div class="hq-ex cq-ex"><p><span lang="en">${rich(x.sent.replace("_____", x.w), x.w)}</span><small>${esc(x.tr)}</small></p>${sayBtn(x.sent.replace("_____", x.w), "예문 듣기")}</div>
          <button class="linkbtn" data-q="detail" data-w="${esc(x.w)}">자세히 보기${ic("next")}</button></section></div>` + foot(`<button data-q="next">다음</button>`);
    }

    /* 화면 */
    const data = q => { const d = hd(q.w) || {}; return { ...d, q: qOf(q.w) || "", pos: posOf(q.w) || "", ex: q.type === "cloze" ? [q.ex] : d.ex || [] }; };
    const bar = right => qTop(Math.round((Z.i + (Z.res ? 1 : 0)) / Z.qs.length * 100), right, "x").replace("data-h", "data-q");
    function qHtml() {
      const q = Z.qs[Z.i], top = bar(`${Z.again ? "한 번 더 " : ""}${Z.i + 1} / ${Z.qs.length}`);
      if (q.type === "clue") return Z.res ? clueHtmlA(q, top) : clueHtmlQ(q, top);
      if (!Z.res) return `<div class="hq pq">${top}
        ${q.type === "mean" ? `<div class="hq-lab">뜻 고르기</div>${promptHtml(q, data(q))}`
          : `<div class="hq-lab">${q.book ? "책 속 문장" : "빈칸 채우기"}${q.form && q.form.toLowerCase() !== q.w ? " · 기본형으로 골라요" : ""}</div>
            <div class="hq-prompt"><div class="hq-sent" lang="en">${esc(q.sent)}</div>${q.ko ? `<div class="hq-sent-ko">${esc(q.ko)}</div>` : Z.hint ? `<div class="hq-sent-ko">${esc(qOf(q.w))}</div>` : `<button class="pq-hint" data-q="hint">뜻 보기</button>`}</div>`}
        ${choicesHtml(q, "pick").replace(/data-h=/g, "data-q=").replace("hd-choices\"", `hd-choices"${q.type === "mean" ? "" : ' lang="en"'}`)}
        <div class="hq-two"><button class="hq-idk" data-q="idk">몰라요</button></div></div>`;
      const d = data(q), ok = Z.res === "ok", pick = Z.picked;
      const v = ok ? `<div class="hq-verdict ok">${ic("check")}맞았어요</div>` : Z.res === "idk" ? `<div class="hq-verdict idk">괜찮아요. 지금 알면 돼요</div>` : `<div class="hq-verdict no">아쉬워요</div>`;
      const mine = Z.res === "no" ? `<div class="hq-yours">내가 고른 답: ${esc(q.choices[pick])}${q.ws ? ` (${esc(q.ws[pick])})` : qOf(q.choices[pick]) && !q.gap ? ` (${esc(qOf(q.choices[pick]))})` : ""}</div>` : "";
      const ex = d.ex[0], story = q.gap || !d.aha
        ? (ex ? `<section class="hd-card hq-story" data-ctx=""><div class="hq-ex" style="border:0;margin:0;padding:0" lang="en">${rich(ex[0], q.w)}${ex[1] ? `<small lang="ko">${esc(ex[1])}</small>` : ""}</div></section>` : "")
        : storyHtml(d, q.w).replace('<small lang="ko"></small>', "").replace('data-h="detail"', 'data-q="detail" data-w="' + esc(q.w) + '"');
      return `<div class="hq pq">${top}<div class="hq-res" role="status">${v}<div class="w" lang="en">${esc(q.w)}</div><div class="m"><span>${esc(d.q)}</span>${sayBtn(q.w)}</div>${mine}</div>
        ${story}${q.bt ? `<p class="pq-book">${esc(q.bt)}</p>` : ""}</div>` + foot(`<button data-q="next">다음</button>`);
    }
    function doneHtml() {
      const n = Z.out.length, ok = Z.out.filter(o => o.ok).length, miss = Z.out.filter(o => !o.ok), bad = miss.filter(o => !o.re);
      const uh = miss.filter(o => o.to === "home").length, uw = miss.filter(o => o.to === "wb").length;
      const note = [uh ? `배우던 단어 ${uh}개는 내일 홈에 다시 나와요.` : "", uw ? `처음 보는 단어 ${uw}개는 단어장에 담았어요.` : ""].filter(Boolean).join("<br>");
      return `<div class="hd hd-done pq"><h2>${n}개 중 ${ok}개<br>맞혔어요</h2>
        ${bad.length ? `<p class="hd-stat">다시 볼 단어 ${bad.length}개</p><div class="pq-list">${bad.map(o => `<button data-q="detail" data-w="${esc(o.q.w)}"><span><b lang="en">${esc(o.q.w)}</b><span class="m">${esc(qOf(o.q.w))}</span></span>${ic("next")}</button>`).join("")}</div>` : `<p class="hd-stat">${miss.length ? "틀린 단어도 다시 풀어 모두 맞혔어요." : "모두 알고 있어요."}</p>`}${note ? `<p class="hd-note">${note}</p>` : ""}</div>`
        + foot(`<button class="g" data-q="end">끝내기</button>${bad.length ? `<button class="wide" data-q="again">틀린 것만 다시</button>` : `<button class="wide" data-q="new">${Z.src === "clue" ? CN + "개 더" : Z.src === "lv" || Z.src === "gap" ? N + "개 더" : "한 번 더"}</button>`}`);
    }
    function draw() {
      const box = el(); if (!box) return;
      document.body.classList.toggle("hq-on", S.tab === "quiz" && (Z.mode === "q" || Z.mode === "done"));
      if (!VOCAB.lite) { box.innerHTML = `<div class="panel empty">단어 불러오는 중…</div>`; setTimeout(() => { if (S.tab === "quiz" && VOCAB.lite) draw(); else if (S.tab === "quiz") setTimeout(draw, 700); }, 500); return; }
      box.innerHTML = Z.mode === "load" ? `<div class="panel empty">문제 준비 중…</div>` : Z.mode === "q" ? qHtml() : Z.mode === "done" ? doneHtml() : pickHtml();
    }
    function open() {          // 탭을 눌러 들어옴. '자세히 보기'로 나갔다 돌아온 때만 풀던 자리로
      if (Z.away && (Z.mode === "q" || Z.mode === "done")) Z.away = false; else { Z.mode = "pick"; Z.away = false; seq++; }
      draw();
    }
    function back() { if (Z.mode === "pick") return false; Z.mode = "pick"; seq++; draw(); window.scrollTo(0, 0); return true; }
    function key(ev) {
      if (Z.mode === "q" && !Z.res && cur().type === "clue") {
        const q = cur(); if (q.n !== 4 || ev.ctrlKey || ev.metaKey || ev.altKey) return;
        if (/^[a-z]$/i.test(ev.key)) { const i = q.ti.findIndex((c, k) => c === ev.key.toLowerCase() && !q.sl.includes(k)); if (i >= 0) clueTile(i); }
        else if (ev.key === "Backspace") clueDel();
        return;
      }
      if (Z.mode === "q" && !Z.res && /^[1-4]$/.test(ev.key)) { const i = +ev.key - 1; answer(i === Z.qs[Z.i].ans ? "ok" : "no", i); }
      else if (Z.mode === "q" && Z.res && ev.key === "Enter" && !ev.repeat && !(ev.target.closest && ev.target.closest("button"))) next();
    }
    document.addEventListener("click", ev => {
      const b = ev.target.closest("[data-q]"); if (!b || !b.closest("#view-quiz")) return;
      const a = b.dataset.q;
      if ($("#cqIn") && Z.mode === "q" && !Z.res) cur().typed = $("#cqIn").value;
      if (a === "go") start(b.dataset.s, b.dataset.v);
      else if (a === "more") setTimeout(() => { const d = $(".pq-more"); Z.more = !!(d && d.open); }, 0);
      else if (a === "pick") { const i = +b.dataset.i; answer(i === Z.qs[Z.i].ans ? "ok" : "no", i); }
      else if (a === "idk") answer("idk", null);
      else if (a === "clue") { cur().n++; cur().msg = ""; draw(); }
      else if (a === "tiles") clueTiles();
      else if (a === "tile") clueTile(+b.dataset.i);
      else if (a === "del") clueDel();
      else if (a === "one") clueOne();
      else if (a === "hint") { Z.hint = true; draw(); }
      else if (a === "next") next();
      else if (a === "x" || a === "end") back();
      else if (a === "again") run(shuffle(Z.out.filter(o => !o.ok && !o.re).map(o => reshuffle(o.q))), true);
      else if (a === "new") start(Z.src, Z.arg);
      else if (a === "detail") { Z.away = true; document.body.classList.remove("hq-on"); openFromQ("quiz", b.dataset.w); }
    }, true);
    document.addEventListener("submit", ev => { if (ev.target.dataset && ev.target.dataset.qForm) { ev.preventDefault(); if (Z.mode === "q" && !Z.res) clueCheck($("#cqIn").value); } });
    return { open, start, back, key, state: () => Z, miss: () => M };
  })();

  /* ---------- 이벤트 ---------- */
  document.addEventListener("click", ev => {
    const el = ev.target.closest("[data-h]");
    if (!el || !el.closest("#view-home,#setLearn")) return;
    const a = el.dataset.h, v = el.dataset.v;
    if (a === "plan") { H.plan = v || null; H.ask = H.ask || {}; if (v) H.ask.planDone = Date.now(); else H.remind = false; save(); render(); Remind.sync(); return; }
    if (a === "remind") { Remind.toggle(); return; }
    if (a === "t-ask" && V.mode !== "tut") { H.ask = H.ask || {}; H.ask[v] = Date.now(); if (v === "plan") V.planOpen = false; save(); render(); return; }
    if (a.startsWith("t-") && a !== "t-again" && a !== "t-linex") { Tut.click(a, el); return; }
    if (a === "t-again") { Tut.start(true); return; }
    if (a === "t-linex") { H.tutLineX = 1; save(); render(); return; }
    if (a === "start") { V.mode = "q"; nextQ(); }
    else if (a === "tstart") { const w = teaserWord(); if (!w) { V.mode = "q"; nextQ(); return; } V.q = teaserQ(w); V.picked = null; V.typed = ""; V.result = null; V.mode = "q"; V.t0 = Date.now(); window.scrollTo(0, 0); renderQ(); }
    else if (a === "pick") { const i = +el.dataset.i; answer(i === V.q.ans ? "ok" : "no", i); }
    else if (a === "idk") answer("idk", null);
    else if (a === "already") already();
    else if (a === "conf") conf(+v);
    else if (a === "next") nextQ();
    else if (a === "quit") { V.mode = "home"; render(); }
    else if (a === "home" || a === "summary") { V.planOpen = false; V.mode = a === "summary" ? "done" : "home"; render(); }
    else if (a === "detail") { const w = V.q.w; document.body.classList.remove("hq-on"); openFromQ("home", w); }
    else if (a === "eb") { EB.from = "home"; setTab("ebook"); openBookById(v); }
    else if (a === "hl") HL.go(v, +el.dataset.i, "home");
    else if (a === "lv") { H.level = v; save(); render(); }
    else if (a === "nn") { H.dayN = +v; save(); render(); }
    else if (a === "rebuild") { buildSet(); render(); }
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


  return { render, renderSet, saved: () => Tut.saved(), books() { const e = $("#hbOne"); if (e && V.mode === "home") e.outerHTML = bookSec(); }, basic: w => BASIC.has(w), fresh() { V.hl = undefined; }, prepare, back, tutorial: () => Tut.start(true), quiz: Quiz, rate, qOf, state: () => H, dayKey, today };
})();
