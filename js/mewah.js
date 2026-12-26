// Hiasan per grade buat karakter (js/game3d.js) & hewan peliharaan (js/pet-model.js):
// Rare = syal, Epic = bingkai & kalung emas berpermata + kilau, Legendary = sayap / ekor istimewa, tanduk emas, kilau terus-terusan.
// Yang bergerak (sayap, kilau, api kecil) jalan sendiri tiap digambar (onBeforeRender), jadi game-nya nggak perlu ngurusin.
import { blob, tube, cone } from './pet-model.js';
import { kit, lerpHex } from './pet-room.js';

let T = null; export const pakaiThree = (t) => { T = t; };
/** seberapa cepat sayap ngepak (dipercepat pas terbang) */ export const kepak = { v: 1 };
const { sin, cos, PI, min, max, abs } = Math, jam = () => performance.now() / 1000;
export { GRADE } from './grade.js';
export const EMAS = '#ffc93d', EMAS2 = '#ffe48a';

// ---------- Bahan ----------
export const logam = (k) => { const m = k.mesh(0); m.material.dispose(); m.material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.28, side: T.DoubleSide, emissive: '#a85c00', emissiveIntensity: 0.22 }); return m; };
const permata = (warna, r = 0.075) => { const g = new T.OctahedronGeometry(1, 0); g.scale(r, r * 1.2, r * 0.6); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: warna, roughness: 0.08, metalness: 0.1, emissive: warna, emissiveIntensity: 0.45, flatShading: true })); return m; };
/** lidah api / bulu lancip: ujungnya di atas, warna dari a (pangkal) ke b (ujung) */
export function lidah(w, h, a, b, tengah, lengkung = 0) {
  const n = 9, pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [sin(t * PI * 0.9) * lengkung, t * h, -abs(lengkung) * t * t * 0.4]; }), A = new T.Color(a), M = new T.Color(tengah || lerpHex(a, b, 0.5)), B = new T.Color(b), c = new T.Color();
  const g = tube(pts, (t) => w * (sin(min(1, t * 1.5 + 0.18) * PI * 0.5) * (1 - t ** 2.2) + 0.02), (t) => { t < 0.5 ? c.lerpColors(A, M, t * 2) : c.lerpColors(M, B, t * 2 - 1); const q = c.clone().convertLinearToSRGB(); return [q.r * 255, q.g * 255, q.b * 255]; }, 14, 9);
  g.scale(1, 1, 0.55); return g;
}
// Kumpulan bentuk yang warnanya beda di tiap titik (lidah api) digabung jadi satu benda
function rangkai() {
  const P = [], N = [], C = [], M = new T.Matrix4(), NM = new T.Matrix3(), Q = new T.Quaternion(), E = new T.Euler(), v = new T.Vector3();
  return { add(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { M.compose(new T.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new T.Vector3(...(Array.isArray(s) ? s : [s, s, s]))); NM.getNormalMatrix(M); const q = g.toNonIndexed(), p = q.attributes.position, n = q.attributes.normal, c = q.attributes.color; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(NM).normalize(); N.push(v.x, v.y, v.z); C.push(c.getX(i), c.getY(i), c.getZ(i)); } return this; },
    mesh(nyala = 0.3) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: T.DoubleSide, emissive: '#ff7a1c', emissiveIntensity: nyala })); m.castShadow = true; return m; } };
}

