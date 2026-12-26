// Kamar 3D peliharaan: dinding, jendela (ngikutin jam asli), kasur, rak, foto kalian, karpet, bak mandi.
// Semua perabot digabung jadi satu benda (warna per titik) biar enteng di HP.
import { blob, tube, fur, cone, useThree } from './pet-model.js';

let T = null;
export const setThree = (three) => { T = three; useThree(three); }; // dipakai game 3D lain (game3d.js)
export const BED = { x: 0.86, z: -0.62 };
const WALL = -1.75;

export const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const tex = (c) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
export const lerpHex = (a, b, t) => '#' + new T.Color(a).lerpColors(new T.Color(a), new T.Color(b), t).getHexString();

// Kotak yang sudutnya tumpul
export function rbox(w, h, d, r = 0.04, s = 4) {
  r = Math.min(r, w / 2, h / 2, d / 2); const g = new T.BoxGeometry(1, 1, 1, s * 2 + 1, s * 2 + 1, s * 2 + 1), p = g.attributes.position, n = g.attributes.normal, S = [w, h, d], v = [0, 0, 0], c = [0, 0, 0];
  for (let i = 0; i < p.count; i++) { const a = [p.getX(i), p.getY(i), p.getZ(i)]; let l = 0;
    for (let k = 0; k < 3; k++) { const t = Math.round((a[k] + 0.5) * (s * 2 + 1)), half = S[k] / 2 - r, sg = t <= s ? -1 : 1, e = t <= s ? 1 - t / s : (t - s - 1) / s; c[k] = sg * half; v[k] = sg * Math.tan((e * Math.PI) / 4); l += v[k] * v[k]; }
    l = Math.sqrt(l) || 1; if (l === 1 && !v[0] && !v[1] && !v[2]) { n.setXYZ(i, 0, 1, 0); continue; } p.setXYZ(i, c[0] + (v[0] / l) * r, c[1] + (v[1] / l) * r, c[2] + (v[2] / l) * r); n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); }
  return g;
}
// Kumpulin banyak bentuk jadi satu mesh berwarna
export function kit() {
  const P = [], N = [], C = [], M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), NM = new T.Matrix3(), v = new T.Vector3(), c = new T.Color();
  return {
    add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
      const k = Array.isArray(s) ? s : [s, s, s]; M.compose(new T.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new T.Vector3(...k)); NM.getNormalMatrix(M); c.set(color);
      const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(NM).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); }
      return this; },
    mesh(rim = 0.12) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const o = new T.Mesh(g, fur({ vertexColors: true }, rim)); o.castShadow = o.receiveShadow = true; return o; },
  };
}
export const heartShape = (s) => { const h = new T.Shape(); h.moveTo(0, -0.9 * s); h.bezierCurveTo(-1.5 * s, 0.1 * s, -0.8 * s, 1.1 * s, 0, 0.42 * s); h.bezierCurveTo(0.8 * s, 1.1 * s, 1.5 * s, 0.1 * s, 0, -0.9 * s); return h; };
export function heart2d(x, cx, cy, s) { x.beginPath(); x.moveTo(cx, cy + 0.9 * s); x.bezierCurveTo(cx - 1.5 * s, cy - 0.1 * s, cx - 0.8 * s, cy - 1.1 * s, cx, cy - 0.42 * s); x.bezierCurveTo(cx + 0.8 * s, cy - 1.1 * s, cx + 1.5 * s, cy - 0.1 * s, cx, cy + 0.9 * s); x.fill(); }

