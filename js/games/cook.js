// Masak Bareng ala Overcooked: dapur dilihat dari atas, koki (kepala foto + topi koki) jalan pakai joystick.
// ✋ ambil/taruh barang di meja depan koki · 🔪 tahan buat motong di talenan.
// Alur: ambil piring → taruh di meja tengah → isi bahan yang udah dipotong / dimasak → lengkap = jadi masakan → antar ke SAJI 🛎️.
// Resep, denah dapur, & petunjuk panahnya ada di cook-menu.js. Menunya gantian tiap main (dari seed, sama di dua HP).
// Ada target & waktunya: level = kejar p.goal pesanan, Main Terus = sebanyak-banyaknya dalam 4 menit (⭐ di 4, 7, 10 pesanan).
// 5 pelanggan kabur atau waktunya habis = selesai. Skor = pesanan yang kesaji.
// Berdua (p.duel): dua koki di dapur yang sama. HP "pasangan" yang ngatur isi dapur & pesanan (host),
// HP satunya ngirim posisi & aksi kokinya, lalu nerima keadaan dapur ±10x per detik.
import { drawEmoji, drawFace, loadImage, keyHint, esc } from '../util.js';
import { load3D, three } from '../game3d.js';
import { jenis, petunjuk } from '../dunia3d.js';
import { cookView } from './cook3d.js';
import { MAP, COLS, ROWS, BAHAN, RESEP, MENU, petiBahan, ikonMasak, kindAt, walkable, kunci, siap, jadi, muat, rencana, langkah } from './cook-menu.js';

export const prepare = load3D; // game-loader nunggu ini dulu

const LABEL = { potong: 'potong', masak: 'matang', gosong: 'gosong' };
// Versi santai: motong 3x, masak 3 detik, nggak bisa gosong, 5 nyawa.
const CHOP_N = 3, COOK_T = 3, BURN_T = Infinity, MAX_MISS = 5, SPEED = 3.3, CR = 0.32;
const seeded = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const besar = (t) => t[0].toUpperCase() + t.slice(1);

