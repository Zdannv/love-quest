// Game-game Main Bareng. Tiap game dapet `ctx` dari main.js:
//   ctx.seed, ctx.me {role, name, face, emoji}, ctx.peer {role, name, face, emoji},
//   ctx.send(type, data), ctx.on(type, fn) → fungsi buat berhenti dengerin, ctx.params (isi dari game biasa)
// Dua HP pakai seed yang sama, jadi urutan soal / kartu / kepingan sama persis.
import { CONFIG } from './config.js';
import { COOP_LEVELS } from './games/coop.js';
import { lazyStart, denganLatar } from './game-loader.js';
const startFly = lazyStart('fly');
const startPop = lazyStart('pop');
const startCatch = lazyStart('catch');
const startStack = lazyStart('stack');
const startThrow = lazyStart('throw');
const startRace = lazyStart('race');
const startFight = lazyStart('fight');
const startPenalty = lazyStart('penalty');
const startPillow = lazyStart('pillow');
const startSumo = lazyStart('sumo');
const startBalloon = lazyStart('balloon');
const startMath = lazyStart('math');
const startCook = lazyStart('cook');
const startBomb = lazyStart('bomb');
import { TEBAK as TEBAK_Q, SAMAAN as SAMAAN_Q, markQuestions } from './couple-questions.js';
import { esc } from './util.js';
import { DUEL_TYPES, SCORE_TYPES, recordDuo } from './duo-levels.js';

