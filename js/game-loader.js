// Game dimuat pas mau dimainin aja (bukan semua di awal), biar buka aplikasi pertama kali jauh lebih cepet.
// prefetchGame() dipanggil pas level dibuka (selama kartu Cara Main / hitung mundur), jadi pas mulai biasanya udah siap.
const MODS = {
  memory: 'startMemory', catch: 'startCatch', pop: 'startPop', quiz: 'startQuiz', puzzle: 'startPuzzle', odd: 'startOdd',
  simon: 'startSimon', fly: 'startFly', stack: 'startStack', runner: 'startRunner', throw: 'startThrow', maze: 'startMaze',
  timing: 'startTiming', race: 'startRace', fight: 'startFight', penalty: 'startPenalty', pillow: 'startPillow',
  sumo: 'startSumo', math: 'startMath', balloon: 'startBalloon', cook: 'startCook', bomb: 'startBomb', coop: 'startCoop',
};
// Game kartu/soal: gamenya tetap HTML, di belakangnya dipasang panggung 3D (js/latar3d.js). Reaksi kalian berdua ngikut bunyi bener/salah.
const LATAR = { memory: 'sulap', quiz: 'kuis', puzzle: 'galeri', odd: 'mainan', math: 'kelas', simon: 'konser' };
let latarMod = null;
const muatLatar = () => (latarMod ||= import('./latar3d.js').then(async (m) => { await m.siapLatar(); return m; }).catch((e) => { latarMod = null; throw e; }));
export const denganLatar = (tema, start) => (stage, p, api) => {
  const online = typeof p?.finish === 'function', A = online ? p : api, ctx = online ? api : null; // solo: (stage, params, api) · berdua: (stage, api, ctx)
  let L = null, mati = false; const A2 = { ...A, sfx: (n, ...x) => { L?.reaksi(n); return A.sfx(n, ...x); }, finish: (r) => { L?.tahan(r?.win === false ? 'sedih' : 'senang'); return A.finish(r); } };
  const g = online ? start(stage, A2, ctx) : start(stage, p, A2);
  muatLatar().then((m) => { if (!mati) L = m.latar(stage, tema); }).catch(() => {}); // gagal = latar biasa, gamenya tetap jalan
  return { ...g, destroy() { mati = true; g?.destroy?.(); L?.destroy(); } };
};
const cache = {}; // game 3D punya prepare(): muat three.js dulu; kalau gagal, gamenya jalan pakai gambar 2D
export function prefetchGame(type) {
  if (!MODS[type]) return null;
  return (cache[type] ||= import(`./games/${type}.js`).then(async (m) => { await m.prepare?.().catch(() => {}); if (!LATAR[type]) return m[MODS[type]]; await muatLatar().catch(() => {}); return denganLatar(LATAR[type], m[MODS[type]]); }).catch((e) => { delete cache[type]; throw e; }));
}

// Dipanggil kayak startX biasa (langsung balikin objek game); game aslinya nyusul begitu modulnya kemuat.
export function lazyStart(type) {
  return (stage, p, api) => {
    let game = null, dead = false;
    const wait = document.createElement('div');
    wait.className = 'game-loading';
    wait.innerHTML = '<span class="gl-spin"></span><small>Nyiapin game…</small>';
    const show = setTimeout(() => !game && !dead && stage.appendChild(wait), 150); // muncul cuma kalau beneran nunggu
    const go = () => prefetchGame(type).then((start) => {
      clearTimeout(show); wait.remove();
      if (!dead) game = start(stage, p, api);
    }).catch(() => {
      if (dead) return;
      clearTimeout(show); stage.appendChild(wait);
      wait.innerHTML = '<small>Gamenya gagal kemuat 🥺 cek internet ya</small><button class="btn" type="button">Coba lagi</button>';
      wait.querySelector('button').onclick = () => { wait.innerHTML = '<span class="gl-spin"></span><small>Nyiapin game…</small>'; go(); };
    });
    go();
    return { destroy() { dead = true; clearTimeout(show); wait.remove(); game?.destroy?.(); } };
  };
}