export function startCook(stage, p, api) {
  const duel = p.duel || null;
  const myId = duel ? (duel.role === 'pasangan' ? 'f' : 'm') : 'f';
  const otherId = myId === 'f' ? 'm' : 'f';
  const host = !duel || myId === 'f';
  const rng = seeded(p.seed || 4242), mn = p.menu ?? (p.seed || 0) % MENU.length, menu = MENU[mn], nm = (k) => BAHAN[k].nama;
  // Target & waktu. Berdua: satu motong (kiri), satu masak (kanan); gantian tiap main
  const sasaran = p.goal ? [p.goal] : [4, 7, 10], WAKTU = p.time || (p.goal ? 75 + p.goal * 25 : 240), jam = (t) => `${Math.floor(Math.max(0, Math.ceil(t)) / 60)}:${String(Math.max(0, Math.ceil(t)) % 60).padStart(2, '0')}`;
  const tugas = { f: p.tukar ? 'masak' : 'potong', m: p.tukar ? 'potong' : 'masak' };

  // ---- Tampilan: kanvas + joystick + 2 tombol ----
  const wrap = document.createElement('div');
  wrap.className = 'fight-wrap';
  stage.appendChild(wrap);
  const view = document.createElement('div');
  view.className = 'fight-view';
  wrap.appendChild(view);
  const canvas = document.createElement('canvas');
  canvas.className = 'catch-canvas';
  view.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const pad = document.createElement('div');
  pad.className = 'fight-pad pw-pad';
  pad.innerHTML = `<div class="pw-stick"><span></span></div><div class="fp-act"><button data-k="book" class="ck-buku" aria-label="Buku resep">Resep</button><button data-k="chop" class="ck-chop pwx-b" aria-label="Potong"><img src="/img/fx/1f52a.webp" alt=""><b>Potong</b></button><button data-k="use" class="ck-use pwx-b pw-throw" aria-label="Ambil / taruh"><img src="/img/fx/270b.webp" alt=""><b>Ambil</b></button></div>`;
  wrap.appendChild(pad);
  keyHint(wrap, [['W A S D / ←↑↓→', 'jalan'], ['Spasi / J', 'ambil & taruh'], ['K', 'tahan buat motong'], ['R', 'buku resep']]);
  const knob = pad.querySelector('.pw-stick span');

  let W = 0, H = 0, T = 40, ox = 0, oy = 0;
  const ORD_H = 78;
  let V = null, tipEl = null, ord = null, pesan = '', pesanT = 0;
  function resize() {
    if (V) { V.resize(wrap, ord); return; }
    const r = view.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    T = Math.floor(Math.min((W - 8) / COLS, (H - ORD_H - 8) / ROWS));
    ox = (W - T * COLS) / 2; oy = ORD_H + (H - ORD_H - T * ROWS) / 2;
  }
  resize();

  // ---- Dunia ----
  const tiles = MAP.map((row) => [...row].map(() => ({ obj: null, n: 0 }))); // n = progres potong / waktu masak
  const chefs = {
    f: { x: 2.5, y: 7.5, fx: 0, fy: -1, hold: null, img: loadImage(myId === 'f' ? p.face : p.oppFace), emoji: myId === 'f' ? (p.emoji || '😊') : (p.oppEmoji || '😊'), name: myId === 'f' ? (p.name || 'Kamu') : (p.oppName || '') },
    m: { x: 4.5, y: 7.5, fx: 0, fy: -1, hold: null, img: loadImage(myId === 'm' ? p.face : p.oppFace), emoji: myId === 'm' ? (p.emoji || '😊') : (p.oppEmoji || '😊'), name: myId === 'm' ? (p.name || 'Kamu') : (p.oppName || '') },
  };
  if (!duel) { chefs.f.x = 3.5; chefs.f.y = 7.5; } else if (p.tukar) { chefs.f.x = 4.5; chefs.m.x = 2.5; }
  const me = chefs[myId], other = chefs[otherId];
  const said = {};
  let orders = [], served = 0, miss = 0, nextId = 1, clock = 0, nextOrder = 0.6, over = false, done = false;
  let sisa = WAKTU, jalan = false, habis = false, temanSiap = !duel, tungguT = 0, detikLama = 99, capai = 0;
  let floats = [], lastStats = '', raf = 0, last = performance.now(), lastPos = 0, lastSnap = 0;
  const offs = [];

  function say(t, color = '#c2306f') { floats.push({ x: me.x, y: me.y - 0.6, t, color, life: 1.4 }); }

  // ---- Aturan dapur (dijalankan di host / main sendiri) ----
  function use(id, tx, ty) {
    const c = chefs[id], kind = kindAt(tx, ty);
    if (kind === '.') return;
    const tl = tiles[ty][tx], h = c.hold;
    const fb = (t) => { if (id === myId) say(t); else if (duel) duel.send('ckmsg', { m: t }); };
    const salah = (t) => { fb(t); api.sfx('bad'); }, isiPiring = (pl, it) => { // masukin bahan ke piring; false = nggak bisa
      if (!siap(it)) { salah(BAHAN[it.k].olah === 'potong' ? `${besar(nm(it.k))} dipotong dulu di talenan` : `${besar(nm(it.k))} dimasak dulu di kompor`); return false; }
      if (!muat(pl.items, kunci(it), menu)) { salah(pl.items.length ? `${besar(nm(it.k))} nggak cocok di piring ini` : `Nggak ada menu pakai ${nm(it.k)}`); return false; }
      pl.items.push(kunci(it)); const r = jadi(pl.items, menu);
      if (r) { api.sfx('good'); floats.push({ x: tx + 0.5, y: ty, t: `${RESEP[r].nama} jadi!`, color: '#2fbf71', life: 1.4 }); } else api.sfx('pop');
      return true;
    }, peti = petiBahan(menu, kind);
    if (peti) {
      if (!h) { c.hold = { k: peti, s: 'raw' }; api.sfx('click'); } else if (h.k === peti && h.s === 'raw' && BAHAN[peti].olah !== 'raw') { c.hold = null; api.sfx('click'); } // salah ambil: balikin
      else if (h.k === 'plate' && BAHAN[peti].olah === 'raw') isiPiring(h, { k: peti, s: 'raw' }); else fb(h.k === 'plate' ? 'Piringnya ditaruh di meja dulu' : 'Tanganmu lagi penuh');
      return;
    }
    if (kind === 'P') {
      if (!h) { c.hold = { k: 'plate', items: [] }; api.sfx('click'); } else if (h.k === 'plate') { if (!h.items.length) { c.hold = null; api.sfx('click'); } else fb('Taruh piringnya di meja'); }
      else { const pl = { k: 'plate', items: [] }; if (isiPiring(pl, h)) c.hold = pl; }
      return;
    }
    if (kind === 'X') { if (!h) return; if (h.k === 'plate' && h.items.length) h.items = []; else c.hold = null; api.sfx('bad'); api.celetuk?.('salah', id === myId ? 'me' : 'opp', 0.4); return; }
    if (kind === 'W') {
      if (!h) { fb('Bawa masakan yang udah jadi ke sini'); return; }
      const oops = (t) => { salah(t); api.celetuk?.('salah', id === myId ? 'me' : 'opp'); };
      if (h.k !== 'plate') { oops('Taruh di piring dulu, baru diantar'); return; }
      const r = jadi(h.items, menu); if (!r) { oops(h.items.length ? 'Isinya belum lengkap' : 'Piringnya masih kosong'); return; }
      const o = [...orders].sort((a, b) => a.left - b.left).find((x) => x.r === r);
      if (!o) { oops(`Belum ada yang pesen ${RESEP[r].nama}`); return; }
      c.hold = null; orders = orders.filter((x) => x !== o); served++;
      api.sfx('ding'); setTimeout(() => api.sfx('win'), 180); api.streak(true);
      floats.push({ x: tx + 0.5, y: ty, t: `${RESEP[r].nama} +1`, color: '#2fbf71', life: 1.6 });
      return;
    }
    // meja biasa, talenan (B), kompor (S)
    if (!h) { if (tl.obj) { c.hold = tl.obj; tl.obj = null; tl.n = 0; api.sfx('click'); } return; }
    if (!tl.obj) {
      if (kind === 'B' && (h.k === 'plate' || h.s !== 'raw' || BAHAN[h.k].olah !== 'potong')) { fb(h.k === 'plate' ? 'Talenan buat motong, piring di meja aja' : `${besar(nm(h.k))} nggak perlu dipotong`); return; }
      if (kind === 'S' && (h.k === 'plate' || h.s !== 'raw' || BAHAN[h.k].olah !== 'masak')) { fb(h.k === 'plate' ? 'Kompor buat masak, piring di meja aja' : `${besar(nm(h.k))} nggak perlu dimasak`); return; }
      tl.obj = h; tl.n = 0; c.hold = null; api.sfx('pop'); return;
    }
    // bawa piring ke bahan / bawa bahan ke piring
    if (h.k === 'plate' && tl.obj.k !== 'plate') { if (isiPiring(h, tl.obj)) { tl.obj = null; tl.n = 0; } return; }
    if (tl.obj.k === 'plate' && h.k !== 'plate') { if (isiPiring(tl.obj, h)) c.hold = null; return; }
    fb('Mejanya udah ada isinya');
  }
  function chop(id, tx, ty) {
    if (kindAt(tx, ty) !== 'B') return;
    const tl = tiles[ty][tx];
    if (!tl.obj || tl.obj.s !== 'raw' || chefs[id].hold) return;
    tl.n++;
    api.sfx('chop');
    if (tl.n >= CHOP_N) { tl.obj.s = 'potong'; tl.n = 0; api.sfx('good'); }
  }
  function tickWorld(dt) {
    clock += dt; sisa = Math.max(0, sisa - dt);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (MAP[y][x] !== 'S') continue;
      const tl = tiles[y][x]; if (!tl.obj) continue;
      tl.n += dt;
      if (tl.obj.s === 'raw' && tl.n >= COOK_T) { tl.obj.s = 'masak'; api.sfx('good'); }
      if (tl.obj.s === 'masak' && tl.n >= COOK_T + BURN_T) { tl.obj.s = 'gosong'; api.sfx('bad'); api.celetuk?.('gosong', 'me'); floats.push({ x: x + 0.5, y, t: 'Gosong! 🔥', color: '#444', life: 1.6 }); }
    }
    for (const o of orders) o.left -= dt;
    const gone = orders.filter((o) => o.left <= 0);
    if (gone.length) { orders = orders.filter((o) => o.left > 0); miss += gone.length; api.sfx('bad'); api.celetuk?.('salah', 'me'); api.streak(false); floats.push({ x: 3.5, y: 1, t: 'Pelanggan kabur 🥲', color: '#ff4d6d', life: 1.8 }); }
    if (clock >= nextOrder && orders.length < 4) {
      // awal-awal menu 2 bahan dulu kalau ada, baru nambah yang 3 bahan
      const gampang = menu.resep.filter((k) => RESEP[k].need.length === 2), keys = served < 2 && gampang.length ? gampang : menu.resep;
      const r = keys[Math.floor(rng() * keys.length)];
      const pat = duel ? Math.max(85, 105 - served * 1.2) : 90; // berdua: naiknya pelan banget (gameplay-nya udah cukup ribet)
      if (p.siapin && !orders.length && !served) { // mode coba: piring & kompornya udah disiapin, biar sempat ngerasain satu masakan jadi
        const m = RESEP[r].need.find((n) => n.endsWith(':masak')); tiles[4][3].obj = { k: 'plate', items: [] }; // meja tengah
        if (m) { tiles[2][6].obj = { k: m.split(':')[0], s: 'raw' }; tiles[2][6].n = 0; } // kompor
      }
      orders.push({ id: nextId++, r, left: pat, max: pat });
      nextOrder = clock + Math.max(duel ? 12 : 14, (duel ? 21 : 24) - served * 0.5);
      if (duel && served && served % 5 === 0 && !said[served]) { said[served] = true; api.say(`🔥 ${served} pesanan! Pelanggannya makin rame, semangat!`, 'happy'); }
      api.sfx('msg');
    }
    if (miss >= MAX_MISS && !over) { over = true; setTimeout(end, 1200); }
    if (p.goal && served >= p.goal && !over) { over = true; api.sfx('win'); setTimeout(end, 1000); }
    if (sisa <= 0 && !over) { over = habis = true; api.sfx('ding'); snap(true); setTimeout(end, 1400); }
  }

  // ---- Online ----
  const piringJadi = () => { const out = [], cek = (o, x, y) => { const r = o?.k === 'plate' && jadi(o.items, menu); if (r) out.push({ r, x, y }); }; tiles.forEach((row, y) => row.forEach((t, x) => cek(t.obj, x + 0.5, y))); for (const c of [chefs.f, chefs.m]) cek(c.hold, c.x, c.y); return out; };
  const pack = () => {
    const tl = [];
    tiles.forEach((row, y) => row.forEach((t, x) => { if (t.obj || t.n) tl.push([y * COLS + x, t.obj, +t.n.toFixed(2)]); }));
    return { tl, hf: chefs.f.hold, hm: chefs.m.hold, o: orders.map((o) => [o.id, o.r, Math.round(o.left), o.max]), sv: served, ms: miss, ov: over ? (habis ? 2 : 1) : 0, tm: +sisa.toFixed(1), go: jalan ? 1 : 0, mn };
  };
  function snap(force) {
    if (!duel || !host) return;
    const now = performance.now();
    if (!force && now - lastSnap < 150) return;
    lastSnap = now;
    duel.send('cks', pack());
  }
  if (duel) {
    offs.push(duel.on('ckok', (d) => { const baru = !temanSiap; temanSiap = true; if (baru && !d?.ack && !bookOpen) duel.send('ckok', { ack: 1 }); }));
    offs.push(duel.on('ckp', (d) => { other.tx = d.x; other.ty = d.y; other.fx = d.fx; other.fy = d.fy; }));
    if (host) offs.push(duel.on('cki', (d) => { if (over) return; if (d.a === 'use') use(otherId, d.x, d.y); else chop(otherId, d.x, d.y); snap(true); }));
    else {
      offs.push(duel.on('cks', (d) => {
        const punya = piringJadi(); tiles.forEach((row) => row.forEach((t) => { t.obj = null; t.n = 0; }));
        for (const [i, obj, n] of d.tl) { const t = tiles[Math.floor(i / COLS)][i % COLS]; t.obj = obj; t.n = n; }
        chefs.f.hold = d.hf; chefs.m.hold = d.hm;
        const kini = piringJadi(), baruJadi = kini.find((q) => kini.filter((z) => z.r === q.r).length > punya.filter((z) => z.r === q.r).length);
        if (d.sv > served) { const r = d.o && punya.find((q) => punya.filter((z) => z.r === q.r).length > kini.filter((z) => z.r === q.r).length); api.sfx('win'); floats.push({ x: 6, y: 7, t: `${r ? RESEP[r.r].nama : 'Kesaji!'} +1`, color: '#2fbf71', life: 1.6 }); }
        else if (baruJadi) { api.sfx('good'); floats.push({ x: baruJadi.x, y: baruJadi.y, t: `${RESEP[baruJadi.r].nama} jadi!`, color: '#2fbf71', life: 1.4 }); }
        if (d.ms > miss) api.sfx('bad');
        orders = d.o.map(([id, r, left, max]) => ({ id, r, left, max })); served = d.sv; miss = d.ms;
        if (d.go) jalan = true; if (d.tm != null) sisa = d.tm;
        if (d.ov && !over) { over = true; habis = d.ov === 2; if (habis) api.sfx('ding'); setTimeout(end, 1200); }
      }));
      offs.push(duel.on('ckmsg', (d) => say(d.m)));
    }
  }

  // ---- Input ----
  const stick = { x: 0, y: 0, id: null };
  const stickEl = pad.querySelector('.pw-stick');
  function stickAt(e) {
    const r = stickEl.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    stick.x = dx; stick.y = dy;
    knob.style.transform = `translate(${dx * r.width * 0.3}px, ${dy * r.width * 0.3}px)`;
  }
  stickEl.addEventListener('pointerdown', (e) => { e.preventDefault(); stick.id = e.pointerId; try { stickEl.setPointerCapture(e.pointerId); } catch {} stickAt(e); });
  stickEl.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) stickAt(e); });
  const release = (e) => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
  stickEl.addEventListener('pointerup', release);
  stickEl.addEventListener('pointercancel', release);
  let chopping = false, chopT = 0;
  pad.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    e.preventDefault(); b.classList.add('on');
    if (b.dataset.k === 'book') { openBook(); return; }
    if (b.dataset.k === 'use') act('use'); else { chopping = true; chopT = 0; act('chop'); }
  });
  const upBtn = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; b.classList.remove('on'); if (b.dataset.k === 'chop') chopping = false; };
  pad.addEventListener('pointerup', upBtn);
  pad.addEventListener('pointercancel', upBtn);
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  const keys = {};
  const onKey = (e) => {
    const down = e.type === 'keydown';
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w', 's'].includes(e.key)) { e.preventDefault(); keys[e.key] = down; }
    if (down && !e.repeat && (e.key === ' ' || e.key === 'j')) { e.preventDefault(); act('use'); }
    if (e.key === 'k') { chopping = down; if (down && !e.repeat) act('chop'); }
    if (down && !e.repeat && (e.key === 'r' || e.key === 'R')) { if (bookOpen) book.querySelector('.ck-go').click(); else openBook(); }
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  window.addEventListener('resize', resize);

  // ---- Buku resep (muncul di awal & bisa dibuka lagi lewat 📖) ----
  const STEP = { potong: '🔪', masak: '🔥', raw: '' }, gb = (k, cls = '') => `<img class="ck-i ${cls}" src="${ikonMasak(k)}" alt="">`, daftar = (olah) => menu.bahan.filter((k) => BAHAN[k].olah === olah).map(nm).join(', ');
  let bookOpen = false;
  const book = document.createElement('div');
  book.className = 'ck-bookview';
  const orang = (id) => { const c = chefs[id], aku = id === myId, m = tugas[id] === 'masak', src = aku ? p.face : p.oppFace; return `<div class="ck-tugas ${aku ? 'aku' : ''}"><span class="ck-muka">${src ? `<img src="${esc(src)}" alt="">` : c.emoji}</span><b>${aku ? 'Kamu' : esc(c.name)}</b><em>${m ? '🔥 Masak' : '🔪 Potong'}</em><small>${m ? daftar('masak') : `${daftar('potong')}, terus siapin piring`}</small></div>`; };
  const kiriKanan = tugas.f === 'potong' ? ['f', 'm'] : ['m', 'f']; // talenan di kiri dapur, kompor di kanan
  book.innerHTML = `<div class="ck-bookcard"><h3>${duel ? 'Bagi tugas dulu' : 'Cara masak'}</h3>
    ${duel ? `<div class="ck-duo">${orang(kiriKanan[0])}<i aria-hidden="true">💞</i>${orang(kiriKanan[1])}</div>` : ''}
    <div class="ck-target"><span><small>Target</small><b>${p.goal ? `${p.goal} pesanan` : 'Sebanyak-banyaknya'}</b></span><span><small>Waktu</small><b>${jam(WAKTU)}</b></span></div>
    <ol class="ck-alur"><li>${gb('piring')}<b>Piring</b><small>taruh di meja</small></li><li><i>🔪</i><b>Olah</b><small>potong, masak</small></li><li>${gb(menu.resep[2] || menu.resep[0])}<b>Susun</b><small>di piringnya</small></li><li><i>🛎️</i><b>Antar</b><small>ke SAJI</small></li></ol>
    <p class="ck-tipline">${duel ? 'Siapa aja boleh nyusun & nganter. Ikutin panahnya, panah kalian beda.' : 'Bingung? Ikutin panah dan petunjuk di bawah dapur.'}</p>
    <button class="btn btn-primary ck-go">Siap masak!</button>
    <h4 class="ck-menu">Menu: ${esc(menu.nama)}</h4>
    <div class="ck-recipes">${menu.resep.map((r) => `<div class="ck-rec">${gb(r, 'besar')}<div><b>${RESEP[r].nama}</b><div class="ck-ing">${RESEP[r].need.map((n) => { const [k, st] = n.split(':'); return `<span>${gb(k)}${nm(k)}${STEP[st] ? `<i class="st-${st}">${STEP[st]}</i>` : ''}</span>`; }).join('')}</div></div></div>`).join('')}</div></div>`;
  view.appendChild(book);
  function openBook() { bookOpen = true; book.classList.add('show'); book.querySelector('.ck-bookcard').scrollTop = 0; if (jalan) { book.querySelector('h3').textContent = 'Buku resep'; book.querySelector('.ck-go').textContent = 'Lanjut masak'; } }
  book.querySelector('.ck-go').addEventListener('click', () => { bookOpen = false; book.classList.remove('show'); api.sfx('go'); if (duel && !jalan) duel.send('ckok', {}); });
  openBook();

  // Petunjuk langkah berikutnya buat koki kita: { text, tile }
  const gerak = {}, diam = (id) => { const c = chefs[id], s = [c.x.toFixed(1), c.y.toFixed(1), c.hold ? kunciTangan(c.hold) : ''].join(); if (gerak[id]?.s !== s) gerak[id] = { s, t: sisa }; return gerak[id].t - sisa > 6; }, kunciTangan = (h) => (h.k === 'plate' ? `p${h.items.length}` : h.k + h.s);
  const dapur = { tiles, chefs, menu, tugas, duel: Boolean(duel), diam, get orders() { return orders; } };
  const guide = () => (!jalan && !me.hold ? { text: duel ? `Nunggu ${p.oppName || 'dia'} siap…` : '', tile: null } : langkah(dapur, myId));
  let tip = { text: '', tile: null }, tipT = 0;

  // Meja yang lagi dihadap koki (selangkah di depannya)
  function target(c) {
    const cand = [[Math.floor(c.x + c.fx * 0.75), Math.floor(c.y + c.fy * 0.75)]];
    if (Math.abs(c.fx) > Math.abs(c.fy)) cand.push([Math.floor(c.x + Math.sign(c.fx) * 0.75), Math.floor(c.y)]);
    else cand.push([Math.floor(c.x), Math.floor(c.y + Math.sign(c.fy || -1) * 0.75)]);
    return cand.find(([x, y]) => !walkable(x, y)) || null;
  }
  function act(a) {
    if (over) return;
    const tg = target(me); if (!tg) return;
    if (!duel || host) { a === 'use' ? use(myId, tg[0], tg[1]) : chop(myId, tg[0], tg[1]); snap(true); }
    else duel.send('cki', { a, x: tg[0], y: tg[1] });
  }

  // ---- Gerak ----
  function free(x, y) {
    return [[-CR, -CR], [CR, -CR], [-CR, CR], [CR, CR]].every(([dx, dy]) => walkable(Math.floor(x + dx), Math.floor(y + dy)));
  }
  function moveMe(dt) {
    let mx = stick.x + ((keys.ArrowRight || keys.d) ? 1 : 0) - ((keys.ArrowLeft || keys.a) ? 1 : 0);
    let my = stick.y + ((keys.ArrowDown || keys.s) ? 1 : 0) - ((keys.ArrowUp || keys.w) ? 1 : 0);
    const m = Math.hypot(mx, my);
    if (m < 0.15) return;
    if (m > 1) { mx /= m; my /= m; }
    me.fx = mx / Math.max(m, 1e-3); me.fy = my / Math.max(m, 1e-3);
    const nx = me.x + mx * SPEED * dt, ny = me.y + my * SPEED * dt;
    if (free(nx, me.y)) me.x = nx;
    if (free(me.x, ny)) me.y = ny;
    if (duel) { const d = Math.hypot(me.x - other.x, me.y - other.y); if (d < 0.62 && d > 0) { const k = (0.62 - d) / d; const px = me.x + (me.x - other.x) * k, py = me.y + (me.y - other.y) * k; if (free(px, py)) { me.x = px; me.y = py; } } }
  }

  // ---- 3D: pesanan jadi kartu di atas, petunjuk jadi pil di bawah dapur ----
  try {
    if (three()) {
      const kn = jenis(p.toon || (myId === 'f' ? 'f' : 'm'), p.oppToon || (myId === 'f' ? 'm' : 'f')), look = { [myId]: { kind: kn.me, face: p.face, emoji: p.emoji } }; if (duel) look[otherId] = { kind: kn.opp, face: p.oppFace, emoji: p.oppEmoji };
      V = cookView(view, { MAP, chefs, look, menu }); canvas.remove(); wrap.classList.add('pwx'); ord = document.createElement('div'); ord.className = 'pwx-ord'; view.insertBefore(ord, book); tipEl = petunjuk(wrap); tipEl.el.classList.add('ck3'); resize();
    }
  } catch (e) { console.warn('3D nggak bisa, pakai 2D', e); V = null; if (!canvas.isConnected) view.prepend(canvas); }
  const atas = document.createElement('div'), obj = document.createElement('div'); let objKey = '';
  if (V) {
    atas.className = 'ck-atas'; obj.className = 'ck-obj';
    obj.innerHTML = `<b class="ck-jam">${jam(WAKTU)}</b><span class="ck-prog"><u></u>${sasaran.map((n, i) => (p.goal ? '' : `<i style="left:${(n / sasaran.at(-1)) * 100}%" data-n="${n}">★</i>`)).join('')}</span><b class="ck-skor"></b>`;
    view.insertBefore(atas, book); atas.append(obj, ord); ord = atas; resize();
  }
  const ordEl = V ? atas.querySelector('.pwx-ord') : null;
  function papanTarget() {
    const d = Math.ceil(sisa), kini = sasaran.find((n) => served < n) ?? sasaran.at(-1), key = `${d}|${served}`;
    if (key === objKey) return; objKey = key;
    obj.querySelector('.ck-jam').textContent = jam(sisa); obj.querySelector('.ck-skor').textContent = p.goal ? `${served}/${p.goal}` : served >= sasaran.at(-1) ? `${served}` : `${served}/${kini}`;
    obj.querySelector('u').style.width = `${Math.min(1, served / sasaran.at(-1)) * 100}%`; obj.querySelectorAll('i[data-n]').forEach((e) => e.classList.toggle('on', served >= +e.dataset.n)); obj.classList.toggle('mepet', jalan && d <= 30);
  }
  // suara & kabar: bintang kekejar, sisa 30 detik, hitungan 5 detik terakhir
  function kabarWaktu() {
    if (!jalan || over) return; const d = Math.ceil(sisa);
    if (d !== detikLama) { if (d === 30 && detikLama > 30) { api.sfx('ding'); say('30 detik lagi!'); } if (d <= 5 && d > 0) api.sfx('flip'); detikLama = d; }
    const n = sasaran.filter((v) => served >= v).length; if (n > capai) { capai = n; if (!p.goal) { api.sfx('gold'); say(n >= 3 ? 'Target tertinggi kekejar!' : `Bintang ${n}! Kejar ${sasaran[n]} pesanan`, '#2fae62'); } }
  }
  let ordKey = '';
  const useB = pad.querySelector('.ck-use b');
  function draw3D(dt) {
    const key = rencana(dapur).map((u) => `${u.o.id}:${u.isi.join('+')}`).join('|') || '-';
    if (key !== ordKey) {
      const baru = new Set(ordKey.split('|').map((k) => k.split(':')[0])), punya = Object.fromEntries(rencana(dapur).map((u) => [u.o.id, u])); ordKey = key;
      ordEl.innerHTML = orders.length ? orders.map((o) => { const isi = [...punya[o.id].isi], ok = !punya[o.id].kurang.length; return `<div class="ord${baru.has(String(o.id)) ? '' : ' baru'}${ok ? ' jadi' : ''}" data-id="${o.id}">${gb(o.r, 'besar')}<b>${RESEP[o.r].nama}</b><span>${RESEP[o.r].need.map((n) => { const [k, st] = n.split(':'), i = isi.indexOf(n); if (i >= 0) isi.splice(i, 1); return `<u class="${i >= 0 ? 'ok' : ''}">${gb(k)}<s>${i >= 0 ? '✅' : STEP[st]}</s></u>`; }).join('')}</span><em></em></div>`; }).join('') : '<div class="ord kosong">Nunggu pelanggan…</div>';
    }
    for (const o of orders) { const el = ordEl.querySelector(`[data-id="${o.id}"]`); if (el) { el.style.setProperty('--v', Math.max(0, o.left / (o.max || 60)).toFixed(3)); el.classList.toggle('mepet', o.left < 15); } }
    for (const f of floats) if (!f.lihat) { f.lihat = true; const s = f.t.replace(/[^\p{L}\p{N}\p{P}+ ]/gu, '').trim(); if (f.color === '#2fbf71') { V.pesta(f.x, f.y); V.kata(s || 'Sip!', f.x, f.y, '#2f9e63'); } else { pesan = f.t; pesanT = 1.7; } }
    papanTarget();
    const tg = target(me); V.frame(dt, { tiles, chefs, over, CHOP_N, COOK_T, tuju: over ? null : tip.tile, hadap: tg });
    pesanT -= dt; tipEl.tulis(over ? '' : pesanT > 0 ? pesan : tip.text, pesanT > 0 ? 'ck3 kaget' : 'ck3');
    const papanIni = tg && MAP[tg[1]][tg[0]] === 'B'; pad.querySelector('.ck-chop').classList.toggle('redup', !papanIni); const lb = me.hold ? 'Taruh' : 'Ambil'; if (useB.textContent !== lb) useB.textContent = lb;
    const s = `Kesaji ${served} · ${'❤️'.repeat(Math.max(0, MAX_MISS - miss))}${'🤍'.repeat(Math.min(MAX_MISS, miss))}${!duel && !p.goal ? ` · 🏆 ${Math.max(p.best || 0, served)}` : ''}`;
    if (s !== lastStats) { api.setStats(s); lastStats = s; }
  }

  // ---- Gambar (cadangan 2D) ----
  const X = (x) => ox + x * T, Y = (y) => oy + y * T;
  const gbr = {}, ikon2 = (k, cx, cy, size) => { const i = (gbr[k] ||= loadImage(ikonMasak(k))); if (i?.complete && i.naturalWidth) ctx.drawImage(i, cx - size / 2, cy - size / 2, size, size); };
  function rr(x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
  function drawItem(it, cx, cy, size) {
    if (!it) return;
    if (it.k === 'plate') {
      const r = jadi(it.items, menu); if (r) { ikon2(r, cx, cy, size * 1.25); return; }
      ikon2('piring', cx, cy, size * 1.25); it.items.forEach((q, i) => ikon2(q.split(':')[0], cx + (i - (it.items.length - 1) / 2) * size * 0.4, cy - size * 0.04, size * 0.62));
      return;
    }
    ikon2(it.k, cx, cy, size * (it.s === 'potong' ? 0.85 : 1.05));
    if (LABEL[it.s]) {
      ctx.font = `700 ${Math.max(8, Math.round(size * 0.22))}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const w = ctx.measureText(LABEL[it.s]).width + 8;
      ctx.fillStyle = it.s === 'gosong' ? '#444' : it.s === 'masak' ? '#ff8a3d' : '#2fbf71';
      rr(cx - w / 2, cy + size * 0.32, w, size * 0.3, 6); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(LABEL[it.s], cx, cy + size * 0.47);
    }
  }
  function bar(x, y, w, v, c1, c2) {
    ctx.fillStyle = 'rgba(255,255,255,.9)'; rr(x, y, w, 6, 3); ctx.fill();
    const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g; rr(x, y, Math.max(3, w * Math.max(0, Math.min(1, v))), 6, 3); ctx.fill();
  }
  function drawTile(x, y) {
    const kind = MAP[y][x], px = X(x), py = Y(y), tl = tiles[y][x];
    if (kind === '.') { ctx.fillStyle = (x + y) % 2 ? '#fff6fa' : '#ffeaf3'; ctx.fillRect(px, py, T, T); return; }
    // meja: bagian atas + sisi depan
    ctx.fillStyle = '#c98b5e'; rr(px + 1, py + 3, T - 2, T - 2, 6); ctx.fill();
    ctx.fillStyle = kind === 'S' ? '#5b5566' : kind === 'W' ? '#ffd36e' : '#f3cfa6'; rr(px + 1, py + 1, T - 2, T - 6, 6); ctx.fill();
    const cx = px + T / 2, cy = py + T / 2 - 2;
    const peti = petiBahan(menu, kind);
    if (peti) {
      ctx.fillStyle = '#e0a868'; rr(px + 5, py + 5, T - 10, T - 14, 4); ctx.fill();
      ctx.strokeStyle = '#b97c45'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px + 5, cy); ctx.lineTo(px + T - 5, cy); ctx.stroke();
      ikon2(peti, cx, cy - 1, T * 0.8);
      return;
    }
    if (kind === 'B') { ctx.fillStyle = '#fbe7c9'; rr(px + 4, py + 6, T - 8, T - 16, 5); ctx.fill(); if (!tl.obj) drawEmoji(ctx, '🔪', cx, cy, T * 0.45); }
    if (kind === 'S') {
      ctx.fillStyle = '#2f2b36'; ctx.beginPath(); ctx.arc(cx, cy, T * 0.34, 0, Math.PI * 2); ctx.fill();
      if (tl.obj && tl.obj.s !== 'gosong') drawEmoji(ctx, '🔥', cx, cy + T * 0.22, T * 0.36);
      drawEmoji(ctx, '🍳', cx, cy, T * 0.62);
    }
    if (kind === 'P') for (let i = 0; i < 3; i++) ikon2('piring', cx, cy + 3 - i * 4, T * 0.95);
    if (kind === 'X') drawEmoji(ctx, '🗑️', cx, cy, T * 0.62);
    if (kind === 'W') { drawEmoji(ctx, '🛎️', cx, cy - 2, T * 0.55); ctx.fillStyle = '#c2306f'; ctx.font = `700 ${Math.round(T * 0.2)}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('SAJI', cx, py + T - 6); }
    if (tl.obj) drawItem(tl.obj, cx, cy, T * 0.86);
    if (kind === 'B' && tl.obj && tl.obj.s === 'raw' && tl.n > 0) bar(px + 4, py + T - 12, T - 8, tl.n / CHOP_N, '#2fbf71', '#9be15d');
    if (kind === 'S' && tl.obj) {
      if (tl.obj.s === 'raw') bar(px + 4, py + T - 12, T - 8, tl.n / COOK_T, '#ffb020', '#ff6f3c');
      else if (tl.obj.s === 'masak') { bar(px + 4, py + T - 12, T - 8, 1 - (tl.n - COOK_T) / BURN_T, '#ff4d6d', '#ffb020'); if (tl.n - COOK_T > BURN_T * 0.55 && Math.floor(clock * 4) % 2) drawEmoji(ctx, '⚠️', px + T - 8, py + 8, T * 0.32); }
    }
  }
  function drawChef(c, isMe) {
    const cx = X(c.x), cy = Y(c.y), r = T * 0.36;
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.9, r * 1.05, r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    // badan (baju koki)
    ctx.fillStyle = '#fff'; ctx.strokeStyle = isMe ? '#ff8fb7' : '#9fb4ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.45, r * 0.95, r * 0.7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    drawFace(ctx, c.img, cx, cy - r * 0.15, r * 0.82, c.emoji, isMe ? '#ff8fb7' : '#9fb4ff');
    // topi koki
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#e8e0e6'; ctx.lineWidth = 1.5;
    for (const [dx, dy, rr2] of [[-0.42, -1.12, 0.36], [0, -1.28, 0.42], [0.42, -1.12, 0.36]]) { ctx.beginPath(); ctx.arc(cx + dx * r, cy + dy * r, rr2 * r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.fillRect(cx - r * 0.62, cy - r * 1.02, r * 1.24, r * 0.3);
    // yang dipegang
    if (c.hold) drawItem(c.hold, cx + c.fx * r * 1.05, cy + c.fy * r * 0.8 + r * 0.25, T * 0.7);
    if (duel && !isMe) { ctx.fillStyle = '#6a2c52'; ctx.font = `600 ${Math.round(T * 0.24)}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(c.name, cx, cy + r * 1.55); }
  }
  function drawOrders() {
    ctx.fillStyle = 'rgba(255,255,255,.6)'; rr(4, 4, W - 8, ORD_H - 8, 14); ctx.fill();
    if (!orders.length) { ctx.fillStyle = '#8a3f6e'; ctx.font = '600 15px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Nunggu pesanan… 👀', W / 2, ORD_H / 2); return; }
    const cw = Math.min(118, (W - 16) / 4 - 6);
    orders.forEach((o, i) => {
      const R = RESEP[o.r], x = 10 + i * (cw + 6), y = 9, h = ORD_H - 18;
      const late = o.left < 15;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = late ? '#ff4d6d' : '#ffd3e4'; ctx.lineWidth = 2;
      rr(x + (late ? Math.sin(clock * 30) * 1.5 : 0), y, cw, h, 12); ctx.fill(); ctx.stroke();
      ikon2(o.r, x + 17, y + 18, 34);
      ctx.fillStyle = '#5a2a52'; ctx.font = `700 ${cw < 100 ? 11 : 12}px Fredoka, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(R.nama, x + 34, y + 18, cw - 38);
      // tiap bahan + cara olahnya (🔪 dipotong, 🔥 dimasak)
      const gotLeft = [...(rencana(dapur).find((u) => u.o === o)?.isi || [])];
      R.need.forEach((n, j) => { const [k, s] = n.split(':'); const ix = x + 12 + j * Math.min(30, (cw - 16) / 3); const gi = gotLeft.indexOf(n), done = gi >= 0; if (done) gotLeft.splice(gi, 1);
        ctx.globalAlpha = done ? 0.35 : 1; ikon2(k, ix + 6, y + 39, 25); ctx.globalAlpha = 1;
        if (done) { ctx.fillStyle = '#2fbf71'; ctx.beginPath(); ctx.arc(ix + 15, y + 47, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '700 10px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✓', ix + 15, y + 47.5); return; }
        if (s !== 'raw') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ix + 15, y + 47, 7, 0, Math.PI * 2); ctx.fill(); drawEmoji(ctx, s === 'masak' ? '🔥' : '🔪', ix + 15, y + 47, 11); } });
      bar(x + 6, y + h - 10, cw - 12, o.left / (o.max || 60), '#ff6f9f', '#ffb020');
    });
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    // latar luar ikut CSS layar game (#screen-game[data-game]), kanvasnya transparan
    drawOrders();
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(x, y);
    const tg = target(me);
    if (tg && !over) { ctx.strokeStyle = `rgba(255,111,159,${0.6 + Math.sin(clock * 8) * 0.3})`; ctx.lineWidth = 3; rr(X(tg[0]) + 1, Y(tg[1]) + 1, T - 2, T - 4, 7); ctx.stroke(); }
    if (!over && tip.tile) { // kotak hijau + panah mantul di meja tujuan
      const [gx, gy] = tip.tile, bob = Math.sin(clock * 6) * 4;
      ctx.strokeStyle = 'rgba(47,191,113,.95)'; ctx.lineWidth = 3; ctx.setLineDash([6, 4]); rr(X(gx) + 2, Y(gy) + 2, T - 4, T - 6, 8); ctx.stroke(); ctx.setLineDash([]);
      drawEmoji(ctx, '👇', X(gx) + T / 2, Y(gy) - T * 0.28 + bob, T * 0.5);
    }
    const list = duel ? [other, me] : [me];
    list.sort((a, b) => a.y - b.y).forEach((c) => drawChef(c, c === me));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const f of floats) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.font = '700 15px Fredoka, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = '#fff';
      ctx.strokeText(f.t, X(f.x), Y(f.y)); ctx.fillStyle = f.color; ctx.fillText(f.t, X(f.x), Y(f.y));
    }
    ctx.globalAlpha = 1;
    if (!over && tip.text) { // pita petunjuk di bawah dapur
      ctx.font = `600 ${Math.max(12, Math.round(T * 0.3))}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = Math.min(W - 12, ctx.measureText(tip.text).width + 44), ty = Math.min(H - 20, Y(ROWS) - T * 0.45);
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = '#2fbf71'; ctx.lineWidth = 2; rr(W / 2 - tw / 2, ty - 16, tw, 32, 16); ctx.fill(); ctx.stroke();
      drawEmoji(ctx, '💡', W / 2 - tw / 2 + 17, ty, 18);
      ctx.fillStyle = '#25734a'; ctx.fillText(tip.text, W / 2 + 10, ty + 1, tw - 40);
    }
    pad.querySelector('.ck-chop').style.opacity = tg && MAP[tg[1]][tg[0]] === 'B' ? 1 : 0.5;
    const s = `⏱ ${jam(sisa)} · Kesaji ${served}${p.goal ? `/${p.goal}` : ''} · ${'❤️'.repeat(Math.max(0, MAX_MISS - miss))}${'🤍'.repeat(Math.min(MAX_MISS, miss))}${!duel && !p.goal ? ` · 🏆 ${Math.max(p.best || 0, served)}` : ''}`;
    if (s !== lastStats) { api.setStats(s); lastStats = s; }
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const paused = bookOpen && !duel;
    // Jamnya baru jalan pas dua-duanya udah nutup kartu tugas (nunggu paling lama 12 detik)
    if (!jalan && !paused) { if (!bookOpen) tungguT += dt; if (host && ((!bookOpen && temanSiap) || tungguT > 12)) { jalan = true; api.sfx('go'); snap(true); } }
    if (!over && !bookOpen) moveMe(dt);
    tipT -= dt; if (tipT <= 0) { tipT = 0.25; tip = guide(); }
    if (duel && other.tx != null) { other.x += (other.tx - other.x) * Math.min(1, dt * 12); other.y += (other.ty - other.y) * Math.min(1, dt * 12); }
    if (chopping) { chopT += dt; if (chopT > 0.14) { chopT = 0; act('chop'); } }
    if (paused || !jalan) clock += 0; else if (host && !over) tickWorld(dt); else { clock += dt; if (!over) sisa = Math.max(0, sisa - dt); }
    kabarWaktu();
    if (!host && jalan) for (const o of orders) o.left -= dt;
    for (const f of floats) { f.y -= dt * 0.6; f.life -= dt; }
    floats = floats.filter((f) => f.life > 0);
    if (duel && now - lastPos > 110) { lastPos = now; duel.send('ckp', { x: +me.x.toFixed(2), y: +me.y.toFixed(2), fx: +me.fx.toFixed(2), fy: +me.fy.toFixed(2) }); }
    snap(false);
    if (V) draw3D(dt); else draw();
  }
  if (window.__lqTest) window.__cook = { chefs, tiles, me, act, guide, stick, closeBook: () => book.querySelector('.ck-go').click(), get sisa() { return sisa; }, set sisa(v) { sisa = v; }, get jalan() { return jalan; }, get tip() { return tip; }, sajikan() { served++; }, menu, mn, langkah: (id) => langkah(dapur, id), pakai: use, potong: chop, dapur, set orders(v) { orders = v; }, get miss() { return miss; }, get over() { return over; }, maju: (dt) => { if (!over) tickWorld(dt); }, use: (x, y) => use(myId, x, y), tugas, get orders() { return orders; }, get served() { return served; } };
  raf = requestAnimationFrame(loop);
  if (!V) api.say(duel
    ? `Masak bareng ${p.oppName}! Ikutin panah 👇 & petunjuk hijau di bawah dapur. 📖 buat lihat resep.`
    : 'Ikutin panah 👇 & petunjuk hijau di bawah dapur ya! 📖 buat lihat resep lagi.', 'happy');

  function end() {
    if (done) return;
    done = true;
    if (p.goal && !duel) { const win = served >= p.goal; api.finish({ win, stars: win ? [3, 2, 1][Math.min(2, miss)] : 0, detail: win ? `Nyajiin ${served} pesanan${miss ? `, ${miss} pelanggan kabur` : ' tanpa ada yang kabur 🌟'}` : `${habis ? 'Waktunya habis, baru' : 'Baru'} ${served} dari ${p.goal} pesanan` }); return; }
    api.finish(duel ? { win: served > 0, served, miss, habis, bintang: sasaran.filter((v) => served >= v).length } : { win: true, score: served, detail: `Nyajiin ${served} pesanan 🍳` });
  }

  return {
    destroy() {
      done = true; over = true;
      cancelAnimationFrame(raf); V?.destroy(); tipEl?.tulis();
      offs.forEach((f) => f());
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('resize', resize);
    },
  };
}