export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffleWith(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
const ava = (p) => (p.face ? `<img src="${esc(p.face)}" alt="">` : `<span>${p.emoji}</span>`);

// ---------- Terbang Balapan ----------
const LEBIH = 5;
function startFlyRace(stage, api, ctx) {
  let peerState = { y: 0.45, passed: 0, alive: true };
  let mine = null, lastSent = 0, shown = false;
  // Dia udah jatuh & kita masih terbang: cukup lewat 5 tiang lagi dari skor tertinggi, langsung menang (nggak perlu nunggu jatuh)
  let batas = null, kini = 0;
  const offs = [ctx.on('fly', (d) => { peerState = d; if (!d.alive && batas == null && !mine) batas = Math.max(d.passed, kini) + LEBIH; check(); }), ctx.on('fly-sem', () => race.terima?.())];
  function check() {
    if (shown || !mine || peerState.alive) return;
    shown = true;
    const a = mine.passed, b = peerState.passed;
    api.finish({
      win: a >= b, draw: a === b,
      icon: a > b ? '🏆' : a === b ? '🤝' : '🥈',
      title: a > b ? 'Kamu menang!' : a === b ? 'Seri, kompak banget!' : `${ctx.peer.name} menang!`,
      detail: `Kamu lewat ${a} tiang · ${ctx.peer.name} lewat ${b} tiang`,
    });
  }
  const race = {
    name: ctx.peer.name, face: ctx.peer.face, emoji: ctx.peer.emoji,
    ghost: () => peerState, batas: () => batas, semangat: () => ctx.send('fly-sem', {}),
    tick(state, force) {
      kini = state.passed;
      const now = performance.now();
      if (!force && now - lastSent < 120) return;
      lastSent = now;
      ctx.send('fly', state);
    },
  };
  const game = startFly(stage, {
    ...ctx.params, target: 999, rng: seeded(ctx.seed), face: ctx.me.face, flyer: ctx.me.emoji, toon: toonOf(ctx.me.role), race,
  }, {
    ...api,
    finish: (r) => {
      mine = r;
      api.say(peerState.alive ? `Yahh jatuh! Liat ${ctx.peer.name} terbang yuk 👀` : 'Yuk liat hasilnya!', 'happy');
      check();
    },
  });
  return { destroy() { offs.forEach((f) => f()); game.destroy(); } };
}

// ---------- Tebak Pasangan / Samaan Yuk (soal dari couple-questions.js) ----------
const starsBy = (ratio, pass, two, three) => (ratio >= three ? 3 : ratio >= two ? 2 : ratio >= pass ? 1 : 0);

function startTebak(stage, api, ctx) {
  const lv = ctx.level?.params;
  const samaan = (ctx.level?.type || ctx.game) === 'samaan';
  const ROUNDS = lv?.rounds || 8;
  const bank = samaan ? SAMAAN_Q : TEBAK_Q;
  // Soal dipilih HP yang ngajak (biar nggak keulang) & dikirim bareng ajakan; kalau nggak ada, acak pakai seed
  const ids = (ctx.extra?.qs || []).filter((i) => bank[i]).slice(0, ROUNDS);
  if (ids.length < ROUNDS) ids.push(...shuffleWith(seeded(ctx.seed), bank.map((_, i) => i)).filter((i) => !ids.includes(i)).slice(0, ROUNDS - ids.length));
  markQuestions(samaan ? 'samaan' : 'tebak', ids);
  const qs = ids.map((i) => bank[i]);
  const answers = {}; // answers[r] = { pasangan: k, pengirim: k }
  let r = 0, score = 0, done = false, timer = 0;
  const box = document.createElement('div');
  box.className = 'quiz ol-tebak';
  stage.appendChild(box);
  const off = ctx.on('tebak', (d) => { (answers[d.r] ||= {})[ctx.peer.role] = d.k; if (d.r === r) maybeReveal(); });

  const subjectRole = (i) => (i % 2 === 0 ? 'pasangan' : 'pengirim');
  const person = (role) => (role === ctx.me.role ? ctx.me : ctx.peer);

  function render() {
    const [q, opts] = qs[r];
    const subj = person(subjectRole(r));
    const iAmSubject = subj === ctx.me;
    api.setStats(`❓ ${r + 1}/${ROUNDS} · 💞 Kompak ${score}`);
    const who = samaan
      ? `<span class="ol-mini">${ava(ctx.me)}</span>Tanpa ngobrol, pilih yang sama!<span class="ol-mini">${ava(ctx.peer)}</span>`
      : `<span class="ol-mini">${ava(subj)}</span>${iAmSubject ? 'Jawab tentang kamu' : `Tebak jawaban ${esc(subj.name)}`}`;
    box.innerHTML = `
      <div class="quiz-card">
        <div class="ol-tebak-who">${who}</div>
        <div class="quiz-q">${esc(!samaan && !iAmSubject ? q.replace(/\baku\b/gi, subj.name) : q)}?</div>
        <div class="quiz-opts">${opts.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>
        <div class="quiz-fb" aria-live="polite"></div>
      </div>`;
  }
  box.addEventListener('click', (e) => {
    const b = e.target.closest('.opt');
    if (!b || done || answers[r]?.[ctx.me.role] != null) return;
    const k = +b.dataset.k;
    (answers[r] ||= {})[ctx.me.role] = k;
    b.classList.add('picked');
    box.querySelectorAll('.opt').forEach((x) => (x.disabled = true));
    api.sfx('click');
    ctx.send('tebak', { r, k });
    box.querySelector('.quiz-fb').textContent = `Nunggu ${ctx.peer.name} jawab… 👀`;
    maybeReveal();
  });
  function maybeReveal() {
    const a = answers[r];
    if (!a || a.pasangan == null || a.pengirim == null) return;
    const subjRole = subjectRole(r);
    const truth = samaan ? a[ctx.peer.role] : a[subjRole];
    const guess = samaan ? a[ctx.me.role] : a[subjRole === 'pasangan' ? 'pengirim' : 'pasangan'];
    const ok = truth === guess;
    if (ok) score++;
    const btns = box.querySelectorAll('.opt');
    btns[truth]?.classList.add('right');
    if (!ok) btns[guess]?.classList.add('wrong');
    const fb = box.querySelector('.quiz-fb');
    fb.textContent = samaan
      ? (ok ? 'Samaan! Sehati banget 💞' : `Beda! ${ctx.peer.name} milih ${qs[r][1][truth]}`)
      : (ok ? 'Kompak! Tebakannya bener 💞' : `Meleset! Jawaban ${person(subjRole).name}: ${qs[r][1][truth]}`);
    fb.className = `quiz-fb ${ok ? 'ok' : 'nope'}`;
    api.sfx(ok ? 'good' : 'bad');
    api.setStats(`❓ ${r + 1}/${ROUNDS} · 💞 Kompak ${score}`);
    timer = setTimeout(() => {
      r++;
      if (r < ROUNDS) render();
      else finish();
    }, 2300);
  }
  function finish() {
    done = true;
    if (lv) {
      const ratio = score / ROUNDS;
      const stars = starsBy(ratio, lv.pass, lv.pass + 0.2, lv.pass + 0.4);
      api.finish({ win: stars > 0, stars, icon: stars ? '💞' : '🤭', title: `${samaan ? 'Samaan' : 'Kompak'} ${score}/${ROUNDS}`,
        detail: stars ? (stars === 3 ? 'Sehati parah! 💍' : 'Kompak! Lanjut ke level berikutnya 💞') : `Butuh minimal ${Math.ceil(ROUNDS * lv.pass)} yang cocok, coba lagi yuk 🤭` });
      return;
    }
    const label = score >= 7 ? 'Jodoh banget ini mah 💍' : score >= 5 ? 'Kompak parah! 💞' : score >= 3 ? (samaan ? 'Lumayan sehati lah ya 😆' : 'Lumayan kenal lah ya 😆') : 'Kayaknya perlu lebih sering ngobrol nih 🤭';
    api.finish({ win: true, score, icon: score >= 5 ? '💞' : '🤭', title: `${samaan ? 'Samaan' : 'Kompak'} ${score}/${ROUNDS}`, detail: label });
  }
  render();
  return { destroy() { done = true; off(); clearTimeout(timer); } };
}

// ---------- Puzzle Bareng ----------
function startPuzzleTogether(stage, api, ctx) {
  const lv = ctx.level?.params;
  const tier = ctx.extra?.tier || 0; // main bebas: kepingannya nambah tiap main lagi
  const n = lv?.size || [3, 4, 4, 5][Math.min(3, tier)], total = n * n;
  if (!lv && tier) api.say(`Ronde ${tier + 1}: puzzle ${n}×${n}, makin susah! 🧩`, 'happy');
  const rng = seeded(ctx.seed);
  let order;
  do { order = shuffleWith(rng, [...Array(total).keys()]); } while (order.every((v, i) => v === i));
  const p = ctx.params;
  const wrap = document.createElement('div');
  wrap.className = 'puzzle-wrap';
  wrap.style.setProperty('--ar', p.aspect || '3 / 4');
  wrap.innerHTML = `<div class="puzzle-board" style="--n:${n}"></div>`;
  stage.appendChild(wrap);
  const board = wrap.querySelector('.puzzle-board');
  const bgPos = (piece) => `${((piece % n) / (n - 1)) * 100}% ${(Math.floor(piece / n) / (n - 1)) * 100}%`;
  const slots = [...Array(total)].map((_, pos) => {
    const t = document.createElement('button');
    t.className = 'tile';
    t.style.backgroundImage = `url("${p.image}")`;
    t.style.backgroundSize = `${n * 100}% ${n * 100}%`;
    t.dataset.pos = pos;
    board.appendChild(t);
    return t;
  });
  let sel = -1, peerSel = -1, moves = 0, done = false;
  const t0 = performance.now();
  let tick = 0;
  if (lv) {
    tick = setInterval(() => {
      if (done) return;
      const left = lv.time - (performance.now() - t0) / 1000;
      if (left <= 0) {
        done = true;
        clearInterval(tick);
        api.finish({ win: false, stars: 0, icon: '⏰', title: 'Waktunya habis', detail: 'Hampir! Coba lagi, bagi tugas biar cepet 💪' });
      }
      paint();
    }, 500);
  }
  function paint() {
    slots.forEach((t, pos) => {
      t.style.backgroundPosition = bgPos(order[pos]);
      t.classList.toggle('ok', order[pos] === pos);
      t.classList.toggle('sel', pos === sel);
      t.classList.toggle('peer-sel', pos === peerSel);
    });
    const left = lv ? ` · ⏱ ${Math.max(0, Math.ceil(lv.time - (performance.now() - t0) / 1000))}s` : '';
    api.setStats(`🧩 ${order.filter((v, i) => v === i).length}/${total} pas · 👆 ${moves}${left}`);
  }
  function check() {
    if (done || !order.every((v, i) => v === i)) return;
    done = true;
    board.classList.add('solved');
    clearInterval(tick);
    const secs = Math.round((performance.now() - t0) / 1000);
    const stars = lv ? starsBy(1 - secs / lv.time, 0, 0.3, 0.6) || 1 : undefined;
    setTimeout(() => api.finish({ win: true, stars, secs, icon: '🧩', title: 'Fotonya utuh lagi!', detail: `Kalian beresin bareng dalam ${secs} detik, ${moves} langkah 💞` }), 600);
  }
  board.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('.tile');
    if (!t || done) return;
    e.preventDefault();
    const pos = +t.dataset.pos;
    if (sel < 0) { sel = pos; api.sfx('flip'); ctx.send('pz-sel', { pos }); paint(); return; }
    if (sel === pos) { sel = -1; ctx.send('pz-sel', { pos: -1 }); paint(); return; }
    [order[sel], order[pos]] = [order[pos], order[sel]];
    moves++;
    api.sfx(order[pos] === pos || order[sel] === sel ? 'good' : 'pop');
    sel = -1;
    ctx.send('pz-state', { order, moves });
    paint();
    check();
  });
  const offs = [
    ctx.on('pz-sel', (d) => { peerSel = d.pos; paint(); }),
    ctx.on('pz-state', (d) => { order = d.order; moves = Math.max(moves, d.moves); peerSel = -1; if (sel >= 0 && order[sel] == null) sel = -1; api.sfx('pop'); paint(); check(); }),
  ];
  api.say(`Susun fotonya bareng ${ctx.peer.name}! Kepingan yang lagi dia pilih warnanya ungu 💜`, 'happy');
  paint();
  return { destroy() { done = true; clearInterval(tick); offs.forEach((f) => f()); } };
}

// Banner giliran buat game kartu gantian: jelas siapa yang lagi jalan
function turnBanner(stage, grid) {
  const el = document.createElement('div');
  el.className = 'ol-turn';
  const wrap = document.createElement('div');
  wrap.className = 'ol-cardwrap';
  stage.insertBefore(wrap, grid);
  wrap.append(el, grid);
  return (mine, peerName, extra = '') => {
    el.classList.toggle('mine', mine);
    el.innerHTML = mine
      ? `<b>Giliran kamu!</b><span>Buka 2 kartu 👆${extra}</span>`
      : `<b>Giliran ${esc(peerName)}</b><span>Tunggu dia buka 2 kartu dulu yaa ⏳${extra}</span>`;
  };
}

