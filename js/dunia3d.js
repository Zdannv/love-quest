// Dunia bareng buat game 3D: langit & lampu, pohon/awan/bukit, penonton, lampu hias, orang yang bisa digerakin, papan nyawa.
// game3d.js = mesinnya (kamera, efek, bentuk orang). File ini = isi dunianya, biar semua game gayanya satu keluarga.
import { three, stage3D, buildOrang, blot, faceTex, blob, tube, fur, rbox, kit, cv, tex, heart2d, lerpHex, clamp, makeFx3D } from './game3d.js';
import { heartShape } from './pet-room.js';
import { fxSrc } from './fx.js';
import { esc } from './util.js';
import { getFace, getChars, getNames } from './personal.js';
export { three, buildOrang, blot, faceTex, blob, tube, fur, rbox, kit, cv, tex, heart2d, lerpHex, clamp, makeFx3D, heartShape };

const { sin, cos, abs, min, max, PI, exp } = Math;
export const warna = () => getComputedStyle(document.documentElement).getPropertyValue('--pink').trim() || '#9a68e6'; // warna tema (ungu)
export const acak = (i) => { const h = sin(i * 127.1 + 311.7) * 43758.5453; return h - Math.floor(h); }; // acak tapi selalu sama
const putar = (d) => { d %= PI * 2; return d > PI ? d - PI * 2 : d < -PI ? d + PI * 2 : d; };

// ---------- Langit & lampu ----------
export const SUASANA = {
  siang: { sky: ['#62bdfb', '#a9defd', '#e9f8ff'], hemi: ['#f6fcff', '#c9dfb4', 1.9], sun: ['#fff0cf', 2.3], fog: '#d5f0ff' },
  sore: { sky: ['#7d86f0', '#f7a98f', '#ffe0a6'], hemi: ['#fff0ea', '#cdb0d8', 1.85], sun: ['#ffd3a0', 2.3], fog: '#fbc9a4' },
  malam: { sky: ['#2b2672', '#5b4bab', '#a98be0'], hemi: ['#e6dcff', '#8f7cc4', 1.75], sun: ['#d9ccff', 1.7], fog: '#8d74cf' },
  dalam: { sky: ['#e9defb', '#dccbf6', '#cdb8f0'], hemi: ['#fff6f8', '#d9c3d9', 1.95], sun: ['#ffeed8', 2.1], fog: '#dccbf6' },
};
export function dunia(host, { suasana = 'siang', langit, pitch = 20, fov = 26, sun = [-4.5, 11, 6.5], area = [-7, 7, 8, -7.5], fog, jauh = 26 } = {}) {
  const T = three(), U = SUASANA[suasana], S = stage3D(host, { fov, pitch, bg: U.fog }), scene = S.scene;
  const sky = langit || U.sky, [c, x] = cv(4, 256), g = x.createLinearGradient(0, 0, 0, 256); sky.forEach((k, i) => g.addColorStop(i / (sky.length - 1), k)); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const bg = new T.CanvasTexture(c); bg.colorSpace = T.SRGBColorSpace; scene.background = bg; if (fog) scene.fog = new T.Fog(fog.warna || U.fog, fog.dari, fog.sampai);
  host.closest('#screen-game')?.style.setProperty('--g3bg', sky[0]); // warna di belakang papan judul ikut langitnya
  const hemi = new T.HemisphereLight(...U.hemi), L = new T.DirectionalLight(...U.sun); L.position.set(...sun); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); Object.assign(L.shadow.camera, { left: area[0], right: area[1], top: area[2], bottom: area[3], near: 1, far: jauh }); L.shadow.radius = 4; L.shadow.bias = -0.0006; L.shadow.normalBias = 0.04; scene.add(hemi, L, L.target);
  S.langit = (cols) => { const q = x.createLinearGradient(0, 0, 0, 256); cols.forEach((k, i) => q.addColorStop(i / (cols.length - 1), k)); x.fillStyle = q; x.fillRect(0, 0, 4, 256); bg.needsUpdate = true; host.closest('#screen-game')?.style.setProperty('--g3bg', cols[0]); };
  const end = S.destroy; S.destroy = () => { end(); bg.dispose(); };
  return Object.assign(S, { T, hemi, sun: L, main: warna() });
}
/** pasang ruang kosong kamera: atas (papan) & bawah (tombol) */
export function ruang(S, wrap, atas, bawah, extra = 8) {
  const b = wrap.getBoundingClientRect(), low = min(...[...wrap.querySelectorAll(bawah || '.x')].filter((e) => e.offsetHeight).map((e) => e.getBoundingClientRect().top), b.bottom);
  S.pad.top = (atas ? atas.offsetHeight : 0) + extra; S.pad.bottom = b.bottom - low + 4; S.resize();
}

