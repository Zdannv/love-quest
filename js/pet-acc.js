// Aksesoris 3D peliharaan. Semua ditempel di kepala (titik 0,0,0 = tengah kepala), ukurannya ngikut HEAD di pet-model.js.
import { HEAD, blob, tube, stick, useThree } from './pet-model.js';
import { kilau, pakaiThree } from './mewah.js';

let T = null;
const mat = (c, r = 0.55, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, ...o });
const m = (g, mt) => { const o = new T.Mesh(g, mt); o.castShadow = true; return o; };
const put = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const cyl = (a, b, h, s = 32) => new T.CylinderGeometry(a, b, h, s);
const TOP = HEAD.ry;
// Topi "nangkring" di atas kepala, miring dikit
const perch = (x = 0.04, z = 0.06, rz = -0.1, rx = 0.06) => { const g = new T.Group(); g.position.set(x, TOP - 0.035, z); g.rotation.set(rx, 0, rz); return g; };
function flower(c, k = 1) { const g = new T.Group(), a = mat(c, 0.7); for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2; g.add(put(m(blob(0.042 * k, 0.042 * k, 0.02 * k, 2, 14), a), Math.cos(t) * 0.048 * k, Math.sin(t) * 0.048 * k, 0)); } g.add(put(m(blob(0.03 * k, 0.03 * k, 0.024 * k, 2, 12), mat('#ffc53d', 0.6)), 0, 0, 0.012 * k)); return g; }
function striped(cols) { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); for (let i = -4; i < 8; i++) { x.fillStyle = cols[(i + 8) % cols.length]; x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 32, 0); x.lineTo(i * 32 + 96, 128); x.lineTo(i * 32 + 64, 128); x.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.repeat.set(2, 1); return t; }

