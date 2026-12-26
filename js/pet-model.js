// 16 hewan peliharaan 3D, dibikin langsung dari kode (nggak ada file model yang diunduh).
// Semua hewan pakai badan yang sama (kepala gede, badan mungil, duduk), yang beda: kuping, moncong, ekor, warna & corak.
// Hadap +Z, telapak di y = 0. Yang bisa digerakin: head, arms, ears, tail, mata (melek/senyum/merem/sedih), mulut.
let T = null; // three.js, diisi buildPet

// Ukuran badan (dipakai juga buat masang aksesoris)
export const HEAD = { rx: 0.58, ry: 0.48, rz: 0.5, n: 2.3, y: 0.93 };
export const BODY = { rx: 0.385, ry: 0.375, rz: 0.35, n: 2.15, y: 0.375 };

// ---------- Warna & corak ----------
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const soft = (d, w = 0.05) => { const t = Math.max(0, Math.min(1, 0.5 - d / (2 * w))); return t * t * (3 - 2 * t); }; // 1 di dalam bentuk, 0 di luar
const oval = (x, y, cx, cy, rx, ry, rot = 0) => { // jarak kira-kira ke tepi oval
  const c = Math.cos(rot), s = Math.sin(rot), dx = x - cx, dy = y - cy;
  return (Math.hypot((dx * c + dy * s) / rx, (-dx * s + dy * c) / ry) - 1) * Math.min(rx, ry);
};
const bar = (x, y, x0, y0, x1, y1, r) => { // jarak ke garis tebal ujung bulat
  const dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - x0 - dx * t, y - y0 - dy * t) - r * (1 - 0.45 * t);
};

// q = titik di permukaan (−1…1 tiap sumbu). Balikin warna rgb.
const plain = (c) => () => c;
const bellyOn = (base, belly, w = 0.62, h = 0.72, cy = -0.1) => (x, y, z) => (z > 0 ? mix(base, belly, soft(oval(x, y, 0, cy, w, h), 0.09)) : base);