// ---------- Hiasan (ditumpuk ke satu kit biar enteng) ----------
export const awan = (K, x, y, z, s = 1, c = '#ffffff') => { for (const [a, b, r] of [[0, 0, 0.62], [-0.62, -0.1, 0.44], [0.64, -0.08, 0.48], [0.25, 0.22, 0.46], [-0.3, 0.16, 0.42], [1.05, -0.2, 0.28], [-1.02, -0.2, 0.28]]) K.add(blob(r, r * 0.82, r * 0.75, 2, 12), c, x + a * s, y + b * s, z, 0, 0, 0, s); };
export const DAUN = { hijau: ['#63c983', '#7bd998', '#52b573'], sakura: ['#ffb9d2', '#ffd0e0', '#ff9fc0'], ungu: ['#b79bf0', '#cdb6fa', '#9f80e4'], kuning: ['#ffd166', '#ffe08c', '#f7b84b'], malam: ['#4b8f86', '#5ba597', '#3d7a78'] };
export function pohon(K, x, y, z, s = 1, d = 'hijau', batang = '#a8754d') {
  const c = DAUN[d]; K.add(tube([[x, y, z], [x + 0.05 * s, y + 0.7 * s, z], [x, y + 1.3 * s, z]], (t) => (0.17 - t * 0.05) * s, null, 6, 8), batang);
  [[0, 1.75, 0, 0.78], [-0.52, 1.42, 0.1, 0.5], [0.55, 1.46, 0.05, 0.52], [0.18, 2.2, -0.1, 0.5], [-0.24, 1.98, 0.3, 0.42]].forEach(([a, b, e, r], i) => K.add(blob(r, r * 0.92, r, 2, 14), c[i % 3], x + a * s, y + b * s, z + e * s, 0, 0, 0, s));
}
export function cemara(K, x, y, z, s = 1, c = '#4fb38a') { K.add(new (three().CylinderGeometry)(0.13, 0.16, 0.5, 8), '#a8754d', x, y + 0.25 * s, z, 0, 0, 0, s); for (let i = 0; i < 3; i++) K.add(new (three().ConeGeometry)(0.78 - i * 0.17, 0.95, 14), lerpHex(c, '#ffffff', i * 0.12), x, y + (0.85 + i * 0.5) * s, z, 0, 0, 0, s); }
export const semak = (K, x, y, z, s = 1, d = 'hijau') => DAUN[d].forEach((c, i) => K.add(blob(0.4, 0.34, 0.36, 2.1, 12), c, x + (i - 1) * 0.42 * s, y + (i === 1 ? 0.3 : 0.22) * s, z + (i === 1 ? 0 : 0.08) * s, 0, 0, 0, s));
export const bukit = (K, x, y, z, rx, ry, rz, c) => K.add(blob(rx, ry, rz, 2, 26), c, x, y, z);
export function bunga(K, x, y, z, s = 1, c = '#ff9fc0') { K.add(blob(0.015, 0.1, 0.015, 2, 5), '#58b874', x, y + 0.08 * s, z, 0, 0, 0, s); for (let i = 0; i < 5; i++) K.add(blob(0.055, 0.03, 0.055, 2, 7), c, x + cos(i * 1.257) * 0.07 * s, y + 0.19 * s, z + sin(i * 1.257) * 0.07 * s, 0, 0, 0, s); K.add(blob(0.04, 0.035, 0.04, 2, 7), '#ffd84d', x, y + 0.205 * s, z, 0, 0, 0, s); }
export function pagar(K, x0, x1, y, z, c = '#fffdfb', h = 0.55) { const n = Math.round(abs(x1 - x0) / 0.34); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; K.add(rbox(0.15, h, 0.07, 0.05, 2), c, x, y + h / 2, z); } for (const q of [0.32, 0.7]) K.add(rbox(abs(x1 - x0) + 0.2, 0.08, 0.05, 0.02, 1), c, (x0 + x1) / 2, y + h * q, z - 0.04); }
export function lampion(K, x, y, z, s = 1, c = '#ff7a7a') { K.add(blob(0.3, 0.27, 0.3, 2.2, 16), c, x, y, z, 0, 0, 0, s).add(rbox(0.26, 0.07, 0.26, 0.03, 1), '#ffd166', x, y + 0.27 * s, z, 0, 0, 0, s).add(rbox(0.26, 0.07, 0.26, 0.03, 1), '#ffd166', x, y - 0.27 * s, z, 0, 0, 0, s).add(blob(0.03, 0.13, 0.03, 2, 6), '#ffd166', x, y - 0.42 * s, z, 0, 0, 0, s); }
export const hatiGeo = (s = 0.3, d = 0.16) => { const T = three(), g = new T.ExtrudeGeometry(heartShape(s), { depth: d, bevelEnabled: true, bevelSize: s * 0.16, bevelThickness: s * 0.2, bevelSegments: 4, curveSegments: 12 }); g.translate(0, 0, -d / 2); return g; };
export const bintangGeo = (R = 0.3, d = 0.1) => { const T = three(), s = new T.Shape(); for (let k = 0; k < 10; k++) { const q = (k * PI) / 5 + PI / 2, r = k % 2 ? R * 0.52 : R; k ? s.lineTo(cos(q) * r, sin(q) * r) : s.moveTo(cos(q) * r, sin(q) * r); } const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: R * 0.1, bevelThickness: R * 0.12, bevelSegments: 3 }); g.translate(0, 0, -d / 2); return g; };

