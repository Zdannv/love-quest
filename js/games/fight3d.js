// Tampilan 3D Gelut Sayang: ring tinju empuk di festival malam, penonton loncat-loncat, dua-duanya pakai sarung tinju.
// Isinya cuma gambar; aturan & pesan antar HP tetap di fight.js. 125 titik arena = 1.
import { dunia, ruang, pemain, jenis, penonton, lampuHias, bendera, awan, gugur, hatiGeo, benda, gambar, makeFx3D, blob, rbox, kit, cv, tex, heart2d, lerpHex, clamp, blot, ikon } from '../dunia3d.js';
const { sin, cos, abs, min, max, PI, exp } = Math;

export function fightView(host, { me, opp, look, MOVES, ARENA }) {
  const S = dunia(host, { suasana: 'malam', pitch: 11, area: [-7, 7, 7, -5], sun: [-3.5, 10, 9] }), { scene, T, main } = S, gx = (x) => (x - ARENA / 2) / 125, K = kit(), RX = 4.1, RZ = 2.1;
  // ring: matras, pinggiran, tiang, tali
  K.add(rbox(RX * 2 + 0.7, 0.95, RZ * 2 + 0.7, 0.16, 4), lerpHex(main, '#4a2f8a', 0.35), 0, -0.5, 0).add(rbox(RX * 2 + 0.8, 0.16, RZ * 2 + 0.8, 0.08, 3), '#fff6e6', 0, -0.06, 0);
  for (const s of [-1, 1]) for (const z of [-1, 1]) { const c = s < 0 ? '#ff7f8f' : '#6db0f7'; K.add(new T.CylinderGeometry(0.11, 0.11, z < 0 ? 2.1 : 0.7, 12), '#fff6e6', s * RX, z < 0 ? 1.0 : 0.3, z * RZ).add(blob(0.19, 0.19, 0.19, 2, 12), '#ffd166', s * RX, z < 0 ? 2.1 : 0.72, z * RZ); if (z < 0) K.add(rbox(0.34, 1.5, 0.34, 0.14, 3), c, s * (RX - 0.18), 1.05, z * (RZ - 0.16)); }
  ['#ff8f9f', '#ffffff', '#7cc0ff'].forEach((c, i) => { const y = 0.6 + i * 0.52; K.add(new T.CylinderGeometry(0.045, 0.045, RX * 2, 8), c, 0, y, -RZ, 0, 0, PI / 2); for (const s of [-1, 1]) K.add(new T.CylinderGeometry(0.045, 0.045, RZ * 2, 8), c, s * RX, y, 0, PI / 2); });
  // tanah, panggung penonton
  K.add(rbox(40, 0.3, 22, 0.1, 1), '#5b4aa3', 0, -1.15, -8.6).add(rbox(40, 3, 0.4, 0.1, 1), '#4b3a94', 0, -2.4, RZ + 0.1).add(rbox(40, 0.3, 12, 0.1, 1), '#40327f', 0, -4, 8); const kursi = [];
  for (let r = 0; r < 4; r++) { K.add(rbox(24, 0.75, 1.15, 0.12, 2), ['#6f5bc0', '#7c67cd'][r % 2], 0, -0.62 + r * 0.72, -4.2 - r * 1.15); for (let i = 0; i < 17; i++) kursi.push([-9.6 + i * 1.2 + (r % 2) * 0.6, -0.26 + r * 0.72, -4.1 - r * 1.15, 1.18 + acakS(i * 7 + r) * 0.25]); }
  function acakS(i) { return abs(sin(i * 12.9)); }
  for (const s of [-1, 1]) { K.add(new T.CylinderGeometry(0.12, 0.16, 8, 10), '#4b3a94', s * 6.2, 2.8, -3.4).add(rbox(1.5, 0.9, 0.5, 0.12, 2), '#4b3a94', s * 6.0, 6.7, -3.3); for (let i = 0; i < 3; i++) K.add(blob(0.17, 0.17, 0.1, 2, 10), '#fff3c4', s * 6.0 + (i - 1) * 0.42, 6.7, -3.02); }
  for (const [x, y, s] of [[-6, 8.8, 1.3], [1.5, 10.2, 1.0], [7, 8.2, 1.5]]) awan(K, x, y, -16, s, '#8f7bd6');
  scene.add(K.mesh(0.14));
  { const m = gambar(RX * 2 + 0.3, RZ * 2 + 0.3, 768, (x, w, h) => { x.fillStyle = lerpHex(main, '#ffffff', 0.72); x.fillRect(0, 0, w, h); x.strokeStyle = lerpHex(main, '#ffffff', 0.3); x.lineWidth = 12; x.strokeRect(20, 20, w - 40, h - 40); x.beginPath(); x.ellipse(w / 2, h / 2, w * 0.2, h * 0.34, 0, 0, 7); x.fillStyle = lerpHex(main, '#ffffff', 0.55); x.fill(); x.fillStyle = '#fff'; heart2d(x, w / 2, h / 2, h * 0.2); }); m.rotation.x = -PI / 2; m.position.y = 0.03; scene.add(m); }
  { const m = gambar(5.4, 0.62, 640, (x, w, h) => { x.font = `700 ${h * 0.86}px Fredoka, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffe9a8'; x.fillText('GELUT SAYANG', w / 2, h * 0.56); }, { basic: true }); m.position.set(0, -0.52, RZ + 0.37); scene.add(m); }
  { const m = new T.Mesh(new T.CircleGeometry(1.1, 36), new T.MeshBasicMaterial({ color: '#fff3c9' })); m.position.set(-3.4, 9.2, -18); scene.add(m); const p = []; for (let i = 0; i < 60; i++) p.push(new T.Vector3(-12 + acakS(i) * 24, 5 + acakS(i * 3 + 1) * 9, -19)); scene.add(new T.Points(new T.BufferGeometry().setFromPoints(p), new T.PointsMaterial({ color: '#fff', size: 0.13, transparent: true, opacity: 0.8 }))); }
  lampuHias(scene, [-6.2, 6.1, -3.2], [0, 5.5, -3.4], 9, 0.8); lampuHias(scene, [0, 5.5, -3.4], [6.2, 6.1, -3.2], 9, 0.8); bendera(scene, [-7, 4.9, -3.6], [7, 4.9, -3.6], 18, 0.7);
  // sorot lampu
  const sorot = [-1, 1].map((s) => { const m = new T.Mesh(new T.ConeGeometry(1.7, 7.6, 24, 1, true), new T.MeshBasicMaterial({ color: '#fff0b8', transparent: true, opacity: 0.085, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); m.position.set(s * 3.6, 3.2, -1.2); m.rotation.z = -s * 0.62; scene.add(m); return m; });
  // penonton barisan depan, kelihatan dari belakang
  const D = penonton(scene, Array.from({ length: 15 }, (_, i) => [-8.4 + i * 1.2 + (i % 2) * 0.1, -2.62 - (i % 2) * 0.3, 3.9 + (i % 2) * 0.9, 1.75])); D.grup.children[1].visible = false;
  const P = penonton(scene, kursi), fx = makeFx3D(scene, { feathers: 10, puffs: 60 }), kertas = gugur(scene, 46, [-6, 6, 0, 8, -3, 2.5], ['#ffd166', '#c9aef7', '#8fd0ff', '#ffffff', '#ff9fb8'], { s: 0.09, v: 1.6 }); kertas.mesh.visible = false;

  const kinds = jenis(look.me.toon, look.opp.toon), acts = {};
  for (const [w, src] of [['me', me], ['opp', opp]]) { const l = look[w], a = pemain(scene, { kind: kinds[w], face: l.face, emoji: l.emoji, scale: 1.12, fase: w === 'me' ? 0 : 1.6 }), gc = w === 'me' ? '#ff5f7a' : '#3f8df0';
    a.arms.forEach((g) => { const k = kit().add(blob(0.24, 0.23, 0.25, 2.3, 16), gc).add(blob(0.1, 0.13, 0.11, 2.2, 10), gc, g.userData.s * -0.18, 0.02, 0.1).add(new T.TorusGeometry(0.13, 0.05, 8, 18), '#fff', 0, 0.19, 0, PI / 2), m = k.mesh(0.4); m.position.y = -0.5; g.add(m); g.userData.g = m; });
    const kotak = kit().add(blob(0.37, 0.2, 0.32, 2.4, 18), gc, 0, 0.32, 0.01).add(rbox(0.62, 0.08, 0.6, 0.04, 2), '#fff', 0, 0.46, 0.01).mesh(0.3); a.body.add(kotak);
    const tameng = new T.Mesh(blob(1.02, 1.3, 1.0, 2, 26), new T.MeshStandardMaterial({ color: '#9fd8ff', emissive: '#6fbcff', emissiveIntensity: 0.35, transparent: true, opacity: 0.32, depthWrite: false })); tameng.position.y = 1.1; tameng.visible = false; a.root.add(tameng);
    const mahkota = kit().add(new T.CylinderGeometry(0.3, 0.27, 0.16, 18, 1, true), '#ffd84d', 0, 0, 0); for (let i = 0; i < 6; i++) mahkota.add(new T.ConeGeometry(0.08, 0.2, 8), '#ffd84d', cos(i * 1.047) * 0.28, 0.15, sin(i * 1.047) * 0.28).add(blob(0.04, 0.04, 0.04, 2, 7), i % 2 ? '#ff7f9f' : '#7cc0ff', cos(i * 1.047) * 0.28, 0.27, sin(i * 1.047) * 0.28); const mk = mahkota.mesh(0.4); mk.position.set(0, 0.68, 0); mk.visible = false; a.head.add(mk);
    acts[w] = { a, src, w, tameng, mk, last: '', ko: 0, cb: 9 }; }
  const hg = hatiGeo(0.42, 0.24), hm = new T.MeshStandardMaterial({ color: '#ff6f9f', emissive: '#ff4f86', emissiveIntensity: 0.5, roughness: 0.35 }), peluru = new Map(); let t = 0, result = null, open = 0, koT = 0;

  function gerak(o, dt, st) {
    const { a, src: f, w } = o, foe = w === 'me' ? opp : me, dir = foe.x >= f.x ? 1 : -1, x = gx(f.x), y = f.y / 125, mv = MOVES[f.act], serang = f.act === 'punch' || f.act === 'kick' || f.act === 'special'; o.cb += dt;
    if (f.act !== o.last) { if (f.act === 'ko') { fx.puff(x, 0.2, 0, 10, 1.4, 2.2); S.shake(0.25); } o.last = f.act; }
    if (y < 0.02 && o.py > 0.25) { fx.puff(x, 0.12, 0.1, 5, 0.9, 1.2); } o.py = y;
    o.ko += ((f.act === 'ko' ? 1 : 0) - o.ko) * min(1, dt * 7);
    const jalan = f.act === 'walk', menang = f.act === 'win';
    a.alas = 0; a.step(dt, t, { x, y: y + o.ko * 0.32, z: 0, yaw: menang || st.state === 'intro' && st.stateT < 0.6 ? 0.12 * dir : dir * (serang ? 1.25 : 0.93), run: jalan ? 0.95 : 0, mood: menang ? 'senang' : 'biasa', putarCepat: serang ? 22 : 12, pose(P) {
      const nap = sin(t * 6 + (w === 'me' ? 0 : 2)); if (menang) return;
      if (f.act === 'ko') { P.pusing = 1; P.aLz = -1.3; P.aRz = 1.3; P.fLr = P.fRr = -0.7; P.cepat = 1; return; }
      // kuda-kuda: dua tangan ngepal di depan
      if (a.kena > 0.4) { P.aLx = -1.75 + nap * 0.09; P.aRx = -1.55 - nap * 0.09; P.aLz = 0.3; P.aRz = -0.3; P.aLs = P.aRs = 0.86; P.y += jalan ? 0 : abs(nap) * 0.05; P.tilt = 0.07; }
      if (y > 0.08) { P.fLy = 0.12; P.fRy = 0.2; P.fLr = 0.6; P.fRr = -0.3; P.aLz = -0.9; P.aRz = 0.9; P.sq = 0.06; }
      if (mv) { const u = f.t / mv.total, go = f.t >= mv.start * 0.75, ayun = go ? clamp(1 - (f.t - mv.end) / (mv.total - mv.end)) : 0; P.cepat = 1;
        if (f.act === 'punch') { P.aRx = go ? -1.57 : -0.4; P.aRs = go ? 0.9 + 1.75 * ayun : 0.7; P.aRz = -0.05; P.aRy = 0.1; P.aLx = -1.9; P.tilt = go ? 0.3 * ayun : -0.16; P.hx = -0.05; P.sq = go ? -0.04 : -0.1; }
        else if (f.act === 'kick') { P.fRz = go ? 1.55 * ayun : -0.25; P.fRy = go ? 0.85 * ayun : 0.2; P.fRr = go ? -1.35 * ayun : 0.5; P.tilt = go ? -0.34 * ayun : 0.12; P.aLz = -1.1; P.aRz = 1.1; P.aLx = P.aRx = -0.4; P.y += go ? 0.12 : -0.03; }
        else { P.aLx = P.aRx = go ? -1.57 : 1.0; P.aLs = P.aRs = go ? 1.35 : 0.8; P.aLz = 0.18; P.aRz = -0.18; P.sq = go ? 0.08 : -0.2; P.tilt = go ? 0.2 : -0.2; P.y += sin(u * PI) * 0.2; } }
      if (f.act === 'block') { P.aLx = -2.05; P.aRx = -2.05; P.aLz = 0.62; P.aRz = -0.62; P.aLs = P.aRs = 0.95; P.sq = -0.13; P.hx = 0.18; P.tilt = -0.06; }
    } });
    a.root.rotation.z = dir * o.ko * 1.32; a.root.position.x = x - dir * o.ko * 0.5; if (o.ko > 0.02) a.shade.scale.setScalar(1 + o.ko * 0.3);
    o.tameng.visible = f.act === 'block'; if (o.tameng.visible) { const p = 1 + sin(t * 9) * 0.025 + max(0, 0.2 - o.cb) * 0.9; o.tameng.scale.setScalar(p); o.tameng.material.opacity = 0.28 + max(0, 0.25 - o.cb) * 2; }
    o.mk.visible = menang; if (menang) o.mk.rotation.y = t * 1.5;
    if (f.act === 'hurt') a.flash(Math.floor(f.t * 22) % 2 ? 0.45 : 0);
  }
  const kotakK = (f, m) => { const x = gx(f.x), y = f.y / 125; return [[x - m, 0, 0.6], [x + m, 0, 0.6], [x - m, 2.75 + y * 0.7, 0], [x + m, 2.75 + y * 0.7, 0]]; };
  return {
    stage: S, resize(wrap, atas) { ruang(S, wrap, atas, '.fp-move button, .fp-act button, .kb-hint', 14); },
    kena(w, dmg, tangkis, arah) { const o = acts[w], x = gx(o.src.x), y = o.src.y / 125; if (tangkis) { o.cb = 0; fx.puff(x - arah * 0.7, 1.3 + y, 0.6, 4, 0.7, 1); fx.word('Eits!', x, 2.9 + y, 0.6, '#3f8df0'); S.shake(0.05); return; }
      o.a.kenaHit(arah); fx.puff(x - arah * 0.5, 1.4 + y, 0.7, 9, 1.2, 2.4); fx.word(dmg >= 15 ? 'DUARR!' : ['BUKK!', 'PLAKK!', 'DEZIG!', 'BUGG!'][Math.floor(Math.random() * 4)], x, 2.95 + y, 0.6, w === 'me' ? '#e0457b' : '#7b45c9'); S.shake(dmg >= 15 ? 0.3 : w === 'me' ? 0.17 : 0.12); P.ramai = max(P.ramai, 0.55); },
    over(r) { result = r; P.ramai = 3; kertas.mesh.visible = true; }, reset() { result = null; P.ramai = 0.8; kertas.mesh.visible = false; },
    frame(dt, st) {
      t += dt; S.resize(); if (!S.W) return; gerak(acts.me, dt, st); gerak(acts.opp, dt, st); P.update(t, dt); D.ramai = P.ramai; D.update(t, 0); if (kertas.mesh.visible) kertas.update(t);
      for (const pr of st.projs) { let h = peluru.get(pr); if (!h) { h = new T.Mesh(hg, hm); h.castShadow = true; scene.add(h); peluru.set(pr, h); h.userData.n = 0; } const x = gx(pr.x); h.position.set(x, 1.25 + sin(t * 12) * 0.08, 0.1); h.rotation.set(0, sin(t * 9) * 0.5, sin(t * 7) * 0.12); h.scale.setScalar(1.25 + sin(t * 18) * 0.1); h.userData.n -= dt; if (h.userData.n <= 0) { h.userData.n = 0.05; fx.puff(x - pr.dir * 0.4, 1.25, 0, 1, 0.8, 0.4); } h.userData.t = t; }
      for (const [k, h] of peluru) if (h.userData.t !== t) { fx.puff(h.position.x, 1.25, 0.2, 8, 1.1, 2); h.removeFromParent(); peluru.delete(k); }
      sorot.forEach((m, i) => { m.rotation.z = (i ? -1 : 1) * (0.62 + sin(t * 0.7 + i) * 0.14); }); fx.update(dt, t);
      if (st.state === 'intro' && open < 0.01) { S.aim([[-RX, -0.8, RZ], [RX, -0.8, RZ], [0, 6, -3]]); S.moveCam(1); } open = min(1, open + dt);
      const pemenang = result && !result.draw ? (result.won ? me : opp) : null; S.aim(pemenang ? [...kotakK(pemenang, 1.7), ...kotakK(pemenang === me ? opp : me, 0.9)] : [...kotakK(me, 1.25), ...kotakK(opp, 1.25)], 13.5, 0.32); S.moveCam(1 - exp(-dt * (st.state === 'intro' ? 2.4 : 4.2))); S.render(dt, t);
    },
    destroy() { S.destroy(); },
  };
}
