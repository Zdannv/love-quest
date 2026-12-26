// Dunia 3D di luar game: halaman rumah (beranda), api unggun (Deep Talk), dan "tukang foto" yang motret kalian buat gambar yang dibagiin.
// Semua dipanggil belakangan (import()), jadi layar biasanya tampil dulu & tetap jalan kalau HP-nya nggak bisa 3D.
import { rupaBerdua } from './rupa.js';
import { load3D, mukaSiap } from './game3d.js';
import { dunia, three, kalian, pemain, awan, pohon, cemara, semak, bukit, bunga, pagar, lampuHias, gugur, serpih, blob, rbox, tube, kit, cv, tex, lerpHex, clamp, hatiGeo, bintangGeo, acak, warna, SUASANA } from './dunia3d.js';
import { buildPet } from './pet-model.js';
const { sin, cos, abs, min, max, PI, floor } = Math;

// ---------- Jam → langit ----------
export const waktu = (jam = window.__jam ?? new Date().getHours()) => (jam >= 5 && jam < 10 ? { id: 'pagi', suasana: 'siang', langit: ['#8ccdff', '#c6e7ff', '#ffeeda'], rumput: ['#97dd92', '#83d08d', '#b9e8b4'], daun: 'hijau' }
  : jam >= 10 && jam < 15 ? { id: 'siang', suasana: 'siang', langit: ['#74c6ff', '#aee1ff', '#e9f8ff'], rumput: ['#8fdb8a', '#7bcd85', '#b4e6b0'], daun: 'hijau' }
    : jam >= 15 && jam < 18 ? { id: 'sore', suasana: 'sore', langit: ['#6457cf', '#ee8fa6', '#ffd99e'], rumput: ['#a5cf7e', '#8fc27b', '#e3b98f'], daun: 'kuning' }
      : { id: 'malam', suasana: 'malam', langit: ['#231c62', '#4a3b9c', '#8f79d6'], rumput: ['#5a9a8f', '#4c8a84', '#6d68b4'], daun: 'malam' });

// ---------- Mesin gambar: ngebut pas ada kejadian, santai (30 gambar/detik) pas diem, berhenti kalau nggak kelihatan ----------
function mesin(S, host, step) {
  let raf = 0, last = 0, t = 0, mati = false, lihat = true, ngebut = 5, baru = true, siap = false; const batas = performance.now() + 1600; mukaSiap().then(() => { siap = true; }); // tunggu foto muka kepasang dulu (maks 1,6 detik), biar nggak sempet kelihatan emoji
  const io = new IntersectionObserver((e) => { lihat = e[e.length - 1].isIntersecting; }); io.observe(host);
  const loop = (now) => {
    if (mati) return; raf = requestAnimationFrame(loop); if (!lihat || document.hidden || (baru && !siap && now < batas)) { last = now; return; }
    const d = now - last; if (d < (ngebut > 0 ? 11 : 30)) return; last = now; const asli = min(0.2, d / 1000), dt = min(0.05, asli); t += dt; ngebut -= dt;
    step(dt, t); S.render(asli > (ngebut > 0 ? 0.028 : 0.045) ? asli : 0.016, t);
    if (baru) { baru = false; for (const c of [...host.querySelectorAll('canvas')]) if (c !== S.r.domElement) c.remove(); host.classList.add('hidup'); }
  };
  raf = requestAnimationFrame((n) => { last = n - 33; loop(n); });
  return { gas(s = 2) { ngebut = max(ngebut, s); }, stop() { if (mati) return; mati = true; cancelAnimationFrame(raf); io.disconnect(); } };
}
const titikBintang = (scene, n, [x0, x1, y0, y1], z, s = 0.16) => { const T = three(), P = []; for (let i = 0; i < n; i++) P.push(new T.Vector3(x0 + acak(i + 5) * (x1 - x0), y0 + acak(i + 91) * (y1 - y0), z)); const [c, x] = cv(32, 32), g = x.createRadialGradient(16, 16, 1, 16, 16, 15); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgba(255,246,220,.9)'); g.addColorStop(1, 'rgba(255,246,220,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); const m = new T.PointsMaterial({ map: tex(c), size: s, transparent: true, depthWrite: false }); scene.add(new T.Points(new T.BufferGeometry().setFromPoints(P), m)); return m; };
const cahaya = (warnaC, s, op = 0.6) => { const T = three(), [c, x] = cv(128, 128), g = x.createRadialGradient(64, 64, 2, 64, 64, 63); g.addColorStop(0, warnaC); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const o = new T.Sprite(new T.SpriteMaterial({ map: tex(c), transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending })); o.scale.setScalar(s); return o; };
/** hati kecil yang naik terus ilang */
function hatiNaik(scene, n = 14) {
  const T = three(), g = hatiGeo(0.17, 0.09), M = ['#ff6f91', '#ff9fc0', '#ffd166'].map((c) => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.3, roughness: 0.5 })), D = Array.from({ length: n }, (_, i) => { const o = new T.Mesh(g, M[i % 3]); o.visible = false; scene.add(o); return { o, l: 0 }; }); let k = 0;
  return { tiup(x, y, z, m = 3) { for (let i = 0; i < m; i++) { const d = D[(k = (k + 1) % n)]; Object.assign(d, { x: x + (Math.random() - 0.5) * 0.5, y: y + Math.random() * 0.2, z, l: 1, v: 0.7 + Math.random() * 0.5, a: Math.random() * 6, s: 0.7 + Math.random() * 0.7 }); d.o.visible = true; } },
    update(dt, t) { for (const d of D) { if (d.l <= 0) continue; d.l -= dt * 0.55; d.y += d.v * dt; const u = 1 - d.l; d.o.position.set(d.x + sin(t * 3 + d.a) * 0.16, d.y, d.z); d.o.rotation.set(0, sin(t * 2.4 + d.a) * 0.6, sin(t * 2 + d.a) * 0.2); d.o.scale.setScalar(max(0.001, d.s * min(1, u * 7) * min(1, d.l * 3.5))); if (d.l <= 0) d.o.visible = false; } } };
}
function rumahKita(K, x, y, z, s, atap, terang) {
  const T = three(), a = (g, c, dx, dy, dz, rx = 0, ry = 0, rz = 0, q = 1) => K.add(g, c, x + dx * s, y + dy * s, z + dz * s, rx, ry, rz, Array.isArray(q) ? q.map((v) => v * s) : q * s);
  a(rbox(3, 2.1, 2.3, 0.2, 3), '#fff3e2', 0, 1.05, 0); a(rbox(3.12, 0.3, 2.42, 0.1, 2), '#e9cfae', 0, 0.12, 0);
  a(new T.ConeGeometry(2.45, 1.7, 4), atap, 0, 2.86, 0, 0, PI / 4, 0, [1.12, 1, 0.92]); a(rbox(3.7, 0.2, 3, 0.09, 2), lerpHex(atap, '#ffffff', 0.25), 0, 2.08, 0); a(rbox(0.5, 1, 0.5, 0.08, 2), '#ffd3b0', 0.98, 3.1, -0.1); a(rbox(0.62, 0.18, 0.62, 0.06, 1), '#ffffff', 0.98, 3.62, -0.1);
  a(rbox(0.86, 1.4, 0.16, 0.12, 3), '#b77d55', -0.05, 0.78, 1.15); a(blob(0.07, 0.07, 0.07, 2, 8), '#ffd166', 0.24, 0.78, 1.27); a(rbox(1.3, 0.14, 0.7, 0.06, 1), '#ffffff', -0.05, 0.1, 1.4); a(hatiGeo(0.15, 0.06), '#ff7f9f', -0.05, 1.16, 1.24);
  for (const q of [-1.02, 0.98]) { a(rbox(0.76, 0.78, 0.12, 0.1, 2), '#ffffff', q, 1.2, 1.14); a(rbox(0.86, 0.14, 0.26, 0.05, 1), '#c98f5e', q, 0.74, 1.24); for (let i = 0; i < 3; i++) a(blob(0.11, 0.1, 0.1, 2, 8), ['#ff9fc0', '#ffd166', '#c9a6ff'][i], q - 0.24 + i * 0.24, 0.86, 1.27); }
  const g = new T.Group(), M = new T.MeshBasicMaterial({ color: terang ? '#ffe08a' : '#a9dcff' }); for (const q of [-1.02, 0.98]) { const w = new T.Mesh(rbox(0.58, 0.6, 0.06, 0.06, 2), M); w.position.set(x + q * s, y + 1.2 * s, z + 1.19 * s); w.scale.setScalar(s); g.add(w); } return g;
}