// ---------- Kartu Kembar Gantian ----------
function startMemoryTurns(stage, api, ctx) {
  const tier = ctx.extra?.tier || 0; // main bebas: tiap main lagi kartunya nambah
  const pairs = Math.min(10, 6 + tier, ctx.params.emojis.length + Math.min(3, (ctx.params.photos || []).length));
  if (tier) api.say(`Ronde ${tier + 1}: ${pairs} pasang kartu, makin banyak! 🃏`, 'happy');
  const rng = seeded(ctx.seed);
  const photos = (ctx.params.photos || []).slice(0, 3).map((s) => `img:${s}`);
  const icons = [...photos, ...shuffleWith(rng, [...ctx.params.emojis]).slice(0, pairs - photos.length)];
  const deck = shuffleWith(rng, [...icons, ...icons]);
  const grid = document.createElement('div');
  grid.className = 'memory-grid';
  grid.style.setProperty('--cols', 4);
  grid.style.setProperty('--ratio', (3 * 1.2) / 4);
  deck.forEach((em, i) => {
    const card = document.createElement('button');
    card.className = 'card';
    card.dataset.i = i;
    card.innerHTML = `<span class="card-inner"><span class="face back">💗</span><span class="face front">${em.startsWith('img:') ? `<img class="card-photo" src="${esc(em.slice(4))}" alt="">` : em}</span></span>`;
    grid.appendChild(card);
  });
  stage.appendChild(grid);
  const banner = turnBanner(stage, grid);
  const cards = [...grid.children];
  const score = { pasangan: 0, pengirim: 0 };
  let turn = 'pasangan', open = [], lock = false, matched = 0, done = false, timer = 0;
  const person = (role) => (role === ctx.me.role ? ctx.me : ctx.peer);
  function stats() {
    api.setStats(`Kamu ${score[ctx.me.role]} · ${ctx.peer.name} ${score[ctx.peer.role]}`);
    grid.classList.toggle('not-my-turn', turn !== ctx.me.role);
    banner(turn === ctx.me.role, ctx.peer.name);
  }
  function flip(i) {
    const c = cards[i];
    if (done || lock || open.includes(i) || c.classList.contains('matched')) return false;
    c.classList.add('flipped');
    api.sfx('flip');
    open.push(i);
    if (open.length === 2) {
      const [a, b] = open;
      if (deck[a] === deck[b]) {
        cards[a].classList.add('matched');
        cards[b].classList.add('matched');
        score[turn]++;
        matched++;
        open = [];
        api.sfx('good');
        if (matched === pairs) end();
      } else {
        lock = true;
        timer = setTimeout(() => {
          cards[a].classList.remove('flipped');
          cards[b].classList.remove('flipped');
          open = [];
          lock = false;
          turn = turn === 'pasangan' ? 'pengirim' : 'pasangan';
          if (turn === ctx.me.role) api.say('Giliran kamu! 👆', 'happy');
          stats();
        }, 900);
      }
    }
    stats();
    return true;
  }
  grid.addEventListener('click', (e) => {
    const c = e.target.closest('.card');
    if (!c) return;
    if (turn !== ctx.me.role) { nudge(); return; }
    const i = +c.dataset.i;
    if (flip(i)) ctx.send('mm-flip', { i });
  });
  const off = ctx.on('mm-flip', (d) => flip(d.i));
  let nudgeT = 0;
  function nudge() {
    if (performance.now() - nudgeT < 1200) return;
    nudgeT = performance.now();
    api.sfx('bad');
    api.say(`Sabar, sekarang giliran ${ctx.peer.name} 😆 nanti gantian`, 'happy');
  }
  function end() {
    done = true;
    const a = score[ctx.me.role], b = score[ctx.peer.role];
    setTimeout(() => api.finish({
      win: a >= b, draw: a === b, icon: a > b ? '🏆' : a === b ? '🤝' : '🥈',
      title: a > b ? 'Kamu menang!' : a === b ? 'Seri!' : `${ctx.peer.name} menang!`,
      detail: `Kamu ${a} pasang · ${ctx.peer.name} ${b} pasang`,
    }), 500);
  }
  api.say(`Main gantian: buka 2 kartu. Kalau kembar, poin buat kamu & jalan lagi. Kalau beda, ganti giliran. ${turn === ctx.me.role ? 'Kamu duluan! 👆' : `${person(turn).name} duluan.`}`, 'happy');
  stats();
  return { destroy() { done = true; off(); clearTimeout(timer); } };
}

// ---------- Level: Terbang Berdua (tiang kalian dijumlah) ----------
function startFlyCoop(stage, api, ctx) {
  const lv = ctx.level.params;
  let peerState = { y: 0.45, passed: 0, alive: true };
  let mine = null, lastSent = 0, shown = false;
  const offs = [ctx.on('fly', (d) => { peerState = d; check(); }), ctx.on('fly-sem', () => race.terima?.())];
  // Salah satu jatuh: yang satunya lanjut sampai ⭐⭐⭐ kekejar, terus langsung beres
  const batas = () => (peerState.alive || mine ? null : Math.max(1, Math.ceil(lv.target * 1.6) - peerState.passed));
  function check() {
    if (shown || !mine || peerState.alive) return;
    shown = true;
    const total = mine.passed + peerState.passed;
    const stars = starsBy(total / lv.target, 1, 1.3, 1.6);
    api.finish({
      win: stars > 0, stars, icon: stars ? '🕊️' : '😵',
      title: stars ? `Berdua lewat ${total} tiang!` : `Baru ${total} dari ${lv.target} tiang`,
      detail: `Kamu ${mine.passed} · ${ctx.peer.name} ${peerState.passed}${stars ? '' : ' · coba lagi, pasti bisa!'}`,
    });
  }
  const race = {
    name: ctx.peer.name, face: ctx.peer.face, emoji: ctx.peer.emoji, coopTarget: lv.target,
    ghost: () => peerState, batas, semangat: () => ctx.send('fly-sem', {}),
    tick(state, force) {
      const now = performance.now();
      if (!force && now - lastSent < 120) return;
      lastSent = now;
      ctx.send('fly', state);
    },
  };
  const game = startFly(stage, {
    ...ctx.params, ...lv, target: 999, rng: seeded(ctx.seed), face: ctx.me.face, flyer: ctx.me.emoji, toon: toonOf(ctx.me.role), race,
  }, {
    ...api,
    finish: (r) => {
      mine = r;
      api.say(peerState.alive ? `Yahh jatuh! ${ctx.peer.name} masih terbang, semangatin 📣` : 'Yuk liat hasilnya!', 'happy');
      check();
    },
  });
  api.say(`Lewatin ${lv.target} tiang berdua! Tiang kalian dijumlah 💞`, 'happy');
  return { destroy() { offs.forEach((f) => f()); game.destroy(); } };
}

