// Perkakas bareng buat game 3D: panggung (kamera, lampu, kualitas otomatis), orang piyama bermuka foto, bantal, bulu, asap, tulisan komik.
// Bahan & bentuk dasarnya sama kayak kamar peliharaan (pet-model.js / pet-room.js), jadi gayanya nyambung.
import { fxSrc } from './fx.js';
import { blob, tube, fur, surf, cone } from './pet-model.js';
import { setThree, rbox, kit, cv, tex, heart2d, heartShape, lerpHex } from './pet-room.js';
import { WARNA, HEWAN, rupaOf } from './rupa.js';
import { pakaiThree, EMAS, EMAS2, logam, permata, kilau, sayap, tandukNaga, sembilanEkor, apiRubah, jambulApi, ekorPhoenix, kalung, syal, lidah, jubah, mahkota } from './mewah.js';
export { blob, tube, fur, surf, rbox, kit, cv, tex, heart2d, lerpHex };

let T = null, loading = null;
// three.js dimuat sekali; game nunggu ini dulu sebelum mulai (selama Cara Main / hitung mundur)
export const load3D = () => (loading ||= import('./vendor/three.module.min.js').then((m) => { T = m; setThree(m); pakaiThree(m); return m; }).catch((e) => { loading = null; throw e; }));
export const three = () => T;
const { sin, cos, abs, min, max, PI } = Math;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v));

// ---------- Panggung ----------
// Satu renderer dipakai gantian semua game 3D (bikin baru tiap main itu lama di HP)
let R = null;
function renderer() {
  if (R && !R.getContext().isContextLost()) return R;
  R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: Boolean(window.__lqTest) });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.outputColorSpace = T.SRGBColorSpace;
  return R;
}
export function stage3D(host, { fov = 26, pitch = 54, bg = '#d9c8f5' } = {}) {
  const r = renderer(), scene = new T.Scene(), camera = new T.PerspectiveCamera(fov, 1, 1, 120); scene.background = new T.Color(bg);
  let ratio = min(window.devicePixelRatio || 1, 2), W = 0, H = 0, slow = 0, frames = 0, shake = 0; r.setPixelRatio(ratio); r.shadowMap.autoUpdate = true;
  r.domElement.className = 'g3d'; host.prepend(r.domElement);
  let pr = (pitch * PI) / 180; const th = () => Math.tan((camera.fov * PI) / 360), pos = new T.Vector3(), cur = new T.Vector3(), pad = { top: 0, bottom: 0, side: 0 }; let ready = false;
  const tilt = (deg) => { pr = (deg * PI) / 180; camera.rotation.set(-pr, 0, 0); }; tilt(pitch);
  const S = {
    panas() { try { r.compile(scene, camera); } catch {} }, // siapin semua bahan sebelum dipakai
    scene, camera, r, pad, tilt,
    get W() { return W; }, get H() { return H; },
    resize() { const b = host.getBoundingClientRect(); if (!b.width || !b.height || (b.width === W && b.height === H)) return; W = b.width; H = b.height; r.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); },
    // Kamera paling deket yang masih muat semua titik [x,y,z] (di antara HUD atas & tombol bawah). far = titik batas mundur paling jauh.
    aim(pts, minD = 0, bias = 0.5) {
      const ty = th(), tx = ty * camera.aspect * (1 - pad.side), tt = ty * (1 - (2 * pad.top) / H), tb = ty * (1 - (2 * pad.bottom) / H), s = sin(pr), c = cos(pr);
      let ax = -1e9, bx = 1e9, ay = -1e9, by = 1e9;
      for (const [x, y, z] of pts) { const u = y * c - z * s, d = -y * s - z * c; ax = max(ax, x - tx * d); bx = min(bx, x + tx * d); ay = max(ay, u - tt * d); by = min(by, u + tb * d); }
      let d = min((bx - ax) / (2 * tx), (by - ay) / (tt + tb)); if (minD) d = min(d, -minD);
      const cx = (ax + tx * d + bx - tx * d) / 2, lo = ay + tt * d, hi = by - tb * d, cy = lo + (hi - lo) * bias; // sumbu layar → dunia
      pos.set(cx, cy * c - d * s, -cy * s - d * c);
    },
    moveCam(k) { if (!ready) { cur.copy(pos); ready = true; } else cur.lerp(pos, k); },
    cut() { ready = false; }, from(x, y, z) { cur.set(x, y, z); ready = true; }, get target() { return pos; },
    shake(v) { shake = max(shake, v); },
    render(dt, t) {
      if (!W) return;
      shake = max(0, shake - dt * 0.9); camera.position.set(cur.x + sin(t * 71) * shake, cur.y + sin(t * 57 + 1) * shake, cur.z);
      r.render(scene, camera);
      // HP lemot: turunin resolusi & bayangan pelan-pelan, biar tetap lancar
      if (frames++ > 20) { slow = dt > 0.028 ? slow + 1 : max(0, slow - 0.5); if (slow > 24) { slow = 0; frames = 0; if (ratio > 1) { ratio = max(1, ratio - 0.35); r.setPixelRatio(ratio); r.setSize(W, H, false); } else if (r.shadowMap.autoUpdate) { r.shadowMap.autoUpdate = false; scene.traverse((o) => { if (o.isLight && o.castShadow) o.castShadow = false; }); } } }
    },
    toScreen(x, y, z) { const v = new T.Vector3(x, y, z).project(camera); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]; },
    destroy() { // sisain gambar terakhir, biar layarnya nggak mendadak kosong pas kartu hasil muncul
      try { r.render(scene, camera); const c = document.createElement('canvas'); c.className = 'g3d'; c.width = r.domElement.width; c.height = r.domElement.height; c.getContext('2d').drawImage(r.domElement, 0, 0); r.domElement.replaceWith(c); } catch {}
      scene.traverse((o) => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) { m.map?.dispose?.(); m.dispose?.(); } if (o.isLight || o.isInstancedMesh) o.dispose?.(); }); r.renderLists.dispose(); r.domElement.remove(); },
  };
  S.resize(); return S;
}