/** lampu tumblr melengkung + cahayanya */
export function lampuHias(scene, a, b, n = 14, sag = 0.5, cols = ['#ffe08a', '#ffb3c9', '#b9e3ff', '#d4f5c9'], besar = 1) {
  const T = three(), A = new T.Vector3(...a), B = new T.Vector3(...b), pt = (u) => { const p = A.clone().lerp(B, u); p.y -= sin(u * PI) * sag; return p; };
  scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => pt(i / 12))), 30, 0.016 * besar, 5), new T.MeshStandardMaterial({ color: '#7d69a8' })));
  const I = new T.InstancedMesh(blob(0.09 * besar, 0.12 * besar, 0.09 * besar, 2, 10), new T.MeshBasicMaterial({ color: '#ffffff' }), n), M = new T.Matrix4(), C = new T.Color(), P = [];
  for (let i = 0; i < n; i++) { const p = pt((i + 0.5) / n); I.setMatrixAt(i, M.makeTranslation(p.x, p.y - 0.1 * besar, p.z)); I.setColorAt(i, C.set(cols[i % cols.length])); P.push(new T.Vector3(p.x, p.y - 0.1 * besar, p.z + 0.05)); } scene.add(I);
  const [hc, hx] = cv(64, 64), g = hx.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(255,225,170,.9)'); g.addColorStop(1, 'rgba(255,225,170,0)'); hx.fillStyle = g; hx.fillRect(0, 0, 64, 64);
  scene.add(new T.Points(new T.BufferGeometry().setFromPoints(P), new T.PointsMaterial({ map: tex(hc), size: 0.95 * besar, transparent: true, opacity: 0.65, depthWrite: false, blending: T.AdditiveBlending })));
}
/** bendera segitiga warna-warni */
export function bendera(scene, a, b, n = 12, sag = 0.5, cols = ['#9a68e6', '#ffd166', '#6db0f7', '#7ddcae', '#ff9f7a'], s = 1) {
  const T = three(), A = new T.Vector3(...a), B = new T.Vector3(...b), pt = (u) => { const p = A.clone().lerp(B, u); p.y -= sin(u * PI) * sag; return p; }, P = [], C = [], k = new T.Color();
  for (let i = 0; i < n; i++) { const p = pt((i + 0.12) / n), q = pt((i + 0.88) / n); k.set(cols[i % cols.length]); P.push(p.x, p.y, p.z, (p.x + q.x) / 2, (p.y + q.y) / 2 - 0.42 * s, p.z + 0.04, q.x, q.y, q.z); for (let j = 0; j < 3; j++) C.push(k.r, k.g, k.b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); scene.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })), new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => pt(i / 12))), 30, 0.018 * s, 5), new T.MeshStandardMaterial({ color: '#ffffff' })));
}
/** penonton bulat lucu yang loncat-loncat. kursi: [[x,y,z,s?]…] */
export function penonton(scene, kursi, cols = ['#ffb38a', '#ffd166', '#8fd0ff', '#ffffff', '#b9f0d2', '#c9aef7', '#ff9fb8']) {
  const T = three(), n = kursi.length, K = kit().add(blob(0.36, 0.42, 0.34, 2.2, 14), '#ffffff', 0, 0.4, 0), E = kit(); for (const s of [-1, 1]) { K.add(blob(0.12, 0.13, 0.08, 2, 8), '#ffffff', s * 0.24, 0.8, 0); E.add(blob(0.045, 0.06, 0.03, 2, 7), '#3a2550', s * 0.13, 0.52, 0.32).add(blob(0.05, 0.03, 0.02, 2, 6), '#ff9fb0', s * 0.23, 0.41, 0.3); } E.add(blob(0.05, 0.035, 0.03, 2, 7), '#7a3550', 0, 0.4, 0.34);
  const a = K.mesh(0.3), e = E.mesh(0), B = new T.InstancedMesh(a.geometry, a.material, n), F = new T.InstancedMesh(e.geometry, e.material, n), M = new T.Matrix4(), C = new T.Color(), Q = new T.Quaternion(), V = new T.Vector3(), Z = new T.Vector3(), X = new T.Euler(); a.material.vertexColors = false;
  kursi.forEach((_, i) => B.setColorAt(i, C.set(cols[Math.floor(acak(i + 3) * cols.length)]))); B.frustumCulled = F.frustumCulled = false; const grup = new T.Group(); grup.add(B, F); scene.add(grup); let tick = 0;
  const S = { ramai: 0, grup, update(t, dt = 0.016) { S.ramai = max(0, S.ramai - dt * 0.45); if (tick++ % 2) return; const r = clamp(S.ramai); kursi.forEach(([x, y, z, s = 1], i) => { const u = acak(i), h = abs(sin(t * (2.2 + r * 6) + u * 9)) * (0.05 + r * 0.42); M.compose(V.set(x, y + h, z), Q.setFromEuler(X.set(0, 0, sin(t * 2 + u * 8) * (0.05 + r * 0.12))), Z.set(s, s * (1 + h * 0.15), s)); B.setMatrixAt(i, M); F.setMatrixAt(i, M); }); B.instanceMatrix.needsUpdate = F.instanceMatrix.needsUpdate = true; } };
  S.update(0); return S;
}
/** benda kecil melayang turun: kelopak, salju, atau kertas warna-warni. box: [x0,x1,y0,y1,z0,z1] */
export function gugur(scene, n, box, cols = ['#ffb9d2', '#ffd7e6'], { s = 0.1, v = 0.6 } = {}) {
  const T = three(), g = new T.CircleGeometry(s, 6); g.scale(1, 0.65, 1); const I = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: '#fff', side: T.DoubleSide }), n), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), O = new T.Vector3(1, 1, 1), C = new T.Color(), [x0, x1, y0, y1, z0, z1] = box; I.frustumCulled = false;
  for (let i = 0; i < n; i++) I.setColorAt(i, C.set(cols[i % cols.length])); scene.add(I);
  return { mesh: I, update(t) { for (let i = 0; i < n; i++) { const a = acak(i + 1), b = acak(i + 77), h = y1 - y0, y = y1 - ((t * v * (0.7 + a * 0.6) + b * h) % h); M.compose(V.set(x0 + a * (x1 - x0) + sin(t * 0.9 + b * 9) * 0.5, y, z0 + b * (z1 - z0)), Q.setFromEuler(E.set(t * 1.7 + a * 6, t * 1.1 + b * 6, a * 6)), O); I.setMatrixAt(i, M); } I.instanceMatrix.needsUpdate = true; } };
}
/** serpihan mental & jatuh: kayu peti, kertas warna, remah. lempar(x,y,z,n,[warna],kencang) */
export function serpih(scene, n = 70, geo) {
  const T = three(), I = new T.InstancedMesh(geo || rbox(0.16, 0.1, 0.07, 0.02, 1), fur({ color: '#ffffff' }, 0.2), n), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), Z = new T.Vector3(), C = new T.Color(), D = Array.from({ length: n }, () => ({ l: 0 })); let k = 0; I.frustumCulled = false; I.castShadow = true; for (let i = 0; i < n; i++) I.setColorAt(i, C.set('#fff')); scene.add(I);
  return {
    lempar(x, y, z, m, cols, sp = 3, alas = 0) { for (let i = 0; i < m; i++) { const d = D[(k = (k + 1) % n)], a = Math.random() * PI * 2, v = (0.3 + Math.random() * 0.8) * sp; Object.assign(d, { x, y, z, vx: cos(a) * v, vz: sin(a) * v, vy: sp * (0.7 + Math.random()), a: Math.random() * 6, b: Math.random() * 6, s: 0.7 + Math.random() * 0.8, l: 1, alas }); I.setColorAt(k, C.set(cols[i % cols.length])); } I.instanceColor.needsUpdate = true; },
    update(dt) { for (let i = 0; i < n; i++) { const d = D[i]; if (d.l <= 0) { I.setMatrixAt(i, M.makeScale(0, 0, 0)); continue; } d.l -= dt * 1.1; d.vy -= dt * 13; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < d.alas + 0.05) { d.y = d.alas + 0.05; d.vy *= -0.35; d.vx *= 0.7; d.vz *= 0.7; } d.a += dt * d.vx * 3; d.b += dt * 5; const s = d.s * min(1, d.l * 3); I.setMatrixAt(i, M.compose(V.set(d.x, d.y, d.z), Q.setFromEuler(E.set(d.a, d.b, d.a)), Z.set(s, s, s))); } I.instanceMatrix.needsUpdate = true; },
  };
}
/** batang proses kecil yang ngadep kamera (motong, masak) */
export function batang(scene, w = 0.8, c = '#58c98a', pr = 0.9) { const T = three(), g = new T.Group(), m = (W, H, k, z) => { const o = new T.Mesh(rbox(W, H, 0.02, 0.05, 2), new T.MeshBasicMaterial({ color: k, depthTest: false })); o.renderOrder = 6 + z; o.position.z = z * 0.01; g.add(o); return o; }; m(w + 0.12, 0.24, '#ffffff', 0); const isi = m(w, 0.13, c, 1); g.rotation.x = -pr; g.visible = false; scene.add(g); return { g, set(v) { g.visible = v != null; if (v != null) { isi.scale.x = max(0.02, clamp(v)); isi.position.x = -(w * (1 - clamp(v))) / 2; } } }; }
/** panah penunjuk: kerucut loncat-loncat */
export function panah(scene, c = '#ffffff', s = 1) { const T = three(), g = new T.Group(), k = new T.Mesh(new T.ConeGeometry(0.2 * s, 0.34 * s, 4), new T.MeshBasicMaterial({ color: c })); k.rotation.x = PI; g.add(k); scene.add(g); return { g, k, update(t) { k.position.y = abs(sin(t * 5)) * 0.2 * s; k.rotation.y = t * 3; } }; }
/** gambar ikon (img/fx) yang selalu ngadep kamera */
const ikT = {}, ikonTex = (em) => (ikT[em] ||= bikinIkon(em)), bikinIkon = (em) => { const T = three(), src = fxSrc(em) || em, t = src.startsWith('/') ? new T.TextureLoader().load(src) : null; if (t) { t.colorSpace = T.SRGBColorSpace; return t; } const [c, x] = cv(128, 128); x.font = '100px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(em, 64, 70); return tex(c); };
export function ikon(em, s = 0.8) { const T = three(), o = new T.Sprite(new T.SpriteMaterial({ map: ikonTex(em), transparent: true, depthWrite: false, alphaTest: 0.05 })); o.scale.setScalar(s); return o; }
/** papan berisi gambar kanvas (tulisan, corak) */
export function gambar(w, h, px, draw, { basic, sisi } = {}) { const T = three(), [c, x] = cv(px, Math.round((px * h) / w)); draw(x, c.width, c.height); const o = { map: tex(c), transparent: true, side: sisi ? T.DoubleSide : T.FrontSide }; const m = new T.Mesh(new T.PlaneGeometry(w, h), basic ? new T.MeshBasicMaterial(o) : new T.MeshStandardMaterial({ ...o, roughness: 0.9 })); m.receiveShadow = !basic; return m; }
/** tanah/lantai rata bercorak */
export function lantai(scene, w, d, px, draw, [rx, rz] = [1, 1], y = 0, z = 0) { const T = three(), [c, x] = cv(px, px); draw(x, px); const t = tex(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, rz); const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: t, roughness: 0.9 })); m.rotation.x = -PI / 2; m.position.set(0, y, z); m.receiveShadow = true; scene.add(m); return m; }
export const benda = (g, color, rim = 0.2, opt = {}) => { const m = new (three().Mesh)(g, fur({ color, ...opt }, rim)); m.castShadow = m.receiveShadow = true; return m; };