// ---------- Level: Cari yang Beda (siapa cepet dia dapet, skornya berdua) ----------
const ODD_PAIRS = [['🐱', '😺'], ['💗', '💖'], ['🌸', '🌺'], ['🍓', '🍒'], ['🐶', '🐕'], ['⭐', '🌟'], ['🍩', '🍪'], ['🐰', '🐇'], ['🌙', '🌛'], ['🧁', '🍰'], ['🐻', '🧸'], ['🍊', '🍑']];
function startOddCoop(stage, api, ctx) {
  const lv = ctx.lv, duel = !ctx.level; // tanpa level (Main Terus): adu banyak-banyakan nemu
  const rng = seeded(ctx.seed);
  const rounds = [...Array(lv.rounds)].map(() => {
    const [a, b] = ODD_PAIRS[Math.floor(rng() * ODD_PAIRS.length)];
    const flip = rng() < 0.5;
    return { base: flip ? b : a, odd: flip ? a : b, at: Math.floor(rng() * lv.size * lv.size) };
  });
  const wrap = document.createElement('div');
  wrap.className = 'odd-wrap';
  wrap.innerHTML = `<div class="odd-grid" style="--n:${lv.size}"></div>`;
  stage.appendChild(wrap);
  const grid = wrap.querySelector('.odd-grid');
  let r = 0, penalty = 0, done = false, mineHits = 0, beku = 0;
  const siapa = [], papan = duel ? papanDuel(stage, ctx) : null; // siapa[ronde] = { aku, ms }: kalau tap-nya nyaris barengan, yang lebih cepet yang dapet
  let mulaiR = performance.now();
  const hitung = () => { const a = siapa.filter((x) => x?.aku).length, b = siapa.filter((x) => x && !x.aku).length; mineHits = a; papan?.tulis(a, b); return [a, b]; };
  const t0 = performance.now();
  const left = () => lv.time - penalty - (performance.now() - t0) / 1000;
  function render() {
    const R = rounds[r]; mulaiR = performance.now();
    grid.innerHTML = [...Array(lv.size * lv.size)].map((_, i) => `<button class="odd-cell" data-i="${i}">${i === R.at ? R.odd : R.base}</button>`).join('');
  }
  function stats() { api.setStats(`🔍 ${r}/${lv.rounds} · ⏱ ${Math.max(0, Math.ceil(left()))}s`); }
  function next(byMe, ms) {
    siapa[r] = { aku: byMe, ms }; hitung();
    api.sfx('good');
    grid.querySelector(`[data-i="${rounds[r].at}"]`)?.classList.add('found');
    r++;
    stats();
    if (r >= lv.rounds) return end(true);
    setTimeout(() => { if (!done) render(); }, 250);
  }
  grid.addEventListener('pointerdown', (e) => {
    const c = e.target.closest('.odd-cell');
    if (!c || done) return;
    e.preventDefault();
    const i = +c.dataset.i;
    if (performance.now() < beku) return;
    if (i === rounds[r].at) { const ms = Math.round(performance.now() - mulaiR); ctx.send('odd-hit', { r, ms }); next(true, ms); }
    else if (duel) { beku = performance.now() + 1500; api.sfx('bad'); c.classList.add('nope'); grid.classList.add('beku'); setTimeout(() => grid.classList.remove('beku'), 1500); }
    else { penalty += 2; api.sfx('bad'); c.classList.add('nope'); ctx.send('odd-miss', {}); stats(); }
  });
  const offs = [
    ctx.on('odd-hit', (d) => {
      if (!done && d.r === r) { next(false, d.ms || 0); return; }
      const w = siapa[d.r]; if (!w?.aku || !duel) return; // dua-duanya nemu ronde yang sama
      if (d.ms < w.ms || (d.ms === w.ms && ctx.peer.role === 'pasangan')) { siapa[d.r] = { aku: false, ms: d.ms }; hitung(); }
    }),
    ctx.on('odd-miss', () => { penalty += 2; stats(); }),
  ];
  const iv = setInterval(() => { if (done) return; stats(); if (left() <= 0) end(false); }, 250);
  function end(win) {
    if (done) return;
    done = true;
    clearInterval(iv);
    if (duel) { setTimeout(() => { const [a, b] = hitung(); hasilDuel(api, ctx, a, b, 'ketemu'); }, 550); return; } // nunggu tap terakhir dia nyampe
    const stars = win ? (left() / lv.time >= 0.5 ? 3 : left() / lv.time >= 0.25 ? 2 : 1) : 0;
    api.finish({
      win, stars, icon: win ? '🔍' : '⏰',
      title: win ? 'Ketemu semua!' : 'Waktunya habis',
      detail: win ? `Kamu nemu ${mineHits}, ${ctx.peer.name} nemu ${lv.rounds - mineHits} 💞` : `Baru ${r} dari ${lv.rounds}. Salah tap ngurangin 2 detik lho!`,
    });
  }
  api.say(duel ? 'Cari 1 yang beda, duluin dia! Salah tap = beku sebentar' : 'Cari 1 yang beda! Siapa pun yang nemu, poinnya buat berdua 💞', 'happy');
  render();
  stats();
  return { destroy() { done = true; clearInterval(iv); offs.forEach((f) => f()); } };
}

// ---------- Level: Kartu Kembar Bareng (gantian, skornya berdua, gerakan terbatas) ----------
function startMemoryCoop(stage, api, ctx) {
  const lv = ctx.level.params;
  const pairs = lv.pairs;
  const limit = Math.round(pairs * 2.6);
  const rng = seeded(ctx.seed);
  const photos = (ctx.params.photos || []).slice(0, Math.ceil(pairs / 2)).map((s) => `img:${s}`);
  const icons = [...photos, ...shuffleWith(rng, [...ctx.params.emojis]).slice(0, pairs - photos.length)];
  const deck = shuffleWith(rng, [...icons, ...icons]);
  const grid = document.createElement('div');
  grid.className = 'memory-grid';
  const cols = 4;
  grid.style.setProperty('--cols', cols);
  grid.style.setProperty('--ratio', (Math.ceil(deck.length / cols) * 1.2) / cols);
  grid.innerHTML = deck.map((em, i) => `<button class="card" data-i="${i}"><span class="card-inner"><span class="face back">💗</span><span class="face front">${em.startsWith('img:') ? `<img class="card-photo" src="${esc(em.slice(4))}" alt="">` : em}</span></span></button>`).join('');
  stage.appendChild(grid);
  const banner = turnBanner(stage, grid);
  const cards = [...grid.children];
  let turn = 'pasangan', open = [], lock = false, matched = 0, moves = 0, done = false, timer = 0, nudgeT = 0;
  function stats() {
    api.setStats(`🃏 ${matched}/${pairs} · 👆 ${moves}/${limit} gerakan`);
    grid.classList.toggle('not-my-turn', turn !== ctx.me.role);
    banner(turn === ctx.me.role, ctx.peer.name);
  }
  function flip(i) {
    const c = cards[i];
    if (done || lock || open.includes(i) || c.classList.contains('matched')) return false;
    c.classList.add('flipped');
    api.sfx('flip');
    open.push(i);
    if (open.length === 2) {
      moves++;
      const [a, b] = open;
      const ok = deck[a] === deck[b];
      lock = true;
      timer = setTimeout(() => {
        if (ok) { cards[a].classList.add('matched'); cards[b].classList.add('matched'); matched++; api.sfx('good'); }
        else { cards[a].classList.remove('flipped'); cards[b].classList.remove('flipped'); }
        open = [];
        lock = false;
        turn = turn === 'pasangan' ? 'pengirim' : 'pasangan'; // gantian tiap 2 kartu
        stats();
        if (matched === pairs) end(true);
        else if (moves >= limit) end(false);
        else if (turn === ctx.me.role) api.say('Giliran kamu! 👆', 'happy');
      }, ok ? 350 : 850);
    }
    stats();
    return true;
  }
  grid.addEventListener('click', (e) => {
    const c = e.target.closest('.card');
    if (!c) return;
    if (turn !== ctx.me.role) {
      if (performance.now() - nudgeT > 1200) { nudgeT = performance.now(); api.sfx('bad'); api.say(`Sabar, sekarang giliran ${ctx.peer.name} 😆 kalian gantian tiap 2 kartu`, 'happy'); }
      return;
    }
    const i = +c.dataset.i;
    if (flip(i)) ctx.send('mm-flip', { i });
  });
  const off = ctx.on('mm-flip', (d) => flip(d.i));
  function end(win) {
    done = true;
    const stars = win ? (moves <= pairs * 1.6 ? 3 : moves <= pairs * 2.1 ? 2 : 1) : 0;
    setTimeout(() => api.finish({
      win, stars, icon: win ? '🃏' : '😵',
      title: win ? `Beres dalam ${moves} gerakan!` : 'Gerakannya habis',
      detail: win ? 'Gantian buka kartu, kompak! 💞' : `Baru ${matched} dari ${pairs} pasang. Inget-inget kartunya bareng yaa`,
    }), 400);
  }
  api.say(`Main gantian: tiap giliran buka 2 kartu, habis itu ganti. Kumpulin ${pairs} pasang berdua dalam ${limit} gerakan! ${turn === ctx.me.role ? 'Kamu duluan 👆' : `${ctx.peer.name} duluan.`}`, 'happy');
  stats();
  return { destroy() { done = true; off(); clearTimeout(timer); } };
}