// ---------- Beranda: kalian berdua (plus pet) di depan rumah, langitnya ngikut jam ----------
export async function beranda(host, { pet, ruang = () => [0, 0] } = {}) {
  await load3D(); const W = waktu(), malam = W.id === 'malam', gelap = malam || W.id === 'sore', S = dunia(host, { suasana: W.suasana, langit: W.langit, pitch: 6, fov: 24, sun: [-4, 8.5, 7.5], area: [-5, 5, 5, -4], jauh: 24 }), { scene, T, main } = S;
  const K = kit(), J = kit(), [r1, r2, r3] = W.rumput;
  J.add(blob(9, 3.4, 4, 2, 40), r3, -8, -1.1, -17).add(blob(10, 4.4, 4, 2, 40), lerpHex(r3, W.langit[2], 0.3), 8, -1.4, -19).add(blob(7, 2.6, 4, 2, 36), lerpHex(r3, r1, 0.5), 1, -1.1, -14);
  K.add(blob(20, 5, 17, 2, 60), r1, 0, -5, -1); for (let i = 0; i < 7; i++) K.add(blob(0.5 - i * 0.02, 0.05, 0.27, 2.2, 14), gelap ? '#e6c9b4' : '#fff0d2', 1.35 - i * 0.05 + sin(i * 0.9) * 0.22, 0.02 - i * 0.012, -3.1 + i * 0.62);
  const RK = kit(), kaca = rumahKita(RK, 1.55, -0.12, -5, 0.92, main, gelap), rk = RK.mesh(0.1); rk.castShadow = true; rk.receiveShadow = false; scene.add(rk, kaca);
  pohon(K, -2.75, -0.1, -4.2, 1.3, W.daun === 'hijau' ? 'sakura' : W.daun); pohon(K, 4.5, -0.3, -6.4, 1.5, W.daun); pohon(K, -5.1, -0.4, -6.6, 1.5, W.daun); semak(K, -1.5, -0.06, -4.6, 0.95, W.daun === 'kuning' ? 'hijau' : W.daun); semak(K, 3.7, -0.12, -4.1, 1, W.daun === 'kuning' ? 'hijau' : W.daun);
  pagar(K, -5.4, -1.1, -0.1, -2.9, '#fffdfb', 0.62); pagar(K, 2.6, 6, -0.1, -2.9, '#fffdfb', 0.62);
  for (let i = 0; i < 46; i++) { const x = (acak(i + 2) - 0.5) * 8, z = -2.5 + acak(i + 40) * 4; if ((abs(x) < 2.2 && z > -1 && z < 0.95) || (abs(x - 1.3) < 0.5 && z < 0)) continue; bunga(K, x, -0.03 - max(0, z) * 0.03, z, 1.2 + acak(i) * 0.7, ['#ff9fc0', '#ffffff', '#ffd166', '#c9a6ff'][i % 4]); } for (let i = 0; i < 26; i++) for (const q of [-1, 0, 1]) K.add(blob(0.022, 0.09, 0.022, 2, 5), lerpHex(r2, '#ffffff', 0.12), (acak(i + 300) - 0.5) * 8 + q * 0.05, 0.02, -2 + acak(i + 330) * 3.4, 0, 0, -q * 0.35);
  // kotak surat
  K.add(rbox(0.12, 0.9, 0.12, 0.04, 1), '#a8754d', -1.95, 0.4, -2.2).add(rbox(0.62, 0.42, 0.44, 0.14, 3), '#ff7f8f', -1.95, 0.98, -2.2).add(rbox(0.06, 0.3, 0.05, 0.02, 1), '#ffd166', -1.6, 1.14, -2.1).add(hatiGeo(0.09, 0.03), '#ffffff', -1.95, 0.98, -1.96);
  const tn = K.mesh(0.12), jh = J.mesh(0.05); tn.receiveShadow = true; tn.castShadow = true; jh.castShadow = jh.receiveShadow = false; scene.add(tn, jh);
  // langit
  const aw = [0, 1, 2].map((i) => { const q = kit(); awan(q, 0, 0, 0, 1, malam ? '#8d7bd0' : gelap ? '#ffd9d2' : '#ffffff'); const m = q.mesh(0.1); m.castShadow = m.receiveShadow = false; m.position.set([-3.4, 3.9, 0.6][i], [4.5, 3.5, 5.5][i], [-15, -13, -17][i]); m.scale.setScalar([1, 0.75, 0.7][i]); scene.add(m); return m; });
  let kelip = null; if (malam) { kelip = titikBintang(scene, 60, [-9, 9, 1.4, 8], -18, 0.3); const b = new T.Mesh(blob(0.6, 0.6, 0.3, 2, 28), new T.MeshBasicMaterial({ color: '#ffeebb' })); b.position.set(-0.9, 5.1, -16); scene.add(b); const g = cahaya('rgba(255,226,170,.8)', 3.6, 0.42); g.position.set(-0.9, 5.1, -15.4); scene.add(g); } else { const b = new T.Mesh(blob(0.62, 0.62, 0.3, 2, 28), new T.MeshBasicMaterial({ color: gelap ? '#ffd98f' : '#ffe58f' })), g = cahaya(gelap ? 'rgba(255,190,110,.8)' : 'rgba(255,236,150,.8)', 3.4, 0.42); b.position.set(gelap ? -1.1 : -0.9, gelap ? 3.1 : 5.1, -16); g.position.copy(b.position).setZ(-15.4); scene.add(b, g); }
  if (gelap) { lampuHias(scene, [-2.6, 2.7, -3.4], [0.4, 2.45, -3.6], 9, 0.45); const l = new T.PointLight('#ffc36b', 9, 7, 1.7); l.position.set(1.5, 1.4, -3); scene.add(l); }
  const kl = gugur(scene, malam ? 14 : 16, [-4, 4, -0.1, 4.6, -4, 1.2], malam ? ['#ffe98a', '#fff6c4'] : W.id === 'sore' ? ['#ffc36b', '#ff9f7a', '#ffe08c'] : ['#ffb9d2', '#ffe0ea', '#ffffff'], { s: malam ? 0.035 : 0.065, v: malam ? 0.12 : 0.34 });
  // orangnya
  const Q = kalian(), f = pemain(scene, { ...Q.f }), m = pemain(scene, { ...Q.m, fase: 1.7 }), hati = hatiNaik(scene); let hewan = null, kedip = 3;
  if (pet) { try { hewan = buildPet(T, pet); hewan.root.position.set(1.62, 0, 0.7); hewan.root.rotation.y = -0.32; hewan.root.scale.setScalar(0.86); hewan.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(hewan.root); } catch { hewan = null; } }
  const geser = hewan ? -0.5 : 0, RUTE = ['gandeng', 'lihat', 'lambai', 'peluk', 'gandeng', 'joget', 'lihat', 'peluk'], LAMA = { gandeng: 4.6, lihat: 3.4, lambai: 2.8, peluk: 4, joget: 3.6 }; let ke = 2, u = 0, puff = 0; const loncat = { f: 9, m: 9 };
  const atur = () => { S.resize(); const [a, b] = ruang(); S.pad.top = a; S.pad.bottom = b; S.aim([[-2.2, 0, 0.5], [2.2, 0, 0.5], [0, 2.75, 0], [0, -0.1, 0.8]], 0, 0.25); S.moveCam(1); }; atur(); const dasar = S.target.clone(), ro = new ResizeObserver(() => { atur(); dasar.copy(S.target); }); ro.observe(host);
  const Mx = mesin(S, host, (dt, t) => {
    u += dt; const A = RUTE[ke]; if (u > LAMA[A]) { u = 0; ke = (ke + 1) % RUTE.length; } const dekat = A === 'peluk' ? 0.56 : 0.76, lirik = A === 'lihat' ? 0.95 : A === 'peluk' ? 0.12 : 0.24;
    if ((A === 'lihat' && u > 0.7) || (A === 'peluk' && u > 0.9)) { puff -= dt; if (puff < 0) { puff = 0.85; hati.tiup(geser, 2.05, 0.35, 1); } }
    [[f, 'f', -1], [m, 'm', 1]].forEach(([o, r, s]) => { loncat[r] += dt; const h = loncat[r] < 1.15;
      o.step(dt, t, { x: geser + s * (o.px = (o.px ?? dekat) + (dekat - (o.px ?? dekat)) * min(1, dt * 5)), z: 0, yaw: -s * lirik, mood: h ? 'senang' : 'biasa', pose(P) { if (h) return; const dalam = s < 0 ? 'R' : 'L', luar = s < 0 ? 'L' : 'R';
        if (A === 'gandeng' || A === 'lihat') { P[`a${dalam}z`] = -s * 1.02; P[`a${dalam}x`] = sin(t * 2.1) * 0.16; P.roll = sin(t * 2.1) * 0.035; P.y = abs(sin(t * 2.1)) * 0.03; }
        if (A === 'lihat') P.hz = -s * -0.12; if (A === 'peluk') { P.hz = s * 0.2; P.roll = s * 0.05; P[`a${dalam}z`] = -s * 0.75; P[`a${dalam}x`] = -0.35; P[`a${luar}x`] = -0.7; P[`a${luar}z`] = s * 0.1; P.y = abs(sin(t * 1.6)) * 0.02; }
        if (A === 'lambai') { P[`a${luar}z`] = s * (2.45 + sin(t * 11 + s) * 0.32); P[`a${dalam}z`] = -s * 1; P.hz = -s * 0.08; P.y = abs(sin(t * 5.5)) * 0.06; }
        if (A === 'joget') { const b = t * 6.4; P.roll = sin(b) * 0.1; P.y = abs(sin(b)) * 0.13; P.hz = -sin(b) * 0.1; P.aLz = -1.1 - sin(b) * 0.8; P.aRz = 1.1 - sin(b) * 0.8; P.aLx = P.aRx = -0.5; } } }); });
    if (hewan) { kedip -= dt; hewan.blink(kedip < 0.12 ? 1 : 0); if (kedip < 0) kedip = 2.4 + Math.random() * 2.6; const b = abs(sin(t * 2.7)); hewan.body.position.y = b * 0.045; hewan.body.scale.set(1 - b * 0.012, 1 + b * 0.02, 1 - b * 0.012); hewan.head.rotation.z = sin(t * 1.3) * 0.09; if (hewan.tail) hewan.tail.rotation.y = sin(t * 6) * 0.16; hewan.head.rotation.y = A === 'lihat' || A === 'peluk' ? -0.35 : sin(t * 0.7) * 0.18; hewan.root.position.y = loncat.p < 0.6 ? sin((loncat.p / 0.6) * PI) * 0.5 : 0; loncat.p = (loncat.p ?? 9) + dt; }
    aw.forEach((a, i) => { a.position.x += dt * (0.05 + i * 0.02); if (a.position.x > 9) a.position.x = -9; }); if (kelip) kelip.opacity = 0.8 + sin(t * 2) * 0.2; kl.update(t); hati.update(dt, t);
    S.target.set(dasar.x + sin(t * 0.32) * 0.2, dasar.y + sin(t * 0.23) * 0.05, dasar.z); S.moveCam(min(1, dt * 3));
  });
  return { waktu: W.id, kepala: (r) => S.toScreen(r === 'p' ? 1.62 : geser + (r === 'f' ? -0.76 : 0.76), r === 'p' ? 1.5 : 2.55, 0),
    /** ditap: yang kena loncat & hati beterbangan. x,y piksel di panggung → balikin siapa yang kena */
    tap(x) { const px = (v) => S.toScreen(v, 1, 0)[0], q = [['f', px(geser - 0.76)], ['m', px(geser + 0.76)], ...(hewan ? [['p', px(1.62)]] : [])].sort((a, b) => abs(a[1] - x) - abs(b[1] - x))[0][0]; loncat[q] = 0; hati.tiup(q === 'p' ? 1.62 : geser + (q === 'f' ? -0.76 : 0.76), q === 'p' ? 1.3 : 2.1, 0.5, 4); Mx.gas(2.5); return q; },
    destroy() { ro.disconnect(); Mx.stop(); S.destroy(); } };
}

