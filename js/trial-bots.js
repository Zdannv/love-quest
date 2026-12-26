// Coba gratis: bot yang pura-pura jadi "pasanganmu" di game versi berdua.
// Game berdua ngobrol lewat ctx.send / ctx.on (lihat online-games.js). Di sini jaringannya diganti
// "HP palsu": tiap pesan yang dikirim game masuk ke otak bot, dan bot bales pakai pesan yang sama
// persis kayak HP pasangan beneran. Jadi kode game-nya nggak perlu diubah.
// Timer pakai setInterval biar ikut berhenti pas game dijeda (lihat pause.js).
import { MENU, COLS, ROWS, walkable, langkah } from './games/cook-menu.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function makeBotNet(kind, { stage, status = () => {}, unit = '' } = {}) {
  const handlers = {};
  const timers = new Set();
  let dead = false;
  const emit = (type, data) => { if (!dead) (handlers[type] || []).slice().forEach((fn) => fn(data)); };
  const later = (ms, fn) => { const t = setTimeout(() => { timers.delete(t); if (!dead) fn(); }, ms); timers.add(t); };
  const every = (ms, fn) => { const t = setInterval(() => { if (!dead) fn(); }, ms); timers.add(t); };
  const brain = (BRAINS[kind] || (() => ({})))({ emit, later, every, stage, status, unit });
  return {
    send(type, data) { if (!dead) brain.hear?.(type, data); },
    on(type, fn) { (handlers[type] ||= []).push(fn); return () => { handlers[type] = (handlers[type] || []).filter((f) => f !== fn); }; },
    start() { brain.start?.(); },
    destroy() { dead = true; timers.forEach((t) => { clearTimeout(t); clearInterval(t); }); },
  };
}

