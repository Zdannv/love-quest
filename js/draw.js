// Tebak Gambar: gantian gambar pakai jari di layar, pasangan nebak katanya. Katanya ngikut kategori yang dipilih (js/gambar-kata.js).
// Versi ini TANPA kamera / deteksi tangan — murni coret-coret di layar. Yang dikirim ke pasangan
// cuma titik-titik coretan (bukan video), lewat room Main Berdua.
import { on as onNet, send as sendNet, peer as peerNet, me as meNet, playerLook, pilihKategori, inviteGame } from './online.js';
import { seeded } from './online-games.js';
import { kategori, cekTebakan } from './gambar-kata.js';
import { esc } from './util.js';
import { confetti } from './confetti.js';
import { mulaiSuara, stopSuara, siapinSuara, celetuk } from './suara.js';

const $ = (s) => document.querySelector(s);
const COLORS = ['#ff4f8b', '#8a5cff', '#22b8a7', '#ffb020', '#2b1b33', '#ffffff'];
export function initDraw({ sfx, toast, onClose, onDone, bagi }) {
  const canvas = $('#draw-canvas');
  const ctx = canvas.getContext('2d');
  let color = COLORS[0], size = 6, sync = false, running = false;
  let pen = { down: false, id: 0 };
  let eraserMode = false, touchDown = false;
  let outbox = [], flushT = 0, eraseOut = [], eraseT = 0;
  let game = null; // mode Tebak Gambar: { pool, r, ok, drawer, phase, answer, mask, left, timer }
  const iDraw = () => !game || game.drawer === meNet().role; // yang nebak nggak boleh nyoret
  const canDraw = () => iDraw() && (!game || game.phase === 'draw'); // nggak bisa nyoret pas lagi milih kata
  const strokes = []; // semua coretan (punya kita & pasangan), buat digambar ulang pas ukuran berubah

  // ---------- Kanvas ----------
  function fit() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redraw();
  }
  function seg(s, a, b) {
    const r = canvas.getBoundingClientRect();
    ctx.strokeStyle = s.c; ctx.lineWidth = s.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(a[0] * r.width, a[1] * r.height); ctx.lineTo(b[0] * r.width, b[1] * r.height); ctx.stroke();
  }
  function redraw() {
    const r = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, r.width, r.height);
    for (const s of strokes) for (let i = 1; i < s.pts.length; i++) seg(s, s.pts[i - 1], s.pts[i]);
  }
  const findStroke = (key) => strokes.find((s) => s.key === key);
  function addPoint(key, c, w, p) {
    let s = findStroke(key);
    if (!s) { s = { key, c, w, pts: [] }; strokes.push(s); }
    s.pts.push(p);
    if (s.pts.length > 1) seg(s, s.pts[s.pts.length - 2], p);
  }
  function clearAll(local = true) {
    strokes.length = 0;
    redraw();
    if (local && sync) sendNet('draw-clear', {});
  }

  // ---------- Penghapus sebagian: hapus coretan di sekitar jari, bukan semua ----------
  function eraseAt(x, y, broadcast = true) {
    const r = canvas.getBoundingClientRect();
    const rad = r.width * 0.09; // seukuran ujung jari
    let changed = false, n = 0;
    const next = [];
    for (const s of strokes) {
      let run = [];
      const push = () => { if (run.length > 1) next.push({ key: `${s.key}~${n++}`, c: s.c, w: s.w, pts: run }); };
      for (const p of s.pts) {
        const dx = (p[0] - x) * r.width, dy = (p[1] - y) * r.height;
        if (Math.hypot(dx, dy) <= rad) { changed = true; push(); run = []; }
        else run.push(p);
      }
      if (run.length === s.pts.length) next.push(s); // nggak kesentuh
      else push();
    }
    if (changed) { strokes.length = 0; strokes.push(...next); redraw(); }
    if (broadcast && sync) { eraseOut.push([+x.toFixed(4), +y.toFixed(4)]); if (!eraseT) eraseT = setTimeout(flushErase, 60); }
  }
  function flushErase() { clearTimeout(eraseT); eraseT = 0; if (eraseOut.length && sync) sendNet('draw-erase', { pts: eraseOut }); eraseOut = []; }
  onNet('draw-erase', (d) => { if (sync) for (const q of d.pts || []) eraseAt(q[0], q[1], false); });

  // ---------- Pena ----------
  const myKey = () => `${meNet().id}-${pen.id}`;
  function penDown(x, y) {
    if (!canDraw()) return;
    pen.down = true; pen.id++;
    addPoint(myKey(), color, size, [x, y]);
    queue([x, y], true);
  }
  function penMove(x, y) {
    if (!pen.down) return;
    const s = findStroke(myKey());
    const last = s?.pts[s.pts.length - 1];
    if (last && Math.hypot(last[0] - x, last[1] - y) < 0.004) return; // abaikan getaran kecil
    addPoint(myKey(), color, size, [x, y]);
    queue([x, y]);
  }
  function penUp() { pen.down = false; flush(); }
  function queue(p, start = false) {
    if (!sync) return;
    outbox.push({ k: pen.id, c: color, w: size, p: [+p[0].toFixed(4), +p[1].toFixed(4)], s: start ? 1 : 0 });
    if (!flushT) flushT = setTimeout(flush, 60); // kirim per ~60 ms biar hemat
  }
  function flush() {
    clearTimeout(flushT); flushT = 0;
    if (!outbox.length || !sync) { outbox = []; return; }
    sendNet('draw-pts', { pts: outbox });
    outbox = [];
  }
  onNet('draw-pts', (d) => {
    if (!sync) return;
    for (const q of d.pts || []) addPoint(`${d.from}-${q.k}`, q.c, q.w, q.p);
  });
  onNet('draw-clear', () => { if (sync) { strokes.length = 0; redraw(); toast(`${peerNet()?.name || 'Pasangan'} ngehapus kanvas 🧽`); } });

  // ---------- Sentuhan layar ----------
  const rel = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch {} touchDown = true; if (eraserMode) { if (canDraw()) eraseAt(...rel(e)); } else penDown(...rel(e)); });
  canvas.addEventListener('pointermove', (e) => { if (!touchDown) return; if (eraserMode) { if (canDraw()) eraseAt(...rel(e)); } else if (pen.down) penMove(...rel(e)); });
  canvas.addEventListener('pointerup', () => { touchDown = false; if (!eraserMode) penUp(); flushErase(); });
  canvas.addEventListener('pointercancel', () => { touchDown = false; if (!eraserMode) penUp(); });

  // ---------- Toolbar ----------
  $('#draw-colors').innerHTML = COLORS.map((c, i) => `<button type="button" class="draw-color ${i === 0 ? 'on' : ''}" data-color="${c}" style="--c:${c}" aria-label="Warna"></button>`).join('');
  $('#draw-colors').addEventListener('click', (e) => {
    const b = e.target.closest('[data-color]');
    if (!b) return;
    sfx('click');
    color = b.dataset.color;
    document.querySelectorAll('.draw-color').forEach((x) => x.classList.toggle('on', x === b));
  });
  $('#draw-size').addEventListener('input', (e) => { size = +e.target.value; });
  $('#draw-mode').addEventListener('click', () => {
    sfx('click');
    eraserMode = !eraserMode;
    $('#draw-mode').textContent = eraserMode ? '✏️ Pena' : '🩹 Hapus';
    $('#draw-mode').classList.toggle('on', eraserMode);
  });
  $('#draw-clear').addEventListener('click', () => { sfx('pop'); clearAll(); });

  // ---------- Mode Tebak Gambar: gantian gambar, pasangan nebak ----------
  // Urutan kata sama di dua HP (seed dari ajakan). HP yang lagi gambar jadi patokan waktu & yang nentuin bener/salah.
  const ROUNDS = 6, ROUND_TIME = 60, PICK = 3; // PICK: berapa pilihan kata tiap ronde
  const guessBox = $('#draw-guess'), banner = $('#draw-secret'), pickBox = $('#draw-pick'), party = $('#draw-party'), bubbles = $('#draw-bubbles'), stage = $('#draw-stage'), tools = $('#draw-tools');
  const roleOf = (r) => (r % 2 === 0 ? 'pasangan' : 'pengirim');
  const optsFor = (r) => game.pool.slice(r * PICK, r * PICK + PICK);
  const dia = () => peerNet()?.name || 'Pasangan';
  const muka = (role, cls = '') => { const l = playerLook(role); return `<i class="dg-muka ${cls}">${l.face ? `<img src="${esc(l.face)}" alt="">` : l.emoji}</i>`; };
  function startGame(seed, kat) {
    const rng = seeded(seed), K = kategori(kat), pool = [...K.kata];
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    game = { id: seed, pool, r: 0, ok: 0, kat, K, hasil: [] };
    mulaiSuara('pictio', meNet().role === 'pasangan' ? {} : { me: 'm', opp: 'f' });
    startRound();
  }
  function startRound() {
    clearInterval(game.timer); game.timer = 0; clearTimeout(game.lanjut);
    strokes.length = 0; redraw(); penUp(); bubbles.innerHTML = '';
    game.drawer = roleOf(game.r);
    game.phase = 'pick'; // milih kata dulu, baru gambar
    game.answer = null; game.mask = null; game.left = ROUND_TIME;
    party.hidden = true; party.innerHTML = '';
    guessBox.hidden = true; tools.hidden = !iDraw(); banner.hidden = true;
    $('#screen-draw').classList.toggle('nebak', !iDraw());
    $('#draw-who').innerHTML = `${game.K.ikon} ${esc(game.K.nama)} <small>${game.r + 1}/${ROUNDS}</small>`;
    pickBox.hidden = false;
    pickBox.innerHTML = iDraw()
      ? `<small>Giliran kamu gambar</small><b>Pilih satu</b><div class="dg-kata">${optsFor(game.r).map((w, i) => `<button type="button" data-pg-pick="${i}">${esc(w)}</button>`).join('')}</div>`
      : `${muka(game.drawer, 'mikir')}<b>${esc(dia())} lagi milih kata</b><small>Siap-siap nebak ya</small>`;
    sfx('go'); requestAnimationFrame(fit);
  }
  function startTimer() {
    clearInterval(game.timer);
    game.timer = setInterval(() => {
      if (!game || game.phase !== 'draw') return;
      game.left = Math.max(0, game.left - 1);
      if (game.left <= 10 && game.left > 0) sfx('tick');
      kabarWaktu();
      if (game.left === 0 && iDraw()) finishRound(false);
    }, 1000);
  }
  function pickWord(i) {
    if (!game || game.phase !== 'pick' || !iDraw()) return;
    const w = optsFor(game.r)[i];
    if (!w) return;
    sfx('click');
    game.answer = w;
    game.mask = w.replace(/[^\s-]/g, '*'); // cuma kerangka kata, hurufnya nggak ikut dikirim
    game.phase = 'draw'; pickBox.hidden = true;
    sendNet('pg-pick', { r: game.r, mask: game.mask });
    renderBanner(); startTimer();
  }
  function kabarWaktu() { const j = banner.querySelector('.dg-jam'); if (j) { j.textContent = game.left; j.parentElement.style.setProperty('--p', game.left / ROUND_TIME); banner.classList.toggle('mepet', game.left <= 10); } }
  function renderBanner() {
    const mine = iDraw(), kotak = (game.mask || '').split(' ').map((w) => `<span>${[...w].map((c) => (c === '*' ? '<u></u>' : `<em>${c}</em>`)).join('')}</span>`).join('');
    banner.hidden = false; banner.classList.remove('mepet');
    banner.innerHTML = `<span class="dg-waktu"><b class="dg-jam">${game.left}</b></span>${mine
      ? `<div class="dg-isi"><small>Gambar ini, jangan ditulis ya</small><b>${esc(game.answer)}</b></div><button class="dg-lewat" type="button" data-pg-skip>Lewati</button>`
      : `<div class="dg-isi"><small>${game.mask.replace(/[^*]/g, '').length} huruf</small><div class="dg-kotak">${kotak}</div></div>`}`;
    kabarWaktu(); requestAnimationFrame(fit);
  }
  // foto kecil gambarnya (buat perayaan & galeri di akhir)
  function potret(n = 420) {
    const c = document.createElement('canvas'), k = canvas.width / canvas.getBoundingClientRect().width || 1, x = c.getContext('2d'), r = canvas.getBoundingClientRect(); c.width = n; c.height = Math.round((n * 4) / 3);
    x.fillStyle = '#fffdf8'; x.fillRect(0, 0, c.width, c.height); x.lineCap = x.lineJoin = 'round'; if (!k) return c;
    for (const s of strokes) { x.strokeStyle = s.c; x.lineWidth = (s.w * n) / (r.width || 300); x.beginPath(); s.pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] * c.width, p[1] * c.height)); if (s.pts.length === 1) x.lineTo(s.pts[0][0] * c.width + 0.1, s.pts[0][1] * c.height); x.stroke(); }
    return c;
  }
  // Tebakan yang meleset muncul jadi gelembung di atas gambar, di dua HP
  function gelembung(t, dikit) {
    const b = document.createElement('span'), role = game.drawer === 'pasangan' ? 'pengirim' : 'pasangan'; b.className = `dg-b ${dikit ? 'dikit' : ''}`;
    b.style.left = `${18 + Math.random() * 40}%`; b.style.top = `${52 + Math.random() * 30}%`; b.innerHTML = `${muka(role)}<span>${esc(t)}?${dikit ? '<small>Dikit lagi!</small>' : ''}</span>`;
    bubbles.appendChild(b); setTimeout(() => b.remove(), 2300);
    stage.classList.remove('goyang', 'hampir'); void stage.offsetWidth; stage.classList.add(dikit ? 'hampir' : 'goyang');
    if (dikit) { sfx('coin'); if (!iDraw()) guessBox.querySelector('input').select(); } else { sfx('bad'); celetuk('salah', iDraw() ? 'opp' : 'me'); navigator.vibrate?.(60); }
  }
  function finishRound(ok) { // cuma dipanggil di HP yang lagi gambar
    if (!game || game.phase !== 'draw') return;
    const r = game.r;
    sendNet('pg-next', { r, ok, w: game.answer });
    applyNext(r, ok, game.answer);
  }
  const SORAK = ['Bener!', 'Mantap!', 'Jago!', 'Gila, pas!', 'Sehati!', 'Yesss!'];
  function applyNext(r, ok, w) {
    if (!game || r !== game.r || game.phase === 'done') return;
    clearInterval(game.timer); game.timer = 0; penUp();
    game.phase = 'done';
    w = w || game.answer || '';
    const foto = potret(), cepat = ROUND_TIME - game.left; if (ok) game.ok++;
    game.hasil.push({ w, ok, c: foto, oleh: game.drawer, s: cepat }); game.r++;
    guessBox.querySelector('input').blur(); guessBox.hidden = true; pickBox.hidden = true;
    pesta(ok, w, foto, cepat);
    game.lanjut = setTimeout(() => { if (!game) return; if (game.r >= ROUNDS) endGame(); else startRound(); }, ok ? 3400 : 2900);
  }
  // Layar perayaan tiap ronde: sinar muter, gambarnya jadi foto polaroid, kalian berdua sorak
  function pesta(ok, w, foto, cepat) {
    const penebak = game.drawer === 'pasangan' ? 'pengirim' : 'pasangan', nebakAku = !iDraw();
    party.className = `dg-pesta ${ok ? 'bener' : 'salah'}`; party.hidden = false;
    party.innerHTML = `<div class="dg-sinar" aria-hidden="true"></div><div class="dg-hujan" aria-hidden="true">${(ok ? ['🎉', '💖', '⭐', '🎈', '✨', '💕', '🌟', '🎊'] : ['💧', '💧', '💦', '💧']).map((e, i, a) => `<span style="left:${6 + (i / a.length) * 88}%;animation-delay:${(i * 0.37) % 1.1}s">${e}</span>`).join('')}</div>
      <h2 class="dg-kata-besar">${ok ? SORAK[(game.r - 1) % SORAK.length] : 'Yahh!'}</h2>
      <div class="dg-panggung">${muka(game.drawer, 'ki')}<figure class="dg-polaroid"><figcaption>${esc(w)}</figcaption></figure>${muka(penebak, 'ka')}</div>
      <p class="dg-ket">${ok ? `${nebakAku ? 'Kamu' : esc(dia())} nebak dalam ${Math.max(1, cepat)} detik` : 'Jawabannya itu, belum kejawab'}</p>
      <div class="dg-titik" aria-label="${game.ok} bener dari ${game.r} ronde">${Array.from({ length: ROUNDS }, (_, i) => `<i class="${game.hasil[i] ? (game.hasil[i].ok ? 'ya' : 'no') : ''} ${i === game.r - 1 ? 'baru' : ''}">${game.hasil[i] ? (game.hasil[i].ok ? '✓' : '✕') : ''}</i>`).join('')}</div>`;
    party.querySelector('.dg-polaroid').prepend(foto);
    if (ok) { sfx('win'); setTimeout(() => sfx('cheer'), 320); celetuk('menang', nebakAku ? 'me' : 'opp', 1, 260); confetti(110); setTimeout(() => game && confetti(70), 900); navigator.vibrate?.([40, 50, 40, 50, 90]); }
    else { sfx('lose'); celetuk('kalah', 'me', 1, 200); }
  }
  function endGame() {
    if (!game) return;
    const { id, ok, hasil, kat, K } = game, me = meNet().role;
    clearInterval(game.timer); game = null; stopSuara();
    guessBox.hidden = true; banner.hidden = true; pickBox.hidden = true; tools.hidden = true;
    const judul = ok >= 5 ? 'Sehati banget!' : ok >= 3 ? 'Kompak juga!' : 'Seru juga ya!', bintang = ok >= 5 ? 3 : ok >= 3 ? 2 : ok ? 1 : 0;
    party.className = `dg-pesta akhir ${ok >= 3 ? 'bener' : 'biasa'}`; party.hidden = false;
    party.innerHTML = `<div class="dg-sinar" aria-hidden="true"></div><h2 class="dg-kata-besar">${judul}</h2><p class="dg-ket"><b>${ok} dari ${ROUNDS}</b> ketebak · ${K.ikon} ${esc(K.nama)}</p>
      <div class="dg-galeri">${hasil.map((h) => `<figure class="dg-polaroid ${h.ok ? 'ya' : 'no'}"><i class="dg-cap">${h.ok ? '✓' : '✕'}</i><figcaption>${esc(h.w)}</figcaption></figure>`).join('')}</div>
      <div class="dg-aksi"><button class="btn" type="button" data-pg-again>Main lagi</button><button class="btn ghost" type="button" data-pg-kat>Ganti kategori</button><button class="share-btn" type="button" data-pg-share>Bagikan galeri kalian</button></div>`;
    party.querySelectorAll('.dg-polaroid').forEach((f, i) => f.prepend(hasil[i].c));
    akhirKat = kat; akhirBagi = { jenis: 'galeri', label: 'Tebak Gambar', judul: `${ok} dari ${ROUNDS} ketebak!`, gambar: hasil.map((h) => ({ c: h.c, w: h.w, ok: h.ok })) };
    if (ok >= 3) { sfx('gold'); confetti(140); }
    onDone?.({ id, ok, n: ROUNDS, stars: bintang, kat, nama: K.nama, me });
  }
  let akhirKat = 'campur', akhirBagi = null;
  $('#screen-draw').addEventListener('click', (e) => {
    const pick = e.target.closest('[data-pg-pick]');
    if (pick) { pickWord(+pick.dataset.pgPick); return; }
    if (e.target.closest('[data-pg-skip]') && game && iDraw() && game.phase === 'draw') { sfx('click'); finishRound(false); }
    if (e.target.closest('[data-pg-again]')) inviteGame('pictio', null, { kat: akhirKat });
    if (e.target.closest('[data-pg-kat]')) pilihKategori();
    if (e.target.closest('[data-pg-share]') && akhirBagi) { sfx('click'); bagi?.(akhirBagi); }
  });
  guessBox.addEventListener('submit', (e) => {
    e.preventDefault();
    const g = guessBox.querySelector('input').value.trim();
    if (!g || !game || game.phase !== 'draw') return;
    sendNet('draw-guess', { g, r: game.r });
    guessBox.querySelector('input').value = '';
  });
  onNet('draw-guess', (d) => {
    if (!sync || !game || !iDraw() || game.phase !== 'draw' || d.r !== game.r) return;
    const c = cekTebakan(d.g, game.answer), g = String(d.g).slice(0, 30);
    if (c === 'pas') finishRound(true);
    else { sendNet('pg-wrong', { g, k: c === 'dikit' ? 1 : 0 }); gelembung(g, c === 'dikit'); }
  });
  onNet('pg-wrong', (d) => { if (sync && game && !iDraw()) gelembung(String(d.g || '').slice(0, 30), d.k); });
  onNet('pg-pick', (d) => {
    if (!sync || !game || iDraw() || d.r !== game.r || game.phase !== 'pick') return;
    game.mask = String(d.mask || ''); game.phase = 'draw'; game.left = ROUND_TIME;
    pickBox.hidden = true; guessBox.hidden = false; guessBox.querySelector('input').value = '';
    renderBanner(); startTimer();
  });
  onNet('pg-next', (d) => { if (sync) applyNext(d.r, d.ok, d.w); });

  // ---------- Buka / tutup ----------
  window.addEventListener('resize', () => { if (running) fit(); });
  if (window.__lqTest) window.__gambar = { get game() { return game; }, addPoint, sel: finishRound };
  return {
    open(withPartner, seed = null, extra = {}) {
      sync = !!withPartner && !!peerNet();
      running = true;
      if (game) { clearInterval(game.timer); clearTimeout(game.lanjut); }
      game = null;
      for (const el of [banner, guessBox, pickBox, party]) el.hidden = true;
      party.innerHTML = ''; tools.hidden = false;
      eraserMode = false;
      $('#draw-mode').textContent = '🩹 Hapus';
      $('#draw-mode').classList.remove('on');
      $('#draw-who').textContent = 'Tebak Gambar';
      siapinSuara('pictio');
      requestAnimationFrame(fit);
      if (seed != null && sync) requestAnimationFrame(() => startGame(seed, extra?.kat || 'campur'));
    },
    close() {
      running = false;
      sync = false;
      if (game) { clearInterval(game.timer); clearTimeout(game.lanjut); }
      if (game) stopSuara();
      game = null; party.hidden = true;
      penUp();
      onClose?.();
    },
  };
}