const S = {
  kucing: { // Oyen
    head(x, y, z) { let c = hex('#ffab52'); const d = hex('#ee7d28'), w = hex('#fff7ea');
      const ax = Math.abs(x);
      let st = Math.min(bar(x, y, 0, 0.93, 0, 0.42, 0.075), bar(ax, y, 0.27, 0.9, 0.2, 0.5, 0.065));
      st = Math.min(st, bar(ax, y, 1.0, 0.2, 0.74, 0.12, 0.06), bar(ax, y, 1.0, -0.12, 0.72, -0.12, 0.06));
      if (z > 0) { c = mix(c, d, soft(st, 0.03)); c = mix(c, w, soft(Math.min(oval(x, y, 0, -0.62, 0.5, 0.42), bar(x, y, 0, -0.4, 0, 0.18, 0.12)), 0.06)); }
      else { const b = Math.abs(((y + 1) * 2.6) % 1 - 0.5); c = mix(c, d, soft(b - 0.17, 0.05) * soft(-0.75 + Math.abs(y), 0.2)); }
      return c; },
    body(x, y, z) { const c = hex('#ffab52'), d = hex('#ee7d28'), w = hex('#fff7ea');
      const b = Math.abs((y * 2.4 + 10) % 1 - 0.5), side = soft(oval(x, y, 0, -0.1, 0.74, 1.3), 0.12);
      const base = mix(c, d, soft(b - 0.18, 0.05) * (z > 0 ? 1 - side : 1));
      return z > 0 ? mix(base, w, soft(oval(x, y, 0, -0.05, 0.56, 0.78), 0.07)) : base; },
    ear: ['tri', '#ffab52', '#ffc2b5', 1], muz: ['puff', '#fff7ea', 1], nose: '#ff8b8b', iris: '#c9852c', arm: '#ffab52', paw: '#fff7ea', tail: ['long', (t) => (t > 0.86 ? hex('#fff7ea') : (t * 5.5) % 1 > 0.55 ? hex('#ee7d28') : hex('#ffab52'))], whisker: '#ffffff',
  },
  anjing: { // Choco
    head(x, y, z) { const c = hex('#c98a4e'), w = hex('#fff1dc'); if (z < 0) return c;
      const m = Math.min(oval(x, y, 0, -0.55, 0.52, 0.5), bar(x, y, 0, -0.3, 0, 0.9, 0.2));
      return mix(mix(c, w, soft(m, 0.06)), w, soft(oval(Math.abs(x), y, 0.36, 0.4, 0.1, 0.075), 0.03)); },
    body: bellyOn(hex('#c98a4e'), hex('#fff1dc')), ear: ['flop', '#7d4a2b', '#7d4a2b', 1], muz: ['blob', '#fff1dc', 1], nose: '#43292a', iris: '#8a5a34', arm: '#c98a4e', paw: '#fff1dc', tail: ['curl', () => hex('#c98a4e')], tongue: true,
  },
  kelinci: { // Bunny
    head: (x, y, z) => mix(hex('#fffaf8'), hex('#ffe4e6'), z > 0 ? 0 : 0.35), body: bellyOn(hex('#ffeeee'), hex('#ffffff')),
    ear: ['long', '#fffaf8', '#ffb7c5', 1], muz: ['puff', '#ffffff', 0.85], nose: '#ff8fa6', iris: '#b0566b', arm: '#fff5f4', paw: '#ffffff', tail: ['puff', () => hex('#ffffff')], teeth: true, whisker: '#f3d3d8',
  },
  panda: { // Bambu
    head(x, y, z) { const w = hex('#fffdfb'), k = hex('#3b3644'); return z > 0 ? mix(w, k, soft(oval(Math.abs(x), y, 0.42, -0.08, 0.21, 0.3, -0.5), 0.04)) : w; },
    body(x, y) { return mix(hex('#fffdfb'), hex('#3b3644'), soft(-(y - 0.34), 0.06)); },
    ear: ['round', '#3b3644', '#5a5366', 1], muz: ['blob', '#fffdfb', 0.72], nose: '#3b3644', iris: '#6b5a78', arm: '#3b3644', paw: '#3b3644', tail: ['stub', () => hex('#fffdfb')],
  },
  pinguin: { // Pingu
    head(x, y, z) { const b = hex('#4a6299'), w = hex('#ffffff'); if (z < 0) return b; const ax = Math.abs(x); return mix(b, w, soft(Math.min(oval(ax, y, 0.32, -0.06, 0.4, 0.5), oval(x, y, 0, -0.5, 0.6, 0.42)), 0.05)); },
    body: bellyOn(hex('#4a6299'), hex('#ffffff'), 0.74, 0.92, 0.02), ear: null, muz: ['beak', '#ffa838', 0.95], iris: '#4d6db5', arm: '#4a6299', paw: null, wing: true, foot: '#ffa838', tail: ['stub', () => hex('#4a6299')], tuft: '#4a6299',
  },
  rubah: { // Rubi
    head(x, y, z) { const c = hex('#ff8a3d'), w = hex('#fff8ef'); if (z < 0) return c; const ax = Math.abs(x);
      return mix(mix(c, w, soft(Math.min(oval(ax, y, 0.5, -0.5, 0.44, 0.42, 0.5), oval(x, y, 0, -0.75, 0.6, 0.38)), 0.05)), w, soft(oval(ax, y, 0.33, 0.38, 0.09, 0.065), 0.03)); },
    body: bellyOn(hex('#ff8a3d'), hex('#fff8ef')), ear: ['tri', '#ff8a3d', '#5b3230', 1.28], muz: ['snout', '#fff8ef', 0.9], nose: '#43292a', iris: '#b8651f', arm: '#ff8a3d', paw: '#5b3230', tail: ['bushy', (t) => (t > 0.72 ? hex('#fff8ef') : hex('#ff8a3d'))],
  },
  koala: { // Kolo
    head: (x, y, z) => mix(hex('#aebbd0'), hex('#dfe6f0'), z > 0 ? soft(oval(x, y, 0, -0.85, 0.55, 0.36), 0.1) : 0), body: bellyOn(hex('#aebbd0'), hex('#f7f9fd')),
    ear: ['fluff', '#aebbd0', '#f9e3e8', 1], muz: ['koala', '#4c4a5e', 1], nose: '#4c4a5e', iris: '#6a6f92', arm: '#aebbd0', paw: '#97a5bd', tail: ['stub', () => hex('#dfe6f0')],
  },
  babi: { // Pinky
    head: (x, y, z) => mix(hex('#ffc0cc'), hex('#ffadbd'), z > 0 ? soft(-(y - 0.3), 0.5) * 0.5 : 0.3), body: bellyOn(hex('#ffb9c7'), hex('#ffd9e0')),
    ear: ['fold', '#ffadbd', '#ff8fa6', 1], muz: ['pig', '#ff97ad', 1], iris: '#a34f68', arm: '#ffc0cc', paw: '#ff97ad', tail: ['spiral', () => hex('#ff97ad')],
  },
  harimau: { // Belang
    head(x, y, z) { let c = hex('#ffa63f'); const k = hex('#4f2f2a'), w = hex('#fff8ec'), ax = Math.abs(x);
      if (z > 0) { c = mix(c, w, soft(Math.min(oval(x, y, 0, -0.62, 0.56, 0.44), oval(ax, y, 0.36, 0.36, 0.17, 0.1)), 0.05));
        const st = Math.min(bar(ax, y, 0, 0.9, 0.0, 0.5, 0.07), bar(ax, y, 0.3, 0.78, 0.08, 0.62, 0.055), bar(ax, y, 1, 0.24, 0.68, 0.14, 0.075), bar(ax, y, 1, -0.06, 0.66, -0.08, 0.075), bar(ax, y, 0.98, -0.36, 0.68, -0.28, 0.065));
        return mix(c, k, soft(st, 0.03)); }
      const b = Math.abs(((y + 1) * 2.4) % 1 - 0.5); return mix(c, k, soft(b - 0.13, 0.04)); },
    body(x, y, z) { const c = hex('#ffa63f'), k = hex('#4f2f2a'), w = hex('#fff8ec'); const b = Math.abs((y * 2.3 + 10.2) % 1 - 0.5), side = soft(oval(x, y, 0, -0.1, 0.78, 1.4), 0.08);
      const base = mix(c, k, soft(b - 0.13, 0.04) * (z > 0 ? 1 - side : 1)); return z > 0 ? mix(base, w, soft(oval(x, y, 0, -0.05, 0.56, 0.78), 0.06)) : base; },
    ear: ['round', '#4f2f2a', '#fff8ec', 0.95], muz: ['puff', '#fff8ec', 1.2], nose: '#ff8b8b', iris: '#c98a1e', arm: '#ffa63f', paw: '#fff8ec', tail: ['long', (t) => ((t * 6) % 1 > 0.6 || t > 0.9 ? hex('#4f2f2a') : hex('#ffa63f'))],
  },
  singa: { // Leo
    head: (x, y, z) => mix(hex('#ffcf74'), hex('#fff3d6'), z > 0 ? soft(oval(x, y, 0, -0.65, 0.5, 0.4), 0.07) : 0), body: bellyOn(hex('#ffcf74'), hex('#fff3d6')),
    ear: ['round', '#ffcf74', '#f3a34f', 0.8], muz: ['puff', '#fff3d6', 1.15], nose: '#a8573f', iris: '#b8761f', arm: '#ffcf74', paw: '#ffcf74', tail: ['tuft', (t) => (t > 0.8 ? hex('#c9692b') : hex('#ffcf74'))], mane: ['#d9772f', '#b85a23'],
  },
  beruang: { // Salju
    head: (x, y, z) => mix(hex('#ffffff'), hex('#dcebf8'), z > 0 ? soft(-(y + 0.9), 0.5) * 0 : 0.35), body: bellyOn(hex('#eaf3fb'), hex('#ffffff')),
    ear: ['round', '#f4f9fe', '#bcd8ef', 0.85], muz: ['blob', '#ffffff', 0.86], nose: '#3f4a63', iris: '#4a6a94', arm: '#f1f7fd', paw: '#ffffff', tail: ['stub', () => hex('#ffffff')], scarf: ['#ff6f7d', '#ffd1d6'],
  },
  monyet: { // Momo
    head(x, y, z) { const c = hex('#96613f'), f = hex('#ffdcb8'), ax = Math.abs(x); return z > 0 ? mix(c, f, soft(Math.min(oval(ax, y, 0.32, -0.02, 0.4, 0.42), oval(x, y, 0, -0.5, 0.66, 0.42)), 0.04)) : c; },
    body: bellyOn(hex('#96613f'), hex('#ffdcb8')), ear: ['side', '#96613f', '#ffc49b', 1], muz: ['monkey', '#ffdcb8', 1], nose: '#7a4a33', iris: '#7b4a2b', arm: '#96613f', paw: '#ffdcb8', tail: ['long', () => hex('#96613f')], tuft: '#96613f',
  },
  gajah: { // Dumbo
    head: (x, y, z) => mix(hex('#aec6e6'), hex('#c6d8f0'), z > 0 ? soft(-(y - 0.45), 0.4) : 0), body: bellyOn(hex('#aec6e6'), hex('#d3e1f4')),
    ear: ['big', '#aec6e6', '#ffc3d0', 1], muz: ['trunk', '#aec6e6', 1], iris: '#4d6c9c', arm: '#aec6e6', paw: '#aec6e6', nail: '#f3f8ff', tail: ['thin', (t) => (t > 0.8 ? hex('#7d98bd') : hex('#aec6e6'))],
  },
  rusa: { // Rudi
    head(x, y, z) { const c = hex('#d1945c'), w = hex('#fff2de'), ax = Math.abs(x); if (z < 0) return c;
      let r = mix(c, w, soft(oval(x, y, 0, -0.66, 0.44, 0.36), 0.06)); const dots = Math.min(oval(ax, y, 0.16, 0.66, 0.05, 0.045), oval(x, y, 0, 0.5, 0.05, 0.045), oval(ax, y, 0.34, 0.54, 0.045, 0.04)); r = mix(r, w, soft(dots, 0.02)); return r; },
    body(x, y, z) { const c = hex('#d1945c'), w = hex('#fff2de'); if (z > 0) { const b = mix(c, w, soft(oval(x, y, 0, -0.05, 0.56, 0.78), 0.07)); return mix(b, w, soft(Math.min(oval(Math.abs(x), y, 0.8, 0.12, 0.06, 0.06), oval(Math.abs(x), y, 0.86, -0.22, 0.06, 0.06)), 0.03)); }
      const gx = ((x * 2.2 + 10) % 1) - 0.5, gy = ((y * 2.2 + 10) % 1) - 0.5; return mix(c, w, soft(Math.hypot(gx, gy) - 0.17, 0.05)); },
    ear: ['leaf', '#d1945c', '#ffd4bd', 1], muz: ['blob', '#fff2de', 0.86], nose: '#f2404f', shinyNose: true, iris: '#8a5a34', arm: '#d1945c', paw: '#6d4532', tail: ['puff', () => hex('#fff2de')], antler: '#8f6242',
  },
  landak: { // Duri
    head: (x, y, z) => mix(hex('#8a6550'), hex('#ffe6c9'), z > -0.15 ? soft(Math.max(oval(x, y, 0, -0.16, 0.94, 0.86), 0.02 - z), 0.05) : 0), body: bellyOn(hex('#8a6550'), hex('#ffe6c9'), 0.78, 0.92, 0),
    ear: ['round', '#d9a987', '#ffc9b8', 0.62], muz: ['snout', '#ffe6c9', 0.86], nose: '#43292a', iris: '#6d4a3a', arm: '#ffd9b5', paw: '#ffd9b5', tail: null, spikes: ['#8a6550', '#c79b7b'],
  },
  ayam: { // Mochi
    head: (x, y, z) => mix(hex('#ffdf5e'), hex('#ffe989'), z > 0 ? soft(oval(x, y, 0, -0.3, 0.8, 0.6), 0.4) : 0), body: bellyOn(hex('#ffdc55'), hex('#fff0a8')),
    ear: null, muz: ['beak', '#ff9a3c', 0.82], iris: '#a8651f', arm: '#ffd23e', paw: null, wing: true, foot: '#ff9a3c', tail: ['stub', () => hex('#ffd23e')], tuft: '#ffd23e',
  },
};