/** tulisan kecil melayang (nama, jarak) */
export function label(teks, warnaTeks = '#5b2fb0', s = 1) { const T = three(), [c, x] = cv(320, 80); x.font = '700 40px Fredoka, sans-serif'; const w = min(312, x.measureText(teks).width + 44); x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.roundRect ? x.roundRect(160 - w / 2, 8, w, 62, 31) : x.rect(160 - w / 2, 8, w, 62); x.fill(); x.fillStyle = warnaTeks; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(teks, 160, 41, 290); const o = new T.Sprite(new T.SpriteMaterial({ map: tex(c), transparent: true, depthTest: false })); o.renderOrder = 8; o.scale.set(2 * s, 0.5 * s, 1); return o; }

// ---------- Orang ----------
/** kalian berdua dari data aplikasi: f = pasangan (kelinci), m = pengirim (beruang) */
export const kalian = () => { const c = getChars(), n = getNames(), q = (r, kind) => ({ kind, face: getFace(r), emoji: c[r].emoji, name: n[r] }); return { f: q('pasangan', 'kelinci'), m: q('pengirim', 'beruang') }; };
/** dua orang selalu beda baju: yang cowok beruang biru, yang cewek kelinci ungu; kalau sama, lawannya pakai yang satunya */
export function jenis(meToon, oppToon) { const me = meToon === 'm' ? 'beruang' : 'kelinci', lain = me === 'kelinci' ? 'beruang' : 'kelinci'; return { me, opp: oppToon === 'm' || oppToon === 'f' ? ((oppToon === 'm' ? 'beruang' : 'kelinci') === me ? lain : oppToon === 'm' ? 'beruang' : 'kelinci') : lain }; }
/**
 * Orang yang tinggal disuruh. Tiap frame panggil step(dt, t, { x, y, z, yaw, run, mood, pose }).
 * mood: biasa | senang | sedih | pusing. pose(P, a) boleh ngubah angka gerakan apa aja. yaw 0 = ngadep kamera, PI = ngebelakangin.
 */