// ---------- Muka dari foto ----------
// Foto pembeli ada di server lain: harus dibuka pakai izin lintas situs biar boleh ditempel di benda 3D
const openImg = (u, again) => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => (again || u.startsWith('data:') || u.startsWith('blob:') ? no() : openImg(u + (u.includes('?') ? '&' : '?') + 'kamar=1', true).then(ok, no)); i.src = u; });
const antre = new Set(); /** janji: semua muka yang lagi dimuat udah kepasang (dipakai tukang foto) */ export const mukaSiap = () => Promise.all([...antre]);
export function faceTex(url, emoji = '😊') {
  const [c, x] = cv(256, 256), t = tex(c);
  x.fillStyle = '#fff1d6'; x.fillRect(0, 0, 256, 256); x.font = '190px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(emoji, 128, 142);
  const gb = !url && fxSrc(emoji); if (gb) { const p = openImg(gb).then((i) => { x.fillStyle = '#fff1d6'; x.fillRect(0, 0, 256, 256); x.drawImage(i, 32, 32, 192, 192); t.needsUpdate = true; }).catch(() => {}).finally(() => antre.delete(p)); antre.add(p); }
  if (url) { const p = openImg(url).then((i) => { const s = min(i.naturalWidth, i.naturalHeight); x.drawImage(i, (i.naturalWidth - s) / 2, (i.naturalHeight - s) / 2, s, s, 0, 0, 256, 256); t.needsUpdate = true; }).catch(() => {}).finally(() => antre.delete(p)); antre.add(p); }
  return t;
}

// ---------- Orang piyama (kigurumi) ----------
// kind = orang yang mana: 'kelinci' (pasangan) / 'beruang' (pengirim). Hewan & warnanya ngikut pilihan mereka (js/rupa.js).
// Mukanya foto, hadap +Z. Telapak di y = 0, tinggi ± 2,3. Punggungnya ada tambalan hati & ekor (sering kelihatan dari belakang).
const SUIT = { jeruk: ['#ffb27a', '#fff4e6', '#ff8f5a'], kodok: ['#8edca0', '#f6fff2', '#5fc07a'], abu: ['#c3cbe0', '#ffffff', '#9aa8cc'] }; // teman-teman bot: kupingnya bulat
const HD = { rx: 0.66, ry: 0.6, rz: 0.56, n: 2.3 }, TINTA = '#3a2a5e';
// titik di permukaan tudung ke arah (x,y,z)
const kulit = (x, y, z, k = 1.004, B = HD) => { const q = k * (abs(x / B.rx) ** B.n + abs(y / B.ry) ** B.n + abs(z / B.rz) ** B.n) ** (-1 / B.n); return [x * q, y * q, z * q]; };
const lancip = (w, h, d = 0.06) => { const p = new T.Shape(); p.moveTo(-w, 0); p.quadraticCurveTo(-w * 0.74, h * 0.6, -w * 0.2, h * 0.94); p.quadraticCurveTo(0, h * 1.08, w * 0.2, h * 0.94); p.quadraticCurveTo(w * 0.74, h * 0.6, w, 0); p.quadraticCurveTo(0, -h * 0.3, -w, 0); return new T.ExtrudeGeometry(p, { depth: d, bevelEnabled: true, bevelSize: 0.028, bevelThickness: 0.028, bevelSegments: 3, curveSegments: 9 }); };
/**
 * Bentuk tiap hewan. c = { main, light, inner, dark, tua }. kuping(k, s, c) ngisi satu kuping (k = kit, s = -1 kiri / 1 kanan) dan balikin [x, y, z, rotZ].
 * kepala / ekor: tambahan yang nempel. lembut: seberapa lemes kupingnya. panda: badannya terang, kaki tangannya berwarna.
 */
