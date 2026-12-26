// Tampilan 3D Sumo Gemoy: matras tanah liat di pulau melayang, pohon sakura, lampion, dua pesumo piyama berperut bulat.
// Aturan & pesan antar HP tetap di sumo.js. 100 titik arena = 1.
import { dunia, ruang, pemain, jenis, penonton, awan, pohon, semak, bunga, lampion, bendera, gugur, ikon, makeFx3D, blob, rbox, tube, kit, lerpHex, clamp, hatiGeo, blot } from '../dunia3d.js';
const { sin, cos, abs, min, max, PI, exp, hypot, atan2 } = Math;

export function sumoView(host, { me, opp, look, CX, CY, RING0, R }) {
  const S = dunia(host, { suasana: 'sore', langit: ['#8f8df5', '#f4b0a6', '#ffe3b0'], pitch: 44, area: [-8, 8, 8, -8], sun: [-5, 11, 5] }), { scene, T, main } = S, gx = (x) => (x - CX) / 100, gz = (y) => (y - CY) / 100, K = kit(), B = 5.15;
  // pulau, panggung tanah liat
  K.add(blob(9.6, 5.2, 8.6, 2.6, 34), '#a9785c', 0, -5.35, -0.4).add(new T.CylinderGeometry(9.2, 9.5, 0.7, 48), '#7fd28d', 0, -1.15, -0.4).add(new T.CylinderGeometry(9.0, 9.0, 0.1, 48), '#93dfa0', 0, -0.78, -0.4);
  K.add(rbox(B * 2, 0.8, B * 2, 0.16, 4), '#d79a68', 0, -0.42, 0).add(rbox(B * 2 - 0.16, 0.1, B * 2 - 0.16, 0.05, 2), '#eec390', 0, -0.03, 0);
  for (let i = 0; i < 3; i++) K.add(rbox(1.6, 0.24, 0.34, 0.06, 2), '#e3ad7a', 0, -0.62 + i * 0.22, B + 0.62 - i * 0.24);
  for (const [x, z, s, d] of [[-6.9, -4.6, 1.25, 'sakura'], [6.8, -4.9, 1.35, 'sakura'], [-3.4, -7.2, 1.15, 'sakura'], [3.2, -7.4, 1.05, 'sakura'], [7.4, 3.6, 0.95, 'sakura'], [-7.5, 3.4, 1.0, 'sakura']]) pohon(K, x, -0.8, z, s, d);
  for (const [x, z, s] of [[-7.6, -0.6, 0.9], [7.7, -0.8, 1], [-5.9, 6.0, 0.8], [6.0, 6.0, 0.85], [0.2, -7.8, 1]]) semak(K, x, -0.75, z, s);
  for (let i = 0; i < 16; i++) { const a = i * 2.39, r = 6.4 + (i % 3) * 0.7; bunga(K, sin(a) * r, -0.74, cos(a) * r * 0.94, 1.5, ['#ffb3cb', '#fff', '#ffd166'][i % 3]); }
  // gerbang torii di belakang
  for (const s of [-1, 1]) K.add(new T.CylinderGeometry(0.2, 0.25, 3.7, 12), '#ff7f6e', s * 1.9, 1.05, -6.3); K.add(rbox(5.4, 0.36, 0.5, 0.12, 3), '#ff7f6e', 0, 2.95, -6.3).add(rbox(4.4, 0.26, 0.34, 0.08, 2), '#ff7f6e', 0, 2.3, -6.3).add(rbox(5.9, 0.2, 0.62, 0.09, 2), '#4a3a72', 0, 3.2, -6.3);
  for (const [x, z] of [[-B, -B], [B, -B], [-B, B], [B, B]]) { K.add(new T.CylinderGeometry(0.09, 0.11, 1.9, 10), '#8a5f45', x, 0.5, z).add(rbox(0.9, 0.09, 0.09, 0.04, 1), '#8a5f45', x - Math.sign(x) * 0.3, 1.44, z); lampion(K, x - Math.sign(x) * 0.62, 0.98, z, 1.05, z < 0 ? '#ff8a7a' : lerpHex(main, '#ffffff', 0.15)); }
  for (const [x, y, z, s] of [[-9, -3.4, 6, 2], [9.5, -3, 5, 2.2], [-11, 0.5, -9, 2], [11, 1.2, -10, 2.2], [0, -4.4, 9.5, 2.6]]) awan(K, x, y, z, s);
  scene.add(K.mesh(0.14));
  const kursi = []; for (let i = 0; i < 9; i++) kursi.push([-6.35, -0.74, -3.4 + i * 0.84, 0.95], [6.35, -0.74, -3.4 + i * 0.84, 0.95]); for (let i = 0; i < 11; i++) kursi.push([-4.4 + i * 0.88, -0.74, -5.75, 0.95]);
  const P = penonton(scene, kursi), kel = gugur(scene, 34, [-7, 7, -0.5, 7, -7, 6]), fx = makeFx3D(scene, { feathers: 10, puffs: 70 }); bendera(scene, [-6.6, 3.6, -6.1], [6.6, 3.6, -6.1], 18, 0.9);
  // lingkaran pasir terang + tali: ikut mengecil bareng matras
  const pasir = new T.Mesh(new T.CircleGeometry(1, 72), new T.MeshStandardMaterial({ color: '#fff0cd', roughness: 1 })); pasir.rotation.x = -PI / 2; pasir.position.y = 0.035; pasir.receiveShadow = true; scene.add(pasir);
  const nT = 44, tali = new T.InstancedMesh(rbox(0.6, 0.24, 0.27, 0.11, 3), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }), nT), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), Z = new T.Vector3(), C = new T.Color(); for (let i = 0; i < nT; i++) tali.setColorAt(i, C.set(i % 2 ? '#ffe2a0' : '#f3bf6b')); tali.castShadow = tali.receiveShadow = true; scene.add(tali);
  const garis = [-1, 1].map((s) => { const g = new T.Mesh(rbox(1.1, 0.03, 0.12, 0.01, 1), new T.MeshStandardMaterial({ color: '#fff' })); g.position.set(0, 0.045, s * 0.95); scene.add(g); return g; }); let rr = 0;
  function atur(r) { if (abs(r - rr) < 0.002) return; rr = r; pasir.scale.setScalar(r); for (let i = 0; i < nT; i++) { const a = (i / nT) * PI * 2; M.compose(V.set(sin(a) * r, 0.07, cos(a) * r), Q.setFromEuler(E.set(0, a, 0)), Z.set((r * PI * 2) / nT / 0.6 * 1.04, 1, 1)); tali.setMatrixAt(i, M); } tali.instanceMatrix.needsUpdate = true; } atur(RING0 / 100);

  const kinds = jenis(look.me.toon, look.opp.toon), A = {};
  for (const [w, src] of [['me', me], ['opp', opp]]) { const l = look[w], a = pemain(scene, { kind: kinds[w], face: l.face, emoji: l.emoji, fase: w === 'me' ? 0 : 1.7 }), light = kinds[w] === 'kelinci' ? '#fff6fd' : '#f3fbff', belt = kinds[w] === 'kelinci' ? '#ffcf5c' : '#ff8a66';
    const g = kit().add(blob(0.74, 0.6, 0.68, 2.2, 28), a.main, 0, 0.62, 0).add(blob(0.5, 0.42, 0.2, 2.2, 20), light, 0, 0.64, 0.53).add(blob(0.05, 0.05, 0.03, 2, 8), a.dark, 0, 0.6, 0.735).add(blob(0.735, 0.17, 0.685, 2.4, 28), belt, 0, 0.34, 0).add(blob(0.17, 0.13, 0.12, 2.3, 12), lerpHex(belt, '#ffffff', 0.35), 0, 0.36, -0.7); for (let i = -2; i <= 2; i++) g.add(rbox(0.1, 0.27, 0.05, 0.02, 2), lerpHex(belt, '#ffffff', 0.25), i * 0.13, 0.19, 0.66); a.body.add(g.mesh(0.3)); a.arms.forEach((m) => (m.position.x = m.userData.s * 0.66));
    a.head.add(kit().add(blob(0.09, 0.09, 0.09, 2, 10), '#4a3a52', 0, 0.6, 0).add(blob(0.21, 0.12, 0.18, 2.2, 14), '#4a3a52', 0, 0.71, -0.02).add(new T.TorusGeometry(0.09, 0.03, 6, 14), belt, 0, 0.625, 0, PI / 2).mesh(0.3)); a.head.position.y = 1.55;
    const api = ikon('🔥', 0.75), brg = ikon('🍔', 0.75); api.visible = brg.visible = false; scene.add(api, brg); A[w] = { a, src, w, api, brg, big: 0, dust: 0, sq: 0, jx: 0, jz: 0, vx: 0, vz: 0 }; }
  const cincin = new T.Mesh(new T.RingGeometry(0.86, 0.98, 48), new T.MeshBasicMaterial({ color: main, transparent: true, opacity: 0.9, depthWrite: false })); cincin.rotation.x = -PI / 2; cincin.position.y = 0.06; scene.add(cincin);
  const item = new Map(); let t = 0, open = 0, res = null;

  function gerak(o, foe, dt, st) {
    const { a, src: s, w } = o, sp = hypot(s.vx, s.vy) / 100, siap = st.state === 'intro' && st.stateT < 0.9, menang = st.state === 'over' && (st.result === (w === 'me')), dash = s.dash > 0; o.big += ((s.big > 0 ? 1 : 0) - o.big) * min(1, dt * 7); let x = gx(s.x), z = gz(s.y), y = 0;
    if ((s.sq || 0) > o.sq + 0.3) a.kenaHit(s.vx > 0 ? -1 : 1); o.sq = s.sq || 0;
    if (s.out) { const u = s.out, d = hypot(x, z) || 1; if (!o.jx && !o.jz) { o.jx = x / d; o.jz = z / d; fx.word('Aaaa~', x, 2.9, z, '#7b45c9'); fx.puff(x, 0.2, z, 8, 1.3, 2); S.shake(0.2); P.ramai = 3; } const j = u * 4.6; x += o.jx * j; z += o.jz * j; y = u * 4.6 - u * u * 7.2; if (hypot(x, z) < 5.3 && y < 0) y = 0; a.root.visible = y > -7; } else { o.jx = o.jz = 0; a.root.visible = true; }
    const fl = s.out ? min(1, s.out * 2.2) : 0; a.root.scale.setScalar(1.02 * (1 + o.big * 0.27));
    const kaget = a.kena < 0.35; a.step(dt, t, { x, y, z, yaw: siap || menang ? 0 : atan2(gx(foe.x) - x, gz(foe.y) - z), run: s.out || siap ? 0 : clamp(sp / 3), mood: menang ? 'senang' : 'biasa', putarCepat: 9, pose(P2) {
      if (menang) return;
      if (s.out) { P2.aLz = -2.2 - sin(t * 30) * 0.4; P2.aRz = 2.2 + sin(t * 30) * 0.4; P2.fLz = sin(t * 26) * 0.3; P2.fRz = -P2.fLz; P2.pusing = 0; P2.cepat = 1; return; }
      if (siap) { const h = sin(st.stateT * 7 + (w === 'me' ? 0 : 1)); P2.fLy = max(0, h) * 0.45; P2.fRy = max(0, -h) * 0.45; P2.roll = h * 0.2; P2.aLz = -1; P2.aRz = 1; return; } // hentak kaki
      if (!kaget) { P2.aLx = P2.aRx = -1.05 + sin(t * 5) * 0.08; P2.aLz = -0.55; P2.aRz = 0.55; P2.tilt = 0.12; }
      if (dash) { P2.aLx = P2.aRx = -1.6; P2.aLz = 0.15; P2.aRz = -0.15; P2.aLs = P2.aRs = 1.4; P2.tilt = 0.5; P2.sq = -0.1; P2.cepat = 1; }
    } });
    a.root.rotation.set(o.jz * fl * 1.9, 0, -o.jx * fl * 1.9); a.shade.visible = !s.out; a.shade.scale.setScalar(1.3 * (1 + o.big * 0.27)); if (s.out) a.shade.material.opacity = 0;
    if (dash) { o.dust -= dt; if (o.dust <= 0) { o.dust = 0.035; fx.puff(x - s.vx / 900, 0.15, z - s.vy / 900, 1, 1, 0.6); } }
    o.api.visible = s.hot > 0 && !s.out; o.brg.visible = s.big > 0 && !s.out; const hy = 2.5 * (1 + o.big * 0.27) + sin(t * 6) * 0.07, sx = 0.95 * (1 + o.big * 0.27); o.api.position.set(x + sx, hy, z); o.brg.position.set(x - sx, hy, z); if (o.api.visible) { a.flash(0.12 + sin(t * 16) * 0.1); if (Math.random() < dt * 14) fx.puff(x, 1, z - 0.2, 1, 0.6, 0.7); }
  }
  return {
    stage: S, resize(wrap, atas) { ruang(S, wrap, atas, '.pw-stick, .fp-act button, .kb-hint', 12); const h = clamp(((S.H - S.pad.top - S.pad.bottom) / (S.W || 1) - 0.75) / 0.45); S.tilt(36 + 14 * h); for (const k in A) A[k].a.lean.rotation.x = (-(36 + 14 * h) * 0.42 * PI) / 180; },
    tabrak(x, y, kata) { fx.puff(gx(x), 1.1, gz(y), 12, 1.3, 2.6); fx.word(kata, gx(x), 2.9, gz(y) - 0.4, '#7b45c9'); S.shake(0.22); P.ramai = max(P.ramai, 0.7); },
    reset() { fx.clear(); },
    frame(dt, st) {
      t += dt; S.resize(); if (!S.W) return; atur(st.ring / 100); gerak(A.me, opp, dt, st); gerak(A.opp, me, dt, st); P.update(t, dt); kel.update(t);
      for (const it of st.items) { let g = item.get(it.n); if (!g) { g = ikon(it.k === 'big' ? '🍔' : '🌶️', 0.95); const b = blot(0.6, 0.5); scene.add(g, b); g.userData.b = b; item.set(it.n, g); b.position.set(gx(it.x), 0.06, gz(it.y)); fx.puff(gx(it.x), 0.7, gz(it.y), 6, 0.8, 1.2); } g.position.set(gx(it.x), 0.72 + sin(t * 4 + it.n) * 0.12, gz(it.y)); g.scale.setScalar(it.life < 1.5 && sin(t * 20) > 0 ? 0.7 : 0.95); g.userData.t = t; }
      for (const [k, g] of item) if (g.userData.t !== t) { fx.puff(g.position.x, 0.8, g.position.z, 8, 0.9, 1.6); g.userData.b.removeFromParent(); g.removeFromParent(); item.delete(k); }
      cincin.visible = !me.out; cincin.position.x = gx(me.x); cincin.position.z = gz(me.y); cincin.scale.setScalar((1 + sin(t * 4) * 0.03) * (1 + A.me.big * 0.27)); fx.update(dt, t);
      const r = st.ring / 100 + 0.25, tepi = []; for (let i = 0; i < 12; i++) tepi.push([sin(i / 12 * PI * 2) * r, 0, cos(i / 12 * PI * 2) * r]); const jg = (o, m) => { const x = gx(o.src.x), z = gz(o.src.y); return [[x - m, 0, z + m], [x + m, 0, z + m], [x, 3 + m * 0.5, z - 0.6]]; };
      if (open < 0.01) { S.aim([[-7, 0, 5.5], [7, 0, 5.5], [0, 4, -7]]); S.moveCam(1); } open = min(1, open + dt);
      const pm = st.state === 'over' ? (st.result ? A.me : A.opp) : null; S.aim(pm && st.stateT > 0.75 ? jg(pm, 2.3) : [...tepi, ...jg(A.me, 0.8), ...jg(A.opp, 0.8)], pm ? 15 : 17, 0.45); S.moveCam(1 - exp(-dt * 3)); S.render(dt, t);
    },
    destroy() { S.destroy(); },
  };
}