export function pemain(scene, { kind = 'kelinci', face, emoji, lean = 0, scale = 1, bayang = true, fase = 0 }) {
  const T = three(), o = buildOrang({ kind, face, emoji }), shade = bayang ? blot(0.95 * scale, 0.5) : null; o.root.scale.setScalar(scale); o.lean.rotation.x = -lean; scene.add(o.root); if (shade) scene.add(shade);
  const stars = new T.Group(), sg = bintangGeo(0.13, 0.03), sm = new T.MeshBasicMaterial({ color: '#ffd84d' }); for (let i = 0; i < 4; i++) { const s = new T.Mesh(sg, sm); s.position.set(cos((i * PI) / 2) * 0.62, 0, sin((i * PI) / 2) * 0.62); stars.add(s); } stars.position.y = 2.12; stars.visible = false; o.body.add(stars);
  const N = () => ({ y: 0, sq: 0, roll: 0, tilt: 0, lz: 0, aLx: 0, aLy: 0, aLz: 0, aRx: 0, aRy: 0, aRz: 0, aLs: 1, aRs: 1, hx: 0, hy: 0, hz: 0, fLx: 0, fLy: 0, fLz: 0, fLr: 0, fRx: 0, fRy: 0, fRz: 0, fRr: 0, kaki: 0, pusing: 0, cepat: 0 }), cur = N();
  const a = { ...o, shade, stars, cur, yaw: 0, ph: 0, run: 0, kena: 9, arah: 1, baru: true,
    kenaHit(arah = 1) { a.kena = 0; a.arah = arah; },
    step(dt, t, { x = 0, y = 0, z = 0, yaw = 0, run = 0, mood = 'biasa', pose, putarCepat = 11, inv = 0 } = {}) {
      a.kena += dt; a.run += (run - a.run) * min(1, dt * 12); const r = clamp(a.run); a.ph += dt * (6.5 + r * 7.5); if (a.baru) { a.yaw = yaw; a.baru = false; } a.yaw += putar(yaw - a.yaw) * (1 - exp(-dt * putarCepat));
      const P = N(), st = sin(a.ph), front = cos(a.yaw), turn = sin(a.yaw); P.sq = sin(t * 2.4 + fase) * 0.018; P.hz = sin(t * 1.3 + fase * 1.4) * 0.025; P.aLx = P.aRx = -0.12; P.aLz = -0.28; P.aRz = 0.28;
      if (r > 0.05) { P.y = abs(st) * 0.15 * r; P.sq += (abs(st) - 0.45) * 0.09 * r; P.roll = st * 0.075 * r; P.hz = -st * 0.05 * r; P.kaki = r; P.aLx = -0.2 + st * 0.9 * r; P.aRx = -0.2 - st * 0.9 * r; P.aLz = -0.35; P.aRz = 0.35; }
      if (mood === 'senang') { const h = abs(sin(t * 7 + fase)); P.y = h * 0.5; P.sq = (h - 0.35) * 0.12; P.aLx = P.aRx = 0; P.aLz = -2.5 - sin(t * 14) * 0.2; P.aRz = 2.5 + sin(t * 14) * 0.2; P.hz = sin(t * 7) * 0.1; P.roll = 0; P.kaki = 0; }
      if (mood === 'sedih') { P.y = -0.06; P.sq = -0.13 + sin(t * 3) * 0.02; P.roll = sin(t * 2.6) * 0.09; P.hz = sin(t * 2.6 + 0.6) * 0.2; P.hx = 0.12; P.aLx = P.aRx = -0.25; P.aLz = -0.55; P.aRz = 0.55; P.kaki = 0; P.fLz = P.fRz = 0.22; P.fLr = P.fRr = -0.9; P.pusing = 1; }
      if (a.kena < 0.75) { const u = a.kena / 0.75, k = (1 - u) * (1 - u); P.sq -= 0.3 * k * cos(u * 13); P.roll += a.arah * 0.42 * k; P.hz += a.arah * 0.35 * k * cos(u * 9); P.tilt -= 0.25 * k; P.aLx = P.aRx = -0.4; P.aLz = -1.5 * (1 - u); P.aRz = 1.5 * (1 - u); P.pusing = 1; P.cepat = 1; }
      pose?.(P, a, t);
      const k = 1 - exp(-dt * 20), kf = 1 - exp(-dt * 36); for (const n in cur) cur[n] += (P[n] - cur[n]) * (n === 'y' || P.cepat ? kf : k);
      const c = cur; a.root.position.set(x, y, z); a.body.position.y = max(-0.1, c.y); a.body.scale.set(1 - c.sq * 0.6, 1 + c.sq, 1 - c.sq * 0.6); a.body.rotation.set(c.tilt * front + c.lz, a.yaw, c.roll - c.tilt * turn, 'ZXY');
      a.head.rotation.set(c.hx - c.tilt * 0.6, c.hy, (c.hz - c.roll * 0.5) * (front < 0 ? -1 : 1)); a.arms[0].rotation.set(c.aLx, c.aLy, c.aLz); a.arms[1].rotation.set(c.aRx, c.aRy, c.aRz); a.arms[0].scale.set(1, c.aLs, 1); a.arms[1].scale.set(1, c.aRs, 1);
      a.feet.forEach((f, i) => { const q = sin(a.ph + (i ? PI : 0)), n = i ? 'fR' : 'fL'; f.position.set((i ? 0.2 : -0.2) + c[n + 'x'], 0.13 + max(0, cos(a.ph + (i ? PI : 0))) * 0.13 * c.kaki + c[n + 'y'], 0.05 + q * 0.2 * c.kaki + c[n + 'z']); f.rotation.x = c[n + 'r'] - q * 0.25 * c.kaki; });
      const soft = a.kind === 'kelinci' ? 1 : 0.25; a.ears.forEach((e) => { const u = e.userData; e.rotation.z = u.z - u.s * (abs(st) * 0.16 * r + c.pusing * 0.6) * soft + sin(t * 1.6 + u.s + fase) * 0.03 * soft; e.rotation.x = (-c.y * 1.1 - r * 0.18) * soft; });
      a.stars.visible = c.pusing > 0.25; if (a.stars.visible) { a.stars.rotation.y = t * 5.5; a.stars.scale.setScalar(min(1, c.pusing * 1.3)); a.stars.children.forEach((s) => (s.rotation.y = -t * 5.5)); }
      a.flash(inv > 0 ? (Math.floor(inv * 13) % 2 ? 0.5 : 0) : 0); if (shade) { shade.position.set(x, (a.alas || 0) + 0.05, z + 0.02); const h = y - (a.alas || 0) + c.y; shade.material.opacity = 0.5 * clamp(1 - h * 0.3, 0.2); shade.scale.setScalar(clamp(1 - h * 0.12, 0.5)); }
    },
  };
  return a;
}