// ---------- Panggung ganti karakter (js/karakter.js): kalian berdua di podium, yang lagi diganti maju ke depan ----------
export async function ruangGanti(host, { role, rupa }) {
  await load3D(); const T0 = warna(), S = dunia(host, { suasana: 'siang', langit: [lerpHex(T0, '#ffffff', 0.35), lerpHex(T0, '#ffffff', 0.62), '#fff4ea'], pitch: 8, fov: 24, sun: [-4, 8, 7], area: [-4, 4, 5, -3], jauh: 22 }), { scene, T, main } = S;
  const K = kit(), muda = lerpHex(main, '#ffffff', 0.7); K.add(new T.CylinderGeometry(2.35, 2.5, 0.3, 56), '#ffffff', 0, -0.16, 0).add(new T.CylinderGeometry(2.12, 2.12, 0.05, 56), muda, 0, 0.01, 0).add(new T.CylinderGeometry(9, 9, 0.2, 60), lerpHex(main, '#ffffff', 0.5), 0, -0.4, 0);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; K.add(blob(0.075, 0.075, 0.075, 2, 8), ['#ffd166', '#ff9fc0', '#8fdcf5'][i % 3], cos(a) * 2.42, -0.14, sin(a) * 2.42); }
  for (const [x, y, z, s, w] of [[-3.3, 1.5, -5, 0.42, '#ffffff'], [3.4, 1.7, -5.4, 0.5, '#ffffff'], [-1.7, 3.1, -6, 0.26, '#ffd9ea'], [2.3, 3.0, -6, 0.24, '#ffffff'], [4.6, 0.7, -6, 0.3, '#ffd9ea'], [-4.7, 0.6, -6, 0.28, '#fff0c4']]) K.add(hatiGeo(s, 0.16), w, x, y, z, 0, 0, x * 0.08);
  const pd = K.mesh(0.12); pd.castShadow = false; pd.receiveShadow = true; scene.add(pd);
  const Q = kalian(), aku = role === 'pasangan' ? 'f' : 'm', s = aku === 'f' ? -1 : 1, dia = pemain(scene, { ...Q[aku === 'f' ? 'm' : 'f'], fase: 1.7, scale: 0.9 }), pesta = serpih(scene, 50); let a = pemain(scene, { ...Q[aku], rupa }), u = 9;
  const buang = (o) => { scene.remove(o.root, o.shade); for (const g of [o.root, o.shade]) g.traverse((q) => { q.geometry?.dispose?.(); for (const b of [].concat(q.material || [])) { b.map?.dispose?.(); b.dispose?.(); } }); };
  const atur = () => { S.resize(); S.pad.top = 40; S.pad.bottom = 40; S.aim([[-1.9, 0, 0.4], [1.9, 0, 0.4], [0, 2.8, 0.4], [0, -0.05, 1.3]], 0, 0.3); S.moveCam(1); }; atur(); const ro = new ResizeObserver(atur); ro.observe(host);
  const Mx = mesin(S, host, (dt, t) => {
    u += dt; const n = clamp(u / 0.95), h = u < 0.95, e = 1 - (1 - n) ** 3;
    a.step(dt, t, { x: s * 0.72, z: 0.62, yaw: h ? e * PI * 2 - s * 0.14 : -s * 0.14 + sin(t * 0.9) * 0.24, putarCepat: h ? 40 : 11, mood: u > 0.8 && u < 1.9 ? 'senang' : 'biasa', pose(P) { if (h) { P.y = sin(n * PI) * 0.5; P.aLz = -1.6; P.aRz = 1.6; } else if (u > 3.2 && sin(t * 0.7) > 0.55) { P[s < 0 ? 'aLz' : 'aRz'] = s * (2.45 + sin(t * 11) * 0.3); } } });
    dia.step(dt, t, { x: -s * 0.98, z: -0.5, yaw: s * 0.42, mood: u > 0.5 && u < 1.6 ? 'senang' : 'biasa', pose(P) { if (u >= 1.6) P.hz = s * 0.06; } }); pesta.update(dt); S.moveCam(1);
  });
  return { ganti(r, emoji) { buang(a); const yaw = a.yaw, ph = a.ph; a = pemain(scene, { ...Q[aku], emoji: emoji || Q[aku].emoji, rupa: r }); a.yaw = yaw % (PI * 2); a.ph = ph; a.baru = false; u = 0; pesta.lempar(s * 0.72, 1.3, 0.62, 16, [a.main, a.light, '#ffd166'], 2.4); Mx.gas(2.5); }, destroy() { ro.disconnect(); Mx.stop(); S.destroy(); } };
}

