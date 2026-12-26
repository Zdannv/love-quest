// Tap si Imut: karakter (atau muka kalian kalau ada fotonya) muncul dari lubang, tap secepatnya. Jangan tap lebah!
import { rand, pick, starsFor, floatText, shake } from '../util.js';
import { load3D, three } from '../game3d.js';
import { petunjuk } from '../dunia3d.js';
import { popView } from './pop3d.js';

export const prepare = load3D; // game-loader nunggu ini dulu

export function startPop(stage, p, api) {
  const t0 = performance.now();
  let score = 0, done = false, spawnTimer = 0;
  const grid = document.createElement('div');
  grid.className = 'pop-grid';
  grid.style.setProperty('--cols', p.cols);
  grid.style.setProperty('--ratio', p.rows / p.cols);

  const holes = [];
  for (let i = 0; i < p.cols * p.rows; i++) {
    const el = document.createElement('div');
    el.className = 'hole';
    const btn = document.createElement('button');
    btn.className = 'critter';
    btn.setAttribute('aria-label', 'Lubang');
    el.appendChild(btn);
    grid.appendChild(el);
    const hole = { el, btn, active: false, kind: null, timer: 0 };
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); hit(hole); });
    holes.push(hole);
  }
  stage.appendChild(grid);
  let V = null, wrap = null, raf = 0; // 3D: tombolnya tetap HTML (bening), ditaruh pas di atas lubang 3D
  try {
    if (three()) {
      wrap = document.createElement('div'); wrap.className = 'fight-wrap pwx pop3'; const view = document.createElement('div'); view.className = 'fight-view'; wrap.appendChild(view); stage.appendChild(wrap);
      V = popView(view, { cols: p.cols, rows: p.rows }); wrap.appendChild(grid); const tip = petunjuk(wrap); let last = performance.now(), ukur = '';
      const loop = (now) => { raf = requestAnimationFrame(loop); const dt = Math.min(0.04, (now - last) / 1000); last = now; V.frame(Math.max(0, dt), { holes }); const u = holes.map((_, i) => V.kotak(i)), k = `${u[0].x | 0},${u[0].y | 0},${u[0].w | 0}`; if (k !== ukur) { ukur = k; holes.forEach((h, i) => { const q = u[i]; Object.assign(h.el.style, { left: `${q.x}px`, top: `${q.y}px`, width: `${q.w}px`, height: `${q.h}px` }); }); } tip.tulis(elapsed() < 2.6 && !done ? 'Tap yang nongol, awas lebah' : ''); };
      raf = requestAnimationFrame(loop);
    }
  } catch (e) { console.warn('3D nggak bisa, pakai 2D', e); cancelAnimationFrame(raf); V = null; wrap?.remove(); stage.appendChild(grid); }


  function elapsed() { return (performance.now() - t0) / 1000; }

  function show() {
    const free = holes.filter((h) => !h.active);
    if (!free.length) return;
    const h = pick(free);
    const r = Math.random();
    h.kind = r < p.badRate ? 'bad' : r < p.badRate + 0.07 ? 'gold' : 'good';
    h.siapa = Math.random() < 0.5 ? 'f' : 'm';
    if (V) h.btn.textContent = ''; else if (h.kind === 'good' && p.faces?.length) {
      h.btn.innerHTML = `<img class="critter-face" src="${pick(p.faces)}" alt="">`;
    } else {
      h.btn.textContent = h.kind === 'bad' ? pick(p.bad) : h.kind === 'gold' ? p.gold : pick(p.good);
    }
    h.active = true;
    h.el.classList.remove('hit', 'ouch');
    h.el.classList.add('up');
    api.sfx('pop');
    const speedUp = 1 - 0.25 * Math.min(1, elapsed() / p.time);
    h.timer = setTimeout(() => {
      if (h.active && h.kind !== 'bad' && !done) api.streak(false);
      hide(h);
    }, p.stay * rand(0.85, 1.15) * speedUp);
  }

  function hide(h) {
    h.active = false;
    clearTimeout(h.timer);
    h.el.classList.remove('up');
  }

  function hit(h) {
    if (done || !h.active) return;
    if (h.kind === 'bad') {
      score = Math.max(0, score - 2);
      h.el.classList.add('ouch');
      api.sfx('bad');
      if (V) V.pukul(holes.indexOf(h), 'bad'); else { floatText(h.el, '-2', 'bad'); shake(stage); }
      api.streak(false);
      if (!V) api.say(pick(['Aww disengat lebah 🐝😭', 'Eh itu lebah {pasangan}! 😵', 'Lebahnya jangan dipencet 🥺']), 'sad');
    } else {
      let pts = h.kind === 'gold' ? 3 : 1;
      const combo = api.streak(true);
      if (combo && combo % 5 === 0) pts += 2;
      score += pts;
      h.el.classList.add('hit');
      api.sfx(h.kind === 'gold' ? 'gold' : 'good');
      if (V) V.pukul(holes.indexOf(h), h.kind, `+${pts}`); else floatText(h.el, `+${pts}`, h.kind === 'gold' || pts > 3 ? 'gold' : '');
    }
    hide(h);
    stats();
  }

  function scheduleSpawn() {
    if (done) return;
    show();
    if (Math.random() < p.multi) show();
    const speedUp = 1 - 0.3 * Math.min(1, elapsed() / p.time);
    spawnTimer = setTimeout(scheduleSpawn, p.interval * rand(0.7, 1.15) * speedUp);
  }
  spawnTimer = setTimeout(scheduleSpawn, 300);

  function stats() {
    const left = Math.max(0, Math.ceil(p.time - elapsed()));
    api.setStats(`⏱ ${left}s · ⭐ ${score}${p.duel ? '' : `/${p.target}`}`); api.skor?.(score);
  }

  let warned = false;
  const iv = setInterval(() => {
    stats();
    if (!warned && p.time - elapsed() <= 10) { warned = true; api.say('10 detik lagi! Gaspol {pasangan}! ⏰', 'happy'); }
    if (elapsed() >= p.time) end();
  }, 150);

  function end() {
    if (done) return;
    done = true;
    clearInterval(iv);
    clearTimeout(spawnTimer);
    holes.forEach(hide);
    const win = score >= p.target;
    api.finish({
      win, score,
      stars: win ? Math.max(1, starsFor(score, p.target)) : 0,
      detail: win ? `Skor ${score} ⭐` : `Skor ${score}, butuh ${p.target}`,
    });
  }

  stats();
  if (window.__lqTest) window.__pop = { holes, hit };
  return {
    destroy() {
      done = true; cancelAnimationFrame(raf); V?.destroy();
      clearInterval(iv);
      clearTimeout(spawnTimer);
      holes.forEach((h) => clearTimeout(h.timer));
    },
  };
}