const BRAINS = {
  // Terbang Berdua: terbang di sebelah kita, kompak lewat tiang yang sama; jatuhnya nggak lama setelah kita
  fly({ emit, every, status }) {
    let me = null, st = { y: 0.45, passed: 0, alive: true }, t = 0, dieIn = null;
    every(120, () => {
      if (!me || !st.alive) return;
      t += 0.12;
      if (me.alive) st.y = Math.max(0.12, Math.min(0.86, me.y + Math.sin(t * 2.3) * 0.025));
      else {
        st.y = 0.45 + Math.sin(t * 1.7) * 0.12;
        if (Math.random() < 0.08) st.passed++;
        if (dieIn == null) dieIn = rand(1.5, 3.5);
        dieIn -= 0.12;
        if (dieIn <= 0) st.alive = false;
      }
      if (me.alive) st.passed = Math.max(st.passed, me.passed);
      status(`🕊️ ${st.passed} tiang`);
      emit('fly', { ...st });
    });
    return { hear(type, d) { if (type === 'fly') me = d; } };
  },

  // Ngebut Pulang: ngebut di deket kita, kadang nyalip kadang ketinggalan dikit
  race({ emit, every, status }) {
    let me = null, st = { z: 0, x: 0, done: false, tm: 0 }, v = 10, t = 0;
    const phase = rand(0, 6);
    every(100, () => {
      if (!me || st.done) return;
      const dt = 0.1; t += dt;
      const lead = Math.sin(t * 0.32 + phase) * 32 + 6;
      const want = me.done ? 2100 : me.z + lead;
      const vt = Math.max(12, Math.min(44, 28 + (want - st.z) * 0.7));
      v += (vt - v) * Math.min(1, dt * 1.4);
      st.z += v * dt;
      st.x = Math.sin(t * 0.6 + phase) * 0.45;
      st.tm = t;
      if (st.z >= 2000) { st.z = 2000; st.done = true; }
      status(st.z > me.z + 4 ? '🏍️ lagi di depan kamu!' : st.z < me.z - 4 ? '🏍️ ngejar di belakang' : '🏍️ sebelahan sama kamu');
      emit('race', { ...st });
    });
    return { hear(type, d) { if (type === 'race') me = d; } };
  },

  // Kartu Kembar gantian: pas gilirannya, buka 2 kartu. Inget kartu yang udah pernah kebuka (nggak sempurna)
  memory({ emit, every, later, stage }) {
    const seen = new Map();
    let busy = false;
    const cards = () => [...stage.querySelectorAll('.memory-grid .card')];
    const keyOf = (c) => c?.querySelector('.front')?.innerHTML || '';
    const look = (i) => { const c = cards()[i]; if (c) seen.set(i, keyOf(c)); };
    const openIdx = () => cards().map((c, i) => (c.classList.contains('matched') ? -1 : i)).filter((i) => i >= 0);
    function knownPair(open) {
      const by = new Map();
      for (const i of open) { if (!seen.has(i)) continue; const k = seen.get(i); if (by.has(k)) return [by.get(k), i]; by.set(k, i); }
      return null;
    }
    every(350, () => {
      const grid = stage.querySelector('.memory-grid');
      if (!grid || busy || !grid.classList.contains('not-my-turn')) return;
      if (cards().some((c) => c.classList.contains('flipped') && !c.classList.contains('matched'))) return;
      const open = openIdx(); if (open.length < 2) return;
      busy = true;
      const pair = Math.random() < 0.7 ? knownPair(open) : null;
      const unseen = open.filter((i) => !seen.has(i));
      const a = pair ? pair[0] : pickOne(unseen.length ? unseen : open);
      later(rand(600, 900), () => {
        emit('mm-flip', { i: a }); look(a);
        later(rand(650, 950), () => {
          const rest = openIdx().filter((i) => i !== a);
          const match = rest.find((i) => seen.get(i) === seen.get(a));
          const b = pair ? pair[1] : match != null && Math.random() < 0.8 ? match : pickOne(rest.filter((i) => !seen.has(i)).length ? rest.filter((i) => !seen.has(i)) : rest);
          if (b != null) { emit('mm-flip', { i: b }); look(b); }
          later(500, () => { busy = false; });
        });
      });
    });
    return { hear(type, d) { if (type === 'mm-flip') look(d.i); } };
  },

  // Susun Kue / Tap si Imut berdua: main sendiri di "HP"-nya, skornya nambah pelan-pelan, dijumlah di akhir
  sum({ emit, every, later, status, unit }) {
    let score = 0, on = false, sent = false;
    const rate = unit === 'tingkat' ? 0.55 : 1.1; // per detik
    every(250, () => {
      if (!on || sent) return;
      if (Math.random() < rate * 0.25) score++;
      status(`${score} ${unit}`);
    });
    return {
      start() { on = true; },
      hear(type) {
        if (type !== 'sum' || sent) return;
        later(rand(1200, 2400), () => { sent = true; score += Math.floor(rand(0, 3)); status(`${score} ${unit} · selesai`); emit('sum', { score }); });
      },
    };
  },

  // Balon Berdua: bot pegang pembakar kanan. Ikut nyalain pas kamu nyalain, plus benerin kalau balonnya miring
  balloon({ emit, every, status }) {
    let s = null, on = false, lastFlip = 0;
    every(110, () => {
      if (!s) return;
      let w = s.l > 0.45;
      if (s.a > 0.1) w = true;
      else if (s.a < -0.12) w = false;
      if (s.y > 0.82 && s.l < 0.2) w = Math.random() < 0.5;
      const now = performance.now();
      if (w !== on && now - lastFlip > rand(150, 280)) {
        on = w; lastFlip = now;
        status(on ? '🔥 nyalain kanan' : 'pegang pembakar kanan');
        emit('bburn', { s: 'R', d: on ? 1 : 0 });
      }
    });
    return { hear(type, d) { if (type === 'bstate') s = d; } };
  },

  // Masak Bareng: koki kedua yang ngerjain pesanan sendiri (ambil bahan, potong, masak, antar ke SAJI).
  // HP kita jadi tuan rumah dapur; bot cuma ngirim posisi (ckp) & aksi (cki), sama kayak HP pasangan.
  // Puzzle Bareng: bot ikut nyusun. Baca papan dari layar, pilih keping yang salah tempat, tukar ke posisi yang bener.
  // Keping yang lagi kamu pilih nggak diganggu.
  puzzle({ emit, every, later, stage, status }) {
    let busy = false, moves = 0;
    const tiles = () => [...stage.querySelectorAll('.puzzle-board .tile')];
    const read = () => {
      const ts = tiles(), n = Math.round(Math.sqrt(ts.length));
      return ts.map((t) => { const [x, y] = t.style.backgroundPosition.split(' ').map(parseFloat); return Math.round((y / 100) * (n - 1)) * n + Math.round((x / 100) * (n - 1)); });
    };
    const shown = () => Number((document.querySelector('#hud-stats')?.textContent.match(/(\d+)\D*$/) || [])[1]) || 0;
    every(400, () => {
      const board = stage.querySelector('.puzzle-board');
      if (!board || busy || board.classList.contains('solved')) return;
      const order = read(), mine = tiles().findIndex((t) => t.classList.contains('sel'));
      const wrong = order.map((v, i) => (v !== i ? i : -1)).filter((i) => i >= 0 && i !== mine && order.indexOf(i) !== mine);
      if (!wrong.length) return;
      const pos = pickOne(wrong);
      busy = true;
      later(rand(1500, 2500), () => {
        const from = read().indexOf(pos);
        emit('pz-sel', { pos: from }); status('milih kepingan 🧩');
        later(rand(600, 900), () => {
          const cur = read(), f = cur.indexOf(pos);
          if (f >= 0 && cur[pos] !== pos && !tiles()[f]?.classList.contains('sel')) {
            [cur[f], cur[pos]] = [cur[pos], cur[f]];
            moves = Math.max(moves, shown()) + 1;
            emit('pz-state', { order: cur, moves }); status('nuker kepingan ✨');
          } else emit('pz-sel', { pos: -1 });
          later(300, () => { busy = false; });
        });
      });
    });
    return {};
  },
  cook({ emit, every, status }) {
    const bot = { x: 4.5, y: 7.5, fx: 0, fy: -1, hold: null }, kamu = { x: 2.5, y: 7.5, hold: null };
    let snap = null, fresh = false, path = [], goal = null, wait = 0, chopT = 0, gerakT = Date.now(), tangan = '';
    const tileObj = (x, y) => snap.tl.find((r) => r[0] === y * COLS + x)?.[1] || null;
    // jalan terpendek (BFS) ke lantai di sebelah meja tujuan
    function route(tx, ty) {
      const sx = Math.floor(bot.x), sy = Math.floor(bot.y), key = (x, y) => y * COLS + x;
      const goals = new Set([[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [tx + dx, ty + dy]).filter(([x, y]) => walkable(x, y)).map(([x, y]) => key(x, y)));
      const prev = new Map([[key(sx, sy), null]]), q = [[sx, sy]];
      while (q.length) {
        const [x, y] = q.shift();
        if (goals.has(key(x, y))) {
          const out = []; let k = key(x, y);
          while (k != null) { out.unshift([k % COLS, Math.floor(k / COLS)]); k = prev.get(k); }
          return out.map(([cx, cy]) => [cx + 0.5, cy + 0.5]);
        }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (!walkable(nx, ny) || prev.has(key(nx, ny))) continue;
          prev.set(key(nx, ny), key(x, y)); q.push([nx, ny]);
        }
      }
      return null;
    }
    // Mau ngapain sekarang: petunjuk yang sama kayak panah pemain, tapi buat koki bot (tugasnya masak)
    function plan() {
      const tiles = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => ({ obj: null })));
      for (const [i, obj] of snap.tl) tiles[Math.floor(i / COLS)][i % COLS].obj = obj;
      bot.hold = snap.hm; kamu.hold = snap.hf;
      const g = langkah({ tiles, chefs: { f: kamu, m: bot }, orders: snap.o.map(([id, r, left]) => ({ id, r, left })), menu: MENU[snap.mn || 0], tugas: { f: 'potong', m: 'masak' }, duel: true, diam: () => Date.now() - gerakT > 6000 }, 'm');
      return g.tile ? { tile: g.tile, a: g.chop ? 'chop' : 'use', say: g.kata } : null;
    }
    const SPEED = 2.7, DT = 0.1;
    every(400, () => { if (!snap?.go) emit('ckok', { ack: 1 }); });
    every(100, () => {
      if (!snap?.go || snap.ov) return;
      if (wait > 0) { wait -= DT; return; }
      if (!goal) {
        if (!fresh) return;
        goal = plan();
        if (!goal?.tile) { goal = null; status('nunggu pesanan 👀'); return; }
        path = route(goal.tile[0], goal.tile[1]) || [];
        status(goal.say);
      }
      if (path.length) {
        const [wx, wy] = path[0], dx = wx - bot.x, dy = wy - bot.y, d = Math.hypot(dx, dy), step = SPEED * DT;
        if (d <= step) { bot.x = wx; bot.y = wy; path.shift(); } else { bot.x += (dx / d) * step; bot.y += (dy / d) * step; }
        if (d > 0.01) { bot.fx = dx / d; bot.fy = dy / d; }
        emit('ckp', { x: +bot.x.toFixed(2), y: +bot.y.toFixed(2), fx: +bot.fx.toFixed(2), fy: +bot.fy.toFixed(2) });
        return;
      }
      // udah nyampe: hadap meja, terus kerjain
      const [tx, ty] = goal.tile, lagi = plan();
      if (!lagi || lagi.tile[0] !== tx || lagi.tile[1] !== ty) { goal = null; fresh = Boolean(lagi); return; } // keduluan kamu: pikir ulang
      bot.fx = Math.sign(tx + 0.5 - bot.x); bot.fy = Math.sign(ty + 0.5 - bot.y);
      if (Math.abs(bot.fx) && Math.abs(bot.fy)) bot.fy = 0;
      emit('ckp', { x: +bot.x.toFixed(2), y: +bot.y.toFixed(2), fx: bot.fx, fy: bot.fy });
      if (goal.a === 'chop') {
        const o = tileObj(tx, ty);
        if (o && o.s === 'raw' && !snap.hm) { chopT -= DT; if (chopT <= 0) { chopT = 0.22; emit('cki', { a: 'chop', x: tx, y: ty }); } return; }
        goal = null; fresh = false; return;
      }
      emit('cki', { a: 'use', x: tx, y: ty });
      goal = null; fresh = false; wait = rand(0.15, 0.35);
    });
    return { hear(type, d) { if (type === 'cks') { snap = d; fresh = true; const t = JSON.stringify(d.hf); if (t !== tangan) { tangan = t; gerakT = Date.now(); } } else if (type === 'ckp') { if (Math.hypot(kamu.x - d.x, kamu.y - d.y) > 0.05) gerakT = Date.now(); kamu.x = d.x; kamu.y = d.y; } } };
  },
};