// ---------- Api unggun (Deep Talk) ----------
function apiUnggun(scene) {
  const T = three(), K = kit(), g = new T.Group(); for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; K.add(blob(0.17, 0.12, 0.15, 2.3, 10), i % 2 ? '#a99fc6' : '#8f86b3', cos(a) * 0.62, 0.07, sin(a) * 0.5); } for (let i = 0; i < 4; i++) K.add(new T.CylinderGeometry(0.07, 0.08, 0.8, 10), i % 2 ? '#8d5f3f' : '#a8754d', (i % 2 ? 0.1 : -0.1), 0.13 + (i > 1) * 0.12, 0, 0, i > 1 ? 0.5 * (i - 2.5) : (i - 0.5) * 0.9, PI / 2); g.add(K.mesh(0.15));
  const L = [['#ff7a3d', 0.4, 1.05], ['#ffae42', 0.29, 0.8], ['#ffe38a', 0.17, 0.52]].map(([c, w, h], i) => { const q = new T.LatheGeometry([[0.001, 0], [0.4, 0.03], [0.72, 0.1], [0.94, 0.21], [1, 0.32], [0.94, 0.44], [0.78, 0.57], [0.56, 0.7], [0.33, 0.82], [0.14, 0.93], [0.001, 1]].map(([a, b]) => new T.Vector2(a * w, b * h)), 26), m = new T.Mesh(q, new T.MeshBasicMaterial({ color: c })); m.position.set(0, 0.2, [0, 0.16, 0.3][i]); g.add(m); return m; });
  const lampu = new T.PointLight('#ff9a4a', 13, 9, 1.5), gl = cahaya('rgba(255,170,80,.95)', 4.2, 0.55); lampu.position.set(0, 0.95, 0.5); gl.position.set(0, 0.7, 0.1); g.add(lampu, gl); scene.add(g);
  const bunga2 = Array.from({ length: 12 }, (_, i) => { const m = new T.Mesh(blob(0.022, 0.022, 0.022, 2, 5), new T.MeshBasicMaterial({ color: i % 2 ? '#ffd166' : '#ff9d4d' })); g.add(m); return m; });
  return { g, update(t) { L.forEach((m, i) => { const k = t * (7 + i * 2.3) + i * 2; m.scale.set(1 + sin(k * 1.3) * 0.08, 1 + sin(k) * 0.13 + sin(k * 2.1) * 0.06, 1 + cos(k) * 0.08); m.rotation.z = sin(k * 0.6) * 0.07; m.rotation.y = t * (i + 1); }); lampu.intensity = 13 + sin(t * 9) * 1.6 + sin(t * 23) * 1.1; gl.material.opacity = 0.5 + sin(t * 7) * 0.06; bunga2.forEach((m, i) => { const u = (t * (0.24 + acak(i) * 0.2) + acak(i + 9)) % 1; m.position.set(sin(t * 1.6 + i * 2) * 0.2 * (0.4 + u) + (acak(i + 3) - 0.5) * 0.3, 0.5 + u * 2.6, 0.15); m.scale.setScalar(max(0.01, sin(u * PI) * 1.3)); }); } };
}
const kayu = (K, x, z, ry, l = 1.3) => { const T = three(); K.add(new T.CylinderGeometry(0.27, 0.27, l, 18), '#9a6a48', x, 0.25, z, 0, ry, PI / 2).add(new T.CylinderGeometry(0.22, 0.22, l + 0.03, 18), '#e2b98a', x, 0.25, z, 0, ry, PI / 2).add(new T.CylinderGeometry(0.12, 0.12, l + 0.05, 14), '#c8935f', x, 0.25, z, 0, ry, PI / 2); };
/** pose duduk di kayu; ngomong = lagi jawab, denger = nyimak */
const duduk = (P, t, s, ngomong) => { P.y = 0; P.fLz = P.fRz = 0.3; P.fLr = P.fRr = -1; P.fLx = -0.02; P.fRx = 0.02; P.aLx = P.aRx = -0.75; P.aLz = 0.05; P.aRz = -0.05;
  if (ngomong) { P.hx = -0.05 + sin(t * 9) * 0.05; P.hz = sin(t * 2.3) * 0.09; P.sq = sin(t * 9) * 0.018; const g = 0.5 + 0.5 * sin(t * 2.7); P[s < 0 ? 'aRx' : 'aLx'] = -1.25 - g * 0.5; P[s < 0 ? 'aLx' : 'aRx'] = -0.9 - (1 - g) * 0.35; P.aLz = -0.25; P.aRz = 0.25; } else { P.hz = s * 0.13 + sin(t * 1.1) * 0.03; P.hx = sin(t * 2.2) * 0.035; } };
