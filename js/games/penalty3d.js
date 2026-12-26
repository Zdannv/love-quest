// Tampilan 3D Adu Penalti: stadion penuh penonton, gawang berjaring, kiper & penendang piyama saling hadap.
// Aturan & pesan antar HP tetap di penalty.js. gx −1..1 & gy 0..1 (kotak gawang) → dunia lewat titik().
import { dunia, ruang, pemain, jenis, penonton, awan, gugur, gambar, lantai, ikon, makeFx3D, blob, rbox, kit, cv, tex, lerpHex, clamp, blot, bendera } from '../dunia3d.js';
const { sin, cos, abs, min, max, PI, exp } = Math;

export function penaltyView(host, { look, G }) {
  const S = dunia(host, { suasana: 'siang', pitch: 22, fov: 30, area: [-8, 8, 9, -7], sun: [-5, 12, 6] }), { scene, T, main } = S, K = kit(), GW = 3.25, GH = 2.75, GZ = -4.2, BZ = 5.6, titik = (x, y) => [x * GW, 0.16 + y * (GH - 0.2), GZ];
  // rumput belang, garis
  lantai(scene, 60, 40, 256, (x, p) => { x.fillStyle = '#6fd07c'; x.fillRect(0, 0, p, p); x.fillStyle = '#62c470'; x.fillRect(0, 0, p, p / 2); x.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 220; i++) x.fillRect((i * 67) % p, (i * 131) % p, 2, 5); }, [10, 9], 0, 0);
  const g = '#ffffff'; K.add(rbox(40, 0.02, 0.12, 0.01, 1), g, 0, 0.012, GZ + 0.02).add(rbox(9.4, 0.02, 0.12, 0.01, 1), g, 0, 0.012, 0.6); for (const s of [-1, 1]) K.add(rbox(0.12, 0.02, 4.8, 0.01, 1), g, s * 4.7, 0.012, -1.8); K.add(new T.CylinderGeometry(0.17, 0.17, 0.02, 20), g, 0, 0.012, BZ);
  // gawang
  for (const s of [-1, 1]) K.add(new T.CylinderGeometry(0.1, 0.1, GH + 0.05, 14), g, s * (GW + 0.08), GH / 2, GZ).add(new T.CylinderGeometry(0.05, 0.05, 2.5, 8), '#e8e4f2', s * (GW + 0.08), 1.22, GZ - 1.05, -0.62); K.add(new T.CylinderGeometry(0.1, 0.1, GW * 2 + 0.36, 14), g, 0, GH + 0.04, GZ, 0, 0, PI / 2);
  // tribun
  const kursi = []; for (let r = 0; r < 6; r++) { K.add(rbox(30, 0.95, 1.2, 0.1, 2), lerpHex(main, '#ffffff', 0.12 + (r % 2) * 0.12), 0, 0.5 + r * 0.78, -8.6 - r * 1.15); for (let i = 0; i < 19; i++) kursi.push([-10.8 + i * 1.2 + (r % 2) * 0.6, 0.98 + r * 0.78, -8.5 - r * 1.15, 1.2]); }
  K.add(rbox(30, 0.35, 3.4, 0.12, 2), '#fffdfb', 0, 8.3, -14.2); for (const x of [-9, -3, 3, 9]) K.add(new T.CylinderGeometry(0.1, 0.1, 4, 8), '#fffdfb', x, 6.4, -15.4);
  for (const s of [-1, 1]) { K.add(new T.CylinderGeometry(0.16, 0.2, 9, 10), '#fffdfb', s * 7.6, 4.5, -7.4).add(rbox(2.1, 1.3, 0.3, 0.12, 2), '#fffdfb', s * 7.4, 9, -7.2); for (let i = 0; i < 6; i++) K.add(blob(0.24, 0.24, 0.1, 2, 10), '#fff2b8', s * 7.4 + ((i % 3) - 1) * 0.62, 9 + (i < 3 ? 0.3 : -0.3), -7.02); }
  for (const [x, y, s] of [[-7, 13, 1.7], [6, 14.5, 1.4], [0.5, 12.2, 1.1]]) awan(K, x, y, -20, s); scene.add(K.mesh(0.1));
  // papan iklan
  [['AYO SAYANG!', main], ['LOVE QUEST', '#ffb02e'], ['GOOOL!', '#35c27a'], ['SEMANGAT!', '#4f9df2']].forEach(([s, c], i) => { const m = gambar(3.7, 0.8, 370, (x, w, h) => { x.fillStyle = c; x.beginPath(); x.roundRect ? x.roundRect(0, 0, w, h, 16) : x.rect(0, 0, w, h); x.fill(); x.fillStyle = '#fff'; x.font = `700 ${h * 0.62}px Fredoka, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, w / 2, h * 0.55); }); m.position.set(-5.7 + i * 3.8, 0.42, GZ - 2.6); scene.add(m); });
  // jaring
  const jaring = (w, h) => { const m = gambar(w, h, 512, (x, W, H) => { x.strokeStyle = 'rgba(255,255,255,.92)'; x.lineWidth = 3; const q = W / Math.round(w / 0.27); for (let i = -H; i < W + H; i += q) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H, H); x.moveTo(i + H, 0); x.lineTo(i, H); x.stroke(); } }, { basic: true, sisi: true }); m.material.depthWrite = false; m.material.opacity = 0.75; return m; };
  const net = jaring(GW * 2 + 0.1, 2.35); net.position.set(0, 1.2, GZ - 1.5); net.rotation.x = -0.14; const atap = jaring(GW * 2 + 0.1, 1.45); atap.rotation.x = -PI / 2 + 0.28; atap.position.set(0, GH - 0.16, GZ - 0.66); scene.add(net, atap); for (const s of [-1, 1]) { const m = jaring(1.7, 2.5); m.rotation.y = PI / 2; m.position.set(s * (GW + 0.02), 1.25, GZ - 0.75); scene.add(m); }
  const P = penonton(scene, kursi), kertas = gugur(scene, 70, [-6, 6, 0, 9, -5, 3], ['#ffd166', '#c9aef7', '#8fd0ff', '#ffffff', '#7ddcae'], { s: 0.11, v: 2.2 }), fx = makeFx3D(scene, { feathers: 8, puffs: 50 }); kertas.mesh.visible = false; bendera(scene, [-10, 7.6, -12.4], [10, 7.6, -12.4], 22, 0.6, undefined, 1.3);
  // kotak pilihan kiper
  const kotak = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 2; r++) { const m = gambar((GW * 2) / 3 - 0.14, GH / 2 - 0.12, 200, (x, w, h) => { x.fillStyle = 'rgba(255,255,255,.45)'; x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.roundRect ? x.roundRect(6, 6, w - 12, h - 12, 26) : x.rect(6, 6, w - 12, h - 12); x.fill(); x.stroke(); }, { basic: true }); m.position.set((c - 1) * (GW * 2) / 3, GH / 4 + (r * GH) / 2, GZ + 0.95); m.material.depthTest = false; m.renderOrder = 5; m.userData = { c, r }; m.visible = false; scene.add(m); kotak.push(m); }
  const lirik = ikon('👀', 0.75); lirik.material.depthTest = false; lirik.renderOrder = 8; lirik.visible = false; scene.add(lirik);
  // bola
  const bk = kit().add(blob(0.3, 0.3, 0.3, 2, 24), '#ffffff'), ico = new T.IcosahedronGeometry(0.283, 0), ip = ico.attributes.position, seen = new Set(); for (let i = 0; i < ip.count; i++) { const v = new T.Vector3().fromBufferAttribute(ip, i), k = v.toArray().map((n) => n.toFixed(2)).join(); if (seen.has(k)) continue; seen.add(k); const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), v.clone().normalize())); bk.add(blob(0.1, 0.1, 0.035, 2, 8), '#5a4a94', v.x, v.y, v.z, e.x, e.y, e.z); } const bola = bk.mesh(0.25), bs = blot(0.42, 0.5); scene.add(bola, bs);
  // garis bidik
  const bidik = new T.Group(), br = new T.Mesh(new T.TorusGeometry(0.34, 0.055, 8, 30), new T.MeshBasicMaterial({ color: '#fff', depthTest: false })), dot = Array.from({ length: 9 }, () => { const d = new T.Mesh(blob(0.085, 0.085, 0.085, 2, 8), new T.MeshBasicMaterial({ color: '#fff', depthTest: false })); d.renderOrder = 6; bidik.add(d); return d; }); br.renderOrder = 7; bidik.add(br); bidik.visible = false; scene.add(bidik);

  const kinds = jenis(look.me.toon, look.opp.toon), O = {}; for (const w of ['me', 'opp']) { const a = pemain(scene, { kind: kinds[w], face: look[w].face, emoji: look[w].emoji, fase: w === 'me' ? 0 : 1.6 }); const gl = a.arms.map((h) => { const m = kit().add(blob(0.21, 0.2, 0.14, 2.3, 14), '#ffd166').add(rbox(0.24, 0.1, 0.18, 0.04, 2), '#fff', 0, 0.2, 0).mesh(0.3); m.position.y = -0.48; h.add(m); return m; }); O[w] = { a, gl, ph: '' }; }
  let t = 0, tend = 9, hasil = null, guncang = 0;
  function layar() { const p = [S.toScreen(-GW, 0, GZ), S.toScreen(GW, 0, GZ), S.toScreen(-GW, GH, GZ), S.toScreen(GW, GH, GZ), S.toScreen(0, 0.3, BZ)]; G.l = (p[0][0] + p[2][0]) / 2; G.r = (p[1][0] + p[3][0]) / 2; G.t = p[2][1]; G.b = p[0][1]; G.w = G.r - G.l; G.h = G.b - G.t; G.cx = (G.l + G.r) / 2; G.by = p[4][1]; }
  return {
    stage: S, resize(wrap, atas) { ruang(S, wrap, atas, '', 58); S.pad.bottom = 26; },
    hasil(r, senang) { hasil = { ...r, senang }; if (r.goal) { P.ramai = 3; kertas.mesh.visible = true; S.shake(0.16); fx.word('GOOOL!', 0, 3.6, GZ + 1.2, '#7b45c9'); guncang = 1; } else { P.ramai = 1; fx.word(r.wide ? 'Meleset!' : 'Ditepis!', 0, 3.6, GZ + 1.2, r.wide ? '#e0457b' : '#3f8df0'); } },
    baru() { hasil = null; tend = 9; kertas.mesh.visible = false; },
    frame(dt, st) {
      t += dt; S.resize(); if (!S.W) return; const an = st.anim, kiper = O[st.shoot ? 'opp' : 'me'], ndg = O[st.shoot ? 'me' : 'opp'], sel = st.phase === 'result' && hasil; guncang = max(0, guncang - dt * 1.4);
      for (const w in O) O[w].gl.forEach((m) => (m.visible = O[w] === kiper));
      // kiper: goyang siap-siap, lalu lompat ke kotak pilihannya
      const f = an ? clamp((an.t - 0.12) / 0.32) : 0, d = an?.dive, kx = an ? (d.col - 1) * GW * 0.24 * f : sin(t * 2.6) * 0.28, lift = an ? (d.row ? 1.35 : 0.12) * sin(f * PI * 0.5) * (an.t > 0.75 ? max(0, 1 - (an.t - 0.75) * 4) : 1) : 0, rot = an ? -(d.col - 1) * 1.2 * f : 0;
      kiper.a.step(dt, t, { x: kx, y: lift, z: GZ + 0.35, yaw: 0, mood: sel ? (hasil.goal ? 'sedih' : 'senang') : 'biasa', pose(p) { if (sel) return; if (an && an.t > 0.12) { p.aLz = -2.75; p.aRz = 2.75; p.aLx = p.aRx = -0.2; p.aLs = p.aRs = 1.25; p.fLy = p.fRy = 0.1; p.fLz = -0.1; p.cepat = 1; } else { const h = abs(sin(t * 5.4)); p.y = h * 0.09; p.sq = -0.05 + h * 0.06; p.aLx = p.aRx = -0.5; p.aLz = -1.75 + sin(t * 5) * 0.15; p.aRz = 1.75 + sin(t * 5) * 0.15; p.fLx = -0.08; p.fRx = 0.08; } } }); kiper.a.root.rotation.z = sel ? 0 : rot; if (!sel && an && d.row === 0 && d.col !== 1) kiper.a.root.position.y += 0.45 * f;
      // penendang: dari belakang, ngadep gawang
      const u = an ? an.t : 0, maju = an ? clamp(u / 0.12) : 0; ndg.a.step(dt, t, { x: -1.0 + maju * 0.5, z: BZ + 0.75 - maju * 0.35, yaw: sel ? (hasil.goal ? 0 : PI * 0.8) : PI - 0.28, run: 0, mood: sel ? (hasil.goal ? 'senang' : 'sedih') : 'biasa', pose(p) { if (sel) return; if (an && u < 0.4) { const k = sin(clamp(u / 0.4) * PI); p.cepat = 1; p.fRz = 1.0 * k; p.fRy = 0.55 * k; p.fRr = -1.0 * k; p.tilt = -0.28 * k; p.aLz = -1.3 * k - 0.3; p.aRz = 1.3 * k + 0.3; p.y = 0.12 * k; } else if (!an) { const h = abs(sin(t * 4)); p.y = h * 0.07; p.aLz = -0.5; p.aRz = 0.5; p.tilt = 0.06; } } });
      // bola
      let bx = 0, by = 0.31, bz = BZ; if (an) { const sh = an.shot, q = min(1, an.t / 0.55), e = 1 - (1 - q) ** 2, [ex, ey] = titik(sh.gx, max(0.06, sh.gy)); bx = ex * e; by = 0.31 + (ey - 0.31 + 0.12) * e + sin(q * PI) * 0.5; bz = BZ + (GZ + 0.25 - BZ) * e; const s = an.t - 0.55;
        if (s > 0) { if (an.saved) { bx += (sh.gx < 0 ? -1 : 1) * s * 4.2; by = max(0.31, by + s * 3.4 - s * s * 11); bz += s * 4.4; } else if (an.wide) { bx += sh.gx * s * 4; by = max(0.31, by + s * 3.2 - s * s * 4); bz -= s * 9; } else { bz = max(GZ - 1.28, bz - s * 9); by = max(0.31, by - max(0, s - 0.12) ** 2 * 16); } }
        bola.rotation.x -= dt * (s > 0.5 ? 3 : 17); if (an.t < 0.55 && Math.random() < dt * 60) fx.puff(bx, by, bz, 1, 0.55, 0.2); } else bola.rotation.set(0.4, 0.5, 0); bola.position.set(bx, by, bz); bs.position.set(bx, 0.03, bz); bs.material.opacity = 0.5 * clamp(1 - by * 0.25, 0.15);
      net.position.z = GZ - 1.5 - sin(guncang * 14) * guncang * 0.22;
      // pilihan & lirikan
      const jaga = st.phase === 'aim' && !st.shoot; for (const m of kotak) { m.visible = jaga; if (!jaga) continue; const on = st.mine && st.mine.col === m.userData.c && st.mine.row === m.userData.r, tl = st.lirik > 0 && st.lirikZ.col === m.userData.c && st.lirikZ.row === m.userData.r; m.material.color.set(on ? main : tl ? '#ffc93c' : '#ffffff'); m.material.opacity = on ? 0.95 : tl ? 0.45 + st.lirik * (0.4 + 0.2 * sin(t * 12)) : st.mine ? 0.18 : 0.5 + sin(t * 3 + m.userData.c) * 0.08; }
      lirik.visible = jaga && st.lirik > 0.05; if (lirik.visible) { const m = kotak.find((q) => q.userData.c === st.lirikZ.col && q.userData.r === st.lirikZ.row); lirik.position.copy(m.position); lirik.position.z += 0.1; lirik.material.opacity = clamp(st.lirik * 1.4); }
      bidik.visible = Boolean(st.bidik); if (st.bidik) { const [ax, ay, az] = titik(st.bidik.gx, st.bidik.gy), ok = abs(st.bidik.gx) <= 1 && st.bidik.gy <= 1; br.position.set(ax, ay, az + 0.3); br.scale.setScalar(1 + sin(t * 9) * 0.08); br.material.color.set(ok ? '#ffffff' : '#ff6b7f'); dot.forEach((o, i) => { const q = (i + 1) / 10; o.position.set(ax * q, 0.31 + (ay - 0.31) * q + sin(q * PI) * 0.5, BZ + (az - BZ) * q); o.scale.setScalar(1 - q * 0.35); o.material.color.set(ok ? '#ffffff' : '#ff6b7f'); }); }
      P.update(t, dt); if (kertas.mesh.visible) kertas.update(t); fx.update(dt, t); S.aim([[-GW - 0.45, 0, GZ], [GW + 0.45, 0, GZ], [0, GH + 0.35, GZ], [-1.9, 0, BZ + 1.1], [1.4, 0, BZ + 0.9]], 13, 0.94); S.moveCam(st.phase === 'aim' && t < 0.05 ? 1 : 1 - exp(-dt * 4)); S.render(dt, t); layar();
    },
    destroy() { S.destroy(); },
  };
}