// ---------- Level: Ingat Urutan Bareng (gantian tiap langkah) ----------
const SIMON_PADS = [{ em: '🦉', cls: 'owl' }, { em: '🐱', cls: 'cat' }, { em: '💖', cls: 'heart' }, { em: '⭐', cls: 'star' }];
function startSimonCoop(stage, api, ctx) {
  const bebas = !ctx.level, lv = bebas ? { ...ctx.lv, target: 98 } : ctx.lv; // Main Terus: terus nambah sampai nyawa habis
  const rng = seeded(ctx.seed);
  const full = [...Array(lv.target + 2)].map(() => Math.floor(rng() * 4));
  const wrap = document.createElement('div');
  wrap.className = 'simon-wrap';
  const who = (r) => (ctx.me.role === r ? ctx.me : ctx.peer);
  const padsDef = [{ em: who('pasangan').emoji, cls: 'owl' }, { em: who('pengirim').emoji, cls: 'cat' }, SIMON_PADS[2], SIMON_PADS[3]];
  wrap.innerHTML = `<div class="ol-turn"></div><div class="simon-grid">${padsDef.map((p, i) => `<button class="simon-pad ${p.cls}" data-i="${i}" disabled>${p.em}</button>`).join('')}</div>`;
  stage.appendChild(wrap);
  const banner = wrap.querySelector('.ol-turn');
  const pads = [...wrap.querySelectorAll('.simon-pad')];
  let len = 3, step = 0, lives = 3, done = false, accepting = false, timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const whoAt = (i) => (i % 2 === 0 ? 'pasangan' : 'pengirim'); // langkah genap Fall/pasangan, ganjil pengirim
  function stats() { api.setStats(`🎵 ${bebas ? `${len} nada` : `${len - 1}/${lv.target}`} · ${'❤️'.repeat(lives)}${'🤍'.repeat(3 - lives)}`); }
  function showTurn() {
    if (!accepting) { banner.className = 'ol-turn'; banner.innerHTML = '<b>Perhatiin urutannya…</b><span>Nanti kalian gantian ngulang, satu-satu</span>'; return; }
    const mine = whoAt(step) === ctx.me.role;
    banner.className = `ol-turn ${mine ? 'mine' : ''}`;
    banner.innerHTML = mine ? `<b>Giliran kamu!</b><span>Tap urutan ke-${step + 1}</span>` : `<b>Giliran ${esc(ctx.peer.name)}</b><span>Urutan ke-${step + 1}, tunggu yaa ⏳</span>`;
    pads.forEach((p) => (p.disabled = !mine));
  }
  function flash(i, ms) { pads[i].classList.add('lit'); api.sfx(`note${i}`); later(() => pads[i].classList.remove('lit'), ms * 0.7); }
  function play() {
    accepting = false; step = 0; showTurn(); pads.forEach((p) => (p.disabled = true));
    for (let k = 0; k < len; k++) later(() => flash(full[k], lv.speed), 600 + k * lv.speed);
    later(() => { accepting = true; showTurn(); }, 600 + len * lv.speed);
  }
  function press(i) {
    if (!accepting || done) return;
    flash(i, 300);
    if (i !== full[step]) {
      lives--; accepting = false; api.sfx('bad'); pads[i].classList.add('wrong'); later(() => pads[i].classList.remove('wrong'), 400);
      stats();
      if (lives <= 0) return end(false);
      api.say('Yahh salah 😵 perhatiin lagi yaa, diulang', 'sad');
      later(play, 1100);
      return;
    }
    step++;
    if (step >= len) {
      accepting = false; api.sfx('good');
      if (len - 1 >= lv.target) return end(true);
      len++; stats();
      api.say('Kompak! Urutannya nambah satu 💞', 'happy');
      later(play, 900);
    } else showTurn();
  }
  wrap.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.simon-pad');
    if (!b || b.disabled) return;
    e.preventDefault();
    if (whoAt(step) !== ctx.me.role) return;
    const i = +b.dataset.i;
    ctx.send('sm-tap', { i, step, len });
    press(i);
  });
  const off = ctx.on('sm-tap', (d) => { if (d.step === step && d.len === len) press(d.i); });
  function end(win) {
    done = true; timers.forEach(clearTimeout); pads.forEach((p) => (p.disabled = true));
    if (bebas) { const n = len - 1; api.finish({ win: n >= 4, len: n, icon: '🎵', title: n >= 8 ? 'Ingatan gajah!' : n >= 5 ? 'Kompak ngingetnya!' : 'Nyawanya habis', detail: `Kalian hafal sampai ${n} nada` }); return; }
    const stars = win ? lives : 0;
    api.finish({ win, stars, icon: win ? '🎵' : '😵', title: win ? `Hafal ${lv.target} urutan berdua!` : 'Nyawanya habis', detail: win ? 'Kalian kompak banget ngingetnya 💞' : `Sampai ${len - 1} urutan. Coba lagi yuk!` });
  }
  api.say('Perhatiin urutan yang nyala, terus kalian ulang gantian satu-satu!', 'happy');
  stats();
  later(play, 400);
  return { destroy() { done = true; timers.forEach(clearTimeout); off(); } };
}