// ---------- Bentuk dasar ----------
const sg = (v) => (v < 0 ? -1 : 1);
// Bola "gembul": bola yang pipinya agak kotak dikit (n > 2), normalnya dihitung persis biar mulus
export function blob(rx, ry, rz, n = 2.2, seg = 40) {
  const g = new T.SphereGeometry(1, seg, Math.round(seg * 0.7)), p = g.attributes.position, nn = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 / (Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n) ** (1 / n), a = x * k, b = y * k, c = z * k;
    p.setXYZ(i, a * rx, b * ry, c * rz);
    const v = [sg(a) * Math.abs(a) ** (n - 1) / rx, sg(b) * Math.abs(b) ** (n - 1) / ry, sg(c) * Math.abs(c) ** (n - 1) / rz], l = Math.hypot(...v) || 1;
    nn.setXYZ(i, v[0] / l, v[1] / l, v[2] / l);
  }
  return g;
}
// Gambar corak ke tekstur bola
function paint(fn, n, W = 640, H = 320) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data;
  for (let j = 0, o = 0; j < H; j++) { const th = ((j + 0.5) / H) * Math.PI, st = Math.sin(th), ct = Math.cos(th);
    for (let i = 0; i < W; i++, o += 4) { const ph = ((i + 0.5) / W) * Math.PI * 2, a = -Math.cos(ph) * st, b = ct, e = Math.sin(ph) * st, k = 1 / (Math.abs(a) ** n + Math.abs(b) ** n + Math.abs(e) ** n) ** (1 / n), r = fn(a * k, b * k, e * k); d[o] = r[0]; d[o + 1] = r[1]; d[o + 2] = r[2]; d[o + 3] = 255; } }
  x.putImageData(im, 0, 0);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 4; return t;
}
// Tabung lentur: ketebalan & warna bisa beda di tiap titik (ekor, belalai)
export function tube(pts, rad, colFn, seg = 36, sides = 14) {
  const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), g = new T.TubeGeometry(curve, seg, 1, sides, false), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new T.Color();
  for (let i = 0; i <= seg; i++) { const t = i / seg, o = curve.getPointAt(t), cap = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - Math.min(t, 1 - t) * 14) ** 2)), r = rad(t) * Math.max(0.02, cap); if (colFn) { const h = colFn(t); c.setRGB(h[0] / 255, h[1] / 255, h[2] / 255, T.SRGBColorSpace); }
    for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; p.setXYZ(k, o.x + (p.getX(k) - o.x) * r, o.y + (p.getY(k) - o.y) * r, o.z + (p.getZ(k) - o.z) * r); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; } }
  if (colFn) g.setAttribute('color', new T.BufferAttribute(col, 3));
  g.computeVertexNormals(); return g;
}
// Kuping lancip yang ujungnya tumpul
export function cone(w, h, d) {
  const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new T.Vector2(w * (1 - t) ** 0.72 * (1 - 0.1 * Math.sin(t * Math.PI)), h * (1 - (1 - t) ** 1.35))); }
  const g = new T.LatheGeometry(pts, 24); g.scale(1, 1, d / w); g.computeVertexNormals(); return g;
}