export async function unggun(host) {
  await load3D(); const S = dunia(host, { suasana: 'malam', langit: ['#191546', '#3a2d86', '#7d5fc4'], pitch: 7, fov: 24, sun: [-3.5, 9, 6], area: [-5, 5, 6, -4], jauh: 24 }), { scene, T, main } = S; S.hemi.intensity = 1.45; S.sun.intensity = 1.25;
  const K = kit(), J = kit(); J.add(blob(11, 5, 4, 2, 40), '#4c3f98', -8, -1.4, -18).add(blob(12, 4, 4, 2, 40), '#5a4aa8', 7, -1.2, -17); K.add(blob(22, 5, 17, 2, 60), '#4f8f86', 0, -5, -1).add(blob(3.4, 0.09, 1.9, 2.1, 40), '#b99a86', 0, 0.0, 0.25);
  [[-3.6, -3.4, 1.5], [-5.1, -5.4, 2.1], [-2.5, -6.4, 1.8], [3.7, -3.6, 1.6], [5.2, -5.6, 2.2], [2.6, -6.6, 1.9], [-6.8, -8, 2.7], [6.9, -8, 2.6], [0.6, -9, 2.3], [-1, -10.5, 2.8]].forEach(([x, z, s], i) => cemara(K, x, -0.1 - abs(z) * 0.03, z, s, i % 2 ? '#2a7470' : '#338578'));
  // tenda
  K.add(new T.ConeGeometry(1.35, 1.65, 4), main, 0.1, 0.72, -3.6, 0, PI / 4, 0, [1.25, 1, 1]).add(new T.ConeGeometry(0.62, 1.05, 3), '#ffe5a8', 0.1, 0.48, -2.72, 0.42, PI, 0, [1, 1, 0.2]); kayu(K, -1.42, 0.05, 0.62); kayu(K, 1.42, 0.05, -0.62);
  for (let i = 0; i < 16; i++) { const x = (acak(i + 12) - 0.5) * 8; if (abs(x) < 2.5) continue; bunga(K, x, -0.05, -1.6 + acak(i + 60) * 2.8, 1.1, ['#c9a6ff', '#ffb9d2', '#fff1c4'][i % 3]); } const tn = K.mesh(0.12), jh = J.mesh(0.05); tn.castShadow = tn.receiveShadow = true; jh.castShadow = jh.receiveShadow = false; scene.add(tn, jh);
  const kelip = titikBintang(scene, 130, [-10, 10, 1.5, 22], -19, 0.34), bl = new T.Mesh(blob(0.8, 0.8, 0.4, 2, 28), new T.MeshBasicMaterial({ color: '#fff2c9' })), gb = cahaya('rgba(255,236,190,.9)', 5, 0.5); bl.position.set(2.4, 6.6, -17); gb.position.set(2.4, 6.6, -16.4); scene.add(bl, gb); lampuHias(scene, [-3.3, 2.75, -2.6], [3.4, 3.3, -2.8], 15, 0.55);
  const kk = gugur(scene, 14, [-4, 4, 0, 4.4, -3, 1.6], ['#ffe98a', '#d8ffb0'], { s: 0.032, v: 0.1 }), api = apiUnggun(scene); api.g.position.z = 0.35; const Q = kalian(), f = pemain(scene, { ...Q.f }), m = pemain(scene, { ...Q.m, fase: 1.7 }), hati = hatiNaik(scene, 8); let giliran = null, loncat = 9, mode = 'hero', R = [0, 0];
  const bidik = (k) => { S.resize(); S.pad.top = R[0]; S.pad.bottom = R[1]; const w = mode === 'hero' ? 2.45 : 2.2; S.aim([[-w, 0, 0.6], [w, 0, 0.6], [0, 2.75, 0], [0, -0.12, 0.9]], 0, mode === 'hero' ? 0.3 : 0.12); S.moveCam(k); }; bidik(1); const dasar = S.target.clone(), ro = new ResizeObserver(() => { bidik(1); dasar.copy(S.target); }); ro.observe(host);
  const Mx = mesin(S, host, (dt, t) => {
    loncat += dt; [[f, 'f', -1], [m, 'm', 1]].forEach(([o, r, s]) => { const h = loncat < 0.9; o.alas = 0; o.step(dt, t, { x: s * 1.42, y: h ? 0 : 0.36, z: h ? 0.5 : 0.08, yaw: -s * 0.72, mood: h ? 'senang' : 'biasa', pose(P) { if (!h) duduk(P, t, s, giliran === r); } }); });
    api.update(t); kk.update(t); hati.update(dt, t); kelip.opacity = 0.8 + sin(t * 1.7) * 0.2; S.target.set(dasar.x + sin(t * 0.3) * 0.16, dasar.y + sin(t * 0.22) * 0.05, dasar.z); S.moveCam(min(1, dt * 4));
  });
  return { giliran(r) { giliran = r; Mx.gas(1.2); }, seneng() { loncat = 0; hati.tiup(0, 2, 0.5, 5); Mx.gas(2); },
    /** m: 'hero' (kepala halaman) | 'main' (kartu lagi dibuka). r = [atas, bawah] piksel yang ketutup */
    bingkai(k, r) { mode = k; R = r; const lama = S.target.clone(); bidik(0); dasar.copy(S.target); S.target.copy(lama); Mx.gas(1.6); }, destroy() { ro.disconnect(); Mx.stop(); S.destroy(); } };
}