// ---------- Papan atas dua orang (muka, nama, nyawa/darah/skor, waktu) & tulisan gede ----------
/** jenis: 'hati' (n hati) | 'bar' (darah + jurus) | 'bulat' (n bulatan). kiri/kanan: { img, emoji, name, aku } */
export function papan(wrap, { kiri, kanan, jenis: J = 'hati', n = 5, tengah = 'VS' }) {
  const isi = J === 'isi' ? '<em class="isi"></em>' : J === 'bar' ? '<em class="bar"><u></u><s></s></em>' : `<em class="${J}">${'<i></i>'.repeat(n)}</em>`, el = document.createElement('div'); el.className = 'pwx-hud';
  const card = (a, cls) => `<div class="pwx-p ${cls} ${a.aku ? 'aku' : 'dia'}"><i class="pwx-av">${a.img ? `<img src="${esc(a.img.src)}" alt="">` : a.emoji}</i><span><b>${esc(a.name)}</b>${isi}</span></div>`;
  el.innerHTML = `${card(kiri, 'me')}<div class="pwx-time"><b>${tengah}</b></div>${card(kanan, 'opp')}<div class="pwx-ban" hidden><b></b><small></small></div>`; wrap.appendChild(el);
  const side = { kiri: el.querySelector('.me'), kanan: el.querySelector('.opp') }, tm = el.querySelector('.pwx-time'), ban = el.querySelector('.pwx-ban'), seen = {}; let lt = '', lb = '';
  return { el, ban,
    hati(s, v) { if (seen[s] === v) return; const old = seen[s] ?? n; side[s].querySelectorAll('em i').forEach((h, i) => { h.className = i < v ? '' : i < old ? 'off pop' : 'off'; }); seen[s] = v; },
    bulat(s, arr) { const key = arr.join(); if (seen[s] === key) return; seen[s] = key; const em = side[s].querySelector('em'); while (em.children.length < arr.length) em.appendChild(document.createElement('i')); [...em.children].forEach((h, i) => { h.className = i < arr.length ? (arr[i] ? 'ya' : 'no') : ''; }); },
    bar(s, hp, m = 0) { const key = `${Math.round(hp)}|${Math.round(m)}`; if (seen[s] === key) return; const old = seen[s]; seen[s] = key; const e = side[s].querySelector('em'); e.style.setProperty('--hp', clamp(hp / 100)); e.style.setProperty('--jr', clamp(m / 100)); e.classList.toggle('kritis', hp <= 30); e.classList.toggle('penuh', m >= 100); if (old && +old.split('|')[0] > hp) { side[s].classList.remove('guncang'); void side[s].offsetWidth; side[s].classList.add('guncang'); } },
    isi(s, html) { if (seen[s] === html) return; seen[s] = html; side[s].querySelector('em').innerHTML = html; },
    waktu(t, low) { const v = String(t); if (v !== lt) { lt = v; tm.firstChild.textContent = v; } tm.classList.toggle('low', Boolean(low)); },
    tulis(b = '', sub = '', cls = '') { const key = b + '|' + sub; if (key === lb) return; lb = key; ban.hidden = !b; if (!b) return; ban.children[0].textContent = b; ban.children[1].textContent = sub; ban.className = `pwx-ban ${cls}`; ban.style.animation = 'none'; void ban.offsetWidth; ban.style.animation = ''; },
  };
}
/** pesan pendek di tengah bawah layar (pengganti tulisan di kanvas) */
export function petunjuk(wrap) { const e = document.createElement('div'); e.className = 'pwx-tip'; e.hidden = true; wrap.appendChild(e); let last = ''; return { el: e, tulis(t = '', cls = '') { if (t + cls === last) return; last = t + cls; e.hidden = !t; e.textContent = t; e.className = `pwx-tip ${cls}`; } }; }

