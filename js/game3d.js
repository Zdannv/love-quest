// Perkakas bareng buat game 3D: panggung (kamera, lampu, kualitas otomatis), orang piyama bermuka foto, bantal, bulu, asap, tulisan komik.
// Bahan & bentuk dasarnya sama kayak kamar peliharaan (pet-model.js / pet-room.js), jadi gayanya nyambung.
import { blob, tube, fur, surf } from './pet-model.js';
import { setThree, rbox, kit, cv, tex, heart2d, heartShape, lerpHex } from './pet-room.js';
export { blob, tube, fur, surf, rbox, kit, cv, tex, heart2d, lerpHex };

let T = null, loading = null;
// three.js dimuat sekali; game nunggu ini dulu sebelum mulai (selama Cara Main / hitung mundur)
export const load3D = () => (loading ||= import('./vendor/three.module.min.js').then((m) => { T = m; setThree(m); return m; }).catch((e) => { loading = null; throw e; }));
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
  if (url) { const p = openImg(url).then((i) => { const s = min(i.naturalWidth, i.naturalHeight); x.drawImage(i, (i.naturalWidth - s) / 2, (i.naturalHeight - s) / 2, s, s, 0, 0, 256, 256); t.needsUpdate = true; }).catch(() => {}).finally(() => antre.delete(p)); antre.add(p); }
  return t;
}

// ---------- Orang piyama (kigurumi) ----------
// kind: 'kelinci' / 'beruang'. Mukanya foto, hadap +Z. Telapak di y = 0, tinggi ± 2,3. Punggungnya ada tambalan hati & ekor (sering kelihatan dari belakang).
const SUIT = { kelinci: ['#dcb8ff', '#fff6fd', '#ff9fc0'], beruang: ['#7dbcff', '#f3fbff', '#ffe0a3'], jeruk: ['#ffb27a', '#fff4e6', '#ff8f5a'], kodok: ['#8edca0', '#f6fff2', '#5fc07a'], abu: ['#c3cbe0', '#ffffff', '#9aa8cc'] }; // yang bukan kelinci: kupingnya bulat
const HD = { rx: 0.66, ry: 0.6, rz: 0.56, n: 2.3 };
export function buildOrang({ kind = 'kelinci', face, emoji }) {
  const [main, light, inner] = SUIT[kind], dark = lerpHex(main, '#5b3f8f', 0.16), root = new T.Group(), lean = new T.Group(), body = new T.Group(), head = new T.Group(); root.add(lean); lean.add(body);
  const mats = [], add = (k, to, rim = 0.3) => { const m = k.mesh(rim); mats.push(m.material); to.add(m); return m; };
  // badan: perut terang, kancing, ekor
  add(kit().add(blob(0.41, 0.42, 0.35, 2.35, 28), main, 0, 0.55, 0).add(blob(0.28, 0.31, 0.12, 2.3, 22), light, 0, 0.53, 0.262).add(blob(0.034, 0.034, 0.02, 2, 10), inner, 0, 0.68, 0.385).add(blob(0.034, 0.034, 0.02, 2, 10), inner, 0, 0.52, 0.392)
    .add(kind === 'kelinci' ? blob(0.16, 0.16, 0.14, 2, 14) : blob(0.11, 0.11, 0.1, 2, 12), light, 0, 0.36, -0.42)
    .add(new T.ExtrudeGeometry(heartShape(0.13), { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 }), inner, 0, 0.72, -0.335, 0.12, PI, 0), body);
  const foot = (s) => { const g = new T.Group(); g.position.set(s * 0.2, 0.13, 0.05); add(kit().add(blob(0.18, 0.13, 0.24, 2.4, 18), main).add(blob(0.1, 0.075, 0.03, 2, 12), light, 0, 0.02, 0.225), g); body.add(g); return g; };
  const arm = (s) => { const g = new T.Group(); g.position.set(s * 0.36, 0.8, 0.02); add(kit().add(blob(0.13, 0.25, 0.13, 2.2, 16), main, 0, -0.2, 0).add(blob(0.115, 0.1, 0.115, 2, 14), light, 0, -0.42, 0), g); body.add(g); g.userData.s = s; return g; };
  const feet = [foot(-1), foot(1)], arms = [arm(-1), arm(1)];
  // kepala: tudung, bingkai muka, kuping
  head.position.y = 1.42; body.add(head);
  add(kit().add(blob(HD.rx, HD.ry, HD.rz, HD.n, 34), main).add(new T.TorusGeometry(0.485, 0.062, 12, 44), light, 0, -0.02, HD.rz - 0.075, 0, 0, 0, [1, 1, 0.9])
    .add(tube([[0, 0.585, 0.06], [0, 0.5, -0.3], [0, 0.2, -0.535], [0, -0.2, -0.535], [0, -0.45, -0.34]], () => 0.022, null, 20, 6), dark), head); // jahitan tudung
  const ears = [-1, 1].map((s) => { const g = new T.Group();
    if (kind === 'kelinci') { g.position.set(s * 0.26, 0.5, -0.04); g.rotation.z = -s * 0.17; add(kit().add(blob(0.14, 0.4, 0.085, 2.1, 18), main, 0, 0.3, 0).add(blob(0.075, 0.29, 0.04, 2, 14), inner, 0, 0.29, 0.062), g); }
    else { g.position.set(s * 0.45, 0.42, -0.02); add(kit().add(blob(0.22, 0.215, 0.12, 2.1, 18), main, s * 0.04, 0.06, 0).add(blob(0.125, 0.12, 0.05, 2, 14), light, s * 0.04, 0.05, 0.092), g); }
    head.add(g); g.userData = { s, z: g.rotation.z }; return g; });
  const fg = new T.RingGeometry(0.0001, 0.47, 40, 8), fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i); fp.setZ(i, HD.rz + 0.016 - (HD.rz - surf(HD, x, y).z) * 0.42); }
  const faceM = new T.MeshBasicMaterial({ map: faceTex(face, emoji) }), fm = new T.Mesh(fg, faceM); fm.position.y = -0.02; head.add(fm);
  return {
    root, lean, body, head, arms, feet, ears, kind, main, dark,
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