const pita = (k, warna, arah, r = 0.02, B = HD, y0 = 0) => k.add(tube(arah.flatMap((a, i) => (i ? [1, 2, 3, 4].map((j) => a.map((v, q) => arah[i - 1][q] + ((v - arah[i - 1][q]) * j) / 4)) : [a])).map((a) => { const [x, y, z] = kulit(...a, B === HD ? 1.002 : 1.012, B); return [x, y + y0, z]; }), (t) => r * (0.35 + sin(t * PI) * 0.75), null, 14, 6), warna);
const BD = { rx: 0.41, ry: 0.42, rz: 0.35, n: 2.35 }, ekorPanjang = [[0, 0.33, -0.3], [0.03, 0.27, -0.55], [0.13, 0.4, -0.76], [0.2, 0.66, -0.74]];
const bulat = (k, s, c, luar = c.main, dalam = c.light) => { k.add(blob(0.22, 0.215, 0.12, 2.1, 18), luar, s * 0.04, 0.06, 0).add(blob(0.125, 0.12, 0.05, 2, 14), dalam, s * 0.04, 0.05, 0.092); return [s * 0.45, 0.42, -0.02, 0]; };
const HEWAN3D = {
  kelinci: { lembut: 1, kuping(k, s, c) { k.add(blob(0.14, 0.4, 0.085, 2.1, 18), c.main, 0, 0.3, 0).add(blob(0.075, 0.29, 0.04, 2, 14), c.inner, 0, 0.29, 0.062); return [s * 0.26, 0.5, -0.04, -s * 0.17]; }, ekor(k, c) { k.add(blob(0.16, 0.16, 0.14, 2, 14), c.light, 0, 0.36, -0.42); } },
  beruang: { kuping: bulat },
  kucing: { lembut: 0.5, kuping(k, s, c) { k.add(cone(0.23, 0.42, 0.13), c.main, 0, -0.04, 0).add(lancip(0.105, 0.21, 0.02), c.inner, 0, 0.05, 0.088, -0.2); return [s * 0.36, 0.42, 0, -s * 0.3]; },
    kepala(k, c) { for (const x of [-0.17, 0, 0.17]) pita(k, c.tua, [[x, 1, 0.62], [x * 1.05, 1, x ? 0.2 : 0.02]], 0.026); }, ekor(k, c) { k.add(tube(ekorPanjang, () => 0.07, null, 22, 10), c.main).add(blob(0.085, 0.1, 0.085, 2, 12), c.light, 0.205, 0.7, -0.735); } },
  anjing: { lembut: 1, kuping(k, s, c) { k.add(blob(0.15, 0.31, 0.08, 2.2, 18), c.tua, s * 0.03, -0.2, 0).add(blob(0.11, 0.1, 0.075, 2, 12), c.tua, 0, 0.02, 0); return [s * 0.56, 0.36, 0.06, s * 0.3]; },
    kepala(k, c) { k.add(blob(0.25, 0.09, 0.22, 2, 18), c.light, 0.16, 0.545, 0.1, 0.12, 0, -0.26); }, ekor(k, c) { k.add(tube([[0, 0.36, -0.3], [0.02, 0.42, -0.5], [0.04, 0.62, -0.56]], (t) => 0.075 - t * 0.02, null, 14, 10), c.main).add(blob(0.065, 0.075, 0.065, 2, 10), c.light, 0.042, 0.65, -0.565); } },
  panda: { dua: 1, kuping: (k, s, c) => bulat(k, s, c, c.main, c.tua) },
  rubah: { lembut: 0.5, kuping(k, s, c) { k.add(cone(0.24, 0.54, 0.14), c.main, 0, -0.04, 0).add(lancip(0.11, 0.26, 0.02), c.light, 0, 0.05, 0.1, -0.17).add(cone(0.135, 0.2, 0.082), c.tua, 0, 0.325, 0); return [s * 0.36, 0.41, 0, -s * 0.26]; }, ekor(k, c) { const P = [[0, 0.32, -0.3], [0.06, 0.24, -0.58], [0.2, 0.42, -0.84], [0.28, 0.78, -0.82]]; k.add(tube(P, (t) => 0.07 + sin(min(1, t * 1.15) * PI * 0.8) * 0.12, null, 24, 14), c.main).add(blob(0.13, 0.19, 0.13, 2, 16), c.light, 0.285, 0.83, -0.81, -0.08, 0, -0.1); } },
  koala: { lembut: 0.4, kuping(k, s, c) { k.add(blob(0.3, 0.28, 0.12, 2.1, 20), c.main, s * 0.1, 0.02, 0).add(blob(0.2, 0.185, 0.05, 2, 16), c.light, s * 0.1, 0, 0.09); return [s * 0.57, 0.27, -0.02, 0]; } },
  harimau: { kuping(k, s, c) { k.add(blob(0.22, 0.215, 0.12, 2.1, 18), c.loreng, s * 0.04, 0.06, 0).add(blob(0.13, 0.125, 0.05, 2, 14), '#ffffff', s * 0.04, 0.05, 0.092); return [s * 0.45, 0.42, -0.02, 0]; },
    kepala(k, c) { const L = c.loreng; for (const x of [-0.2, 0, 0.2]) pita(k, L, [[x, 1, 0.62], [x * 1.1, 1, x ? 0.16 : -0.1]], 0.042); for (const s of [-1, 1]) for (const y of [0.34, 0.02, -0.3]) pita(k, L, [[s, y, 0.5], [s, y + 0.05, -0.02]], 0.044); for (const y of [0.55, 0.2, -0.15]) for (const s of [-1, 1]) pita(k, L, [[s * 0.8, y, -1], [s * 0.14, y - 0.1, -1]], 0.042);
      for (const s of [-1, 1]) { for (const [a, l] of [[-0.25, 0.3], [-0.62, 0.34], [-0.98, 0.28]]) k.add(cone(0.11, l, 0.07), a === -0.62 ? L : '#ffffff', s * Math.cos(a) * 0.56, sin(a) * 0.56, 0.2, 0, 0, -s * (PI / 2 - a)); k.add(new T.ConeGeometry(0.052, 0.24, 12), '#ffffff', s * 0.2, 0.3, HD.rz + 0.0, PI, 0, s * 0.1); } for (const x of [-0.09, 0, 0.09]) k.add(new T.ConeGeometry(0.03, 0.075, 10), '#ffffff', x, 0.4, HD.rz - 0.01, PI, 0, 0); },
    badan(k, c) { for (const y of [0.5, 0.1, -0.3]) for (const s of [-1, 1]) pita(k, c.loreng, [[s, y, 0.05], [s * 0.5, y - 0.06, -0.8]], 0.036, BD, 0.55); },
    ekor(k, c) { k.add(tube(ekorPanjang, () => 0.085, null, 22, 10), c.main).add(blob(0.1, 0.11, 0.1, 2, 12), c.loreng, 0.205, 0.7, -0.735); for (const [x, y, z, r] of [[0.04, 0.27, -0.56, 1.35], [0.1, 0.34, -0.7, 0.9], [0.165, 0.5, -0.775, 0.25]]) k.add(new T.TorusGeometry(0.074, 0.024, 8, 18), c.loreng, x, y, z, r); },
    mewah(o, c) { for (const f of o.arms) f.add(kit().add(new T.TorusGeometry(0.128, 0.02, 7, 20), c.loreng, 0, -0.14, 0, PI / 2).add(new T.TorusGeometry(0.13, 0.02, 7, 20), c.loreng, 0, -0.24, 0, PI / 2).mesh(0.2)); } },
  kodok: { lembut: 0.15, kuping(k, s, c) { k.add(blob(0.2, 0.2, 0.18, 2, 18), c.main, 0, 0.02, 0).add(blob(0.142, 0.142, 0.06, 2, 16), '#ffffff', 0, 0.03, 0.145).add(blob(0.078, 0.092, 0.03, 2, 14), TINTA, s * -0.012, 0.025, 0.196).add(blob(0.026, 0.03, 0.012, 2, 8), '#ffffff', s * -0.012 + 0.03, 0.062, 0.222); return [s * 0.31, 0.56, 0.12, 0]; },
    kepala(k, c) { for (const s of [-1, 1]) k.add(blob(0.075, 0.05, 0.02, 2, 12), c.inner, ...kulit(s * 0.92, 0.02, 0.62), 0, s * 0.95, 0); }, ekor() {} },
  ayam: { lembut: 0.6, kuping(k, s, c) { k.add(blob(0.07, 0.17, 0.05, 2, 12), c.inner, 0, 0.13, 0); return [s * 0.1, 0.55, 0.02, -s * 0.5]; },
    kepala(k, c) { k.add(blob(0.075, 0.2, 0.055, 2, 12), c.inner, 0, 0.71, 0.02).add(blob(0.15, 0.055, 0.15, 2.1, 16), '#ffa42e', 0, 0.485, 0.53, 0.32).add(blob(0.12, 0.04, 0.1, 2.1, 14), '#f58a1f', 0, 0.44, 0.52, 0.42); for (const s of [-1, 1]) k.add(blob(0.045, 0.055, 0.02, 2, 12), TINTA, ...kulit(s * 0.36, 0.9, 0.62, 1.01), -0.75, s * 0.3, 0).add(blob(0.015, 0.018, 0.012, 2, 8), '#ffffff', ...kulit(s * 0.36 + 0.03, 0.93, 0.62, 1.035), -0.75, 0, 0); },
    ekor(k, c) { for (const a of [-0.5, 0, 0.5]) k.add(blob(0.075, 0.19, 0.055, 2, 12), a ? c.main : c.light, a * 0.2, 0.47, -0.43, -0.75, 0, -a); } },
  // ---- Epic ----
  singa: { lembut: 0.1, kuping(k, s, c) { k.add(blob(0.15, 0.145, 0.09, 2.1, 18), c.main, 0, 0.06, 0).add(blob(0.09, 0.085, 0.05, 2, 14), c.inner, 0, 0.055, 0.066); return [s * 0.47, 0.6, 0.14, 0]; },
    kepala(k, c) { const E = '#ffb733', F = '#ef8a24'; for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; k.add(blob(0.18, 0.25, 0.14, 1.8, 14), i % 2 ? F : E, sin(a) * 0.655, cos(a) * 0.6, 0.1 - (i % 2) * 0.05, 0, 0, -a); } for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2 + 0.2; k.add(blob(0.2, 0.25, 0.16, 1.8, 12), i % 2 ? E : F, sin(a) * 0.55, cos(a) * 0.52, -0.22, 0, 0, -a); } for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; k.add(blob(0.21, 0.24, 0.13, 1.9, 12), i % 2 ? F : E, sin(a) * 0.3, cos(a) * 0.28, -0.47, 0, 0, -a); } },
    ekor(k, c) { k.add(tube(ekorPanjang, () => 0.06, null, 22, 10), c.main).add(blob(0.12, 0.15, 0.12, 1.9, 14), '#ef8a24', 0.205, 0.74, -0.735); },
    mewah(o) { o.head.add(logam(mahkota(kit(), 0.22, 0.86, 0.06))); const j = jubah(); o.body.add(j); } },
  kitsune: { lembut: 0.5, tanpaEkor: 1, kuping(k, s, c) { k.add(cone(0.25, 0.66, 0.14), c.main, 0, -0.04, 0).add(lancip(0.12, 0.34, 0.02), '#ff5f6d', 0, 0.05, 0.1, -0.15).add(cone(0.13, 0.22, 0.08), '#7fe3ff', 0, 0.44, 0).add(new T.TorusGeometry(0.06, 0.017, 8, 16), EMAS, s * 0.2, 0.16, 0.03, 0, 0.5, 0); return [s * 0.37, 0.41, 0, -s * 0.27]; },
    kepala(k) { const M = '#ff4d5e'; k.add(blob(0.034, 0.075, 0.016, 1.7, 12), M, ...kulit(0, 0.95, 0.66, 1.012), -0.72); for (const s of [-1, 1]) k.add(blob(0.024, 0.058, 0.014, 1.7, 10), M, ...kulit(s * 0.13, 0.93, 0.66, 1.012), -0.72, 0, s * -0.42); },
    mewah(o, c) { o.body.add(sembilanEkor({ c: c.main, skala: 1.24, y: 0.46 })); o.root.add(apiRubah()); } },
  // ---- Legendary ----
  dino: { lembut: 0.1, tanpaEkor: 1, diam: 1, kuping(k, s, c) { k.add(blob(0.066, 0.08, 0.028, 2, 14), '#fff3c4', 0, 0, 0.008).add(blob(0.034, 0.066, 0.02, 2, 12), TINTA, s * -0.006, -0.002, 0.026).add(blob(0.014, 0.018, 0.01, 2, 8), '#ffffff', 0.014, 0.026, 0.044).add(blob(0.088, 0.026, 0.04, 2, 10), c.tua, 0, 0.074, 0.016, 0, 0, s * 0.42); return [...kulit(s * 0.46, 0.86, 0.72, 1.005), 0]; },
    kepala(k, c) { for (let i = -3; i <= 3; i++) { const a = i * 0.25, h = abs(i) === 2 ? 0.17 : 0.105; k.add(new T.ConeGeometry(0.046, h, 10), '#ffffff', sin(a) * 0.445, 0.03 - h / 2 + cos(a) * 0.445, HD.rz - 0.03, PI, 0, -a); } for (const s of [-1, 1]) { k.add(blob(0.03, 0.022, 0.014, 2, 8), c.tua, ...kulit(s * 0.13, 0.62, 1.1, 1.01), -0.5); for (const y of [0.35, 0.08, -0.2]) k.add(blob(0.05, 0.065, 0.02, 2, 10), c.tua, ...kulit(s, y, -0.25 - (y > 0 ? 0.2 : 0), 1.0), 0, s * 1.75, 0); } },
    mewah(o, c) { // kipas leher & tanduk emas, sirip punggung lava, ekor gede, cakar emas
      const kp = new T.Shape(), N = 9, R = 0.98; for (let i = 0; i <= N; i++) { const a = -0.42 + (i / N) * (PI + 0.84), x = cos(a) * R, y = sin(a) * R * 0.94; if (!i) kp.moveTo(x, y); else { const m = a - (PI + 0.84) / N / 2; kp.quadraticCurveTo(cos(m) * R * 1.13, sin(m) * R * 1.06, x, y); } } kp.quadraticCurveTo(0, -0.75, cos(-0.42) * R, sin(-0.42) * R * 0.94);
      const fr = kit().add(new T.ExtrudeGeometry(kp, { depth: 0.05, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 3, curveSegments: 6 }), c.main, 0, 0.02, -0.16, -0.16), em = kit(); for (let i = 0; i < N; i++) { const a = -0.42 + ((i + 0.5) / N) * (PI + 0.84), x = cos(a), y = sin(a) * 0.94; em.add(new T.ConeGeometry(0.05, 0.17, 10), EMAS, x * 1.12, 0.02 + y * 1.1, -0.13 - y * 0.16, -0.16, 0, a - PI / 2); fr.add(blob(0.1, 0.15, 0.04, 2, 12), i % 2 ? c.inner : c.light, x * 0.83, 0.02 + y * 0.83, -0.075 - y * 0.12, -0.16, 0, a - PI / 2); }
      for (const s of [-1, 1]) em.add(tube([[s * 0.27, 0.48, 0.32], [s * 0.32, 0.64, 0.46], [s * 0.3, 0.84, 0.52]], (t) => 0.075 * (1 - t) + 0.012, null, 12, 10), EMAS); o.head.add(fr.mesh(0.25), logam(em));
      const pl = (w, h) => { const g = lidah(w, h, '#ff3d2e', '#ffe98a', '#ff9d2e'); g.scale(1, 1, 0.62); return g; }, tm = (P, to, y0 = 0) => { const q = new T.Group(); for (const [y, z, w, h, a] of P) { const m = new T.Mesh(pl(w, h), lava()); m.position.set(0, y + y0, z); m.rotation.set(a, PI / 2, 0, 'YXZ'); m.rotation.set(0, 0, 0); m.rotation.order = 'YXZ'; m.rotation.y = PI / 2; m.rotation.z = a; m.castShadow = true; q.add(m); } to.add(q); };
      tm([[0.42, -0.3, 0.17, 0.44, -0.72], [0.2, -0.46, 0.18, 0.46, -1.1], [-0.1, -0.5, 0.15, 0.36, -1.45]], o.head); const t = new T.Group(); t.position.set(0, 0.34, -0.2); const k = kit().add(tube([[0, 0, 0], [0, -0.12, -0.36], [0.05, -0.12, -0.74], [0.16, 0.04, -1.02], [0.2, 0.3, -1.12]], (q) => 0.23 * (1 - q) + 0.045, null, 24, 16), c.main); t.add(k.mesh(0.3)); tm([[0.09, -0.24, 0.12, 0.36, -0.5], [-0.01, -0.52, 0.11, 0.32, -0.35], [0.02, -0.8, 0.09, 0.27, -0.1], [0.16, -1.02, 0.07, 0.2, 0.2]], t); o.body.add(t); goyang(t, 0.1, 1.5);
      tm([[0.32, -0.3, 0.12, 0.3, -1.1]], o.body, 0.42); const e = kit(); for (const x of [-0.08, 0, 0.08]) e.add(new T.ConeGeometry(0.03, 0.1, 8), EMAS, x, -0.06, 0.25, PI / 2 + 0.3); for (const f of o.feet) f.add(logam(ulang(e))); const d = kit(); for (const x of [-0.055, 0, 0.055]) d.add(new T.ConeGeometry(0.025, 0.09, 8), EMAS, x, -0.52, 0.05, PI - 0.3); for (const f of o.arms) f.add(logam(ulang(d))); },
    kilau: { jenis: 'bara', warna: ['#ff7a1e', '#ffb02e', '#ff4a2e'], besar: 0.17, n: 15 } },
  unicorn: { lembut: 0.5, tanpaEkor: 1, kuping(k, s, c) { k.add(cone(0.15, 0.36, 0.09), c.main, 0, -0.04, 0).add(lancip(0.062, 0.16, 0.015), c.inner, 0, 0.05, 0.062, -0.15); return [s * 0.43, 0.42, 0, -s * 0.38]; },
    kepala(k) { const P = ['#ff9fc6', '#b9a2ff', '#8fdcf5', '#ffe08a', '#9ff0c4']; [[0.5, 0.18], [0.15, 0.21], [-0.25, 0.225], [-0.75, 0.225], [-1.6, 0.215], [-4, 0.2]].forEach(([z, r], i) => { const [, y, q] = kulit(0, 1, z, 1.02); for (const s of [-1, 1]) k.add(blob(r * 0.6, r, r, 2, 14), P[(i * 2 + (s > 0 ? 1 : 0)) % 5], s * 0.1, y, q); }); for (const [x, y, r] of [[-0.24, 0.5, 0.1], [0.24, 0.5, 0.1], [-0.36, 0.38, 0.075]]) k.add(blob(r, r * 1.25, r * 0.7, 2, 12), P[x > 0 ? 2 : r > 0.09 ? 0 : 3], x, y, 0.3, 0, 0, x); },
    mewah(o) { const h = kit().add(new T.ConeGeometry(0.105, 0.6, 20), EMAS, 0, 0.83, 0.29, 0.34); for (const [t, r] of [[0.05, 0.1], [0.17, 0.081], [0.29, 0.061], [0.4, 0.041]]) h.add(new T.TorusGeometry(r, 0.014, 6, 18), EMAS2, 0, 0.56 + t * 0.94, 0.19 + t * 0.34, PI / 2 + 0.34); o.head.add(logam(h)); o.body.add(...sayap('bulu', { skala: 1.32, y: 0.8 }));
      const t = new T.Group(), k = kit(); t.position.set(0, 0.4, -0.28); ['#ff9fc6', '#ffe08a', '#9ff0c4', '#8fdcf5', '#b9a2ff'].forEach((w, i) => { const x = (i - 2) * 0.075; k.add(tube([[x * 0.4, 0.04, 0], [x * 1.1, 0.16, -0.26], [x * 2, -0.02, -0.5], [x * 2.7, -0.22, -0.46], [x * 3.1, -0.3, -0.3]], (q) => 0.035 + sin(q * PI) * 0.075, null, 18, 9), w); }); t.add(k.mesh(0.3)); o.body.add(t); goyang(t, 0.08, 1.8); },
    kilau: { jenis: 'bintang', warna: ['#ff8fc0', '#ffcf4d', '#8f8bff', '#54c8f0'], besar: 0.24, n: 16 } },
  naga: { lembut: 0.1, tanpaEkor: 1, kuping(k, s, c) { for (const [a, l] of [[0.55, 0.3], [0.1, 0.36], [-0.35, 0.28]]) k.add(cone(0.075, l, 0.03), c.inner, s * 0.02, 0, 0, 0, 0, -s * (PI / 2 - a)); k.add(blob(0.1, 0.13, 0.06, 2, 12), c.main, 0, 0.02, 0); return [s * 0.63, 0.12, -0.02, 0]; },
    kepala(k, c) { [[0.52, 0.13], [0.15, 0.19], [-0.25, 0.22], [-0.72, 0.21], [-1.5, 0.18], [-4, 0.14]].forEach(([z, h]) => { const [x, y, q] = kulit(0, 1, z, 0.97), a = Math.atan2(q / HD.rz, y / HD.ry); k.add(new T.CylinderGeometry(0.01, 0.115, h, 12, 1), EMAS, x, y + cos(a) * h * 0.42, q + sin(a) * h * 0.42, a, 0, 0, [0.42, 1, 1]); });
      for (const s of [-1, 1]) { k.add(blob(0.072, 0.082, 0.03, 2, 14), '#fff3c4', ...kulit(s * 0.36, 0.9, 0.62, 1.004), -0.75, s * 0.3, 0).add(blob(0.024, 0.066, 0.02, 2, 12), TINTA, ...kulit(s * 0.36, 0.9, 0.62, 1.035), -0.75, s * 0.3, 0).add(blob(0.1, 0.028, 0.045, 2, 10), c.tua, ...kulit(s * 0.4, 1.06, 0.6, 1.03), -0.6, 0, s * 0.45);
        k.add(tube([[s * 0.4, -0.36, 0.42], [s * 0.6, -0.44, 0.58], [s * 0.78, -0.3, 0.56], [s * 0.82, -0.12, 0.46], [s * 0.73, -0.06, 0.42]], (t) => 0.034 - t * 0.02, null, 18, 8), EMAS); } },
    badan(k) { for (let i = 0; i < 4; i++) k.add(tube([[-0.2 + abs(i - 1.5) * 0.025, 0.72 - i * 0.12, 0.335 + (i === 1 || i === 2 ? 0.03 : 0)], [0, 0.7 - i * 0.12, 0.385 + (i === 1 || i === 2 ? 0.012 : -0.01)], [0.2 - abs(i - 1.5) * 0.025, 0.72 - i * 0.12, 0.335 + (i === 1 || i === 2 ? 0.03 : 0)]], () => 0.017, null, 12, 6), EMAS2); },
    mewah(o, c) { o.head.add(logam(tandukNaga(kit()))); o.body.add(...sayap('naga', { c1: c.inner, c2: EMAS2, skala: 1.25, y: 0.76, buka: 0.3 })); const t = new T.Group(), k = kit().add(tube([[0, 0, 0], [0, -0.16, -0.36], [0.08, -0.16, -0.72], [0.26, 0.04, -0.96], [0.34, 0.38, -0.96]], (q) => 0.19 * (1 - q) + 0.05, null, 26, 14), c.main); t.position.set(0, 0.36, -0.22); for (const [x, y, z, h, a] of [[0.01, 0.09, -0.24, 0.17, -0.45], [0.05, 0.03, -0.54, 0.15, -0.2], [0.18, 0.08, -0.83, 0.13, -0.5]]) k.add(new T.CylinderGeometry(0.008, 0.085, h, 12, 1), EMAS, x, y, z, a, 0, 0, [0.42, 1, 1]); t.add(k.mesh(0.3)); const f = jambulApi([[0.35, 0.36, -0.96, 0, -0.1, 0.13, 0.4], [0.3, 0.38, -0.96, 0, 0.45, 0.09, 0.27], [0.41, 0.38, -0.96, 0, -0.6, 0.09, 0.27]]); t.add(f); o.body.add(t); goyang(t, 0.1, 1.4); },
    kilau: { jenis: 'bara', warna: [EMAS, '#ff9d2e', '#fff0a0'], besar: 0.17, n: 16 } },
  phoenix: { lembut: 0.5, tanpaEkor: 1, kuping(k, s) { for (const [a, l, w] of [[0.75, 0.42, '#ff8a24'], [0.3, 0.5, '#e8283c'], [-0.15, 0.38, '#ffb02e']]) k.add(lancip(0.075, l, 0.03), w, 0, 0, -0.03 * a, 0, 0, -s * (PI / 2 - a)); return [s * 0.56, 0.12, -0.06, 0]; },
    kepala(k) { k.add(blob(0.13, 0.055, 0.17, 1.9, 16), EMAS, 0, 0.5, 0.52, 0.5).add(blob(0.1, 0.035, 0.1, 2, 12), '#f58a1f', 0, 0.45, 0.52, 0.55); for (const s of [-1, 1]) k.add(blob(0.052, 0.062, 0.02, 2, 12), TINTA, ...kulit(s * 0.36, 0.9, 0.62, 1.006), -0.75, s * 0.3, 0).add(blob(0.018, 0.022, 0.012, 2, 8), '#ffffff', ...kulit(s * 0.36 + 0.03, 0.94, 0.62, 1.035), -0.75, 0, 0).add(blob(0.075, 0.02, 0.03, 2, 10), EMAS, ...kulit(s * 0.4, 1.07, 0.6, 1.02), -0.6, 0, s * 0.5); },
    mewah(o) { o.head.add(jambulApi([[0, 0.5, 0.06, -0.12, 0, 0.12, 0.56], [-0.1, 0.5, 0, -0.2, 0.42, 0.1, 0.44], [0.1, 0.5, 0, -0.2, -0.42, 0.1, 0.44], [-0.18, 0.46, -0.08, -0.45, 0.78, 0.08, 0.34], [0.18, 0.46, -0.08, -0.45, -0.78, 0.08, 0.34], [0, 0.48, -0.16, -0.7, 0, 0.11, 0.46], [0, 0.34, -0.38, -1.2, 0, 0.1, 0.38]])); o.body.add(...sayap('api', { skala: 1.12, y: 0.84, buka: 0.32 }), ekorPhoenix()); },
    kilau: { jenis: 'bara', warna: ['#ff5a2a', '#ffb02e', '#ffe066'], besar: 0.2, n: 20, laju: 0.5 } },
};
const lava = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: '#ff5a1c', emissiveIntensity: 0.4, side: T.DoubleSide });
const ulang = (k) => ({ mesh: (r) => k.mesh(r) }); // satu kumpulan bentuk dipakai beberapa kali
// ekor yang goyang pelan sendiri
const goyang = (g, k, v) => { let sudah = 0; g.traverse((o) => { if (!sudah && o.isMesh) { sudah = 1; o.onBeforeRender = () => { const t = performance.now() / 1000; g.rotation.y = sin(t * v) * k; g.rotation.x = cos(t * v * 0.7) * k * 0.4; }; } }); };
export function buildOrang({ kind = 'kelinci', face, emoji, rupa }) {
  const rp = SUIT[kind] ? null : rupa || rupaOf(kind === 'beruang' ? 'm' : 'f'), H = HEWAN3D[rp?.h] || HEWAN3D.beruang, [main, light, inner] = !rp ? SUIT[kind] : H.dua && rp.w === 'putih' ? ['#cdbcea', '#ffffff', '#ffa3c7'] : WARNA[rp.w].c;
  const dark = lerpHex(main, '#5b3f8f', 0.16), c = { main, light, inner, dark, loreng: rp?.w === 'hitam' ? '#23203a' : lerpHex(main, '#35204f', 0.62), tua: rp?.w === 'hitam' ? lerpHex(main, '#1d1a33', 0.6) : lerpHex(main, '#4a2f6e', rp?.w === 'putih' ? 0.34 : 0.46) }, baju = H.dua ? lerpHex(main, '#ffffff', 0.8) : main; if (H.dua) c.light = lerpHex(main, '#ffffff', 0.93); // panda
  const root = new T.Group(), lean = new T.Group(), body = new T.Group(), head = new T.Group(); root.add(lean); lean.add(body);
  const mats = [], add = (k, to, rim = 0.3) => { const m = k.mesh(rim); mats.push(m.material); to.add(m); return m; };
  // badan: perut terang, kancing, ekor
  const bk = kit().add(blob(0.41, 0.42, 0.35, 2.35, 28), baju, 0, 0.55, 0).add(blob(0.28, 0.31, 0.12, 2.3, 22), c.light, 0, 0.53, 0.262).add(blob(0.034, 0.034, 0.02, 2, 10), inner, 0, 0.68, 0.385).add(blob(0.034, 0.034, 0.02, 2, 10), inner, 0, 0.52, 0.392)
    .add(new T.ExtrudeGeometry(heartShape(0.13), { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 }), inner, 0, 0.72, -0.335, 0.12, PI, 0);
  const G = rp ? HEWAN[rp.h].g : 0; if (G === 1) syal(bk, { warna: lerpHex(inner, '#ff4f7d', 0.35), muda: '#ffffff', r: 0.355, y: 0.93 });
  if (H.ekor) H.ekor(bk, c); else if (!H.tanpaEkor) bk.add(blob(0.11, 0.11, 0.1, 2, 12), H.dua ? main : c.light, 0, 0.36, -0.42); H.badan?.(bk, c); add(bk, body);
  const foot = (s) => { const g = new T.Group(); g.position.set(s * 0.2, 0.13, 0.05); add(kit().add(blob(0.18, 0.13, 0.24, 2.4, 18), main).add(blob(0.1, 0.075, 0.03, 2, 12), c.light, 0, 0.02, 0.225), g); body.add(g); return g; };
  const arm = (s) => { const g = new T.Group(); g.position.set(s * 0.36, 0.8, 0.02); add(kit().add(blob(0.13, 0.25, 0.13, 2.2, 16), main, 0, -0.2, 0).add(blob(0.115, 0.1, 0.115, 2, 14), H.dua ? c.dark : c.light, 0, -0.42, 0), g); body.add(g); g.userData.s = s; return g; };
  const feet = [foot(-1), foot(1)], arms = [arm(-1), arm(1)];
  // kepala: tudung, bingkai muka, kuping & ciri hewannya
  head.position.y = 1.42; body.add(head);
  const hk = kit().add(blob(HD.rx, HD.ry, HD.rz, HD.n, 34), baju).add(new T.TorusGeometry(0.485, 0.062, 12, 44), c.light, 0, -0.02, HD.rz - 0.075, 0, 0, 0, [1, 1, 0.9])
    .add(tube([[0, 0.585, 0.06], [0, 0.5, -0.3], [0, 0.2, -0.535], [0, -0.2, -0.535], [0, -0.45, -0.34]], () => 0.022, null, 20, 6), H.dua ? c.main : dark); // jahitan tudung
  H.kepala?.(hk, c); add(hk, head);
  const ears = [-1, 1].map((s) => { const g = new T.Group(), k = kit(), [x, y, z, r] = H.kuping(k, s, c); g.position.set(x, y, z); g.rotation.z = r; add(k, g); head.add(g); g.userData = { s, z: r }; return g; });
  if (G >= 2) { // Epic ke atas: bingkai muka & kalung emas berpermata, kilau
    const e = kit().add(new T.TorusGeometry(0.548, 0.026, 10, 48), EMAS, 0, -0.02, HD.rz - 0.12); if (G > 2) for (let i = 0; i < 9; i++) { const a = PI * 0.5 + (i - 4) * 0.36 + PI; e.add(blob(0.034, 0.034, 0.03, 2, 10), EMAS2, cos(a) * 0.548, -0.02 + sin(a) * 0.548, HD.rz - 0.1); } head.add(logam(e));
    body.add(kalung({ permataDi: [0, G > 2 ? 0.74 : 0.75, 0.395], warna: G > 2 ? '#ff3f7f' : lerpHex(main, '#5a2fff', 0.45), besar: G > 2 ? 0.088 : 0.075, y: 0.91 }));
    if (G > 2) for (const f of arms) f.add(logam(kit().add(new T.TorusGeometry(0.122, 0.026, 8, 24), EMAS, 0, -0.33, 0, PI / 2)));
    const kl = kilau({ n: 7, warna: ['#ffffff', EMAS, light], besar: 0.17, ...(H.kilau || {}) }); root.add(kl); H.mewah?.({ root, body, head, arms, feet }, c);
  }
  const fg = new T.RingGeometry(0.0001, 0.47, 40, 8), fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i); fp.setZ(i, HD.rz + 0.016 - (HD.rz - surf(HD, x, y).z) * 0.42); }
  const faceM = new T.MeshBasicMaterial({ map: faceTex(face, emoji) }), fm = new T.Mesh(fg, faceM); fm.position.y = -0.02; head.add(fm);
  return {
    root, lean, body, head, arms, feet, ears, kind, grade: G, main, dark, light, hewan: rp?.h || 'beruang', lembut: H.lembut ?? 0.25,
    flash(v) { for (const m of mats) m.emissive.setRGB(v, v * 0.92, v); faceM.color.setScalar(1 + v * 0.5); },
  };
}