// Bahan "boneka": halus, pinggirnya nyala tipis biar kesannya empuk
export function fur(opt = {}, rim = 0.32) {
  const m = new T.MeshStandardMaterial({ roughness: 0.82, metalness: 0, ...opt });
  m.onBeforeCompile = (s) => { s.uniforms.uRim = { value: rim }; m.userData.u = s.uniforms; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uRim;\nvoid main() {').replace('#include <opaque_fragment>', 'float rimF = pow(1.0 - saturate(dot(normalize(vNormal), normalize(vViewPosition))), 2.6);\noutgoingLight += (diffuseColor.rgb * 0.7 + 0.3) * rimF * uRim * dot(irradiance, vec3(0.12));\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'lq-fur';
  return m;
}
const col = (h) => new T.Color(h);
const mesh = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = true; return o; };

// Mata: gambar bola mata mengkilap (kilau besar kiri atas, kilau kecil kanan bawah, warna iris di bawah)
function eyeTex(iris) {
  const c = document.createElement('canvas'); c.width = 192; c.height = 224; const x = c.getContext('2d'), W = 192, H = 224;
  x.fillStyle = '#2b1b26'; x.fillRect(0, 0, W, H);
  const g = x.createRadialGradient(W / 2, H * 0.86, 6, W / 2, H * 0.72, H * 0.52); g.addColorStop(0, iris); g.addColorStop(0.55, iris + 'aa'); g.addColorStop(1, iris + '00'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#1c1019'; x.beginPath(); x.ellipse(W / 2, H * 0.5, W * 0.23, H * 0.25, 0, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.ellipse(W * 0.35, H * 0.3, W * 0.15, H * 0.145, -0.4, 0, 7); x.fill();
  x.globalAlpha = 0.92; x.beginPath(); x.ellipse(W * 0.67, H * 0.7, W * 0.075, H * 0.065, 0, 0, 7); x.fill();
  x.globalAlpha = 0.6; x.beginPath(); x.ellipse(W * 0.62, H * 0.25, W * 0.04, H * 0.035, 0, 0, 7); x.fill();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
function dotTex(rgb) { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), g = x.createRadialGradient(48, 48, 2, 48, 48, 47); g.addColorStop(0, `rgba(${rgb},.85)`); g.addColorStop(0.45, `rgba(${rgb},.55)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 96, 96); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }

// Noda tanah: beberapa cipratan nggak beraturan
function mudTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#7a5636'; for (const [a, b, r] of [[60, 64, 27], [40, 52, 17], [82, 74, 19], [58, 88, 15], [76, 44, 13], [24, 78, 7], [104, 52, 6], [98, 98, 5], [44, 24, 6], [22, 42, 4.5]]) { x.globalAlpha = r > 12 ? 0.9 : 0.8; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } x.globalAlpha = 0.35; x.fillStyle = '#4d331f'; for (const [a, b, r] of [[54, 62, 12], [84, 78, 8], [42, 50, 6]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }

// Titik di permukaan kepala / badan (x, y dalam satuan dunia, relatif ke tengahnya)
export const surf = (P, x, y) => { const n = P.n, v = Math.max(0, 1 - Math.abs(x / P.rx) ** n - Math.abs(y / P.ry) ** n), z = P.rz * v ** (1 / n); const a = [sg(x) * Math.abs(x / P.rx) ** (n - 1) / P.rx, sg(y) * Math.abs(y / P.ry) ** (n - 1) / P.ry, Math.abs(z / P.rz) ** (n - 1) / P.rz], l = Math.hypot(...a); return { z, nx: a[0] / l, ny: a[1] / l, nz: a[2] / l }; };
export function stick(o, P, x, y, off = 0) { const s = surf(P, x, y), z = new T.Vector3(s.nx, s.ny, s.nz), xx = new T.Vector3(0, 1, 0).cross(z).normalize(), yy = z.clone().cross(xx); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(xx, yy, z)); o.position.set(x + s.nx * off, y + s.ny * off, s.z + s.nz * off); return o; }
// Stiker tipis yang ngikutin lengkung permukaan (blush, noda)
function decal(P, cx, cy, w, h, m, off = 0.006) { const g = new T.PlaneGeometry(1, 1, 12, 12), p = g.attributes.position, nn = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = cx + p.getX(i) * w, y = cy + p.getY(i) * h, s = surf(P, x, y); p.setXYZ(i, x + s.nx * off, y + s.ny * off, s.z + s.nz * off); nn.setXYZ(i, s.nx, s.ny, s.nz); } const o = new T.Mesh(g, m); o.renderOrder = 2; return o; }

export const KINDS = Object.keys(S);

export const useThree = (three) => { T = three; };
export function buildPet(three, kind) {
  T = three;
  const D = S[kind] || S.kucing, root = new T.Group(), body = new T.Group(), head = new T.Group();
  root.add(body); body.add(head); head.position.y = HEAD.y;
  const F = (c, rim) => fur({ color: col(c) }, rim), eyeMats = [];
  // badan & kepala
  const torso = mesh(blob(BODY.rx, BODY.ry, BODY.rz, BODY.n, 40), fur({ map: paint(D.body, BODY.n, 384, 192) })); torso.position.y = BODY.y; body.add(torso);
  const skull = mesh(blob(HEAD.rx, HEAD.ry, HEAD.rz, HEAD.n, 56), fur({ map: paint(D.head, HEAD.n) })); head.add(skull);

  // kaki & tangan
  const feet = [], arms = [];
  for (const sd of [-1, 1]) {
    if (D.foot) { const f = new T.Group(), m = F(D.foot); for (const a of [-0.5, 0, 0.5]) { const t = mesh(blob(0.055, 0.04, 0.125, 2, 16), m); t.position.set(Math.sin(a) * 0.09, 0, Math.cos(a) * 0.09); t.rotation.y = a; f.add(t); } f.position.set(sd * 0.16, 0.035, 0.14); f.rotation.y = sd * 0.25; body.add(f); feet.push(f); }
    else { const f = new T.Group(), b = mesh(blob(0.135, 0.095, 0.175, 2.3, 26), F(D.paw || D.arm)); f.add(b); f.position.set(sd * 0.21, 0.09, 0.2); f.rotation.y = sd * 0.28; body.add(f); feet.push(f);
      if (D.nail) for (const a of [-1, 0, 1]) { const n = mesh(blob(0.032, 0.03, 0.02, 2, 12), F(D.nail)); n.position.set(a * 0.062, -0.01, 0.165 - Math.abs(a) * 0.022); f.add(n); } }
    const ar = new T.Group(); // poros di bahu
    if (D.wing) { const w = mesh(blob(0.07, 0.21, 0.13, 2.1, 26), F(D.arm)); w.position.set(sd * 0.03, -0.15, 0); ar.add(w); ar.position.set(sd * 0.365, 0.56, 0.02); ar.userData.rest = sd * 0.32; }
    else { const w = mesh(blob(0.098, 0.18, 0.105, 2.1, 26), F(D.arm)); w.position.y = -0.11; const pw = mesh(blob(0.092, 0.08, 0.095, 2.2, 22), F(D.paw || D.arm)); pw.position.set(0, -0.225, 0.012); ar.add(w, pw); ar.position.set(sd * 0.285, 0.52, 0.18); ar.rotation.x = -0.32; ar.userData.rest = sd * 0.2; }
    ar.rotation.z = ar.userData.rest; ar.userData.sd = sd; body.add(ar); arms.push(ar);
  }

  // kuping
  const ears = [];
  if (D.ear) { const [type, c1, c2, k] = D.ear;
    for (const sd of [-1, 1]) { const e = new T.Group(); let rz = 0;
      if (type === 'tri') { const o = mesh(cone(0.19 * k, 0.36 * k, 0.1), F(c1)), i = mesh(cone(0.125 * k, 0.26 * k, 0.05), F(c2)); i.position.set(0, 0.03, 0.066); i.castShadow = false; e.add(o, i); e.position.set(sd * 0.31, 0.33, 0.04); rz = -sd * 0.34; e.rotation.y = sd * 0.24; }
      if (type === 'round') { const o = mesh(blob(0.17 * k, 0.17 * k, 0.09, 2.1, 28), F(c1)), i = mesh(blob(0.108 * k, 0.108 * k, 0.04, 2.1, 22), F(c2)); o.position.y = 0.1 * k; i.position.set(0, 0.1 * k, 0.068); i.castShadow = false; e.add(o, i); e.position.set(sd * 0.36, 0.33, 0); rz = -sd * 0.5; e.rotation.y = sd * 0.2; }
      if (type === 'fluff') { const m = F(c1); for (const [x, y, r] of [[0, 0, 0.2], [0.12, 0.08, 0.13], [0.14, -0.06, 0.12], [0.02, 0.15, 0.12], [0.05, -0.15, 0.11]]) { const o = mesh(blob(r, r, r * 0.62, 2, 22), m); o.position.set(sd * x, y, 0); e.add(o); } const i = mesh(blob(0.125, 0.125, 0.06, 2, 22), F(c2)); i.position.set(sd * 0.02, 0, 0.09); e.add(i); e.position.set(sd * 0.53, 0.2, 0); rz = -sd * 0.1; e.rotation.y = -sd * 0.15; }
      if (type === 'long') { const o = mesh(blob(0.115, 0.33, 0.07, 2.1, 28), F(c1)), i = mesh(blob(0.066, 0.24, 0.035, 2.1, 22), F(c2)); o.position.y = 0.27; i.position.set(0, 0.27, 0.05); i.castShadow = false; e.add(o, i); e.position.set(sd * 0.19, 0.36, -0.02); rz = -sd * 0.2; }
      if (type === 'flop') { const o = mesh(blob(0.13, 0.25, 0.07, 2.1, 28), F(c1)); o.position.set(sd * 0.05, -0.17, 0); e.add(o); e.position.set(sd * 0.46, 0.27, 0.02); rz = sd * 0.3; e.rotation.y = sd * 0.35; }
      if (type === 'fold') { const o = mesh(cone(0.16, 0.24, 0.07), F(c1)), i = mesh(cone(0.1, 0.17, 0.035), F(c2)); i.position.set(0, 0.02, 0.045); e.add(o, i); e.position.set(sd * 0.33, 0.35, 0.08); rz = -sd * 0.42; e.rotation.x = 0.5; }
      if (type === 'side') { const o = mesh(blob(0.17, 0.18, 0.08, 2, 28), F(c1)), i = mesh(blob(0.11, 0.12, 0.04, 2, 22), F(c2)); i.position.set(sd * 0.01, 0, 0.058); i.castShadow = false; e.add(o, i); e.position.set(sd * 0.61, 0.02, 0); e.rotation.y = -sd * 0.12; }
      if (type === 'leaf') { const o = mesh(blob(0.18, 0.09, 0.055, 1.8, 26), F(c1)), i = mesh(blob(0.12, 0.05, 0.03, 1.8, 20), F(c2)); o.position.x = sd * 0.16; i.position.set(sd * 0.16, 0, 0.042); i.castShadow = false; e.add(o, i); e.position.set(sd * 0.45, 0.24, 0); rz = sd * 0.22; }
      if (type === 'big') { const o = mesh(blob(0.29, 0.33, 0.055, 2.1, 32), F(c1)), i = mesh(blob(0.21, 0.24, 0.03, 2.1, 26), F(c2)); o.position.x = sd * 0.22; i.position.set(sd * 0.23, -0.01, 0.042); i.castShadow = false; e.add(o, i); e.position.set(sd * 0.44, 0.08, -0.04); e.rotation.y = -sd * 0.28; }
      e.rotation.z = rz; e.userData = { rz, sd, type }; head.add(e); ears.push(e); } }

  // moncong, hidung, mulut
  const face = new T.Group(); head.add(face);
  const noseM = D.nose && new T.MeshStandardMaterial({ color: col(D.nose), roughness: D.shinyNose ? 0.2 : 0.38, ...(D.shinyNose ? { emissive: col(D.nose), emissiveIntensity: 0.25 } : {}) });
  const line = new T.MeshStandardMaterial({ color: col('#4a2b30'), roughness: 0.6 }), mouthM = new T.MeshStandardMaterial({ color: col('#8c2f45'), roughness: 0.7 }), tongueM = new T.MeshStandardMaterial({ color: col('#ff8ba0'), roughness: 0.5 });
  const [mz, mc, mk] = D.muz, front = (y) => surf(HEAD, 0, y).z;
  let mouthAt = [0, -0.215, front(-0.215) + 0.02], jaw = null, trunk = null, smile = true, noseAt = null, noseG = null;
  if (mz === 'puff') { const m = F(mc); for (const sd of [-1, 1]) { const o = mesh(blob(0.105 * mk, 0.08 * mk, 0.075 * mk, 2, 26), m); o.position.set(sd * 0.078 * mk, -0.17, front(-0.17) + 0.005); face.add(o); } const ch = mesh(blob(0.075 * mk, 0.05 * mk, 0.05, 2, 20), m); ch.position.set(0, -0.235, front(-0.235) + 0.012); face.add(ch); noseG = blob(0.046 * mk, 0.032 * mk, 0.03, 2, 18); noseAt = [0, -0.118, front(-0.12) + 0.066 * mk]; mouthAt = [0, -0.19, front(-0.19) + 0.078 * mk]; }
  if (mz === 'blob') { const o = mesh(blob(0.2 * mk, 0.145 * mk, 0.15 * mk, 2.1, 30), F(mc)); o.position.set(0, -0.17, front(-0.17) - 0.005); face.add(o); noseG = blob(0.068 * mk, 0.048 * mk, 0.04, 2.1, 20); noseAt = [0, -0.105, front(-0.17) + 0.128 * mk]; mouthAt = [0, -0.2, front(-0.17) + 0.138 * mk]; }
  if (mz === 'snout') { const g = blob(0.17 * mk, 0.12 * mk, 0.24 * mk, 1.9, 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = Math.max(0, p.getZ(i) / (0.24 * mk)); p.setX(i, p.getX(i) * (1 - 0.35 * t)); p.setY(i, p.getY(i) * (1 - 0.2 * t) + 0.02 * t); } g.computeVertexNormals(); const o = mesh(g, F(mc)); o.position.set(0, -0.17, front(-0.17) - 0.03); face.add(o); noseG = blob(0.05 * mk, 0.04 * mk, 0.036, 2, 18); noseAt = [0, -0.128, front(-0.17) + 0.2 * mk]; mouthAt = [0, -0.232, front(-0.17) + 0.118 * mk]; }
  if (mz === 'monkey') { const o = mesh(blob(0.29, 0.17, 0.1, 2.2, 30), F(mc)); o.position.set(0, -0.19, front(-0.19) - 0.02); face.add(o); const nm = new T.MeshStandardMaterial({ color: col(D.nose), roughness: 0.6 }); for (const sd of [-1, 1]) { const n = mesh(blob(0.016, 0.012, 0.01, 2, 12), nm); n.position.set(sd * 0.032, -0.125, front(-0.19) + 0.068); face.add(n); } mouthAt = [0, -0.21, front(-0.19) + 0.078]; }
  if (mz === 'koala') { const o = mesh(blob(0.095, 0.14, 0.075, 2.2, 28), new T.MeshStandardMaterial({ color: col(mc), roughness: 0.35 })); o.position.set(0, -0.085, front(-0.09) + 0.03); face.add(o); mouthAt = [0, -0.262, front(-0.262) + 0.012]; }
  if (mz === 'pig') { const m = F(mc), o = mesh(blob(0.15, 0.108, 0.09, 2.6, 30), m); o.position.set(0, -0.12, front(-0.12) + 0.035); face.add(o); const nm = F('#d9607c'); for (const sd of [-1, 1]) { const n = mesh(blob(0.021, 0.034, 0.016, 2, 14), nm); n.position.set(sd * 0.05, -0.118, front(-0.12) + 0.118); face.add(n); } mouthAt = [0, -0.265, front(-0.265) + 0.012]; }
  if (mz === 'beak') { smile = false; const m = new T.MeshStandardMaterial({ color: col(mc), roughness: 0.45 }); const up = mesh(blob(0.12 * mk, 0.055 * mk, 0.12 * mk, 1.8, 26), m), lo = mesh(blob(0.095 * mk, 0.04 * mk, 0.09 * mk, 1.8, 24), new T.MeshStandardMaterial({ color: col(mc).multiplyScalar(0.86), roughness: 0.5 })); up.position.set(0, -0.12, front(-0.12) + 0.03); jaw = new T.Group(); lo.position.set(0, -0.012, 0.05); jaw.add(lo); jaw.position.set(0, -0.145, front(-0.14) - 0.02); face.add(up, jaw); mouthAt = [0, -0.14, front(-0.14) + 0.06]; }
  if (mz === 'trunk') { trunk = new T.Group(); const z0 = front(-0.1); const t = mesh(tube([[0, 0.02, -0.04], [0, -0.05, 0.13], [0, -0.17, 0.2], [0, -0.28, 0.2], [0, -0.35, 0.28], [0, -0.32, 0.38]], (k) => 0.118 - 0.058 * k - (Math.sin(k * 70) > 0.75 ? 0.004 : 0), () => hex(mc), 44, 18), fur({ vertexColors: true })); const tip = mesh(blob(0.04, 0.04, 0.02, 2, 14), F('#ffb5c4')); tip.position.set(0, -0.315, 0.392); tip.rotation.x = -0.5; trunk.add(t, tip); trunk.position.set(0, -0.06, z0 - 0.02); face.add(trunk); smile = false; mouthAt = [0, -0.27, front(-0.27) + 0.004]; }
  if (noseAt) { const o = mesh(noseG, noseM); o.position.set(...noseAt); o.castShadow = false; face.add(o); const sh = new T.Mesh(new T.SphereGeometry(0.011, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })); sh.position.set(noseAt[0] - 0.014, noseAt[1] + 0.016, noseAt[2] + 0.03); face.add(sh); }
  const mouth = new T.Group(); mouth.position.set(...mouthAt); face.add(mouth);
  const lips = new T.Group(); mouth.add(lips);
  if (smile) for (const sd of [-1, 1]) { const a = new T.Mesh(new T.TorusGeometry(0.036, 0.0085, 8, 16, Math.PI * 0.9), line); a.rotation.z = Math.PI + 0.16; a.position.set(sd * 0.036, 0.004, 0); lips.add(a); }
  const open = new T.Group(); { const o = new T.Mesh(blob(0.062, 0.07, 0.03, 2, 22), mouthM), g = new T.Mesh(blob(0.044, 0.034, 0.024, 2, 18), tongueM); g.position.set(0, -0.034, 0.014); open.add(o, g); open.position.y = -0.045; open.scale.setScalar(0.001); if (!jaw) mouth.add(open); }
  if (D.teeth) { const t = new T.Mesh(blob(0.024, 0.026, 0.01, 3, 14), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })); t.position.set(0, -0.034, 0.004); mouth.add(t); }
  if (D.tongue) { const t = new T.Mesh(blob(0.034, 0.046, 0.016, 2.2, 16), tongueM); t.position.set(0, -0.062, -0.004); t.rotation.x = 0.2; lips.add(t); }

  // mata (4 bentuk, ditukar-tukar)
  const eyes = []; const map = eyeTex(D.iris), ex = mz === 'monkey' ? 0.185 : 0.222, ey = -0.035;
  for (const sd of [-1, 1]) {
    const g = stick(new T.Group(), HEAD, sd * ex, ey, 0); g.rotateZ(-sd * 0.13); head.add(g); // sudut luar turun dikit → kesannya polos
    const eg = blob(0.099, 0.12, 0.036, 2.05, 30), p = eg.attributes.position, uv = eg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.198 + 0.5, p.getY(i) / 0.24 + 0.5);
    const em = new T.MeshBasicMaterial({ map }), on = new T.Mesh(eg, em); eyeMats.push(em); on.position.z = 0.004;
    const lid = kind === 'panda' ? new T.MeshStandardMaterial({ color: col('#f4e9f2'), roughness: 0.6 }) : line;
    const joy = new T.Mesh(new T.TorusGeometry(0.075, 0.0165, 8, 22, Math.PI * 0.86), lid); joy.rotation.z = Math.PI * 0.07; joy.position.set(0, -0.034, 0.012);
    const shut = new T.Mesh(new T.TorusGeometry(0.078, 0.0145, 8, 22, Math.PI * 0.78), lid); shut.rotation.z = Math.PI * 1.11; shut.position.set(0, 0.034, 0.012);
    const brow = new T.Mesh(new T.CapsuleGeometry(0.011, 0.065, 4, 8), lid); brow.rotation.z = Math.PI / 2 - sd * 0.5; brow.position.set(-sd * 0.012, 0.172, 0.008);
    joy.visible = shut.visible = brow.visible = false; g.add(on, joy, shut, brow); eyes.push({ g, on, joy, shut, brow, sd });
  }
  // pipi merah
  const blush = new T.MeshBasicMaterial({ map: dotTex('255,120,140'), transparent: true, opacity: 0.62, depthWrite: false }); for (const sd of [-1, 1]) head.add(decal(HEAD, sd * 0.365, -0.165, 0.2, 0.13, blush, 0.008));
  // kumis
  if (D.whisker) { const m = new T.MeshBasicMaterial({ color: col(D.whisker), transparent: true, opacity: 0.9 }); for (const sd of [-1, 1]) for (const k of [0, 1]) { const w = new T.Mesh(new T.CapsuleGeometry(0.0045, 0.17, 3, 6), m); w.position.set(sd * 0.36, -0.13 - k * 0.07, HEAD.rz * 0.86); w.rotation.set(0, sd * 0.75, Math.PI / 2 + sd * (0.12 - k * 0.24)); head.add(w); } }

  // ekor
  const tail = new T.Group(); tail.position.set(0, 0.24, -0.27); body.add(tail);
  if (D.tail) { const [tt, cf] = D.tail, vm = fur({ vertexColors: true });
    if (tt === 'long') tail.add(mesh(tube([[0, 0, 0], [0.16, -0.04, -0.12], [0.4, 0.04, -0.1], [0.52, 0.28, -0.04], [0.47, 0.52, -0.02], [0.58, 0.66, 0]], () => 0.062, cf), vm));
    if (tt === 'tuft') { tail.add(mesh(tube([[0, 0, 0], [0.18, -0.06, -0.1], [0.42, 0, -0.08], [0.55, 0.2, -0.02], [0.55, 0.36, 0]], (t) => 0.045, cf), vm)); const o = mesh(blob(0.09, 0.13, 0.09, 1.8, 22), F('#c9692b')); o.position.set(0.55, 0.42, 0); tail.add(o); }
    if (tt === 'thin') { tail.add(mesh(tube([[0, 0, 0], [0.2, -0.02, -0.08], [0.4, -0.04, -0.04], [0.5, 0.06, 0]], () => 0.026, cf), vm)); }
    if (tt === 'bushy') tail.add(mesh(tube([[0, 0, 0], [0.2, -0.08, -0.12], [0.46, 0.02, -0.1], [0.58, 0.28, -0.04], [0.54, 0.56, 0]], (t) => 0.05 + 0.125 * Math.sin(Math.min(1, t * 1.12) * Math.PI) ** 0.8, cf, 40, 18), vm));
    if (tt === 'curl') tail.add(mesh(tube([[0, 0.02, 0], [0.18, 0.06, -0.1], [0.36, 0.2, -0.08], [0.38, 0.4, -0.02], [0.24, 0.42, 0.02]], (t) => 0.085 - 0.03 * t, cf), vm));
    if (tt === 'spiral') { const pts = []; for (let i = 0; i <= 14; i++) { const a = i * 0.75; pts.push([0.22 + i * 0.014, 0.1 + Math.sin(a) * 0.062, -0.06 + Math.cos(a) * 0.062]); } tail.add(mesh(tube([[0.1, 0.06, 0.02], ...pts], () => 0.024, cf, 60, 10), vm)); }
    if (tt === 'puff') { const m = F('#ffffff'); m.color.setRGB(...cf(0).map((v) => v / 255), T.SRGBColorSpace); const o = mesh(blob(0.13, 0.13, 0.12, 2, 24), m); o.position.set(0.05, -0.02, -0.08); tail.add(o); }
    if (tt === 'stub') { const m = F('#ffffff'); m.color.setRGB(...cf(0).map((v) => v / 255), T.SRGBColorSpace); const o = mesh(blob(0.08, 0.075, 0.08, 2, 20), m); o.position.set(0, -0.02, -0.06); tail.add(o); } }

  // tambahan khas
  if (D.mane) { const [a, b] = D.mane.map((c) => F(c)); for (let i = 0; i < 15; i++) { const t = (i / 15) * Math.PI * 2; const o = mesh(blob(0.17, 0.17, 0.15, 2, 20), i % 2 ? a : b); o.position.set(Math.sin(t) * 0.55, Math.cos(t) * 0.48 + 0.0, -0.04 - (i % 2) * 0.05); head.add(o); } for (let i = 0; i < 11; i++) { const t = (i / 11) * Math.PI * 2; const o = mesh(blob(0.19, 0.19, 0.17, 2, 18), i % 2 ? b : a); o.position.set(Math.sin(t) * 0.4, Math.cos(t) * 0.36, -0.28); head.add(o); } const back = mesh(blob(0.42, 0.4, 0.26, 2, 24), b); back.position.z = -0.3; head.add(back); }
  if (D.tuft) { const m = F(D.tuft); for (const [x, y, r, rz] of [[0, 0.09, 0.05, 0], [-0.055, 0.06, 0.042, 0.55], [0.055, 0.065, 0.042, -0.55]]) { const o = mesh(blob(r * 0.7, r * 2, r * 0.7, 1.9, 16), m); o.position.set(x, HEAD.ry + y - 0.03, 0.02); o.rotation.z = rz; head.add(o); } }
  if (D.antler) { const m = F(D.antler); for (const sd of [-1, 1]) { const g = new T.Group(); g.add(mesh(tube([[0, 0, 0], [0.05, 0.12, 0], [0.04, 0.25, 0], [0.1, 0.36, 0]], (t) => 0.036 - 0.01 * t, null, 20, 10), m), mesh(tube([[0.045, 0.14, 0], [0.13, 0.19, 0.01], [0.17, 0.27, 0.01]], (t) => 0.028 - 0.008 * t, null, 14, 10), m)); g.scale.x = sd; g.position.set(sd * 0.19, 0.4, 0); head.add(g); } }
  if (D.scarf) { const [a, b] = D.scarf, r = mesh(new T.TorusGeometry(0.31, 0.075, 14, 40), F(a)); r.rotation.x = Math.PI / 2; r.position.y = 0.55; r.scale.set(1.06, 1, 1); body.add(r); const e = mesh(blob(0.075, 0.15, 0.035, 3, 18), F(a)); e.position.set(0.17, 0.41, 0.35); e.rotation.set(-0.12, 0.3, 0.12); const f = mesh(blob(0.078, 0.02, 0.037, 3, 14), F(b)); f.position.set(0.158, 0.31, 0.362); f.rotation.copy(e.rotation); body.add(e, f); }
  if (D.spikes) { // duri: kerucut tersebar rata di belakang kepala & punggung
    const [a, b] = D.spikes.map((c) => col(c)), one = new T.ConeGeometry(0.058, 0.2, 7), add = (P, par, n0, zmax, k) => { const im = new T.InstancedMesh(one, fur({ color: 0xffffff }), n0), M = new T.Matrix4(), Q = new T.Quaternion(), up = new T.Vector3(0, 1, 0); let c = 0;
      for (let i = 0; i < n0; i++) { const y = 1 - (2 * (i + 0.5)) / n0, r = Math.sqrt(1 - y * y), f = i * 2.39996, d = new T.Vector3(Math.cos(f) * r, y, Math.sin(f) * r); if (d.z > zmax + Math.max(0, d.y) * 0.5 || (P === BODY && d.y < -0.55)) continue; const pos = new T.Vector3(d.x * P.rx, d.y * P.ry, d.z * P.rz).multiplyScalar(1.05); Q.setFromUnitVectors(up, d.clone().add(new T.Vector3(0, 0.12, -0.32)).normalize()); M.compose(pos, Q, new T.Vector3(1, k, 1)); im.setMatrixAt(c, M); im.setColorAt(c, i % 3 ? a : b); c++; }
      im.count = c; im.castShadow = true; par.add(im); return im; };
    add(HEAD, head, 260, 0.12, 1); const s = add(BODY, body, 150, -0.05, 0.9); s.position.y = BODY.y; }

  // noda (keliatan kalau lama nggak mandi)
  const dirtM = new T.MeshBasicMaterial({ map: mudTex(), transparent: true, opacity: 0, depthWrite: false }), dirt = new T.Group();
  for (const [x, y, w, h] of [[-0.3, 0.17, 0.17, 0.13], [0.36, 0.07, 0.13, 0.12], [0.1, 0.3, 0.12, 0.09], [-0.4, -0.05, 0.1, 0.1]]) dirt.add(decal(HEAD, x, y, w, h, dirtM, 0.01)); dirt.visible = false; head.add(dirt);
  const dirtB = new T.Group(); for (const [x, y, w, h] of [[0.12, -0.05, 0.2, 0.16], [-0.16, 0.1, 0.13, 0.12]]) dirtB.add(decal(BODY, x, y, w, h, dirtM, 0.012)); dirtB.position.y = BODY.y; dirtB.visible = false; body.add(dirtB);

  let mood = 'open';
  return {
    root, body, head, torso, arms, feet, ears, tail, trunk, kind,
    eyes(m) { if (m === mood) return; mood = m; for (const e of eyes) { e.on.visible = m === 'open' || m === 'sad'; e.joy.visible = m === 'joy'; e.shut.visible = m === 'shut'; e.brow.visible = m === 'sad'; } },
    get mood() { return mood; },
    blink(v) { for (const e of eyes) e.on.scale.y = Math.max(0.07, 1 - v); }, // 0 = melek, 1 = merem
    look(x, y) { for (const e of eyes) e.on.position.set(x * 0.014, y * 0.012, 0.004); },
    mouth(v) { if (jaw) jaw.rotation.x = v * 0.55; else { open.scale.setScalar(Math.max(0.001, v)); open.visible = v > 0.04; lips.visible = v < 0.3; } },
    dirt(v) { dirtM.opacity = v; dirt.visible = dirtB.visible = v > 0.02; },
    dim(v) { for (const m of eyeMats) m.color.setScalar(v); blush.opacity = 0.62 * v; },
    dispose() { root.traverse((o) => { o.geometry?.dispose?.(); if (o.material) { o.material.map?.dispose?.(); o.material.dispose?.(); } }); },
  };
}