// ---------- Tukang foto: gambar kalian (latar bening) buat ditempel di gambar yang dibagiin ----------
let P = null; const simpan = new Map();
function tukang(T) { if (!P || P.getContext().isContextLost()) { P = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); P.setPixelRatio(1); P.setClearColor(0, 0); P.outputColorSpace = T.SRGBColorSpace; } return P; }
const piala = (c = '#ffd166') => { const T = three(); return kit().add(new T.LatheGeometry([[0.001, 0.18], [0.1, 0.19], [0.24, 0.32], [0.31, 0.6], [0.29, 0.6], [0.2, 0.34], [0.001, 0.24]].map(([a, b]) => new T.Vector2(a, b)), 22), c).add(new T.CylinderGeometry(0.05, 0.07, 0.2, 10), c, 0, 0.1, 0).add(rbox(0.34, 0.12, 0.34, 0.04, 2), '#9a68e6', 0, -0.03, 0).add(new T.TorusGeometry(0.13, 0.03, 8, 16), c, -0.31, 0.45, 0).add(new T.TorusGeometry(0.13, 0.03, 8, 16), c, 0.31, 0.45, 0).add(bintangGeo(0.11, 0.05), '#ffffff', 0, 0.44, 0.29).mesh(0.3); };
/** buang pinggiran kosong; c.alas = garis duduknya (piksel dari atas) */
function pangkas(src, w, h, alas) { const [a, x] = cv(w, h); x.drawImage(src, 0, 0); const d = x.getImageData(0, 0, w, h).data; let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) if (d[(j * w + i) * 4 + 3] > 40) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; } x0 = max(0, x0 - 3); y0 = max(0, y0 - 3); const W2 = min(w, x1 + 4) - x0, H2 = min(h, y1 + 4) - y0, [c, y] = cv(W2, H2); y.drawImage(a, -x0, -y0); c.alas = alas - y0; return c; }
/** pose: 'duduk' (kaki ngegantung di pinggir kertas) | 'peluk' | 'sorak' | 'menang-f' | 'menang-m' | 'api'. Balikin <canvas> bening, atau null kalau 3D nggak bisa */
export async function foto(pose = 'peluk', w = 900, h = 620) {
  const Q = kalian(), key = [pose, w, h, Q.f.face, Q.f.emoji, Q.m.face, Q.m.emoji, warna(), JSON.stringify(rupaBerdua())].join('|'); if (simpan.has(key)) return simpan.get(key);
  try {
    await load3D(); const T = three(); tukang(T);
    P.setSize(w, h, false); P.shadowMap.enabled = true; P.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(), api = pose === 'api', U = SUASANA[api ? 'malam' : 'siang'], hemi = new T.HemisphereLight(U.hemi[0], api ? '#9a86cc' : '#e6d5f0', api ? 1.7 : 2), L = new T.DirectionalLight(...U.sun); L.position.set(-3.5, 7, 7); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); Object.assign(L.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2, near: 1, far: 20 }); L.shadow.normalBias = 0.03; L.shadow.radius = 4; scene.add(hemi, L);
    const f = pemain(scene, { ...Q.f, bayang: false }), m = pemain(scene, { ...Q.m, fase: 1.7, bayang: false }), t = 1.05, menang = pose.startsWith('menang') ? pose.slice(-1) : null; let U2 = null;
    if (api) { const K = kit(); kayu(K, -1.42, 0.05, 0.62); kayu(K, 1.42, 0.05, -0.62); scene.add(K.mesh(0.12)); U2 = apiUnggun(scene); U2.g.position.z = 0.35; U2.update(1.3); }
    if (menang) { const o = menang === 'f' ? f : m, pl = piala(), mk = kit().add(new T.CylinderGeometry(0.3, 0.27, 0.2, 24, 1, true), '#ffc933'); for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2 + PI / 2; mk.add(new T.ConeGeometry(0.085, 0.24, 8), '#ffc933', cos(a) * 0.29, 0.2, sin(a) * 0.29).add(blob(0.045, 0.045, 0.045, 2, 8), i % 2 ? '#ff7f9f' : '#ffffff', cos(a) * 0.29, 0.33, sin(a) * 0.29); } const mm = mk.mesh(0.3); mm.material.side = T.DoubleSide; mm.position.set(0, 0.66, 0.02); o.head.add(mm); pl.position.set(0, 0.3, 0.54); pl.scale.setScalar(0.86); o.body.add(pl); }
    for (let i = 0; i < 60; i++) [[f, 'f', -1], [m, 'm', 1]].forEach(([o, r, s]) => { const dalam = s < 0 ? 'R' : 'L', luar = s < 0 ? 'L' : 'R', cfg = { x: s * 0.78, y: 0, z: 0, yaw: -s * 0.2 };
      if (api) Object.assign(cfg, { x: s * 1.42, y: 0.36, z: 0.08, yaw: -s * 0.72 }); if (pose === 'peluk') cfg.x = s * 0.64; if (menang) Object.assign(cfg, { x: s * 0.98, mood: r === menang ? 'biasa' : 'sedih', yaw: -s * 0.16 });
      o.step(0.05, t, { ...cfg, pose(A) { A.cepat = 1; if (api) return duduk(A, t, s, r === 'f');
        if (pose === 'duduk') { A.fLz = A.fRz = 0.34; A.fLr = -1.1; A.fRr = -1.25; A.fLx = -0.03; A.fRx = 0.03; A.hz = s * 0.13; A[`a${dalam}z`] = -s * 1.02; A[`a${luar}z`] = s * 2.5; }
        if (pose === 'peluk') { A.hz = s * 0.2; A.roll = s * 0.05; A[`a${dalam}z`] = -s * 0.75; A[`a${dalam}x`] = -0.35; A[`a${luar}z`] = s * 2.45; }
        if (pose === 'sorak') { A.y = s < 0 ? 0.24 : 0.1; A.aLz = -2.5; A.aRz = 2.5; A.hz = s * 0.1; }
        if (menang === r) { A.y = 0.34; A.sq = 0.05; A.aLx = A.aRx = -1.15; A.aLz = 0.22; A.aRz = -0.22; A.hz = s * 0.07; } } }); });
    const cam = new T.PerspectiveCamera(22, w / h, 1, 60), kotak = api ? [-2.35, 2.35, -0.1, 2.75] : pose === 'duduk' ? [-1.8, 1.8, -0.25, 3.05] : menang ? [-1.9, 1.9, -0.15, 3.1] : [-1.8, 1.8, -0.15, pose === 'sorak' ? 3.15 : 2.95], [x0, x1, y0, y1] = kotak, th = Math.tan((11 * PI) / 180), d = max((y1 - y0) / 2 / th, (x1 - x0) / 2 / th / cam.aspect) + 0.7, cy = (y0 + y1) / 2; cam.position.set((x0 + x1) / 2, cy + d * 0.09, d); cam.lookAt((x0 + x1) / 2, cy, 0);
    await Promise.race([mukaSiap(), new Promise((r) => setTimeout(r, 4000))]); P.render(scene, cam); const v = new T.Vector3(0, 0.24, 0.1).project(cam), c = pangkas(P.domElement, w, h, ((1 - v.y) / 2) * h);
    scene.traverse((o) => { o.geometry?.dispose?.(); for (const q of [].concat(o.material || [])) { q.map?.dispose?.(); q.dispose?.(); } if (o.isLight || o.isInstancedMesh) o.dispose?.(); }); P.renderLists.dispose(); P.setSize(4, 4, false);
    if (simpan.size > 5) simpan.delete(simpan.keys().next().value); simpan.set(key, c); return c;
  } catch (e) { console.warn('foto 3D nggak bisa', e); return null; }
}