// ---------- Kilau: bintang kecil / bara / salju di sekitar badan ----------
const BENTUK = { bintang: 0, bara: 1, salju: 2 };
export function kilau({ n = 12, warna = ['#ffffff', EMAS], r = 0.8, y0 = 0.1, y1 = 2.3, besar = 0.2, jenis = 'bintang', laju = 0.35, depan = false }) { // depan: false = nggak lewat depan muka (nanti kayak air mata)
  const g = new T.BufferGeometry(), A = [], W = [], c = new T.Color(); for (let i = 0; i < n; i++) { A.push((i * 0.618) % 1, (i * 0.381 + 0.13) % 1, (i * 0.7548) % 1, 0.65 + ((i * 0.37) % 1) * 0.5); c.set(warna[i % warna.length]); W.push(c.r, c.g, c.b); }
  g.setAttribute('position', new T.Float32BufferAttribute(new Array(n * 3).fill(0), 3)); g.setAttribute('aS', new T.Float32BufferAttribute(A, 4)); g.setAttribute('aC', new T.Float32BufferAttribute(W, 3)); g.boundingSphere = new T.Sphere(new T.Vector3(0, (y0 + y1) / 2, 0), r + (y1 - y0) / 2);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uH: { value: 400 }, uR: { value: r }, uY: { value: new T.Vector2(y0, y1) }, uB: { value: besar }, uL: { value: laju }, uJ: { value: BENTUK[jenis] }, uD: { value: depan ? 1 : 0 } },
    vertexShader: 'attribute vec4 aS; attribute vec3 aC; uniform float uT,uH,uR,uB,uL,uJ,uD; uniform vec2 uY; varying vec3 vC; varying float vA,vP; void main(){ float t=fract(aS.x+uT*uL*(0.6+aS.w*0.5)); float a=(aS.y+uT*0.05*uL)*6.2832+sin(uT*0.8+aS.z*6.0)*0.35; if(uD<0.5) a=1.5708+1.0+fract(a/6.2832)*4.2832; float rr=uR*(0.72+0.38*aS.z); if(uJ>0.5&&uJ<1.5) rr*=1.0-t*0.45; vec3 p=vec3(cos(a)*rr, mix(uY.x,uY.y, uJ>1.5?1.0-t:t), sin(a)*rr); vA=smoothstep(0.0,0.16,t)*(1.0-smoothstep(0.7,1.0,t)); vA*=0.55+0.45*sin(uT*(3.0+aS.z*3.0)+aS.x*20.0); vP=uT*0.6+aS.x*6.0; vC=aC; vec4 q=modelViewMatrix*vec4(p,1.0); float s=length(modelMatrix[0].xyz); gl_PointSize=uB*aS.w*s*uH/max(0.1,-q.z); gl_Position=projectionMatrix*q; }',
    fragmentShader: 'uniform float uJ; varying vec3 vC; varying float vA,vP; void main(){ vec2 p=gl_PointCoord*2.0-1.0; float a,k; if(uJ<0.5){ float d=pow(abs(p.x),0.52)+pow(abs(p.y),0.52); a=1.0-smoothstep(0.82,1.0,d); k=1.0-smoothstep(0.35,0.72,d); } else if(uJ<1.5){ p.y+=0.1; float w=0.62*(1.0-smoothstep(-0.9,0.7,-p.y)*0.9); float d=length(vec2(p.x/max(w,0.05),p.y/0.85)); a=1.0-smoothstep(0.75,1.0,d); k=1.0-smoothstep(0.1,0.65,d); } else { float c=cos(vP),s=sin(vP); p=mat2(c,-s,s,c)*p; float an=atan(p.y,p.x), l=length(p); float arm=abs(sin(an*3.0))*l; a=(1.0-smoothstep(0.1,0.17,arm))*(1.0-smoothstep(0.8,0.95,l)); a=max(a,1.0-smoothstep(0.2,0.3,l)); k=0.55; } if(a*vA<0.02) discard; gl_FragColor=vec4(mix(vC,vec3(1.0),k*0.85),a*vA); \n#include <colorspace_fragment>\n }' });
  const o = new T.Points(g, m), v = new T.Vector2(); o.renderOrder = 4; o.userData.kilau = true;
  o.onBeforeRender = (R, s, cam) => { m.uniforms.uT.value = jam() % 1000; const rt = R.getRenderTarget(); m.uniforms.uH.value = (rt ? rt.height : R.getDrawingBufferSize(v).y) * cam.projectionMatrix.elements[5] * 0.5; };
  return o;
}