// ---------- Bantal ----------
export function pillowGeo(w = 0.42, h = 0.32, d = 0.17, n = 14) {
  const P = [], U = [], I = [], row = n + 1;
  for (const s of [1, -1]) for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1, a = sin((u * PI) / 2), b = sin((v * PI) / 2); P.push(w * a * (1 - 0.13 * (1 - b * b)), h * b * (1 - 0.15 * (1 - a * a)), s * d * ((1 - a ** 4) * (1 - b ** 4)) ** 0.62); U.push((a * s + 1) / 2, (b + 1) / 2); }
  for (let s = 0; s < 2; s++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = s * row * row + j * row + i, q = [o, o + 1, o + row, o + 1, o + row + 1, o + row]; if (s) q.reverse(); I.push(...q); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function pillowMat(base, mark, kind) { // corak: hati (kelinci) atau bintang (beruang), pinggirnya berjahit
  const [c, x] = cv(192, 144); x.fillStyle = base; x.fillRect(0, 0, 192, 144); x.fillStyle = mark; x.strokeStyle = mark;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const a = 24 + i * 48 + (j % 2 ? 10 : -6), b = 26 + j * 46; if (kind === 'kelinci') heart2d(x, a, b, 9); else { x.beginPath(); for (let k = 0; k < 10; k++) { const q = (k * PI) / 5 - PI / 2, r = k % 2 ? 5.5 : 12; x.lineTo(a + cos(q) * r, b + sin(q) * r); } x.fill(); } }
  x.lineWidth = 9; x.strokeRect(0, 0, 192, 144); return fur({ map: tex(c) }, 0.35);
}