// ---------- Foto kecil satu karakter (buat tombol pilihan di js/karakter.js) ----------
/** gambar karakter dengan rupa {h, w} ke kanvas c. badan: seluruh badan, putar: hadap mana (radian) */
export async function potret(c, { rupa, face, emoji, badan = false, putar: yaw = 0.32, tunggu = true }) {
  await load3D(); const T = three(), w = c.width, h = c.height;
  const R = tukang(T), scene = new T.Scene(), L = new T.DirectionalLight('#fff4e2', 2.5); L.position.set(-3.5, 6, 7); scene.add(new T.HemisphereLight('#ffffff', '#e6d5f0', 2), L);
  const a = pemain(scene, { rupa, face, emoji, bayang: false }); a.step(0.2, 0.3, { yaw }); a.step(0.2, 0.3, { yaw });
  const y0 = badan ? -0.12 : 0.82, y1 = badan ? 2.85 : 2.78, cam = new T.PerspectiveCamera(20, w / h, 1, 60), d = (y1 - y0) / 2 / Math.tan((10 * PI) / 180) / min(1, w / h), cy = (y0 + y1) / 2; cam.position.set(0, cy + d * 0.07, d); cam.lookAt(0, cy, 0);
  if (tunggu && face) await Promise.race([mukaSiap(), new Promise((r) => setTimeout(r, 3000))]);
  if (R.domElement.width !== w || R.domElement.height !== h) R.setSize(w, h, false); R.shadowMap.enabled = false; R.render(scene, cam); const x = c.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(R.domElement, 0, 0);
  R.renderLists.dispose(); a.root.traverse((o) => { o.geometry?.dispose?.(); for (const q of [].concat(o.material || [])) { q.map?.dispose?.(); q.dispose?.(); } });
}