// Suasana per jam: warna langit, lampu, dan seberapa gelap
export const MOODS = {
  pagi: { sky: ['#8fc9ff', '#ffe3c9'], hemi: ['#fff4ea', '#e6cdbd', 2.0], sun: ['#ffe2bd', 2.0], dim: 1, glow: 0, ray: 0.2 },
  siang: { sky: ['#63bdff', '#d6f1ff'], hemi: ['#fffaf5', '#e8d2c6', 2.15], sun: ['#fff3df', 2.05], dim: 1, glow: 0, ray: 0.17 },
  sore: { sky: ['#ff9a76', '#ffd9a0'], hemi: ['#ffeadd', '#dba9a4', 1.85], sun: ['#ffbe85', 2.3], dim: 0.97, glow: 0.5, ray: 0.26 },
  malam: { sky: ['#1f1c55', '#5a4a9e'], hemi: ['#d9ccff', '#a883b4', 1.5], sun: ['#ffd3a0', 1.55], dim: 0.93, glow: 1, ray: 0 },
  bobo: { sky: ['#141238', '#41367e'], hemi: ['#c3bcff', '#8f74b8', 1.45], sun: ['#ffd9b8', 0.85], dim: 0.74, glow: 1, ray: 0 },
};
export const moodAt = (h) => (h >= 5 && h < 9 ? 'pagi' : h >= 9 && h < 16 ? 'siang' : h >= 16 && h < 18.4 ? 'sore' : 'malam');

