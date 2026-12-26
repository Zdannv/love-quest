// Tampilan 3D Lari Lompat: lari sore di taman, pohon & rumah lewat di belakang. Hitungan tetap piksel di runner.js.
import { dunia, cocok, pemain, awan, pohon, cemara, semak, bunga, pagar, bukit, lampion, ikon, makeFx3D, blob, rbox, tube, kit, lerpHex, clamp, blot, hatiGeo, acak } from '../dunia3d.js';
const { sin, cos, abs, min, max, PI, floor } = Math;

export function runnerView(host, { look }) {
  const S = dunia(host, { suasana: 'sore', langit: ['#7d86f0', '#e9a3b8', '#ffc994', '#ffe9b8'], pitch: 9, sun: [-4, 10, 8], area: [-8, 9, 9, -4] }), { scene, T, main } = S, L = 44, potong = [];
  const K = kit(); K.add(rbox(L, 1.6, 3.2, 0.02, 1), '#d9a572', 0, -0.83, 0.4).add(rbox(L, 0.34, 3.3, 0.02, 1), '#7ed08a', 0, -0.13, 0.4).add(rbox(L, 0.05, 1.5, 0.02, 1), '#f2d6a2', 0, 0.02, 0.25).add(rbox(L, 6, 1, 0.02, 1), '#c98f5e', 0, -4.4, 1.2).add(rbox(L, 0.3, 40, 0.02, 1), '#8bd693', 0, -0.2, -21);
  for (let i = 0; i < 30; i++) K.add(blob(0.16 + acak(i) * 0.26, 0.12 + acak(i + 9) * 0.1, 0.1, 2.2, 8), ['#b97f50', '#dba676', '#a8714a'][i % 3], -L / 2 + 0.7 + i * (L / 30), -0.9 - acak(i + 40) * 4, 2.03); // batu di tanah
  for (let i = 0; i < 40; i++) { const x = -L / 2 + i * (L / 40), z = 1.45; if (i % 3) K.add(blob(0.1, 0.17, 0.1, 2, 6), '#5fc07a', x, 0.1, z); else bunga(K, x, 0.02, z, 1.5, ['#ffb3cb', '#ffffff', '#ffd166'][floor(i / 3) % 3]); }
  pagar(K, -L / 2 + 0.2, -7, 0, -1.7); pagar(K, 3, 14, 0, -1.7);
  [[-19, -3.6, 1.4, 'hijau'], [-14.5, -5.4, 1.7, 'sakura'], [-3.5, -3.2, 1.35, 'kuning'], [0.6, -6, 1.8, 'hijau'], [9, -3.8, 1.5, 'sakura'], [17.5, -4.6, 1.6, 'hijau'], [-9, -8.5, 1.9, 'hijau'], [13.5, -9, 2, 'kuning'], [5, -10, 2, 'sakura']].forEach(([x, z, s, d]) => pohon(K, x, -0.05, z, s, d)); for (const [x, z, s] of [[-17, -2.4, 1], [-5.6, -2.2, 1.1], [6.6, -2.4, 1], [19.6, -2.4, 1.15]]) semak(K, x, 0, z, s);
  for (const [x, c, a] of [[-11, '#ffe9cf', '#ff8f7d'], [4.4, '#e9e0ff', main], [20, '#d8f3e4', '#6db0f7']]) { const z = -13; K.add(rbox(4.2, 3.4, 3, 0.2, 2), c, x, 1.7, z).add(new T.ConeGeometry(3.5, 2.1, 4), a, x, 4.4, z, 0, PI / 4).add(rbox(0.9, 1.6, 0.1, 0.1, 2), '#b77d55', x, 0.85, z + 1.52); for (const s of [-1, 1]) K.add(rbox(0.85, 0.85, 0.1, 0.08, 2), '#ffe9a0', x + s * 1.25, 1.95, z + 1.52); }
  for (const x of [-15.8, -2, 11.6]) { K.add(new T.CylinderGeometry(0.06, 0.09, 3, 8), '#6b5a94', x, 1.5, -1.35).add(rbox(0.9, 0.08, 0.08, 0.03, 1), '#6b5a94', x + 0.35, 3, -1.35); lampion(K, x + 0.72, 2.55, -1.35, 0.85, '#ff9a7a'); }
  const dasar = K.mesh(0.12); for (let i = 0; i < 3; i++) { const m = i ? dasar.clone() : dasar; scene.add(m); potong.push(m); }
  { const B = kit(); for (const [x, y, rx, ry, c] of [[-16, -3, 12, 7.4, '#c79bdf'], [2, -3, 13, 6, '#d4a7dd'], [19, -3, 12, 8, '#c292dc']]) B.add(blob(rx, ry, 3, 2, 26), c, x, y, -42); for (const [x, y, s] of [[-5.5, 8.4, 1.5], [6.5, 10.8, 1.8], [13, 7.6, 1.4], [0.5, 12.6, 1.2], [16, 13, 1.6]]) awan(B, x, y, -40, s, '#fff3ee'); const m = B.mesh(0); m.castShadow = false; scene.add(m); const su = new T.Mesh(new T.CircleGeometry(2.7, 40), new T.MeshBasicMaterial({ color: '#fff3c0' })); su.position.set(8.6, 7.2, -44); scene.add(su); }
  const a = pemain(scene, { kind: look.toon === 'm' ? 'beruang' : 'kelinci', face: look.face, emoji: look.emoji }), fx = makeFx3D(scene, { feathers: 6, puffs: 60 });
  { const tas = kit().add(rbox(0.5, 0.5, 0.26, 0.13, 4), '#ffcf5c', 0, 0.68, -0.42).add(rbox(0.34, 0.2, 0.1, 0.05, 2), '#ffb020', 0, 0.6, -0.56).mesh(0.3); a.body.add(tas); }
  // rintangan 3D; yang nggak ada bentuknya pakai ikon
  const B3 = { '🪨': (K2) => K2.add(blob(0.5, 0.38, 0.42, 2.4, 14), '#a9a2bd', 0, 0.34, 0).add(blob(0.26, 0.2, 0.26, 2.3, 10), '#beb8cf', 0.3, 0.2, 0.2), '🌵': (K2) => { K2.add(blob(0.21, 0.55, 0.21, 2.3, 14), '#58b874', 0, 0.55, 0); for (const s of [-1, 1]) K2.add(tube([[s * 0.15, 0.45 + s * 0.08, 0], [s * 0.42, 0.45 + s * 0.08, 0], [s * 0.44, 0.78 + s * 0.08, 0]], () => 0.1, null, 8, 8), '#58b874').add(blob(0.1, 0.1, 0.1, 2, 8), '#58b874', s * 0.44, 0.8 + s * 0.08, 0); K2.add(blob(0.12, 0.08, 0.12, 2, 8), '#ff8fb0', 0, 1.1, 0); }, '📦': (K2) => K2.add(rbox(0.86, 0.8, 0.8, 0.06, 2), '#dba26b', 0, 0.4, 0).add(rbox(0.2, 0.82, 0.82, 0.03, 1), '#f3d9a6', 0, 0.4, 0), '🚧': (K2) => { K2.add(rbox(0.95, 0.26, 0.12, 0.05, 2), '#ffb020', 0, 0.68, 0).add(rbox(0.95, 0.18, 0.12, 0.05, 2), '#fff6ea', 0, 0.4, 0); for (const s of [-1, 1]) K2.add(rbox(0.1, 0.86, 0.3, 0.04, 1), '#6b5a94', s * 0.36, 0.42, 0).add(blob(0.1, 0.1, 0.1, 2, 8), '#ff5a6e', s * 0.36, 0.92, 0); } }, geo = {};
  const obs = new Map(), hati = new Map(), hg = hatiGeo(0.27, 0.15), hm = new T.MeshStandardMaterial({ color: '#ff6f9f', emissive: '#ff4f86', emissiveIntensity: 0.4, roughness: 0.35 }); let t = 0, maju = 0, tanah = true, alas = 0;
  const buat = (em) => { if (B3[em]) { if (!geo[em]) { const q = kit(); B3[em](q); geo[em] = q.mesh(0.25); } return geo[em].clone(); } const g = new T.Group(), s = ikon(em, 1.02); s.position.y = 0.5; s.material.depthWrite = true; g.add(s); return g; };
  return {
    stage: S,
    hit() { a.kenaHit(1); S.shake(0.2); fx.puff(0.4, 0.9, 0.3, 10, 1.1, 2.4); fx.word('Aww!', 0.2, 2.9, 0.4, '#e0457b'); }, lompat() { fx.puff(-0.1, 0.12, 0.2, 5, 0.8, 1.2); }, ambil(x, y) { fx.puff(x, y, 0.2, 7, 0.7, 1.8); },
    frame(dt, st) {
      t += dt; S.resize(); if (!S.W) return; const u = 53 * st.k; cocok(S, st.rx, st.gy, u); maju = st.scroll / u; potong.forEach((m, i) => { const x = ((((i * L - maju) % (L * 3)) + L * 4.5) % (L * 3)) - L * 1.5; m.position.x = x; m.scale.x = 1.0012; });
      const y = max(0, -st.y / u), di = y < 0.02; if (di && !tanah) fx.puff(0, 0.1, 0.2, 5, 0.8, 1.2); tanah = di;
      a.step(dt, t, { x: 0, y, z: 0, yaw: st.menang ? 0 : 0.98, run: di && !st.done ? 1 : 0, mood: st.done ? (st.menang ? 'senang' : 'sedih') : 'biasa', inv: st.hurt, pose(P) { if (st.done) return; if (di) { P.tilt = 0.16; a.ph += dt * 5 * st.cepat; } else { const naik = st.vy < 0; P.aLz = -1.5; P.aRz = 1.5; P.aLx = P.aRx = -0.5; P.fLz = 0.3; P.fRz = -0.25; P.fLy = 0.12; P.fRr = 0.7; P.fLr = -0.5; P.tilt = naik ? -0.1 : 0.2; P.sq = naik ? 0.1 : -0.03; } } });
      if (di && !st.done) { alas -= dt; if (alas <= 0) { alas = 0.16; fx.puff(-0.5, 0.1, 0.2, 1, 0.6, 0.6); } }
      for (const o of st.obstacles) { let m = obs.get(o); if (!m) { m = buat(o.em); const b = blot(0.55, 0.45); b.position.y = 0.05; const g = new T.Group(); g.add(m, b); g.userData.m = m; scene.add(g); obs.set(o, g); } m.position; m.position.set((o.x - st.rx) / u, 0.03, 0.15); m.scale.setScalar(o.size / u); m.userData.t = t; } for (const [o, m] of obs) if (m.userData.t !== t) { m.removeFromParent(); obs.delete(o); }
      for (const h of st.hearts) { let m = hati.get(h); if (!m) { m = new T.Mesh(hg, hm); m.castShadow = true; scene.add(m); hati.set(h, m); } m.position.set((h.x - st.rx) / u, (st.gy - h.y) / u + sin(t * 4 + h.y) * 0.08, 0.15); m.rotation.y = t * 2.8; m.userData.t = t; } for (const [h, m] of hati) if (m.userData.t !== t) { m.removeFromParent(); hati.delete(h); }
      fx.update(dt, t); S.render(dt, t);
    },
    destroy() { S.destroy(); },
  };
}