/** garis perjalanan di atas layar + muka yang jalan. orang: [{ face, emoji, cls }] */
export function jalur(wrap, orang) { const e = document.createElement('div'); e.className = 'pwx-jalur'; e.innerHTML = `<u></u>${orang.map((o) => `<i class="${o.cls || 'aku'}">${o.face ? `<img src="${esc(o.face)}" alt="">` : o.emoji || '😊'}</i>`).join('')}`; wrap.appendChild(e); const seen = []; return { el: e, set(i, v) { const q = clamp(v).toFixed(4); if (seen[i] === q) return; seen[i] = q; if (!i) e.firstChild.style.setProperty('--p', q); e.children[i + 1]?.style.setProperty('--p', q); } }; }

// ---------- Panggung buat game yang tadinya satu kanvas ----------
/** Balikin { V, wrap, view, tip } atau null kalau 3D nggak bisa (gamenya jalan pakai gambar 2D). tetap = kanvasnya dibiarin (bening) buat ukuran & sentuhan. */
export function panggung(stage, canvas, tetap, buat) {
  if (!three()) return null; const el = (c) => { const e = document.createElement('div'); e.className = c; return e; }, wrap = el('fight-wrap pwx'), view = el('fight-view'); wrap.appendChild(view); stage.appendChild(wrap);
  try { const V = buat(view); if (tetap) wrap.appendChild(canvas); else canvas?.remove(); return { V, wrap, view, tip: petunjuk(wrap) }; } catch (e) { console.warn('3D nggak bisa, pakai 2D', e); wrap.remove(); if (canvas && !canvas.isConnected) stage.appendChild(canvas); return null; }
}
/** pasang kamera supaya titik dunia (0,0,0) pas di piksel (px,py) dan 1 satuan = u piksel di situ */
export function cocok(S, px, py, u) {
  const t = Math.tan((S.camera.fov * PI) / 360), d = S.H / (2 * u * t), X = ((px / S.W) * 2 - 1) * d * t * S.camera.aspect, Y = (1 - (py / S.H) * 2) * d * t, pr = -S.camera.rotation.x;
  S.from(-X, d * sin(pr) - Y * cos(pr), Y * sin(pr) + d * cos(pr)); return d;
}