export const ACC = {
  pita() {
    const g = new T.Group(), a = mat('#ff4f7d', 0.5), b = mat('#e0356a', 0.55);
    for (const s of [-1, 1]) { g.add(put(m(blob(0.125, 0.095, 0.055, 1.75, 24), a), s * 0.115, 0.012, 0, 0, 0, s * 0.24)); g.add(put(m(blob(0.05, 0.034, 0.03, 1.8, 14), b), s * 0.105, 0.008, 0.036, 0, 0, s * 0.24)); g.add(put(m(blob(0.04, 0.085, 0.022, 2.4, 14), b), s * 0.06, -0.085, -0.004, 0, 0, s * 0.42)); }
    g.add(put(m(blob(0.046, 0.052, 0.044, 2.4, 18), b), 0, 0, 0.024)); const o = new T.Group(); o.add(g); stick(o, HEAD, 0.27, 0.32, 0.035); g.rotation.z = -0.42; return o;
  },
  topi() {
    const g = perch(0, 0.09, -0.12, -0.04), a = mat('#3f9dff', 0.65), w = mat('#ffffff', 0.6);
    g.add(m(new T.SphereGeometry(0.3, 34, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.8, 1), a)); const br = blob(0.235, 0.024, 0.2, 2.2, 28); g.add(put(m(br, mat('#2c83e6', 0.65)), 0, 0.012, 0.3, 0.14)); g.add(put(m(blob(0.032, 0.02, 0.032, 2, 12), w), 0, 0.243, 0)); g.add(put(m(new T.TorusGeometry(0.299, 0.013, 8, 40), mat('#2c83e6')), 0, 0.012, 0, Math.PI / 2));
    const h = put(m(blob(0.078, 0.07, 0.02, 2, 18), w), 0, 0.12, 0.274, -0.36); g.add(h, put(m(blob(0.034, 0.03, 0.014, 2, 12), mat('#ff5f8a')), 0, 0.122, 0.292, -0.36)); return g;
  },
  kacamata() {
    const g = new T.Group(), f = mat('#26202e', 0.28), l = new T.MeshStandardMaterial({ color: '#3a2f63', roughness: 0.08, metalness: 0.35 }), sh = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 });
    for (const s of [-1, 1]) { const e = stick(new T.Group(), HEAD, s * 0.226, -0.03, 0.052); e.add(m(blob(0.172, 0.142, 0.028, 2.9, 32), f)); e.add(put(m(blob(0.145, 0.115, 0.026, 2.9, 30), l), 0, 0, 0.009)); e.add(put(new T.Mesh(new T.PlaneGeometry(0.032, 0.12), sh), -0.065, 0.022, 0.038, 0, 0, -0.55), put(new T.Mesh(new T.PlaneGeometry(0.014, 0.1), sh), -0.026, 0.026, 0.038, 0, 0, -0.55)); g.add(e); g.add(m(tube([[s * 0.36, 0.0, 0.42], [s * 0.47, 0.0, 0.32], [s * 0.545, -0.005, 0.19], [s * 0.575, -0.01, 0.04]], () => 0.015, null, 12, 8), f)); }
    g.add(put(m(blob(0.075, 0.017, 0.02, 2.2, 16), f), 0, 0.006, HEAD.rz + 0.05)); return g;
  },
  bunga() {
    const g = new T.Group(), c = ['#ff8fb8', '#ffffff', '#c7a4ff', '#ffb35c', '#ff8fb8', '#ffffff', '#c7a4ff'], leaf = mat('#6cc27f', 0.7);
    for (let i = 0; i < 7; i++) { const u = (i - 3) / 3, x = u * 0.41, y = 0.372 - 0.17 * u * u, f = flower(c[i], i % 2 ? 0.98 : 1.25), o = new T.Group(); o.add(f); f.rotation.z = i; stick(o, HEAD, x, y, 0.022); g.add(o); if (i < 6) { const u2 = (i - 2.5) / 3, p = new T.Group(), k = m(blob(0.052, 0.024, 0.012, 1.7, 12), leaf); k.rotation.z = i % 2 ? 0.6 : -0.6; p.add(k); stick(p, HEAD, u2 * 0.41, 0.372 - 0.17 * u2 * u2 + (i % 2 ? 0.035 : -0.03), 0.01); g.add(p); } }
    return g;
  },
  pesta() {
    const g = perch(-0.03, 0.05, 0.16), k = new T.Mesh(new T.ConeGeometry(0.185, 0.44, 34), new T.MeshStandardMaterial({ map: striped(['#ff6f9f', '#ffd166', '#6fc8ff', '#b38bff']), roughness: 0.6 })); k.castShadow = true; k.position.y = 0.215; g.add(k);
    const w = mat('#ffffff', 0.8), y = mat('#ffd166', 0.7); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.add(put(m(blob(0.036, 0.03, 0.036, 2, 10), i % 2 ? w : y), Math.sin(a) * 0.185, 0.005, Math.cos(a) * 0.185)); } for (const [x, yy, z] of [[0, 0.45, 0], [0.034, 0.468, 0.02], [-0.034, 0.468, 0.01], [0, 0.49, -0.02], [0.01, 0.47, 0.04]]) g.add(put(m(blob(0.038, 0.038, 0.038, 2, 12), y), x, yy, z)); return g;
  },
  headset() {
    const g = new T.Group(), a = mat('#ff6f9f', 0.4), d = mat('#4b3a55', 0.7), w = mat('#ffffff', 0.45); const arc = [], R = 0.625; for (let i = 0; i <= 12; i++) { const t = Math.PI * (i / 12); arc.push([Math.cos(t) * R, 0.03 + Math.sin(t) * 0.53, 0]); } g.add(m(tube(arc, () => 0.036, null, 48, 12), a));
    for (const s of [-1, 1]) { g.add(put(m(blob(0.075, 0.165, 0.165, 2.4, 28), a), s * 0.645, -0.01, 0)); g.add(put(m(blob(0.055, 0.14, 0.14, 2.4, 24), d), s * 0.585, -0.01, 0)); g.add(put(m(blob(0.03, 0.09, 0.09, 2, 20), w), s * 0.705, -0.01, 0)); } return g;
  },
  santa() {
    const g = perch(0, 0.05, -0.1), r = mat('#e8384f', 0.75), w = mat('#ffffff', 0.95); g.add(m(tube([[0, 0.0, 0], [0.01, 0.16, 0], [0.07, 0.3, 0], [0.2, 0.36, 0.02], [0.32, 0.27, 0.04]], (t) => 0.265 * (1 - t) ** 0.75 + 0.025, null, 32, 26), r));
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; g.add(put(m(blob(0.062, 0.055, 0.062, 2, 14), w), Math.sin(a) * 0.262, 0.012, Math.cos(a) * 0.262)); } g.add(put(m(blob(0.075, 0.075, 0.075, 2, 20), w), 0.335, 0.235, 0.045)); return g;
  },
  tinggi() {
    const g = perch(0.03, 0.05, -0.14), b = mat('#33293f', 0.5); g.add(put(m(blob(0.31, 0.024, 0.29, 2.1, 36), b), 0, 0.012, 0)); g.add(put(m(cyl(0.205, 0.18, 0.34), b), 0, 0.18, 0)); g.add(put(m(blob(0.205, 0.022, 0.205, 2.1, 30), b), 0, 0.35, 0)); g.add(put(m(cyl(0.189, 0.186, 0.075), mat('#ff5f8a', 0.6)), 0, 0.062, 0)); g.add(put(flower('#ffffff', 0.85), 0.1, 0.072, 0.17, 0, 0.5)); return g;
  },
  halo() {
    const g = new T.Group(); g.add(put(m(new T.TorusGeometry(0.25, 0.034, 14, 48), mat('#ffd75e', 0.3, { emissive: '#ffb81f', emissiveIntensity: 0.65 })), 0, 0, 0, Math.PI / 2 - 0.12)); g.position.set(0, TOP + 0.24, 0); g.userData.bob = TOP + 0.24; return g;
  },
  mahkota() {
    const g = perch(0, 0.07, -0.08), a = mat('#ffc83d', 0.28, { metalness: 0.35, side: T.DoubleSide }), gem = [mat('#ff4d74', 0.12), mat('#4dbdff', 0.12)]; const N = 60, n = 6, p = [], ix = [];
    for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI * 2, z = 0.5 + 0.5 * Math.cos(t * n), h = 0.13 + 0.13 * z ** 1.4, R = 0.235; p.push(Math.sin(t) * R * 0.94, 0, Math.cos(t) * R * 0.94, Math.sin(t) * R * (1.02 + 0.09 * z), h, Math.cos(t) * R * (1.02 + 0.09 * z)); if (i < N) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); g.add(m(q, a)); g.add(put(m(new T.TorusGeometry(0.224, 0.024, 10, 44), a), 0, 0.012, 0, Math.PI / 2));
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; g.add(put(m(blob(0.028, 0.028, 0.028, 2, 14), a), Math.sin(t) * 0.264, 0.275, Math.cos(t) * 0.264)); g.add(put(m(blob(0.03, 0.036, 0.018, 2, 14), gem[i % 2]), Math.sin(t) * 0.24, 0.098, Math.cos(t) * 0.24, 0, t)); } return g;
  },
  berlian() { // Epic: mahkota putih bening penuh berlian, kilaunya muter
    const g = perch(0, 0.07, -0.06), a = mat('#f4f0ff', 0.2, { emissive: '#8f7bd8', emissiveIntensity: 0.22, side: T.DoubleSide }), e = mat('#ffd45e', 0.28, { emissive: '#a85c00', emissiveIntensity: 0.2 }), b = new T.MeshStandardMaterial({ color: '#a9e4ff', roughness: 0.05, flatShading: true, emissive: '#4db8ff', emissiveIntensity: 0.45 }), v = new T.MeshStandardMaterial({ color: '#e0b8ff', roughness: 0.05, flatShading: true, emissive: '#a54dff', emissiveIntensity: 0.4 });
    const batu = (r, q = b) => { const o = m(new T.OctahedronGeometry(r, 0), q); o.scale.set(1, 1.3, 0.8); return o; }, N = 72, n = 6, p = [], ix = [];
    for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI * 2, z = 0.5 + 0.5 * Math.cos(t * n), h = 0.12 + 0.17 * z ** 1.8, R = 0.245; p.push(Math.sin(t) * R * 0.95, 0, Math.cos(t) * R * 0.95, Math.sin(t) * R * (1.03 + 0.12 * z), h, Math.cos(t) * R * (1.03 + 0.12 * z)); if (i < N) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); g.add(m(q, a), put(m(new T.TorusGeometry(0.236, 0.028, 12, 48), e), 0, 0.012, 0, Math.PI / 2));
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, x = Math.sin(t), z = Math.cos(t), t2 = t + Math.PI / n; g.add(put(batu(0.066), x * 0.29, 0.355, z * 0.29, 0, t), put(batu(0.05, v), x * 0.262, 0.13, z * 0.262, 0, t), put(batu(0.034), Math.sin(t2) * 0.252, 0.085, Math.cos(t2) * 0.252, 0, t2)); }
    pakaiThree(T); g.add(kilau({ depan: true, n: 9, warna: ['#ffffff', '#9fdcff', '#ffe9a8'], jenis: 'bintang', r: 0.36, y0: 0.05, y1: 0.55, besar: 0.15 })); return g;
  },
  galaksi() { // Legendary: matahari di tengah, planet muter di atas kepala
    const g = new T.Group(), em = (c, k = 0.4) => mat(c, 0.5, { emissive: c, emissiveIntensity: k }), bola = (r, c, x, y, z, k) => put(m(blob(r, r, r, 2, 24), em(c, k)), x, y, z); pakaiThree(T);
    g.add(bola(0.13, '#ffc02e', 0, 0.02, 0, 0.75)); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, o = m(new T.ConeGeometry(0.028, 0.085, 8), em('#ff9d2e', 0.7)); g.add(put(o, Math.cos(a) * 0.165, 0.02, Math.sin(a) * 0.165, 0, -a, -Math.PI / 2)); }
    const s = new T.Group(); s.add(bola(0.115, '#8f7bff', 0, 0, 0), put(m(new T.TorusGeometry(0.178, 0.022, 8, 44).scale(1, 1, 0.5), em('#ffd98a')), 0, 0, 0, Math.PI / 2 - 0.35, 0.25)); s.position.set(0.42, 0.02, 0.05); g.add(s, bola(0.095, '#3fc9e0', -0.36, 0.0, 0.22), bola(0.078, '#ff7fae', -0.12, 0.03, -0.42), bola(0.06, '#7be08a', 0.12, 0.0, 0.42), bola(0.034, '#f3f0ff', -0.46, 0.09, 0.28));
    g.add(put(m(new T.TorusGeometry(0.42, 0.008, 6, 64), new T.MeshBasicMaterial({ color: '#b9a6ff', transparent: true, opacity: 0.7 })), 0, 0, 0, Math.PI / 2), kilau({ depan: true, n: 14, warna: ['#ffffff', '#c9bcff', '#ffe28a', '#8fe3ff'], jenis: 'bintang', r: 0.5, y0: -0.12, y1: 0.28, besar: 0.13 }));
    const y = TOP + 0.24; g.position.set(0, y, 0); g.rotation.set(0.12, 0, -0.07); g.userData.bob = y; return g;
  },
};
export function buildAcc(three, id) { T = three; useThree(three); return ACC[id] ? ACC[id]() : null; }