// ---------- Efek: bulu melayang, asap, tulisan komik ----------
export function makeFx3D(scene, { feathers = 130, puffs = 46 } = {}) {
  const [c, x] = cv(64, 128); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(32, 4); x.bezierCurveTo(60, 30, 58, 84, 34, 108); x.bezierCurveTo(6, 86, 4, 34, 32, 4); x.fill(); x.strokeStyle = '#d9cdf2'; x.lineWidth = 3.5; x.beginPath(); x.moveTo(32, 16); x.quadraticCurveTo(36, 70, 32, 126); x.stroke(); x.lineWidth = 2; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(33, 40 + i * 11); x.lineTo(14, 32 + i * 11); x.moveTo(33, 40 + i * 11); x.lineTo(52, 32 + i * 11); x.stroke(); }
  const fg = new T.PlaneGeometry(0.2, 0.4, 1, 3), q = fg.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, (q.getY(i) * 2.2) ** 2 * 0.12);
  const F = new T.InstancedMesh(fg, new T.MeshStandardMaterial({ map: tex(c), alphaTest: 0.5, side: T.DoubleSide, roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.12 }), feathers), D = new T.InstancedMesh(blob(0.2, 0.2, 0.2, 2, 12), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.25, transparent: true, opacity: 0.85 }), puffs);
  F.castShadow = false; F.frustumCulled = D.frustumCulled = false; scene.add(F, D);
  const fs = Array.from({ length: feathers }, () => ({ l: 0 })), ds = Array.from({ length: puffs }, () => ({ l: 0 })), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), Z = new T.Vector3(), words = []; let fi = 0, di = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  return {
    feathers(x, y, z, n, sp = 3) { for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2, v = rnd(0.25, 1) * sp; Object.assign(fs[fi = (fi + 1) % feathers], { x, y, z, vx: cos(a) * v, vy: rnd(0.6, 3.2), vz: sin(a) * v, a: rnd(0, 6), b: rnd(0, 6), s: rnd(0.75, 1.25), l: rnd(2.2, 4), g: 0 }); } },
    puff(x, y, z, n = 4, s = 1, sp = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2; Object.assign(ds[di = (di + 1) % puffs], { x: x + cos(a) * 0.12, y, z: z + sin(a) * 0.12, vx: cos(a) * rnd(0.3, 1.2) * sp, vy: rnd(0.3, 0.9) * sp, vz: sin(a) * rnd(0.3, 1.2) * sp, s: rnd(0.6, 1.2) * s, l: 1, k: rnd(1.9, 3) }); } },
    word(text, x, y, z, color = '#7b45c9') { // tulisan komik "PUKK!"
      const [k, p] = cv(320, 150); const F = (n) => { p.font = `700 ${n}px Fredoka, sans-serif`; }; let B = [text], n = 82; F(n);
      if (p.measureText(text).width > 400 && text.includes(' ')) { const q = text.split(' '), pj = (a) => a.join(' ').length; let c = 1; for (let i = 1; i < q.length; i++) if (abs(pj(q.slice(0, i)) - pj(q.slice(i))) <= abs(pj(q.slice(0, c)) - pj(q.slice(c)))) c = i; B = [q.slice(0, c).join(' '), q.slice(c).join(' ')]; n = 60; F(n); } // kepanjangan: jadi dua baris
      const lebar = max(...B.map((b) => p.measureText(b).width)); if (lebar > 292) F(n *= 292 / lebar);
      p.textAlign = 'center'; p.textBaseline = 'middle'; p.lineJoin = 'round'; const w1 = B.length > 1 ? 18 : 26, tulis = (fn) => B.forEach((b, i) => fn(b, 160, 78 + (i - (B.length - 1) / 2) * n * 1.02));
      p.lineWidth = w1; p.strokeStyle = '#fff'; tulis((b, x, y) => p.strokeText(b, x, y)); p.lineWidth = w1 * 0.46; p.strokeStyle = color; tulis((b, x, y) => p.strokeText(b, x, y)); p.fillStyle = '#ffe35c'; tulis((b, x, y) => p.fillText(b, x, y));
      const s = new T.Sprite(new T.SpriteMaterial({ map: tex(k), depthTest: false, transparent: true })); s.renderOrder = 9; s.position.set(x, y, z); s.material.rotation = rnd(-0.16, 0.16); scene.add(s); words.push({ s, t: 0, y }); },
    clear() { for (const f of fs) f.l = 0; for (const d of ds) d.l = 0; },
    update(dt, t) {
      for (let i = 0; i < feathers; i++) { const f = fs[i]; if (f.l <= 0) { M.makeScale(0, 0, 0); F.setMatrixAt(i, M); continue; }
        f.l -= dt; const dr = Math.exp(-dt * 2.6); f.vx *= dr; f.vz *= dr; f.vy = max(-0.75, f.vy - dt * 5.2); if (f.y > 0.07) { f.y += f.vy * dt; f.x += (f.vx + sin(t * 3 + f.b) * 0.45) * dt; f.z += f.vz * dt; f.a += dt * 2.2; } else f.y = 0.07;
        const down = f.y <= 0.07; Q.setFromEuler(E.set(down ? -PI / 2 : -0.9 + sin(t * 3.4 + f.b) * 0.7, f.a, down ? f.b : sin(t * 2.7 + f.a) * 0.8)); const s = f.s * min(1, f.l * 2.5); M.compose(V.set(f.x, f.y, f.z), Q, Z.set(s, s, s)); F.setMatrixAt(i, M); }
      F.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < puffs; i++) { const d = ds[i]; if (d.l <= 0) { M.makeScale(0, 0, 0); D.setMatrixAt(i, M); continue; } d.l -= dt * d.k; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const s = max(0, d.s * sin(min(1, 1.12 - d.l * 0.75) * PI) * 1.1); M.makeScale(s, s, s).setPosition(d.x, d.y, d.z); D.setMatrixAt(i, M); }
      D.instanceMatrix.needsUpdate = true;
      for (let i = words.length; i--;) { const w = words[i]; w.t += dt; const u = w.t / 0.95, s = (u < 0.18 ? 0.4 + (u / 0.18) * 0.85 : 1.25 - min(1, (u - 0.18) * 6) * 0.25) * 2.3; w.s.scale.set(s, s * 0.47, 1); w.s.position.y = w.y + u * 0.55; w.s.material.opacity = clamp((1 - u) * 4); if (u >= 1) { w.s.removeFromParent(); w.s.material.map.dispose(); w.s.material.dispose(); words.splice(i, 1); } }
    },
  };
}
// Bayangan lembut di lantai (bulat)
let blotT = null;
export function blot(r = 0.9, op = 0.55) { if (!blotT) { const [c, x] = cv(64, 64), g = x.createRadialGradient(32, 32, 3, 32, 32, 31); g.addColorStop(0, 'rgba(66,28,70,.75)'); g.addColorStop(1, 'rgba(66,28,70,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); blotT = c; } const m = new T.Mesh(new T.PlaneGeometry(r * 2, r * 1.8), new T.MeshBasicMaterial({ map: new T.CanvasTexture(blotT), transparent: true, depthWrite: false, opacity: op })); m.rotation.x = -PI / 2; return m; }