// ---------- Sayap ----------
// Porosnya di punggung. s = -1 kiri, 1 kanan. Ngepak pelan sendiri.
function bulu(s, c1, c2, c3) { // sayap berbulu: 2 lapis bulu + pangkal empuk
  const k = kit(); for (const [lap, m, len, w, z] of [[0, 6, 0.52, 0.1, 0], [1, 5, 0.34, 0.09, 0.05]]) for (let i = 0; i < m; i++) { const t = i / (m - 1), a = -1.15 + t * 1.75, l = len * (0.72 + 0.42 * sin(t * PI * 0.62)), bx = 0.1 + t * 0.34, by = 0.02 + sin(t * PI * 0.7) * 0.2; k.add(blob(w, l / 2, 0.035, 2, 12), lap ? c1 : i % 2 ? c2 : c3, s * (bx + cos(a) * l * 0.5), by + sin(a) * l * 0.5, -z * -1, 0, 0, s * (a - PI / 2)); }
  return k.add(tube([[0, -0.04, 0], [s * 0.16, 0.14, 0.02], [s * 0.38, 0.26, 0.02], [s * 0.6, 0.3, 0]], (t) => 0.085 - t * 0.03, null, 14, 10), c1).mesh(0.3);
}
function kulitNaga(s, c1, c2) { // sayap naga: selaput + tulang emas
  const g = new T.Group(), p = new T.Shape(), F = [[0.92, 0.5], [0.98, 0.06], [0.66, -0.26], [0.24, -0.34]], U = [0.44, 0.5], q = (a, b, c, d) => p.quadraticCurveTo(s * a, b, s * c, d); p.moveTo(0, 0.02); q(0.2, 0.44, ...U); q(0.7, 0.58, ...F[0]); q(0.8, 0.24, ...F[1]); q(0.74, 0.02, ...F[2]); q(0.46, -0.1, ...F[3]); q(0.14, -0.14, 0, -0.1);
  g.add(kit().add(new T.ExtrudeGeometry(p, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 }), c1, 0, 0, -0.01).mesh(0.25));
  const t = kit().add(tube([[0, 0, 0.02], [s * 0.2, 0.36, 0.025], [s * U[0], U[1], 0.025]], (q) => 0.045 - q * 0.012, null, 14, 8), EMAS).add(blob(0.05, 0.05, 0.05, 2, 10), EMAS, s * U[0], U[1], 0.025).add(cone(0.035, 0.12, 0.035), EMAS2, s * U[0], U[1] + 0.02, 0.025);
  for (const [x, y] of F) t.add(tube([[s * U[0], U[1], 0.022], [s * (U[0] + x) * 0.52, (U[1] + y) * 0.56, 0.028], [s * x, y, 0.02]], (q) => 0.026 - q * 0.016, null, 12, 7), c2); g.add(logam(t)); return g;
}
function api(s) { // sayap api: bulu menyala berlapis
  const k = rangkai(); for (const [m, len, w, z, a1, b1, c1] of [[7, 0.72, 0.1, -0.03, '#e8283c', '#ffd23e', '#ff7a1e'], [6, 0.5, 0.085, 0.035, '#ff5a2a', '#fff0a0', '#ffb02e'], [4, 0.3, 0.075, 0.08, '#ffb02e', '#fffbe0', '#ffe066']]) for (let i = 0; i < m; i++) { const t = i / (m - 1), a = -1.05 + t * 1.95, l = len * (0.66 + 0.5 * sin(t * PI * 0.7)); k.add(lidah(w, l, a1, b1, c1, s * 0.05), s * (0.04 + t * 0.2), 0.02 + t * 0.14, z, 0, 0, s * (a - PI / 2)); }
  return k.mesh(0.42);
}
export function sayap(jenis, { c1 = '#ffffff', c2 = '#ffe3f1', c3 = '#e7ddff', skala = 1, y = 0.86, z = -0.33, x = 0.1, buka = 0.42 } = {}) {
  return [-1, 1].map((s) => { const g = new T.Group(), m = jenis === 'naga' ? kulitNaga(s, c1, c2) : jenis === 'api' ? api(s) : bulu(s, c1, c2, c3); g.add(m); g.position.set(s * x, y, z); g.scale.setScalar(skala); g.userData.sayap = s; g.rotation.y = s * buka;
    m.traverse((o) => { if (!o.isMesh || g.userData.jalan) return; g.userData.jalan = 1; o.onBeforeRender = () => { const k = sin(jam() * 2.6 * kepak.v); g.rotation.y = s * (buka + k * (kepak.v > 1 ? 0.5 : 0.24)); g.rotation.z = s * k * 0.05; }; }); return g; });
}