// ---------- Level: main game sendiri-sendiri barengan, skornya dijumlah ----------
const SUM_GAMES = { popco: startPop, catchco: startCatch, stackco: startStack, throwco: startThrow };
const SUM_UNIT = { popco: 'poin', catchco: 'poin', stackco: 'tingkat', throwco: 'kena' };
// Main Terus: game yang sama dimainin barengan, skor paling gede menang. Skor dia kelihatan terus di atas.
function papanDuel(stage, ctx) {
  const el = document.createElement('div'), m = (l) => `<i>${l.face ? `<img src="${esc(l.face)}" alt="">` : l.emoji}</i>`; el.className = 'du-skor';
  el.innerHTML = `<span class="aku">${m(ctx.me)}<b>0</b></span><span class="dia"><b>0</b>${m(ctx.peer)}</span>`; stage.appendChild(el);
  const [a, b] = el.querySelectorAll('b'), isi = (t, v) => { if (t.textContent !== String(v)) { t.textContent = v; t.classList.remove('naik'); void t.offsetWidth; t.classList.add('naik'); } };
  return { el, tulis(x, y, beres) { isi(a, x); isi(b, y); el.firstChild.classList.toggle('unggul', x > y); el.lastChild.classList.toggle('unggul', y > x); el.lastChild.classList.toggle('beres', !!beres); } };
}
function hasilDuel(api, ctx, a, b, unit, icon) {
  const win = a > b, draw = a === b;
  api.finish({ win, draw, icon: draw ? '🤝' : win ? '🏆' : '🥈', title: draw ? 'Seri!' : win ? 'Kamu menang!' : `${ctx.peer.name} menang!`, detail: `Kamu ${a} ${unit} · ${ctx.peer.name} ${b} ${unit}` });
}
function startSumDuel(stage, api, ctx) {
  const type = ctx.game, base = ctx.params, unit = SUM_UNIT[type]; let mine = null, akhir = null, now = 0, dia = 0, kirim = 0, done = false, game = null;
  const papan = papanDuel(stage, ctx), off = ctx.on('sum', (d) => {
    if (typeof d.live === 'number') { dia = Math.max(dia, d.live); papan.tulis(now, dia); return; }
    akhir = dia = d.score; papan.tulis(now, dia, true); if (mine == null) api.say(now > akhir ? `${ctx.peer.name} selesai di ${akhir}. Kamu unggul!` : `${ctx.peer.name} selesai di ${akhir}. Kejar!`, 'happy'); unggul(); check();
  });
  // susun kue nggak ada batas waktunya: kalau dia udah selesai & skormu lewat, langsung menang
  function unggul() { if (type === 'stackco' && akhir != null && mine == null && now > akhir) { mine = now; ctx.send('sum', { score: mine }); check(); } }
  function check() { if (done || mine == null || akhir == null) return; done = true; hasilDuel(api, ctx, mine, akhir, unit); }
  game = SUM_GAMES[type](stage, { ...base, duel: true, toon: toonOf(ctx.me.role), ...(type === 'throwco' ? { face: ctx.peer.face, emoji: ctx.peer.emoji } : {}), target: type === 'stackco' || type === 'throwco' ? 999 : base.target }, {
    ...api,
    skor(n) { if (n === now) return; now = n; papan.tulis(now, dia, akhir != null); clearTimeout(kirim); kirim = setTimeout(() => mine == null && ctx.send('sum', { live: now }), 90); unggul(); },
    finish: (r) => { if (mine != null) return; mine = now = r.score || 0; ctx.send('sum', { score: mine }); papan.tulis(now, dia, akhir != null); if (akhir == null) api.say(`Kamu dapet ${mine} ${unit}. Nunggu ${ctx.peer.name} selesai…`, 'happy'); check(); },
  });
  stage.appendChild(papan.el);
  return { destroy() { done = true; clearTimeout(kirim); off(); game.destroy(); papan.el.remove(); } };
}
function startSumCoop(stage, api, ctx) {
  if (!ctx.level) return startSumDuel(stage, api, ctx);
  const type = ctx.level.type;
  const base = ctx.params; // setelan game sendirian (dari main.js)
  const target = Math.round(base.target * ctx.level.params.mult);
  let mine = null, peer = null;
  const unit = SUM_UNIT[type];
  const off = ctx.on('sum', (d) => {
    peer = d.score;
    if (mine == null) api.say(`${ctx.peer.name} udah selesai: ${peer} ${unit}! Gaspol 📣`, 'happy');
    check();
  });
  function check() {
    if (mine == null || peer == null) return;
    const total = mine + peer;
    const stars = starsBy(total / target, 1, 1.25, 1.5);
    api.finish({
      win: stars > 0, stars, icon: stars ? '💞' : '🥺',
      title: stars ? `Berdua dapet ${total} ${unit}!` : `Baru ${total} dari ${target} ${unit}`,
      detail: `Kamu ${mine} · ${ctx.peer.name} ${peer}${stars ? '' : ' · coba lagi yuk!'}`,
    });
  }
  const game = SUM_GAMES[type](stage, { ...base, toon: toonOf(ctx.me.role), ...(type === 'throwco' ? { face: ctx.peer.face, emoji: ctx.peer.emoji } : {}), target: type === 'stackco' || type === 'throwco' ? 999 : base.target }, {
    ...api,
    finish: (r) => {
      mine = r.score || 0;
      ctx.send('sum', { score: mine });
      api.say(peer == null ? `Kamu dapet ${mine} ${unit}. Nunggu ${ctx.peer.name} selesai… 👀` : 'Yuk liat hasilnya!', 'happy');
      check();
    },
  });
  api.say(`Main barengan! Target berdua ${target} ${unit}, skor kalian dijumlah 💞`, 'happy');
  return { destroy() { off(); game.destroy(); } };
}

// Game buat peta level Main Berdua
export const LEVEL_GAMES = {
  flyco: { start: startFlyCoop, countdown: true },
  tebak: { start: denganLatar('kuis', startTebak) },
  samaan: { start: denganLatar('kuis', startTebak) },
  odd: { start: denganLatar('mainan', startOddCoop), countdown: true },
  memoryco: { start: denganLatar('sulap', startMemoryCoop), countdown: true },
  puzzle: { start: denganLatar('galeri', startPuzzleTogether) },
  simonco: { start: denganLatar('konser', startSimonCoop) },
  popco: { start: startSumCoop, countdown: true },
  catchco: { start: startSumCoop, countdown: true },
  stackco: { start: startSumCoop, countdown: true },
  throwco: { start: startSumCoop, countdown: true },
};

// ---------- Ngebut Pulang berdua: jalan & lalu lintas sama, yang duluan nyampe finish menang ----------
const RACE_FINISH = 2000;
function startRaceDuo(stage, api, ctx) {
  let peerState = { z: 0, x: 0, done: false, tm: 0 };
  let mine = null, lastSent = 0, shown = false;
  const offs = [ctx.on('race', (d) => { peerState = d; check(); })];
  function check() {
    if (shown || !mine || !peerState.done) return;
    shown = true;
    const a = mine.time, b = peerState.tm;
    const win = a <= b, gap = Math.abs(a - b).toFixed(1);
    api.finish({
      win, icon: win ? '🏆' : '🥈',
      title: win ? 'Kamu nyampe duluan!' : `${ctx.peer.name} nyampe duluan!`,
      detail: `Kamu ${a.toFixed(1)} dtk · ${ctx.peer.name} ${b.toFixed(1)} dtk (selisih ${gap} dtk)`,
    });
  }
  const game = startRace(stage, {
    finish: RACE_FINISH, rng: seeded(ctx.seed), toon: toonOf(ctx.me.role), oppToon: toonOf(ctx.peer.role), face: ctx.me.face, rider: ctx.me.emoji, signFace: ctx.peer.face, signName: ctx.peer.name,
    race: {
      name: ctx.peer.name, face: ctx.peer.face, emoji: ctx.peer.emoji,
      ghost: () => peerState,
      tick(state, force) {
        const now = performance.now();
        if (!force && now - lastSent < 100) return;
        lastSent = now;
        ctx.send('race', state);
      },
    },
  }, {
    ...api,
    finish: (r) => { mine = r; api.say(peerState.done ? 'Yuk liat hasilnya!' : `Nyampe! Nunggu ${ctx.peer.name} 👀`, 'happy'); check(); },
  });
  return { destroy() { offs.forEach((f) => f()); game.destroy(); } };
}

