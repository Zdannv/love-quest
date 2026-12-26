// Terbang Tinggi: tap buat bikin karakter terbang, lewati tiang bunga dan ambil 💖.
// Dibuat santai: 3 nyawa, dan kalau nabrak owl cuma kedip lalu lanjut terbang.
// Mode balapan online (p.race): tiang pakai angka acak yang sama (p.rng), karakter lawan ikut kelihatan.
import { rand, drawEmoji, drawFace, loadImage } from '../util.js';
import { drawSky, drawGround, makeFx, outlined, roundRect } from '../scene.js';
import { load3D } from '../game3d.js';
import { panggung, kalian } from '../dunia3d.js';
import { flyView } from './fly3d.js';

export const prepare = load3D; // game-loader nunggu ini dulu

export function startFly(stage, p, api) {
  const face = loadImage(p.face);
  const rng = p.rng || Math.random;
  const rnd = (a, b) => a + rng() * (b - a);
  const race = p.race || null;
  const ghostFace = race ? loadImage(race.face) : null;
  const canvas = document.createElement('canvas');
  canvas.className = 'catch-canvas';
  stage.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  let W = 0, H = 0, k = 1;
  function resize() {
    const r = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    k = Math.min(1.25, Math.max(0.8, H / 650));
  }
  resize();

  const owl = { x: W * 0.28, y: H * 0.45, vy: 0, size: 46 * k };
  let pillars = [], hearts = [], floats = [];
  let started = false, done = false, raf = 0, last = performance.now();
  const fx = makeFx();
  const floorY = () => H - 44 * k; // batas tanah
  let scroll = 0, flapT = 1, clock = 0;
  let passed = 0, lives = p.lives, hurtT = 0, spawnX = 0, collected = 0, lastStats = '';
  const pillarW = 62 * k;

  const K0 = kalian(), P3 = panggung(stage, canvas, true, (view) => flyView(view, { look: { ...(p.toon === 'm' ? K0.m : K0.f), face: p.face, emoji: p.flyer }, ghost: race && { ...(p.toon === 'm' ? K0.f : K0.m), face: race.face, emoji: race.emoji, name: race.name } })), V = P3?.V, U = () => 34 * k; // 3D; kanvasnya tetap dipakai buat ukuran & sentuhan
  function flap() {
    if (done) return;
    if (!started) { started = true; if (!V) api.say('Terbang terus {pasangan}! {karakter}', 'happy'); }
    owl.vy = -390 * k;
    flapT = 0; V?.kepak();
    fx.puff(owl.x - owl.size * 0.4, owl.y + owl.size * 0.3, 'rgba(255,255,255,.9)', 7 * k);
    api.sfx('flip');
  }
  // ---------- Nonton pasangan setelah jatuh ----------
  // Yang masih terbang ngirim posisi & tiangnya (dihitung dari jarak terbang, jadi gerakannya tetap mulus walau sinyalnya naik turun).
  const nt = { on: false, s: [], h: 0, g: null, at: 0, p: new Map(), l: new Map(), y: 0, vy: 0, sem: 0 };
  const q3 = (v) => Math.round(v * 1000) / 1000;
  let nomor = 0, laju = 0;
  function lapor() {
    const g = race.ghost(), s = { y: q3(owl.y / H), passed, alive: !done };
    if (g && !g.alive && !done) { const F = floorY(); Object.assign(s, { f: q3(owl.y / F), v: q3(owl.vy / F), sc: q3(scroll / k), sp: q3(laju / k), lv: lives, hu: hurtT > 0 ? 1 : 0, kp: q3(Math.min(9, flapT)), pl: pillars.map((o) => [o.id, q3((o.x - owl.x) / k), q3(o.gy / F), q3(o.gap / F)]), ht: hearts.filter((o) => !o.got).map((o) => [o.id, q3((o.x - owl.x) / k), q3(o.y / F)]) }); }
    return s;
  }
  function nonton(dt) {
    const g = race?.ghost(), now = performance.now();
    if (g?.pl && g !== nt.g) {
      nt.g = g; const akhir = nt.s.at(-1);
      if (!akhir || g.sc > akhir.sc) { nt.s.push(g); nt.at = now; if (nt.s.length > 14) nt.s.shift(); }
      for (const [id, x, gy, gap] of g.pl) nt.p.set(id, { id, w: x + g.sc, gy, gap, x: 0 });
      const ada = new Set(g.ht.map((h) => h[0]));
      for (const [id, x, y] of g.ht) if (!nt.l.has(id)) nt.l.set(id, { id, w: x + g.sc, fy: y, x: 0, y: 0 });
      for (const [id, h] of nt.l) if (!ada.has(id) && !h.habis) h.habis = g.sc; // udah diambil / kelewat
    }
    const Z = nt.s.at(-1); if (!Z || deadT < 0.9) return false;
    if (!nt.on) { nt.on = true; nt.h = Z.sc - Z.sp * 0.22; kilat(); api.say(`Kamu nonton ${race.name} sekarang 👀`, 'happy'); }
    const umur = Math.min(0.5, (now - nt.at) / 1000), mau = Z.sc + Z.sp * (umur - 0.22);
    nt.h = Math.min(Z.sc, nt.h + Z.sp * dt * Math.max(0.5, Math.min(1.6, 1 + (mau - nt.h) / (Z.sp * 0.5 || 1))));
    let A = nt.s[0], B = Z; for (let i = 1; i < nt.s.length; i++) if (nt.s[i].sc >= nt.h) { A = nt.s[i - 1]; B = nt.s[i]; break; }
    const d = B.sc - A.sc, u = d > 0 ? Math.max(0, Math.min(1, (nt.h - A.sc) / d)) : 1, m = d / (B.sp || 1), F = floorY(), u2 = u * u, u3 = u2 * u;
    nt.y = Math.max(owl.size / 2, Math.min(F - owl.size / 2, F * ((2 * u3 - 3 * u2 + 1) * A.f + (u3 - 2 * u2 + u) * m * A.v + (3 * u2 - 2 * u3) * B.f + (u3 - u2) * m * B.v)));
    nt.vy = F * (A.v + (B.v - A.v) * u); nt.kp = (B.kp ?? 9) - (B.sc - nt.h) / (B.sp || 1); if (nt.kp < 0) nt.kp = 9;
    scroll = nt.h * k; hurtT = B.hu ? 0.6 : 0;
    for (const o of nt.p.values()) { o.x = owl.x + (o.w - nt.h) * k; if (o.x < -pillarW - 40) nt.p.delete(o.id); }
    for (const [id, h] of nt.l) { h.x = owl.x + (h.w - nt.h) * k; h.y = h.fy * F; if (h.habis && nt.h >= h.habis - Z.sp * 0.12) { nt.l.delete(id); if (Math.abs(h.x - owl.x) < 60 * k) { V?.ambil((h.x - owl.x) / U(), (F - h.y) / U()); fx.burst(h.x, h.y, { n: 8, colors: ['#ff5c93', '#fff'], speed: 120 }); } } else if (h.x < -40) nt.l.delete(id); }
    pillars = [...nt.p.values()].map((o) => ({ x: o.x, gy: o.gy * F, gap: o.gap * F })).sort((a, b) => a.x - b.x); hearts = [...nt.l.values()];
    return true;
  }
  // kilat putih pas kameranya pindah ke pasangan
  function kilat() { const e = document.createElement('i'); e.className = 'fl-kilat'; stage.appendChild(e); setTimeout(() => e.remove(), 520); }
  // tap waktu nonton = kirim semangat, nongol di HP dia
  function semangati() { const now = performance.now(); if (!nt.on || !race.ghost()?.alive || now - nt.sem < 350) return; nt.sem = now; race.semangat?.(); api.sfx('pop'); V?.semangat(true); addFloat(owl.x - 30 * k, H * 0.4, '💖', '#ff5c93'); }
  const onPointer = (e) => { e.preventDefault(); if (done) semangati(); else flap(); };
  const onKey = (e) => { if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); if (e.repeat) return; if (done) semangati(); else flap(); } };
  canvas.addEventListener('pointerdown', onPointer);
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', resize);

  // Mode skor & balapan berdua: makin lama makin susah, pelan-pelan & ada batasnya (celah maks -55, cepat maks +110)
  const ramp = Boolean(p.endless || p.race);
  function addPillar(x) {
    const gap = (ramp ? Math.max(p.gap - 55, p.gap - passed * 1.3) : p.gap) * k;
    const margin = 60 * k;
    const gy = rnd(margin + gap / 2, floorY() - margin * 0.6 - gap / 2);
    nomor++; pillars.push({ id: nomor, x, gy, gap, passed: false });
    if (rng() < 0.8) hearts.push({ id: nomor, x: x + pillarW / 2, y: gy + rnd(-gap / 4, gap / 4), got: false });
  }

  function addFloat(x, y, text, color) { floats.push({ x, y, text, color, life: 1 }); }

  function hit() {
    if (hurtT > 0) return;
    lives--;
    hurtT = 1.4;
    owl.vy = -200 * k;
    fx.burst(owl.x, owl.y, { n: 14, colors: ['#ff4d6d', '#ffd166', '#fff'] });
    api.sfx('bad');
    api.streak(false);
    V?.nabrak(); if (!V) api.say('Aww nabrak 😵 hati-hati {pasangan}!', 'sad');
    addFloat(owl.x, owl.y - 30, 'Aww!', '#ff4d6d');
    if (lives <= 0) end(false);
  }

  function update(dt) {
    hurtT = Math.max(0, hurtT - dt);
    clock += dt; flapT += dt; fx.step(dt);
    for (const f of floats) { f.y -= 40 * dt; f.life -= dt * 1.2; }
    floats = floats.filter((f) => f.life > 0);
    if (!started) { owl.y = H * 0.45 + Math.sin(performance.now() / 300) * 8; return; }

    owl.vy += 1250 * k * dt;
    owl.y += owl.vy * dt;
    if (owl.y < owl.size / 2) { owl.y = owl.size / 2; owl.vy = 0; }
    if (owl.y > floorY() - owl.size / 2) { owl.y = floorY() - owl.size / 2; owl.vy = -330 * k; hit(); }

    const speed = (ramp ? Math.min(p.speed + 110, p.speed + passed * 2.3) : p.speed) * k;
    laju = speed; scroll += speed * dt;
    spawnX -= speed * dt;
    if (spawnX <= 0) { addPillar(W + 10); spawnX = p.spacing * k; }

    const r = owl.size * 0.36;
    for (const pl of pillars) {
      pl.x -= speed * dt;
      const inX = owl.x + r > pl.x && owl.x - r < pl.x + pillarW;
      if (inX && (owl.y - r < pl.gy - pl.gap / 2 || owl.y + r > pl.gy + pl.gap / 2)) hit();
      if (!pl.passed && pl.x + pillarW < owl.x - r) {
        pl.passed = true;
        passed++;
        api.sfx('pop');
        api.streak(true);
        if ((passed >= p.target || passed >= (race?.batas?.() ?? Infinity)) && !done) end(true);
        else if (ramp && passed % 10 === 0 && passed <= 40) api.say(passed >= 40 ? `${passed} tiang! Ini udah kecepatan maksimal 🔥` : `${passed} tiang! Makin cepet & celahnya makin sempit 😬`, 'happy');
      }
    }
    for (const h of hearts) {
      h.x -= speed * dt;
      if (!h.got && Math.hypot(h.x - owl.x, h.y - owl.y) < r + 16 * k) {
        h.got = true;
        collected++;
        api.sfx('good');
        fx.burst(h.x, h.y, { n: 10, colors: ['#ff5c93', '#ffb3cf', '#fff'], speed: 140 });
        V?.ambil((h.x - owl.x) / U(), (floorY() - h.y) / U()); addFloat(h.x, h.y - 20, '+💖', '#ff5c93');
      }
    }
    pillars = pillars.filter((pl) => pl.x > -pillarW - 10);
    hearts = hearts.filter((h) => !h.got && h.x > -30);
  }

  // Tiang permen: badan belang + topi lebih lebar di ujung celah
  function drawPillar(x, y, h, capAtBottom) {
    const g = ctx.createLinearGradient(x, 0, x + pillarW, 0);
    g.addColorStop(0, '#ff9cc4'); g.addColorStop(0.35, '#ffd0e3'); g.addColorStop(1, '#f06aa6');
    ctx.fillStyle = g; ctx.fillRect(x, y, pillarW, h);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, pillarW, h); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 9 * k;
    for (let yy = y - pillarW + ((capAtBottom ? y + h : y) % (34 * k)); yy < y + h + pillarW; yy += 34 * k) { ctx.beginPath(); ctx.moveTo(x - 4, yy + pillarW * 0.6); ctx.lineTo(x + pillarW + 4, yy); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = '#d9508f'; ctx.lineWidth = 2.5; ctx.strokeRect(x, y, pillarW, h);
    const ch = 26 * k, cy = capAtBottom ? y + h - ch : y, cx = x - 7 * k, cw = pillarW + 14 * k;
    const cg = ctx.createLinearGradient(cx, 0, cx + cw, 0);
    cg.addColorStop(0, '#ff7fb3'); cg.addColorStop(0.3, '#ffc2dc'); cg.addColorStop(1, '#e8558f');
    ctx.fillStyle = cg; roundRect(ctx, cx, cy, cw, ch, 9 * k); ctx.fill(); ctx.stroke();
    drawEmoji(ctx, '🌸', x + pillarW / 2, cy + ch / 2, 22 * k);
  }

  // Sayap kecil yang ngepak tiap tap
  function drawWings(size) {
    const a = flapT < 0.28 ? Math.sin((flapT / 0.28) * Math.PI) * 0.9 : Math.sin(clock * 9) * 0.12;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.scale(side, 1); ctx.translate(-size * 0.42, 0); ctx.rotate(-0.5 + a);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#ffb3cf'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(-size * 0.3, -size * 0.06, size * 0.36, size * 0.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(-size * 0.22, size * 0.12, size * 0.24, size * 0.13, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  let menang = false, deadT = 0;
  const teks = () => { const n3 = `${'❤️'.repeat(Math.max(0, lives))}${'🤍'.repeat(p.lives - Math.max(0, lives))}`; return race?.coopTarget ? `Berdua ${passed + (race.ghost()?.passed ?? 0)}/${race.coopTarget} · ${n3}` : race ? `Kamu ${passed} · ${race.name} ${race.ghost()?.passed ?? 0} · ${nt.on ? `${'❤️'.repeat(Math.max(0, nt.s.at(-1).lv))}${'🤍'.repeat(Math.max(0, p.lives - nt.s.at(-1).lv))}` : n3}` : p.endless ? `Skor ${passed} · 🏆 ${Math.max(p.best || 0, passed)} · ${n3}` : `${passed}/${p.target} tiang · 💖 ${collected} · ${n3}`; };
  function draw(dt) {
    if (!V) return draw2D();
    V.frame(dt, { k, W, H, x: owl.x, y: owl.y, vy: owl.vy, kepak: flapT, lantai: floorY(), scroll, pillars, hearts, lebar: pillarW, hurt: hurtT, ghost: race?.ghost(), menang: done && menang, kalah: done && !menang, tonton: nt.on ? { y: nt.y, vy: nt.vy, kepak: nt.kp, hidup: race.ghost().alive } : null });
    const b = race?.batas?.();
    P3.tip.tulis(!started ? 'Tap buat terbang' : nt.on ? (race.ghost().alive ? `Nonton ${race.name} · tap buat nyemangatin 💖` : '') : !done && b ? (race.coopTarget ? `${race.name} jatuh, lanjutin buat berdua!` : `${race.name} jatuh! Lewat ${b - passed} tiang lagi = menang`) : ''); const s = teks(); if (s !== lastStats) { api.setStats(s); lastStats = s; }
  }
  function draw2D() {
    ctx.clearRect(0, 0, W, H);
    drawSky(ctx, W, H, floorY(), scroll, clock, 'day', k);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const pl of pillars) {
      drawPillar(pl.x, -20, pl.gy - pl.gap / 2 + 20, true);
      drawPillar(pl.x, pl.gy + pl.gap / 2, floorY() - (pl.gy + pl.gap / 2) + 4, false);
    }
    drawGround(ctx, W, H, floorY(), scroll, 'day', k);
    for (const h of hearts) drawEmoji(ctx, '💖', h.x, h.y + Math.sin((h.x + performance.now() / 5) / 30) * 4, 26 * k);

    if (race) {
      // Lawan: posisi tingginya dikirim lewat online, digambar agak transparan di sebelah kita
      const g = race.ghost();
      if (g && !nt.on) {
        const gx = owl.x + 34 * k;
        ctx.save();
        ctx.globalAlpha = g.alive ? 0.55 : 0.25;
        ctx.translate(gx, g.y * H);
        if (ghostFace) drawFace(ctx, ghostFace, 0, 0, owl.size * 0.42, race.emoji || '🐱');
        else drawEmoji(ctx, race.emoji || '🐱', 0, 0, owl.size * 0.85);
        ctx.globalAlpha = g.alive ? 0.9 : 0.4;
        ctx.font = `600 ${Math.round(12 * k)}px Fredoka, sans-serif`;
        ctx.fillStyle = '#6a2c52';
        ctx.fillText(race.name, 0, -owl.size * 0.62);
        ctx.restore();
      }
    }

    ctx.save();
    ctx.translate(owl.x, nt.on ? nt.y : owl.y);
    ctx.rotate(Math.max(-0.4, Math.min(0.6, (nt.on ? nt.vy : owl.vy) / (900 * k))));
    if (hurtT > 0 && Math.floor(hurtT * 12) % 2) ctx.globalAlpha = 0.35;
    drawWings(owl.size);
    const muka = nt.on ? ghostFace : face, em = (nt.on ? race.emoji : p.flyer) || '🦉';
    if (muka) drawFace(ctx, muka, 0, 0, owl.size * 0.5, em);
    else drawEmoji(ctx, em, 0, 0, owl.size);
    ctx.restore();
    fx.draw(ctx);

    if (!started) {
      outlined(ctx, 'Tap buat terbang! 👆', W / 2, H * 0.66 + Math.sin(clock * 4) * 4, 23 * k);
    }

    ctx.font = `700 ${Math.round(22 * k)}px Fredoka, sans-serif`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#fff';
    for (const f of floats) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    const hearts3 = `${'❤️'.repeat(Math.max(0, lives))}${'🤍'.repeat(p.lives - Math.max(0, lives))}`;
    const s = race?.coopTarget
      ? `🌸 Berdua ${passed + (race.ghost()?.passed ?? 0)}/${race.coopTarget} · ${hearts3}`
      : race
      ? `🌸 Kamu ${passed} · ${race.name} ${race.ghost()?.passed ?? 0} · ${hearts3}`
      : p.endless
      ? `🌸 Skor ${passed} · 🏆 ${Math.max(p.best || 0, passed)} · ${hearts3}`
      : `🌸 ${passed}/${p.target} · 💖 ${collected} · ${hearts3}`;
    if (s !== lastStats) { api.setStats(s); lastStats = s; }
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    if (!done) update(dt); else if (race) { deadT += dt; nonton(dt); }
    race?.tick(lapor());
    draw(dt);
  }
  raf = requestAnimationFrame(loop);
  // pasangan yang udah jatuh ngirim semangat
  if (race) race.terima = () => { if (done) return; V?.semangat(false); api.sfx('good'); addFloat(owl.x + 26 * k, owl.y - 30 * k, '💖', '#ff5c93'); };

  function end(win) {
    if (done) return;
    done = true; menang = win || Boolean(p.endless);
    const stars = win ? Math.max(1, lives) : 0;
    if (p.endless) { api.finish({ win: true, score: passed, detail: `Lewat ${passed} tiang, dapet ${collected} 💖` }); return; }
    if (race) { race.tick({ ...lapor(), alive: false }, true); api.finish({ win, passed, collected }); return; }
    api.finish({ win, stars, detail: win ? `Lewat ${passed} tiang, dapet ${collected} 💖` : `Lewat ${passed} dari ${p.target} tiang` });
  }

  if (window.__lqTest) window.__fly = { owl, nt, jatuh() { lives = 1; hurtT = 0; hit(); }, get passed() { return passed; }, set passed(v) { passed = v; }, get done() { return done; }, flap, pillarW, get pillars() { return pillars; }, get H() { return H; }, floorY };
  return {
    destroy() {
      done = true; V?.destroy(); P3?.tip.tulis();
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', resize);
    },
  };
}