// ---------- Tanduk, ekor, api kecil ----------
/** tanduk naga emas (dua, melengkung ke belakang) ditempel di kepala */
export function tandukNaga(k, { x = 0.27, y = 0.47, z = 0, s: S = 1 } = {}) { for (const s of [-1, 1]) { const P = [[0, 0, 0], [0.09, 0.17, -0.03], [0.11, 0.33, -0.14], [0.03, 0.46, -0.24]].map(([a, b, c]) => [s * (x + a * S), y + b * S, z + c * S]); k.add(tube(P, (t) => (0.085 - t * 0.068) * S, null, 18, 10), EMAS); for (const [t, r] of [[0.14, 0.086], [0.3, 0.075], [0.46, 0.062]]) { const i = min(2, Math.floor(t * 3)), f = t * 3 - i, q = P[i].map((v, j) => v + (P[i + 1][j] - v) * f); k.add(new T.TorusGeometry(r * S, 0.013 * S, 6, 14), EMAS2, ...q, PI / 2 - t * 0.9, 0, -s * 0.4 * (1 - t * 1.6)); } k.add(tube([[s * (x + 0.1 * S), y + 0.22 * S, z - 0.06 * S], [s * (x + 0.2 * S), y + 0.29 * S, z - 0.06 * S], [s * (x + 0.23 * S), y + 0.4 * S, z - 0.1 * S]], (t) => (0.042 - t * 0.034) * S, null, 10, 8), EMAS); } return k; }
/** sembilan ekor rubah, ujungnya biru menyala, melambai pelan */
export function sembilanEkor({ c, ujung = '#7fe3ff', skala = 1, y = 0.36, z = -0.28 }) {
  const g = new T.Group(), rgb = (h) => { const q = new T.Color(h).convertLinearToSRGB(); return [q.r * 255, q.g * 255, q.b * 255]; }, A = rgb(c), W = rgb('#ffffff'), U = rgb(ujung), mx = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t); g.position.set(0, y, z); g.scale.setScalar(skala);
  const bikin = (I, fase) => { const k = rangkai(); for (const i of I) { const a = ((i - 4) / 4) * 1.38, L = 1.16 - abs(i - 4) * 0.055, d = (x, t, zz) => [sin(a) * L * t + cos(a) * x * 0.12, cos(a) * L * t * 0.92, zz]; k.add(tube([[0, 0, 0], d(0.3, 0.26, -0.22), d(-0.6, 0.62, -0.34), d(0.3, 0.92, -0.26), d(1.1, 1.08, -0.14)], (t) => 0.035 + 0.125 * sin(min(1, t * 1.08) * PI) ** 0.75, (t) => (t < 0.55 ? A : t < 0.68 ? mx(A, W, (t - 0.55) / 0.13) : t < 0.84 ? mx(W, U, (t - 0.68) / 0.16) : U), 18, 9)); }
    const m = k.mesh(0); m.material.roughness = 0.85; const s = new T.Group(); s.add(m); m.onBeforeRender = () => { const t = jam() * 1.7 + fase; s.rotation.z = sin(t) * 0.055; s.rotation.x = cos(t * 0.8) * 0.05; }; g.add(s); };
  bikin([0, 2, 4, 6, 8], 0); bikin([1, 3, 5, 7], 1.6); return g;
}
/** api rubah: tiga api biru kecil muter pelan */
export function apiRubah({ r = 0.86, y = 1.25, skala = 1, warna = ['#3fb8ff', '#e9fbff', '#8fe6ff'] } = {}) {
  const g = new T.Group(); for (let i = 0; i < 3; i++) { const m = rangkai().add(lidah(0.085, 0.27, ...warna, 0.02), 0, -0.1, 0, 0, 0, 0, skala).add(lidah(0.05, 0.17, '#ffffff', '#ffffff', '#ffffff'), 0, -0.075, 0.02, 0, 0, 0, skala).mesh(1); m.material.emissive.set(warna[0]); m.material.emissiveIntensity = 0.5; m.castShadow = false; const a0 = (i / 3) * PI * 2; const p = (t) => { const a = a0 + t * 0.55; m.position.set(cos(a) * r, y + sin(t * 1.6 + i * 2) * 0.16, sin(a) * r * 0.85); m.rotation.y = t * 1.5; m.scale.setScalar(1 + sin(t * 7 + i) * 0.08); }; p(0.4); m.onBeforeRender = () => p(jam()); g.add(m); } return g;
}
/** jambul / ekor api phoenix */
export function jambulApi(P) { const k = rangkai(); for (const [x, y, z, rx, rz, w, h] of P) k.add(lidah(w, h, '#e8283c', '#ffe066', '#ff8a24', rz * -0.08), x, y, z, rx, 0, rz); return k.mesh(0.4); }
export function ekorPhoenix({ skala = 1, y = 0.36, z = -0.3 } = {}) { // lima bulu panjang, ujungnya mata merak emas
  const g = new T.Group(), k = rangkai(), e = kit(); g.position.set(0, y, z); g.scale.setScalar(skala);
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42, L = 1.24 - abs(i - 2) * 0.13, P = [[0, 0, 0], [sin(a) * 0.2, 0.12, -0.3], [sin(a) * 0.62, 0.52 * L, -0.5], [sin(a) * 1.06, 1.0 * L, -0.42]], w = (h) => { const q = new T.Color(h).convertLinearToSRGB(); return [q.r * 255, q.g * 255, q.b * 255]; }, A = w('#e8283c'), B = w('#ff8a24'), C = w('#ffd95a'); k.add(tube(P, (t) => 0.04 + 0.06 * sin(min(1, t * 1.05) * PI), (t) => (t < 0.5 ? A.map((v, j) => v + (B[j] - v) * t * 2) : B.map((v, j) => v + (C[j] - v) * (t * 2 - 1))), 18, 8)); const [x, yy, zz] = P[3]; k.add(lidah(0.115, 0.36, '#ff5a2a', '#fff0a0', '#ffb02e'), x, yy - 0.1, zz, 0.2, 0, -a * 0.5); e.add(blob(0.052, 0.068, 0.045, 2, 12), '#38c9d6', x + sin(a) * 0.02, yy + 0.06, zz + 0.055).add(blob(0.026, 0.034, 0.03, 2, 10), '#1c4a8f', x + sin(a) * 0.02, yy + 0.06, zz + 0.085); }
  const s = new T.Group(), m = k.mesh(0.42); s.add(m, e.mesh(0.2)); m.onBeforeRender = () => { const t = jam() * 1.8; s.rotation.z = sin(t) * 0.05; s.rotation.x = cos(t * 0.7) * 0.05; }; g.add(s); return g;
}
/** kalung emas + liontin permata. r = jari-jari leher, d = seberapa pipih depan-belakang */
export function kalung({ r = 0.36, d = 0.9, y = 0.9, z = 0, tebal = 0.034, permataDi = [0, 0.75, 0.385], warna = '#ff5f9e', besar = 0.075, miring = 0.12 }) {
  const g = new T.Group(), k = kit().add(new T.TorusGeometry(r, tebal, 10, 40), EMAS, 0, y, z, PI / 2 + miring, 0, 0, [1, d, 1]).add(new T.TorusGeometry(besar * 1.12, besar * 0.24, 8, 24), EMAS2, permataDi[0], permataDi[1], permataDi[2], 0, 0, 0, [1, 1.16, 1]); const p = permata(warna, besar); p.position.set(permataDi[0], permataDi[1], permataDi[2] + 0.012); g.add(logam(k), p); return g;
}
/** jubah raja di punggung: merah, pinggirnya emas */
export function jubah({ warna = '#e0364f', lebar = 0.5, panjang = 0.74, y = 0.9, z = -0.3, skala = 1 } = {}) {
  const g = new T.Group(), n = 14, m = 10, P = [], I = [], at = (u, v) => { const w = lebar * (0.62 + v * 0.5), a = u * 1.05; return [sin(a) * w, -v * panjang - (1 - u * u) * 0.03, (1 - cos(a)) * w * 0.75 - v * 0.2 - sin(v * PI) * 0.05 + cos(u * 9) * 0.018 * v]; };
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) P.push(...at((i / n) * 2 - 1, j / m)); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i; I.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1); }
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); const k = new T.Mesh(q, new T.MeshStandardMaterial({ color: warna, roughness: 0.6, side: T.DoubleSide, emissive: warna, emissiveIntensity: 0.12 })); k.castShadow = true;
  const e = kit(), L = []; for (let i = 0; i <= 12; i++) L.push(at((i / 12) * 2 - 1, 1)); e.add(tube(L, () => 0.03, null, 26, 7), EMAS); for (const u of [-1, 1]) e.add(tube([0, 0.33, 0.66, 1].map((v) => at(u, v)), () => 0.022, null, 12, 6), EMAS);
  g.add(k, logam(e)); g.position.set(0, y, z); g.scale.setScalar(skala); k.onBeforeRender = () => { g.rotation.x = 0.06 + sin(jam() * 1.9) * 0.05; }; return g;
}
export const mahkota = (k, r, y, z = 0, x = 0) => { k.add(new T.CylinderGeometry(r, r * 0.94, r * 0.42, 24, 1, true), EMAS, x, y, z).add(new T.TorusGeometry(r * 0.96, r * 0.1, 8, 26), EMAS2, x, y - r * 0.2, z, PI / 2); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.52; k.add(new T.ConeGeometry(r * 0.24, r * 0.62, 10), EMAS, x + sin(a) * r * 0.97, y + r * 0.42, z + cos(a) * r * 0.97).add(blob(r * 0.13, r * 0.13, r * 0.13, 2, 8), EMAS2, x + sin(a) * r * 0.97, y + r * 0.76, z + cos(a) * r * 0.97); } return k; };
/** syal Rare: lilitan + ujung menjuntai */
export function syal(k, { r = 0.36, d = 0.9, y = 0.9, tebal = 0.07, warna, muda, ujung = [0.17, 0.72, 0.36], s = 1 }) { return k.add(new T.TorusGeometry(r, tebal, 12, 36), warna, 0, y, 0, PI / 2 + 0.1, 0, 0, [1, d, 1]).add(blob(0.078 * s, 0.15 * s, 0.035, 3, 14), warna, ...ujung, -0.14, 0.3, 0.14).add(blob(0.081 * s, 0.022 * s, 0.037, 3, 12), muda, ujung[0] + 0.015 * s, ujung[1] - 0.09 * s, ujung[2] + 0.014, -0.14, 0.3, 0.14); }
export { permata };