// ---------- Gelut Sayang berdua: duel langsung dari HP masing-masing ----------
function startFightDuo(stage, api, ctx) {
  const game = startFight(stage, {
    toon: toonOf(ctx.me.role), oppToon: toonOf(ctx.peer.role),
    face: ctx.me.face, emoji: ctx.me.emoji, name: ctx.me.name,
    oppFace: ctx.peer.face, oppEmoji: ctx.peer.emoji, oppName: ctx.peer.name,
    duel: { left: ctx.me.role === 'pasangan', send: ctx.send, on: ctx.on },
  }, {
    ...api,
    finish: (r) => api.finish({
      win: r.win, draw: r.draw,
      icon: r.draw ? '🤝' : r.win ? '🏆' : '😵',
      title: r.draw ? 'Seri, sama kuatnya!' : r.win ? 'Kamu menang!' : `${ctx.peer.name} menang!`,
      detail: `Darah kamu ${r.myHp} · ${ctx.peer.name} ${r.oppHp}`,
    }),
  });
  return game;
}

// ---------- Adu Penalti / Perang Bantal / Masak Bareng berdua ----------
const toonOf = (role) => (role === 'pasangan' ? 'f' : 'm');
const duelLook = (ctx) => ({ toon: toonOf(ctx.me.role), oppToon: toonOf(ctx.peer.role), face: ctx.me.face, emoji: ctx.me.emoji, name: ctx.me.name, oppFace: ctx.peer.face, oppEmoji: ctx.peer.emoji, oppName: ctx.peer.name, seed: ctx.seed, duel: { role: ctx.me.role, send: ctx.send, on: ctx.on } });
function startPenaltyDuo(stage, api, ctx) {
  return startPenalty(stage, duelLook(ctx), { ...api, finish: (r) => api.finish({
    win: r.win, draw: r.draw, icon: r.draw ? '🤝' : r.win ? '🏆' : '🥈',
    title: r.draw ? 'Seri!' : r.win ? 'Kamu menang adu penalti!' : `${ctx.peer.name} menang adu penalti!`,
    detail: `Gol kamu ${r.myGoals} · ${ctx.peer.name} ${r.oppGoals}`,
  }) });
}
function startPillowDuo(stage, api, ctx) {
  return startPillow(stage, duelLook(ctx), { ...api, finish: (r) => api.finish({
    win: r.win, draw: r.draw, icon: r.draw ? '🤝' : r.win ? '🏆' : '🪶',
    title: r.draw ? 'Seri, sama-sama jago!' : r.win ? 'Kamu menang perang bantal!' : `${ctx.peer.name} menang perang bantal!`,
    detail: `Nyawa kamu ${r.myHp} · ${ctx.peer.name} ${r.oppHp}`,
  }) });
}
function startCookDuo(stage, api, ctx) {
  // tukar: yang kemarin motong sekarang masak (coba gratis: tetap, bot-nya selalu di kompor)
  return startCook(stage, { ...duelLook(ctx), seed: ctx.seed, tukar: !CONFIG.showcase && Math.floor(ctx.seed / 3) % 2 === 1, menu: CONFIG.showcase ? 0 : undefined, siapin: CONFIG.showcase, goal: ctx.level?.params.goal, time: ctx.level?.params.time }, { ...api, finish: (r) => api.finish({
    win: r.served >= 4, served: r.served, miss: r.miss, habis: r.habis, icon: r.bintang >= 3 ? '👩‍🍳' : '🍳',
    title: ['Dapurnya masih pemanasan 😆', 'Lumayan, chef!', 'Dapurnya rame, mantap!', 'Chef kompak banget!'][r.bintang || 0],
    detail: `${'⭐'.repeat(r.bintang || 0)} ${r.served} pesanan kesaji${r.bintang < 3 ? `, ${[4, 7, 10][r.bintang || 0] - r.served} lagi buat bintang berikutnya` : ''}`.trim(),
  }) });
}

function startSumoDuo(stage, api, ctx) {
  return startSumo(stage, { ...duelLook(ctx), seed: ctx.seed }, { ...api, finish: (r) => api.finish({
    win: r.win, icon: r.win ? '🏆' : '🤼',
    title: r.win ? 'Kamu juara sumo!' : `${ctx.peer.name} juara sumo!`,
    detail: `Ronde ${r.myWins} - ${r.oppWins}`,
  }) });
}
function startMathDuo(stage, api, ctx) {
  return startMath(stage, { ...duelLook(ctx), seed: ctx.seed }, { ...api, finish: (r) => api.finish({
    win: r.win && !r.draw, draw: r.draw, icon: r.draw ? '🤝' : r.win ? '🧠' : '🧮',
    title: r.draw ? 'Seri, sama-sama pinter!' : r.win ? 'Kamu paling cepet ngitung!' : `${ctx.peer.name} paling cepet ngitung!`,
    detail: `Skor ${r.my} - ${r.opp}`,
  }) });
}
function startBalloonDuo(stage, api, ctx) {
  // kiri = pasangan (tuan rumah), kanan = pengirim; muka di keranjang: pasangan kiri, pengirim kanan
  const A = ctx.me.role === 'pasangan' ? ctx.me : ctx.peer, Bp = ctx.me.role === 'pasangan' ? ctx.peer : ctx.me;
  return startBalloon(stage, { ...duelLook(ctx), seed: ctx.seed, goal: ctx.level?.params.goal, waterFace: A.face, waterEmoji: A.emoji, fireFace: Bp.face, fireEmoji: Bp.emoji }, { ...api, finish: (r) => api.finish({
    win: true, reached: r.reached, lives: r.lives, dist: r.dist, icon: r.dist >= 500 ? '🏆' : '🎈',
    title: r.dist >= 500 ? 'Kompak banget, terbangnya jauh!' : `Kalian terbang ${r.dist} m bareng`,
    detail: `Balon Berdua · ${r.dist} m · 💖 ${r.hearts}`,
  }) });
}
function startBombDuo(stage, api, ctx) {
  return startBomb(stage, duelLook(ctx), { ...api, finish: (r) => api.finish({
    win: r.win, draw: r.draw, icon: r.draw ? '🤝' : r.win ? '🏆' : '💥',
    title: r.draw ? 'Seri, sama-sama kena!' : r.win ? 'Kamu menang Bom Cinta!' : `${ctx.peer.name} menang Bom Cinta!`,
    detail: r.draw ? 'Dua-duanya kena ledakan 😆' : r.win ? `${ctx.peer.name} kena bom kamu 💣` : 'Kamu kena bom duluan 😵',
  }) });
}
function startCoopDuo(stage, api, ctx) {
  const water = ctx.me.role === 'pasangan' ? ctx.me : ctx.peer, fire = ctx.me.role === 'pasangan' ? ctx.peer : ctx.me;
  return lazyStart('coop')(stage, {
    waterFace: water.face, waterEmoji: water.emoji, waterName: water.name, waterToon: 'f',
    fireFace: fire.face, fireEmoji: fire.emoji, fireName: fire.name, fireToon: 'm',
    duel: { role: ctx.me.role, send: ctx.send, on: ctx.on },
    level: ctx.level ? ctx.level.params.level || 0 : Math.max(0, Math.min(COOP_LEVELS.length - 1, ctx.extra?.level | 0)), single: !!ctx.level,
    simpan: (k, bintang) => { recordDuo(`t-coop-${k}`, bintang); setTimeout(() => api.maju?.(k, bintang), 4300); },
  }, { ...api, finish: (r) => api.finish({
    win: r.win, clear: r.clear, gems: r.gems, levels: r.levels, icon: r.levels >= COOP_LEVELS.length ? '🏠' : '💞',
    title: r.levels >= COOP_LEVELS.length ? 'Kalian sampai rumah bareng!' : `Kalian lewatin ${r.levels} level`,
    detail: `Jalan Pulang Berdua · ${r.levels}/${COOP_LEVELS.length} level`,
  }) });
}