export function buildRoom(three, theme) {
  T = three; useThree(three);
  const group = new T.Group(), main = theme.main || '#9a68e6', white = '#fffdfb';
  const wallC = lerpHex(main, '#ffffff', 0.7), wallD = lerpHex(main, '#ffffff', 0.6), trim = lerpHex(main, '#ffffff', 0.93), wood = '#d9a06b', woodD = '#bd8250', accent = theme.accent || '#f0567f';

  // dinding: garis halus + hati kecil
  { const [c, x] = cv(256, 256); x.fillStyle = wallC; x.fillRect(0, 0, 256, 256); x.fillStyle = wallD; x.globalAlpha = 0.42; x.fillRect(0, 0, 128, 256); x.globalAlpha = 0.5; x.fillStyle = trim; heart2d(x, 64, 64, 11); heart2d(x, 192, 192, 11);
    const t = tex(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(8, 5);
    const w = new T.Mesh(new T.PlaneGeometry(8, 5), new T.MeshStandardMaterial({ map: t, roughness: 1 })); w.position.set(0, 2.5, WALL); w.receiveShadow = true; group.add(w); }
  // lantai kayu
  { const [c, x] = cv(512, 512); const tone = ['#e8b987', '#e2b07c', '#ecc193', '#dfab76']; for (let i = 0; i < 8; i++) { const off = (i * 173) % 256; for (let j = -1; j < 2; j++) { x.fillStyle = tone[(i * 3 + ((j + 2) % 2)) % 4]; x.fillRect(i * 64, j * 256 + off, 64, 257); x.fillStyle = 'rgba(140,84,44,.24)'; x.fillRect(i * 64, j * 256 + off, 64, 2.5); } x.fillRect(i * 64, 0, 2.5, 512); }
    const t = tex(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2.4, 2);
    const f = new T.Mesh(new T.PlaneGeometry(8, 7), new T.MeshStandardMaterial({ map: t, roughness: 0.72 })); f.rotation.x = -Math.PI / 2; f.position.set(0, 0, 1.7); f.receiveShadow = true; group.add(f); }

  const K = kit();
  // panel bawah dinding
  K.add(rbox(8, 0.86, 0.06, 0.02, 1), trim, 0, 0.43, WALL + 0.03).add(rbox(8, 0.07, 0.13, 0.03), white, 0, 0.87, WALL + 0.06).add(rbox(8, 0.13, 0.1, 0.03), white, 0, 0.065, WALL + 0.06);
  for (let i = -5; i <= 5; i++) K.add(rbox(0.5, 0.52, 0.03, 0.015, 2), white, i * 0.62, 0.47, WALL + 0.065);
  // jendela
  const wx = -0.86, wy = 2.12, ww = 0.98, wh = 1.16, fz = WALL + 0.07;
  for (const s of [-1, 1]) { K.add(rbox(0.09, wh + 0.16, 0.12, 0.035), white, wx + (s * (ww + 0.06)) / 2, wy, fz).add(rbox(ww + 0.14, 0.09, 0.12, 0.035), white, wx, wy + (s * (wh + 0.07)) / 2, fz); }
  K.add(rbox(0.045, wh, 0.06, 0.015), white, wx, wy, fz).add(rbox(ww, 0.045, 0.06, 0.015), white, wx, wy + 0.08, fz).add(rbox(ww + 0.36, 0.075, 0.26, 0.03), white, wx, wy - wh / 2 - 0.09, WALL + 0.13);
  // gorden & relnya
  K.add(new T.CylinderGeometry(0.022, 0.022, ww + 0.72, 10), '#e7b85c', wx, wy + 0.8, WALL + 0.19, 0, 0, Math.PI / 2); for (const s of [-1, 1]) K.add(blob(0.045, 0.045, 0.045, 2, 14), '#e7b85c', wx + s * (ww / 2 + 0.38), wy + 0.8, WALL + 0.19);
  const cur = lerpHex(accent, '#ffffff', 0.45), curD = lerpHex(accent, '#ffffff', 0.33);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x0 = wx + s * (ww / 2 + 0.29 - i * 0.075); K.add(tube([[x0, wy + 0.79, WALL + 0.18], [x0 + s * 0.01, wy + 0.2, WALL + 0.2], [wx + s * (ww / 2 + 0.25 - i * 0.026), wy - 0.2, WALL + 0.21], [x0 + s * 0.04, wy - 0.72, WALL + 0.19]], (t) => 0.056 - 0.014 * Math.sin(Math.min(1, t * 1.35) * Math.PI), null, 18, 8), i % 2 ? curD : cur); }
  for (const s of [-1, 1]) K.add(new T.TorusGeometry(0.085, 0.022, 8, 18), '#e7b85c', wx + s * (ww / 2 + 0.22), wy - 0.2, WALL + 0.21, Math.PI / 2, 0, 0, [1, 0.8, 1]);
  // pot kecil di jendela
  K.add(new T.CylinderGeometry(0.075, 0.055, 0.11, 18), '#ff9d7a', wx - 0.27, wy - wh / 2 + 0.005, WALL + 0.17); for (let i = 0; i < 6; i++) { const a = i * 1.05; K.add(blob(0.03, 0.085, 0.022, 1.8, 10), i % 2 ? '#5fbf7a' : '#7ad291', wx - 0.27 + Math.sin(a) * 0.045, wy - wh / 2 + 0.125, WALL + 0.17 + Math.cos(a) * 0.035, Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.5); }
  // rak kanan: buku, kaktus, lampu bulan
  const rx = 0.72, ry = 1.52; K.add(rbox(0.98, 0.06, 0.27, 0.025), wood, rx, ry, WALL + 0.15); for (const s of [-1, 1]) K.add(rbox(0.05, 0.13, 0.18, 0.02), woodD, rx + s * 0.35, ry - 0.085, WALL + 0.12);
  [['#ff8fab', 0.23, 0.06], ['#7cc8ff', 0.27, 0.05], ['#ffd166', 0.21, 0.065], ['#9b7bea', 0.25, 0.05]].reduce((x, [c, h, w]) => { K.add(rbox(w, h, 0.17, 0.012, 2), c, x + w / 2, ry + 0.03 + h / 2, WALL + 0.16); return x + w + 0.006; }, rx - 0.42);
  K.add(rbox(0.05, 0.24, 0.17, 0.012, 2), '#ff9d5c', rx - 0.128, ry + 0.142, WALL + 0.16, 0, 0, 0.24);
  K.add(new T.CylinderGeometry(0.068, 0.052, 0.1, 18), '#fff', rx + 0.4, ry + 0.08, WALL + 0.16).add(blob(0.052, 0.09, 0.052, 2, 16), '#5fbf7a', rx + 0.4, ry + 0.19, WALL + 0.16).add(blob(0.022, 0.018, 0.02, 2, 10), '#ff8fab', rx + 0.4, ry + 0.285, WALL + 0.165);
  // bingkai foto
  const px = 0.55, py = 2.3, pw = 0.68, ph = 0.68; // agak ke tengah, biar nggak ketutup tombol samping
  for (const s of [-1, 1]) K.add(rbox(0.075, ph + 0.15, 0.07, 0.03), '#f0c36a', px + (s * (pw + 0.07)) / 2, py, WALL + 0.05).add(rbox(pw + 0.15, 0.075, 0.07, 0.03), '#f0c36a', px, py + (s * (ph + 0.07)) / 2, WALL + 0.05);
  // tanaman gede di pojok kiri
  const lx = -1.42, lz = -1.15; K.add(new T.CylinderGeometry(0.21, 0.155, 0.34, 26), white, lx, 0.17, lz).add(new T.TorusGeometry(0.205, 0.026, 8, 28), lerpHex(main, '#ffffff', 0.55), lx, 0.33, lz, Math.PI / 2).add(new T.CylinderGeometry(0.19, 0.19, 0.02, 24), '#8a5f45', lx, 0.325, lz);
  for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.13 + (i % 4) * 0.06, h = 0.55 + (i % 5) * 0.135; K.add(tube([[lx, 0.3, lz], [lx + Math.sin(a) * r * 0.5, 0.3 + (h - 0.3) * 0.6, lz + Math.cos(a) * r * 0.5], [lx + Math.sin(a) * r, h, lz + Math.cos(a) * r]], () => 0.012, null, 8, 6), '#4ea467'); K.add(blob(0.115, 0.018, 0.17, 1.9, 14), ['#58b874', '#6fcd8b', '#4aa566'][i % 3], lx + Math.sin(a) * (r + 0.1), h + 0.02, lz + Math.cos(a) * (r + 0.1), 0.4, a, 0); }
  // kasur keranjang
  const bx = BED.x, bz = BED.z, bc = lerpHex(accent, '#ffffff', 0.52); K.add(new T.TorusGeometry(0.52, 0.145, 16, 44), '#f6e7da', bx, 0.15, bz, Math.PI / 2, 0, 0, [1.04, 0.94, 1]).add(new T.CylinderGeometry(0.55, 0.55, 0.12, 36), '#ead2bf', bx, 0.06, bz).add(blob(0.5, 0.11, 0.45, 2.3, 30), bc, bx, 0.13, bz);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; K.add(blob(0.05, 0.038, 0.018, 2, 8), '#e3c6b1', bx + Math.sin(a) * 0.69, 0.13 + (i % 2) * 0.07, bz + Math.cos(a) * 0.62, 0, a, 0); }
  // bola & boneka hati
  K.add(new T.CylinderGeometry(0.2, 0.17, 0.12, 30), lerpHex(main, '#ffffff', 0.35), -1.02, 0.06, 0.72).add(new T.TorusGeometry(0.185, 0.028, 10, 30), lerpHex(main, '#ffffff', 0.5), -1.02, 0.118, 0.72, Math.PI / 2);
  { const hg = new T.ExtrudeGeometry(heartShape(0.05), { depth: 0.012, bevelEnabled: false, curveSegments: 6 }); K.add(hg, white, -1.02, 0.06, 0.905, -0.14); }
  { const ball = blob(0.17, 0.17, 0.17, 2, 24); K.add(ball, '#ff7f96', 1.08, 0.17, 0.62); for (const a of [0, 1.05, 2.1]) K.add(new T.TorusGeometry(0.1705, 0.014, 6, 32), '#fff', 1.08, 0.17, 0.62, 0.3, a, 0.2); }
  group.add(K.mesh());

  // foto (diisi lewat setPhoto), kaca jendela, isi mangkuk
  const [pc, pq] = cv(320, 320); const drawHeart = () => { const g = pq.createLinearGradient(0, 0, 0, 320); g.addColorStop(0, '#ffe6ee'); g.addColorStop(1, '#ffd0de'); pq.fillStyle = g; pq.fillRect(0, 0, 320, 320); pq.fillStyle = '#ff6f97'; heart2d(pq, 160, 165, 66); }; drawHeart(); const pt = tex(pc);
  const pic = new T.Mesh(new T.PlaneGeometry(pw, ph), new T.MeshStandardMaterial({ map: pt, roughness: 0.6 })); pic.position.set(px, py, WALL + 0.04); group.add(pic);
  const [sc, sx] = cv(256, 304), st = tex(sc), glassM = new T.MeshBasicMaterial({ map: st }), glass = new T.Mesh(new T.PlaneGeometry(ww, wh), glassM); glass.position.set(wx, wy, WALL + 0.02); group.add(glass);
  const food = new T.Mesh(blob(0.165, 0.08, 0.165, 2, 24), fur({ color: '#b9763f' })); food.position.set(-1.02, 0.1, 0.72); group.add(food);
  // lampu tumblr
  const bulbs = [], cols = ['#ffe08a', '#ffb3c9', '#b9e3ff', '#d4c2ff'], line = []; for (let i = 0; i <= 40; i++) { const u = i / 40; line.push(new T.Vector3(-2 + u * 4, 3.18 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.2, WALL + 0.1)); }
  group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(line), 60, 0.007, 5), new T.MeshStandardMaterial({ color: '#8d79b5' })));
  for (let i = 1; i < 20; i++) { const p = line[i * 2], m = new T.MeshBasicMaterial({ color: cols[i % 4] }), b = new T.Mesh(blob(0.036, 0.05, 0.036, 2, 12), m); b.position.set(p.x, p.y - 0.045, p.z + 0.01); group.add(b); bulbs.push([m, new T.Color(cols[i % 4]), i]); }
  const [hc, hx] = cv(64, 64); { const g = hx.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(255,225,170,.9)'); g.addColorStop(1, 'rgba(255,225,170,0)'); hx.fillStyle = g; hx.fillRect(0, 0, 64, 64); } const halo = new T.Points(new T.BufferGeometry().setFromPoints(bulbs.map(([, , i]) => new T.Vector3(line[i * 2].x, line[i * 2].y - 0.045, WALL + 0.17))), new T.PointsMaterial({ map: tex(hc), size: 0.42, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); group.add(halo);
  // lampu bulan di rak
  const moonM = new T.MeshStandardMaterial({ color: '#fff0c4', emissive: '#ffd98a', emissiveIntensity: 0, roughness: 0.6 }), moon = new T.Mesh(blob(0.095, 0.095, 0.095, 2, 24), moonM); moon.position.set(rx + 0.16, ry + 0.125, WALL + 0.17); group.add(moon);

  // karpet
  const rug = new T.Group(), rugM = fur({ color: '#ffc7dc' }, 0.1), rimM = fur({ color: '#ff9fc2' }, 0.1), patM = new T.MeshStandardMaterial({ color: '#fff', roughness: 1, transparent: true, opacity: 0.55 });
  { const a = new T.Mesh(new T.CylinderGeometry(1.12, 1.14, 0.035, 60), rugM); a.position.y = 0.018; a.receiveShadow = true; rug.add(a); const s = new T.InstancedMesh(blob(0.088, 0.03, 0.088, 2, 14), rimM, 44), M = new T.Matrix4(); for (let i = 0; i < 44; i++) { const t = (i / 44) * Math.PI * 2; M.makeTranslation(Math.sin(t) * 1.12, 0.022, Math.cos(t) * 1.12); s.setMatrixAt(i, M); } s.receiveShadow = true; rug.add(s);
    const ring = new T.Mesh(new T.RingGeometry(0.9, 0.94, 60), patM); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.0375; ring.receiveShadow = true; rug.add(ring); const hg = new T.ShapeGeometry(heartShape(0.062)); for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2, h = new T.Mesh(hg, patM); h.rotation.set(-Math.PI / 2, 0, t); h.position.set(Math.sin(t) * 1.02, 0.0378, Math.cos(t) * 1.02); rug.add(h); } }
  rug.position.set(0, 0, 0.12); group.add(rug);
  // cahaya jendela jatuh di lantai
  const [rc, rq] = cv(128, 160); for (const [a, b] of [[4, 4], [68, 4], [4, 84], [68, 84]]) { rq.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { rq.globalAlpha = 0.16; rq.fillRect(a + i, b + i, 56 - i * 2, 72 - i * 2); } }
  const ray = new T.Mesh(new T.PlaneGeometry(1.15, 1.7), new T.MeshBasicMaterial({ map: tex(rc), color: '#fff1c9', transparent: true, opacity: 0.25, depthWrite: false, blending: T.AdditiveBlending })); ray.rotation.set(-Math.PI / 2, 0, -0.42); ray.position.set(0.2, 0.046, 0.62); group.add(ray);

  // bak mandi (muncul pas mandi)
  const tub = new T.Group(); { const pts = [[0, 0.06], [0.5, 0.06], [0.62, 0.12], [0.7, 0.3], [0.735, 0.5], [0.78, 0.545], [0.76, 0.575], [0.7, 0.55], [0.66, 0.42], [0.6, 0.2], [0, 0.16]].map(([a, b]) => new T.Vector2(a, b)); const g = new T.LatheGeometry(new T.SplineCurve(pts).getPoints(48), 48); const o = new T.Mesh(g, new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25, side: T.DoubleSide })); o.castShadow = o.receiveShadow = true; tub.add(o);
    const band = new T.Mesh(new T.TorusGeometry(0.712, 0.018, 8, 48), new T.MeshStandardMaterial({ color: main, roughness: 0.4 })); band.rotation.x = Math.PI / 2; band.position.y = 0.33; tub.add(band); const gold = new T.MeshStandardMaterial({ color: '#f0c36a', roughness: 0.35 }); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78, f = new T.Mesh(blob(0.085, 0.075, 0.085, 2, 16), gold); f.position.set(Math.sin(a) * 0.5, 0.06, Math.cos(a) * 0.5); f.castShadow = true; tub.add(f); }
    const wat = new T.Mesh(new T.CircleGeometry(0.69, 44), new T.MeshStandardMaterial({ color: '#8fdcff', roughness: 0.12, transparent: true, opacity: 0.82 })); wat.rotation.x = -Math.PI / 2; wat.position.y = 0.46; tub.add(wat);
    const fm = new T.InstancedMesh(blob(0.1, 0.1, 0.1, 2, 14), fur({ color: '#ffffff' }, 0.4), 46), M = new T.Matrix4(); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.43 + ((i * 7) % 10) * 0.024, s = 0.55 + ((i * 13) % 10) * 0.085; M.makeScale(s, s * 0.85, s).setPosition(Math.sin(a) * r, 0.475 + ((i * 3) % 5) * 0.014, Math.cos(a) * r); fm.setMatrixAt(i, M); } fm.castShadow = true; tub.add(fm); }
  tub.visible = false; group.add(tub);
  // selimut (muncul pas tidur)
  const [bcn, bq] = cv(256, 256); bq.fillStyle = lerpHex(main, '#ffffff', 0.4); bq.fillRect(0, 0, 256, 256); bq.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) heart2d(bq, 32 + i * 64 + (j % 2) * 32, 32 + j * 64, 9); const bt = tex(bcn); bt.wrapS = bt.wrapT = T.RepeatWrapping; bt.repeat.set(3, 2);
  const quilt = new T.Group(); { const o = new T.Mesh(blob(0.5, 0.4, 0.44, 2.5, 34), fur({ map: bt })); o.castShadow = o.receiveShadow = true; quilt.add(o); const f = new T.Mesh(new T.TorusGeometry(0.33, 0.062, 12, 34), fur({ color: '#ffffff' })); f.rotation.x = Math.PI / 2 - 0.18; f.position.set(0, 0.32, 0.015); f.scale.set(1.08, 1, 1); f.castShadow = true; quilt.add(f); }
  quilt.visible = false; group.add(quilt);

  // lampu
  const hemi = new T.HemisphereLight('#fff', '#e8d2c6', 2), sun = new T.DirectionalLight('#fff', 2), lamp = new T.PointLight('#ffc987', 0, 5, 1.6); sun.position.set(-2.6, 5.4, 4.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 3.2, bottom: -2.2, near: 1, far: 14 }); sun.shadow.radius = 5; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.025; lamp.position.set(rx + 0.1, ry + 0.4, WALL + 0.7); group.add(hemi, sun, lamp);

  function drawSky(name) {
    const m = MOODS[name], w = 256, h = 304, g = sx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, m.sky[0]); g.addColorStop(0.8, m.sky[1]); sx.fillStyle = g; sx.fillRect(0, 0, w, h);
    const night = name === 'malam' || name === 'bobo', disc = (x, y, r, c, blur) => { const q = sx.createRadialGradient(x, y, r * 0.8, x, y, r * blur); q.addColorStop(0, c + 'cc'); q.addColorStop(1, c + '00'); sx.fillStyle = q; sx.fillRect(0, 0, w, h); sx.fillStyle = c; sx.beginPath(); sx.arc(x, y, r, 0, 7); sx.fill(); };
    if (night) { for (let i = 0; i < 34; i++) { sx.globalAlpha = 0.45 + (i % 5) * 0.13; sx.fillStyle = '#fff'; sx.beginPath(); sx.arc((i * 83) % w, (i * 47) % 210, 1.1 + (i % 3) * 0.7, 0, 7); sx.fill(); } sx.globalAlpha = 1; disc(184, 72, 27, '#fff3c9', 2.4); sx.fillStyle = 'rgba(226,205,150,.5)'; for (const [a, b, r] of [[176, 66, 5], [192, 80, 7], [188, 60, 3.5]]) { sx.beginPath(); sx.arc(a, b, r, 0, 7); sx.fill(); } }
    else { disc(name === 'sore' ? 176 : name === 'pagi' ? 74 : 188, name === 'siang' ? 60 : 150, name === 'siang' ? 25 : 31, name === 'sore' ? '#fff0b8' : '#fff6cf', 2.8); sx.fillStyle = name === 'sore' ? 'rgba(255,236,220,.85)' : 'rgba(255,255,255,.93)'; for (const [a, b, s] of [[70, 86, 1], [196, 128, 0.72], [112, 176, 0.55]]) { for (const [dx, dy, r] of [[-24, 4, 13], [-6, -5, 19], [16, 0, 15], [32, 6, 10]]) { sx.beginPath(); sx.arc(a + dx * s, b + dy * s, r * s, 0, 7); sx.fill(); } } }
    const hills = night ? ['#3a3576', '#2c2a60'] : name === 'sore' ? ['#e08a78', '#b96f7c'] : ['#a5e08e', '#7fcf7d']; hills.forEach((c, i) => { sx.fillStyle = c; sx.beginPath(); sx.ellipse(i ? 40 : 190, 322 + i * 6, 190, 78, 0, 0, 7); sx.fill(); }); st.needsUpdate = true;
  }
  let now = null, from = null, k = 1, name = ''; const snap = (n) => { const m = MOODS[n]; return { h0: new T.Color(m.hemi[0]), h1: new T.Color(m.hemi[1]), hi: m.hemi[2], s: new T.Color(m.sun[0]), si: m.sun[1], dim: m.dim, glow: m.glow, ray: m.ray }; };
  const cast = { h0: new T.Color(), h1: new T.Color(), s: new T.Color(), hi: 2, si: 2, dim: 1, glow: 0, ray: 0.2 };
  function blend(t) { for (const c of ['h0', 'h1', 's']) cast[c].lerpColors(from[c], now[c], t); for (const c of ['hi', 'si', 'dim', 'glow', 'ray']) cast[c] = from[c] + (now[c] - from[c]) * t; hemi.color.copy(cast.h0); hemi.groundColor.copy(cast.h1); hemi.intensity = cast.hi; sun.color.copy(cast.s); sun.intensity = cast.si; lamp.intensity = cast.glow * 1.7; moonM.emissiveIntensity = cast.glow * 0.95; ray.material.opacity = cast.ray; ray.visible = cast.ray > 0.01; halo.material.opacity = cast.glow * 0.75; halo.visible = cast.glow > 0.02; glassM.color.setScalar(name === 'bobo' ? 0.92 : 1); }

  return {
    group, tub, quilt, sun,
    get dim() { return cast.dim; },
    setMood(n, instant) { if (n === name) return; drawSky(n); name = n; const next = snap(n); from = now && !instant ? { h0: cast.h0.clone(), h1: cast.h1.clone(), s: cast.s.clone(), hi: cast.hi, si: cast.si, dim: cast.dim, glow: cast.glow, ray: cast.ray } : next; now = next; k = now === from ? 1 : 0; blend(k); },
    setRug(h) { rugM.color.set(h); rimM.color.set(h).offsetHSL(0, 0.04, -0.09); },
    setFood(v) { food.scale.set(0.75 + v * 0.25, Math.max(0.12, v), 0.75 + v * 0.25); },
    setPhoto(urls) { // 1 foto = foto berdua, 2 foto = muka masing-masing
      const load = (u, again) => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => (again ? no() : load(u + (u.includes('?') ? '&' : '?') + 'kamar=1', true).then(ok, no)); i.src = u; });
      Promise.all(urls.map((u) => load(u))).then((ims) => {
        const cover = (im, x, y, w, h) => { const s = Math.max(w / im.width, h / im.height), a = w / s, b = h / s; pq.drawImage(im, (im.width - a) / 2, (im.height - b) * 0.35, a, b, x, y, w, h); };
        if (ims.length === 1) cover(ims[0], 0, 0, 320, 320);
        else { drawHeart(); pq.fillStyle = '#ffe1ea'; pq.fillRect(0, 0, 320, 320); pq.globalAlpha = 0.6; pq.fillStyle = '#ffc3d4'; for (const [x, y, s] of [[40, 46, 11], [280, 52, 14], [160, 34, 9], [46, 276, 13], [276, 280, 10]]) heart2d(pq, x, y, s); pq.globalAlpha = 1; ims.slice(0, 2).forEach((im, i) => { const cx = 98 + i * 124, cy = 150, r = 82; pq.save(); pq.beginPath(); pq.arc(cx, cy, r + 7, 0, 7); pq.fillStyle = '#fff'; pq.fill(); pq.beginPath(); pq.arc(cx, cy, r, 0, 7); pq.clip(); cover(im, cx - r, cy - r, r * 2, r * 2); pq.restore(); }); pq.fillStyle = '#ff5f8a'; heart2d(pq, 160, 252, 27); }
        pt.needsUpdate = true;
      }).catch(() => {});
    },
    update(dt, t) { if (k < 1) { k = Math.min(1, k + dt / 0.9); blend(k * k * (3 - 2 * k)); } if (cast.glow > 0.02) for (const [m, c, i] of bulbs) m.color.copy(c).multiplyScalar(0.92 + 0.16 * Math.sin(t * 1.7 + i * 1.9)); },
  };
}
export { cone };