export const ONLINE_GAMES = {
  balloon: { name: 'Balon Berdua', icon: '🎈', desc: 'Satu pegang 🔥 kiri, satu kanan. Harus kompak!', start: startBalloonDuo, countdown: true },
  sumo: { name: 'Sumo Gemoy', icon: '🤼', desc: 'Saling seruduk, dorong pasanganmu keluar matras!', start: startSumoDuo, countdown: true },
  math: { name: 'Adu Hitung', icon: '🧮', desc: 'Soal sama, siapa paling cepet jawab bener', start: startMathDuo, countdown: true },
  coop: { name: 'Jalan Pulang Berdua', icon: '🏠', desc: 'Api & air kerja sama, bawa pulang dua-duanya', start: startCoopDuo, countdown: true },
  bomb: { name: 'Bom Cinta', icon: '💣', desc: 'Taruh bom, kabur, ledakin pasanganmu!', start: startBombDuo, countdown: true },
  penalty: { name: 'Adu Penalti', icon: '⚽', desc: 'Gantian nendang & jaga gawang, 5 tendangan', start: startPenaltyDuo, countdown: true },
  pillow: { name: 'Perang Bantal', icon: '🛏️', desc: 'Saling lempar bantal, sembunyi di balik kasur', start: startPillowDuo, countdown: true },
  cook: { name: 'Masak Bareng', icon: '🧑‍🍳', desc: 'Masak bareng di satu dapur, kejar pesanan pelanggan!', start: startCookDuo, countdown: true },
  race: { name: 'Ngebut Pulang', icon: '🏍️', desc: 'Balapan gokart, siapa yang duluan nyampe finish', start: startRaceDuo, countdown: true },
  fight: { name: 'Gelut Sayang', icon: '🥊', desc: 'Duel langsung, muka kalian jadi petarungnya', start: startFightDuo, countdown: true },
  fly: { name: 'Terbang Balapan', icon: '🕊️', desc: 'Siapa yang paling jauh terbangnya', start: startFlyRace, countdown: true },
  tebak: { name: 'Tebak Pasangan', icon: '💞', desc: 'Seberapa kenal kamu sama dia?', start: denganLatar('kuis', startTebak) },
  puzzle: { name: 'Puzzle Bareng', icon: '🧩', desc: 'Susun foto kalian berdua-duaan', start: denganLatar('galeri', startPuzzleTogether) },
  memory: { name: 'Kartu Kembar Gantian', icon: '🃏', desc: 'Gantian buka kartu, kumpulin pasangan terbanyak', start: denganLatar('sulap', startMemoryTurns), countdown: true },
  popco: { name: 'Tap si Imut', icon: '👆', desc: 'Main barengan, skor paling gede menang', start: startSumCoop, countdown: true },
  catchco: { name: 'Tangkap Cinta', icon: '🧺', desc: 'Tangkap sebanyak-banyaknya, skor paling gede menang', start: startSumCoop, countdown: true },
  stackco: { name: 'Susun Kue', icon: '🎂', desc: 'Kue siapa yang paling tinggi?', start: startSumCoop, countdown: true },
  throwco: { name: 'Lempar Hati', icon: '🎯', desc: 'Siapa yang paling banyak kena?', start: startSumCoop, countdown: true },
  odd: { name: 'Cari yang Beda', icon: '🔍', desc: 'Gambarnya sama, siapa yang nemu duluan?', start: LEVEL_GAMES.odd.start, countdown: true },
  simonco: { name: 'Ingat Urutan', icon: '🎵', desc: 'Gantian ngulang urutan, kuat sampai berapa nada?', start: LEVEL_GAMES.simonco.start, countdown: LEVEL_GAMES.simonco.countdown },
  samaan: { name: 'Samaan Yuk', icon: '🤝', desc: 'Tanpa ngobrol, pilih jawaban yang sama', start: denganLatar('kuis', startTebak) },
  pictio: { name: 'Tebak Gambar', icon: '🎨', desc: 'Pilih kata, gambar pakai jari, pasangan nebak katanya' },
  talk: { name: 'Deep Talk Bareng', icon: '💬', desc: 'Kartu yang ditarik muncul di HP kalian berdua' },
};

// ---------- Game seru jadi level Petualangan ----------
// Duel: siapa pun yang menang, levelnya beres buat berdua (yang menang / seri ⭐⭐⭐, yang kalah ⭐⭐).
// Bareng: harus kejar target levelnya (jarak balon, jumlah pesanan, sampai pintu rumah).
function levelResult(type, r, ctx) {
  const lv = ctx.level.params;
  if (DUEL_TYPES.includes(type)) {
    const top = r.win || r.draw;
    return { ...r, asli: r.draw ? 'draw' : r.win ? 'win' : 'lose', skor: r.detail, win: true, stars: top ? 3 : 2, detail: `${r.detail} · Levelnya beres buat berdua! ${top ? '' : 'Yang kalah tetep dapet ⭐⭐'}`.trim() };
  }
  if (type === 'balloon') {
    if (!r.reached) return { ...r, win: false, stars: 0, icon: '🎈', title: 'Balonnya jatuh duluan', detail: `Baru ${r.dist} m dari target ${lv.goal} m. Kompakan lagi yuk!` };
    const stars = r.lives >= 3 ? 3 : r.lives === 2 ? 2 : 1;
    return { ...r, win: true, stars, icon: '🎈', title: `Sampai ${lv.goal} m berdua!`, detail: `Sisa nyawa ${r.lives} · terbang ${r.dist} m bareng` };
  }
  if (type === 'cook') {
    if (r.served < lv.goal) return { ...r, win: false, stars: 0, title: r.habis ? 'Waktunya habis!' : 'Pelanggannya keburu kabur', detail: `Baru ${r.served} dari ${lv.goal} pesanan. Satu motong, satu masak biar cepet!` };
    const stars = [3, 2, 1][Math.min(2, r.miss || 0)];
    return { ...r, win: true, stars, icon: '👩‍🍳', title: `${r.served} pesanan kesaji!`, detail: r.miss ? `${r.miss} pelanggan sempet kabur` : 'Nggak ada pelanggan yang kabur 🌟' };
  }
  if (type === 'coop') {
    if (!r.clear) return { ...r, win: false, stars: 0 };
    return { ...r, win: true, stars: Math.min(3, 1 + (r.gems || 0)), icon: '🏠', title: 'Sampai rumah bareng!', detail: `💎 ${r.gems || 0} permata kekumpul` };
  }
  return r;
}
for (const t of [...DUEL_TYPES, ...SCORE_TYPES]) {
  LEVEL_GAMES[t] = { countdown: true, start: (stage, api, ctx) => ONLINE_GAMES[t].start(stage, { ...api, finish: (r) => api.finish(levelResult(t, r, ctx)) }, ctx) };
}
