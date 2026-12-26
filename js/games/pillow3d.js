// Tampilan 3D Perang Bantal: kamar tidur malam-malam, dua orang piyama (kelinci & beruang) lempar-lemparan bantal.
// Isinya cuma gambar: aturan, gerak, dan pesan antar HP semuanya tetap di pillow.js. Satuan: 100 titik arena = 1.
import { three, stage3D, buildOrang, pillowGeo, pillowMat, makeFx3D, faceTex, blot, blob, tube, fur, rbox, kit, cv, tex, heart2d, lerpHex, clamp } from '../game3d.js';

const { sin, cos, abs, min, max, PI, exp } = Math;
const PITCH = [40, 54]; // kamera nunduk 54° di HP tinggi, 40° di layar pendek. Orangnya rebah setengahnya ke belakang, biar muka & badannya kelihatan utuh

export function pillowView(host, { AW, AH, BLOCKS, me, opp, look }) {
  const T = three(), css = getComputedStyle(document.documentElement), main = css.getPropertyValue('--pink').trim() || '#9a68e6';
  const HX = AW / 200, HZ = AH / 200, gx = (x) => x / 100 - HX, gz = (y) => y / 100 - HZ;
  const wallC = lerpHex(main, '#ffffff', 0.62), wallD = lerpHex(main, '#ffffff', 0.53), white = '#fffdfb', S = stage3D(host, { pitch: PITCH[1], bg: lerpHex(main, '#ffffff', 0.5) }), scene = S.scene;
  const BACK = -HZ - 0.75, SIDE = HX + 0.55;

  // ---- Lantai, dinding ----
  { const [c, x] = cv(512, 512), tone = ['#eec08f', '#e7b683', '#f2c99b', '#e4b17d']; for (let i = 0; i < 8; i++) { const off = (i * 173) % 256; for (let j = -1; j < 2; j++) { x.fillStyle = tone[(i * 3 + ((j + 2) % 2)) % 4]; x.fillRect(j * 256 + off, i * 64, 257, 64); x.fillStyle = 'rgba(140,84,44,.26)'; x.fillRect(j * 256 + off, i * 64, 2.5, 64); } x.fillRect(0, i * 64, 512, 2.5); }
    const t = tex(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2.2, 3); const f = new T.Mesh(new T.PlaneGeometry(SIDE * 2, 18), new T.MeshStandardMaterial({ map: t, roughness: 0.75 })); f.rotation.x = -PI / 2; f.position.z = BACK + 9; f.receiveShadow = true; scene.add(f); }
  const wallTex = (rx, ry) => { const [c, x] = cv(256, 256); x.fillStyle = wallC; x.fillRect(0, 0, 256, 256); x.fillStyle = wallD; x.globalAlpha = 0.5; x.fillRect(0, 0, 128, 256); x.fillStyle = '#ffffff'; x.globalAlpha = 0.55; heart2d(x, 64, 64, 12); heart2d(x, 192, 192, 12); const t = tex(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t; };
  { const w = new T.Mesh(new T.PlaneGeometry(SIDE * 2, 7), new T.MeshStandardMaterial({ map: wallTex(7, 4.4), roughness: 1 })); w.position.set(0, 3.5, BACK); w.receiveShadow = true; scene.add(w);
    for (const s of [-1, 1]) { const q = new T.Mesh(new T.PlaneGeometry(18, 7), new T.MeshStandardMaterial({ map: wallTex(11, 4.4), roughness: 1, emissive: wallC, emissiveIntensity: 0.4 })); q.rotation.y = -s * PI / 2; q.position.set(s * SIDE, 3.5, BACK + 9); scene.add(q); } }

  const K = kit();
  // list bawah dinding
  K.add(rbox(SIDE * 2, 0.55, 0.1, 0.03, 1), white, 0, 0.275, BACK + 0.05).add(rbox(SIDE * 2, 0.09, 0.18, 0.04, 2), white, 0, 0.58, BACK + 0.07);
  for (const s of [-1, 1]) K.add(rbox(0.1, 0.55, 18, 0.03, 1), white, s * (SIDE - 0.05), 0.275, BACK + 9).add(rbox(0.18, 0.09, 18, 0.04, 1), white, s * (SIDE - 0.07), 0.58, BACK + 9);

  // jendela malam + gorden
  const wy = 2.15, ww = 2.5, wh = 1.75, wz = BACK + 0.1;
  for (const s of [-1, 1]) K.add(rbox(0.15, wh + 0.28, 0.18, 0.05), white, (s * (ww + 0.12)) / 2, wy, wz).add(rbox(ww + 0.26, 0.15, 0.18, 0.05), white, 0, wy + (s * (wh + 0.12)) / 2, wz);
  K.add(rbox(0.07, wh, 0.1, 0.02), white, 0, wy, wz).add(rbox(ww, 0.07, 0.1, 0.02), white, 0, wy + 0.1, wz).add(rbox(ww + 0.7, 0.12, 0.42, 0.05), white, 0, wy - wh / 2 - 0.16, BACK + 0.22);
  K.add(new T.CylinderGeometry(0.04, 0.04, ww + 1.7, 10), '#e7b85c', 0, wy + 1.22, BACK + 0.32, 0, 0, PI / 2); for (const s of [-1, 1]) K.add(blob(0.09, 0.09, 0.09, 2, 12), '#e7b85c', s * (ww / 2 + 0.88), wy + 1.22, BACK + 0.32);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x0 = s * (ww / 2 + 0.72 - i * 0.14); K.add(tube([[x0, wy + 1.2, BACK + 0.3], [x0, wy + 0.3, BACK + 0.33], [s * (ww / 2 + 0.6 - i * 0.05), wy - 0.35, BACK + 0.35], [x0 + s * 0.05, wy - 1.25, BACK + 0.32]], (t) => 0.1 - 0.025 * sin(min(1, t * 1.35) * PI), null, 14, 7), i % 2 ? '#ffa9c4' : '#ffb9cf'); }
  { const [c, x] = cv(320, 224), g = x.createLinearGradient(0, 0, 0, 224); g.addColorStop(0, '#2a2670'); g.addColorStop(1, '#7a62bd'); x.fillStyle = g; x.fillRect(0, 0, 320, 224); x.fillStyle = '#fff'; for (let i = 0; i < 38; i++) { x.globalAlpha = 0.4 + (i % 5) * 0.14; x.beginPath(); x.arc((i * 83) % 320, (i * 47) % 160, 1.2 + (i % 3) * 0.8, 0, 7); x.fill(); } x.globalAlpha = 1;
    const q = x.createRadialGradient(236, 62, 20, 236, 62, 80); q.addColorStop(0, 'rgba(255,240,190,.75)'); q.addColorStop(1, 'rgba(255,240,190,0)'); x.fillStyle = q; x.fillRect(0, 0, 320, 224); x.fillStyle = '#fff3c9'; x.beginPath(); x.arc(236, 62, 30, 0, 7); x.fill(); x.fillStyle = '#4b3f92'; x.beginPath(); x.ellipse(70, 240, 190, 62, 0, 0, 7); x.fill(); x.fillStyle = '#3c3480'; x.beginPath(); x.ellipse(270, 250, 170, 60, 0, 0, 7); x.fill();
    const m = new T.Mesh(new T.PlaneGeometry(ww, wh), new T.MeshBasicMaterial({ map: tex(c) })); m.position.set(0, wy, BACK + 0.04); scene.add(m); }

  // foto kalian berdua di dinding kanan jendela, rak di kiri
  const px = 3.75, py = 2.35, ps = 1.25; for (const s of [-1, 1]) K.add(rbox(0.15, ps + 0.3, 0.14, 0.05), '#f0c36a', px + (s * (ps + 0.14)) / 2, py, BACK + 0.1).add(rbox(ps + 0.3, 0.15, 0.14, 0.05), '#f0c36a', px, py + (s * (ps + 0.14)) / 2, BACK + 0.1);
  { const p = new T.Mesh(new T.PlaneGeometry(ps, ps), new T.MeshStandardMaterial({ color: '#ffe1ea', roughness: 0.8 })); p.position.set(px, py, BACK + 0.06); scene.add(p);
    [look.me, look.opp].forEach((l, i) => { const r = new T.Mesh(new T.CircleGeometry(0.37, 32), new T.MeshStandardMaterial({ color: '#fff' })); r.position.set(px - 0.24 + i * 0.48, py + 0.05, BACK + 0.075 + i * 0.01); const f = new T.Mesh(new T.CircleGeometry(0.33, 32), new T.MeshStandardMaterial({ map: faceTex(l.face, l.emoji), roughness: 0.8 })); f.position.set(px - 0.24 + i * 0.48, py + 0.05, BACK + 0.08 + i * 0.01); scene.add(r, f); }); }
  const sx = -3.75, sy = 1.95; K.add(rbox(1.9, 0.11, 0.5, 0.04), '#d9a06b', sx, sy, BACK + 0.28); for (const s of [-1, 1]) K.add(rbox(0.09, 0.24, 0.34, 0.03), '#bd8250', sx + s * 0.7, sy - 0.16, BACK + 0.22);
  [['#ff8fab', 0.44, 0.12], ['#7cc8ff', 0.54, 0.1], ['#ffd166', 0.42, 0.13], ['#9b7bea', 0.5, 0.1], ['#7ddcae', 0.46, 0.12]].reduce((x, [c, h, w]) => { K.add(rbox(w, h, 0.34, 0.02, 2), c, x + w / 2, sy + 0.06 + h / 2, BACK + 0.3); return x + w + 0.01; }, sx - 0.82);
  // beruang kecil di rak
  { const bx = sx + 0.45, by = sy + 0.06, bz = BACK + 0.34, c = '#d59a63', d = '#f6dcbd'; K.add(blob(0.17, 0.17, 0.14, 2.2, 16), c, bx, by + 0.16, bz).add(blob(0.18, 0.165, 0.15, 2.2, 16), c, bx, by + 0.42, bz).add(blob(0.08, 0.06, 0.05, 2, 10), d, bx, by + 0.38, bz + 0.135); for (const s of [-1, 1]) K.add(blob(0.065, 0.065, 0.04, 2, 10), c, bx + s * 0.135, by + 0.56, bz).add(blob(0.07, 0.06, 0.09, 2, 10), c, bx + s * 0.12, by + 0.06, bz + 0.12).add(blob(0.02, 0.026, 0.012, 2, 8), '#3a2530', bx + s * 0.062, by + 0.45, bz + 0.142); K.add(blob(0.022, 0.017, 0.012, 2, 8), '#3a2530', bx, by + 0.4, bz + 0.18); }

  // ---- Perabot yang bisa dipakai sembunyi ----
  const heads = []; // tinggi perabot dibikin pendek biar yang di belakangnya tetap kelihatan
  for (const b of BLOCKS) { const x = gx(b.x + b.w / 2), z = gz(b.y + b.h / 2), w = b.w / 100, d = b.h / 100;
    if (b.img === 'bed') {
      K.add(rbox(w + 0.04, 0.3, d, 0.1), '#d9a06b', x, 0.24, z).add(rbox(w + 0.14, 0.86, 0.16, 0.1), '#e3b07d', x, 0.43, z - d / 2 + 0.02).add(rbox(w + 0.1, 0.5, 0.14, 0.08), '#e3b07d', x, 0.25, z + d / 2 - 0.02);
      for (const s of [-1, 1]) K.add(blob(0.1, 0.1, 0.1, 2, 12), '#f0c36a', x + (s * w) / 2, 0.88, z - d / 2 + 0.02);
      K.add(rbox(w - 0.06, 0.26, d - 0.18, 0.11, 5), white, x, 0.46, z);
      for (const s of [-1, 1]) K.add(pillowGeo(0.36, 0.23, 0.14, 8), s < 0 ? '#ffd3e2' : '#fff', x + s * 0.41, 0.68, z - 0.47, -1.12);
      heads.push({ x, z: z + 0.24, w: w + 0.02, d: d - 0.68 });
    } else if (b.img === 'sofa') {
      const c = '#7fd8c4', c2 = '#97e4d3', cd = '#66c4af'; K.add(rbox(w, 0.34, d - 0.1, 0.12, 5), cd, x, 0.25, z).add(rbox(w, 0.86, 0.36, 0.16, 5), c, x, 0.5, z - d / 2 + 0.2).add(rbox(w - 0.5, 0.2, d - 0.42, 0.09, 5), c2, x, 0.48, z + 0.12);
      for (const s of [-1, 1]) K.add(rbox(0.3, 0.58, d - 0.06, 0.14, 5), c, x + s * (w / 2 - 0.15), 0.36, z + 0.02);
      K.add(pillowGeo(0.3, 0.24, 0.12, 8), '#ffd166', x + 0.14, 0.72, z - 0.12, -0.42, 0, 0.22);
    } else { // pot tanaman besar
      K.add(rbox(w - 0.06, 0.46, d - 0.06, 0.14, 5), white, x, 0.25, z).add(rbox(w + 0.02, 0.12, d + 0.02, 0.05), lerpHex(main, '#ffffff', 0.5), x, 0.46, z).add(rbox(w - 0.2, 0.05, d - 0.2, 0.02, 2), '#8a5f45', x, 0.51, z);
      for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.1 + (i % 4) * 0.08, h = 0.78 + (i % 5) * 0.12, ox = x + (((i * 7) % 5) - 2) * 0.12; K.add(tube([[ox, 0.5, z], [ox + sin(a) * r * 0.5, 0.5 + (h - 0.5) * 0.6, z + cos(a) * r * 0.5], [ox + sin(a) * r, h, z + cos(a) * r]], () => 0.022, null, 5, 5), '#4ea467').add(blob(0.17, 0.03, 0.25, 1.9, 12), ['#58b874', '#6fcd8b', '#4aa566'][i % 3], ox + sin(a) * (r + 0.13), h + 0.02, z + cos(a) * (r + 0.1), 0.45, a, 0); }
    } }
  // mainan di pinggir (di luar garis main): lampu, bantal numpuk, sandal, bola
  { const lx = -HX - 0.1, lz = -HZ - 0.25; K.add(new T.CylinderGeometry(0.3, 0.34, 0.09, 26), '#f0c36a', lx, 0.05, lz).add(new T.CylinderGeometry(0.035, 0.035, 1.6, 10), '#f0c36a', lx, 0.85, lz); }
  { const g = pillowGeo(0.44, 0.33, 0.17, 8), bx = HX - 0.02, bz = -HZ - 0.3; K.add(g, '#ffc3d6', bx, 0.18, bz, PI / 2, 0, 0.2).add(g, '#fff2b8', bx + 0.03, 0.47, bz, PI / 2, 0, -0.25).add(g, '#c8e6ff', bx - 0.02, 0.75, bz, PI / 2, 0, 0.1); }
  for (const s of [-1, 1]) K.add(blob(0.13, 0.05, 0.24, 2.4, 14), '#ffb3cb', -HX + 0.05 + s * 0.16, 0.06, HZ + 0.55, 0, s * 0.12).add(blob(0.13, 0.08, 0.12, 2.4, 12), '#ffd3e2', -HX + 0.05 + s * 0.16, 0.12, HZ + 0.47, 0, s * 0.12);
  { const bx = HX - 0.15, bz = HZ + 0.6; K.add(blob(0.32, 0.32, 0.32, 2, 22), '#ff7f96', bx, 0.32, bz); for (const a of [0, 1.05, 2.1]) K.add(new T.TorusGeometry(0.321, 0.026, 6, 28), '#fff', bx, 0.32, bz, 0.3, a, 0.2); }
  scene.add(K.mesh(0.14));

  // selimut kasur bermotif, kap lampu, karpet
  for (const h of heads) { const [c, x] = cv(256, 128); x.fillStyle = lerpHex(main, '#ffffff', 0.18); x.fillRect(0, 0, 256, 128); x.fillStyle = 'rgba(255,255,255,.85)'; for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) heart2d(x, 24 + i * 52 + (j % 2 ? 26 : 0), 22 + j * 42, 9); const m = new T.Mesh(rbox(h.w, 0.34, h.d, 0.13, 6), fur({ color: lerpHex(main, '#ffffff', 0.22) }, 0.2)); m.position.set(h.x, 0.48, h.z); m.castShadow = m.receiveShadow = true; scene.add(m);
    const top = new T.Mesh(new T.PlaneGeometry(h.w - 0.26, h.d - 0.24), new T.MeshStandardMaterial({ map: tex(c), roughness: 0.9 })); top.rotation.x = -PI / 2; top.position.set(h.x, 0.664, h.z); top.receiveShadow = true; scene.add(top);
    const fold = new T.Mesh(rbox(h.w + 0.03, 0.14, 0.26, 0.06, 4), fur({ color: '#ffffff' }, 0.2)); fold.position.set(h.x, 0.62, h.z - h.d / 2 + 0.05); fold.castShadow = fold.receiveShadow = true; scene.add(fold); }
  { const s = new T.Mesh(new T.CylinderGeometry(0.26, 0.42, 0.5, 26, 1, true), new T.MeshStandardMaterial({ color: '#fff0c9', emissive: '#ffcf7a', emissiveIntensity: 0.75, side: T.DoubleSide })); s.position.set(-HX - 0.1, 1.8, -HZ - 0.25); scene.add(s); }
  { const rug = new T.Group(), a = new T.Mesh(new T.CylinderGeometry(3.05, 3.09, 0.05, 72), fur({ color: '#ffd0e0' }, 0.06)); a.position.y = 0.012; a.receiveShadow = true; rug.add(a);
    const n = 76, s = new T.InstancedMesh(blob(0.15, 0.045, 0.15, 2, 12), fur({ color: '#ff9fc2' }, 0.1), n), M = new T.Matrix4(); for (let i = 0; i < n; i++) { const t = (i / n) * PI * 2; M.makeTranslation(sin(t) * 3.05, 0.02, cos(t) * 3.05); s.setMatrixAt(i, M); } s.receiveShadow = true; rug.add(s);
    const [c, x] = cv(512, 512); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 9; x.beginPath(); x.arc(256, 256, 214, 0, 7); x.stroke(); x.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 18; i++) { const t = (i / 18) * PI * 2; x.save(); x.translate(256 + sin(t) * 184, 256 + cos(t) * 184); x.rotate(-t); heart2d(x, 0, 0, 11); x.restore(); }
    const p = new T.Mesh(new T.CircleGeometry(3.0, 64), new T.MeshStandardMaterial({ map: tex(c), transparent: true, roughness: 1 })); p.rotation.x = -PI / 2; p.position.y = 0.04; p.receiveShadow = true; rug.add(p); scene.add(rug); }

  // lampu tumblr di dinding
  { const line = []; for (let i = 0; i <= 60; i++) { const u = i / 60; line.push(new T.Vector3(-SIDE + u * SIDE * 2, 4.05 - abs(sin(u * PI * 4)) * 0.42, BACK + 0.2)); } scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(line), 90, 0.014, 5), new T.MeshStandardMaterial({ color: '#7d69a8' })));
    const cols = ['#ffe08a', '#ffb3c9', '#b9e3ff', '#d4f5c9'], B = new T.InstancedMesh(blob(0.075, 0.1, 0.075, 2, 12), new T.MeshBasicMaterial({ color: '#ffffff' }), 29), M = new T.Matrix4(), C = new T.Color(), pts = []; for (let i = 1; i < 30; i++) { const p = line[i * 2]; M.makeTranslation(p.x, p.y - 0.09, p.z + 0.02); B.setMatrixAt(i - 1, M); B.setColorAt(i - 1, C.set(cols[i % 4])); pts.push(new T.Vector3(p.x, p.y - 0.09, p.z + 0.12)); } scene.add(B);
    const [hc, hx] = cv(64, 64), g = hx.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(255,225,170,.9)'); g.addColorStop(1, 'rgba(255,225,170,0)'); hx.fillStyle = g; hx.fillRect(0, 0, 64, 64); const L = new T.Points(new T.BufferGeometry().setFromPoints(pts), new T.PointsMaterial({ map: tex(hc), size: 0.9, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending })); scene.add(L); }

  const hemi = new T.HemisphereLight('#fff3f6', '#d9b9c9', 1.95), sun = new T.DirectionalLight('#ffe9cf', 2.1), lamp = new T.PointLight('#ffbf73', 9, 6, 1.7); sun.position.set(-4.5, 11, 6.5); sun.target.position.set(0, 0, 0.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 8, bottom: -7.5, near: 1, far: 26 }); sun.shadow.radius = 4; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; lamp.position.set(-HX - 0.1, 1.7, -HZ + 0.3); scene.add(hemi, sun, sun.target, lamp);

  // ---- Orang, bantal, efek ----
  const fx = makeFx3D(scene), pg = pillowGeo(), kinds = { me: look.me.toon === 'm' ? 'beruang' : 'kelinci' }; kinds.opp = look.opp.toon === 'm' ? 'beruang' : look.opp.toon === 'f' ? 'kelinci' : kinds.me === 'kelinci' ? 'beruang' : 'kelinci';
  const pm = { me: kinds.me === 'kelinci' ? pillowMat('#fff', '#ff8fb8', 'kelinci') : pillowMat('#fff', '#5aa7f5', 'beruang'), opp: kinds.opp === 'kelinci' ? pillowMat('#fff', '#ff8fb8', 'kelinci') : pillowMat('#fff', '#5aa7f5', 'beruang') };
  const actor = (who, src, l) => { const o = buildOrang({ kind: kinds[who], face: l.face, emoji: l.emoji }), held = new T.Mesh(pg, pm[who]), shade = blot(0.95, 0.5); held.castShadow = true; o.body.add(held); o.root.scale.setScalar(0.98); scene.add(o.root, shade);
    const stars = new T.Group(); for (let i = 0; i < 4; i++) { const s = new T.Mesh(starGeo(), new T.MeshBasicMaterial({ color: '#ffd84d' })); s.position.set(cos((i * PI) / 2) * 0.62, 0, sin((i * PI) / 2) * 0.62); stars.add(s); } stars.position.y = 2.12; stars.visible = false; o.body.add(stars);
    return { ...o, who, src, held, shade, stars, ph: 0, thr: 9, hit: 9, pop: 1, dust: 0, yaw: 0, sp: 0, vx: 0, end: 0, side: 0, cur: { y: 0, sq: 0, roll: 0, tilt: 0, lz: 0, aLx: 0, aRx: 0, aLz: 0, aRz: 0, hz: 0, hx: 0 } }; };
  let sg = null; function starGeo() { if (sg) return sg; const s = new T.Shape(); for (let k = 0; k < 10; k++) { const q = (k * PI) / 5 + PI / 2, r = k % 2 ? 0.055 : 0.13; k ? s.lineTo(cos(q) * r, sin(q) * r) : s.moveTo(cos(q) * r, sin(q) * r); } return (sg = new T.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false })); }
  const A = { me: actor('me', me, look.me), opp: actor('opp', opp, look.opp) }; A.me.foe = A.opp; A.opp.foe = A.me;
  // lingkaran di bawah kaki sendiri, biar nggak ketuker
  const ring = new T.Mesh(new T.RingGeometry(0.56, 0.66, 48), new T.MeshBasicMaterial({ color: main, transparent: true, opacity: 0.9, depthWrite: false })); ring.rotation.x = -PI / 2; ring.position.y = 0.055; scene.add(ring);
  const fly = new Map(), drop = []; let time = 0, open = 0, result = null;

  function pillowMesh(pl) { const o = new T.Mesh(pg, pm[pl.owner]); o.castShadow = true; o.scale.setScalar(1.12); const s = blot(0.55, 0.42); scene.add(o, s); return { o, s, pl, t: 0, trail: 0, hit: false }; }
  function kill(id, f) { fly.delete(id); f.s.removeFromParent(); f.s.geometry.dispose(); f.s.material.map.dispose(); f.s.material.dispose();
    const v = f.pl, p = f.o.position; if (!f.hit) { fx.feathers(p.x, p.y, p.z, 5, 1.6); fx.puff(p.x, p.y, p.z, 3, 0.8); }
    drop.push({ o: f.o, vx: -v.vx / 100 * 0.16, vz: -v.vy / 100 * 0.16, vy: 2.4, t: 0 }); }

  function poseActor(a, dt, st) {
    const s = a.src, x = gx(s.x), z = gz(s.y), vx = (s.mvx || 0) / 100, vz = (s.mvy || 0) / 100, sp = st.state === 'fight' ? Math.hypot(vx, vz) : 0; a.thr += dt; a.hit += dt; a.sp += (sp - a.sp) * min(1, dt * 12); a.vx += ((st.state === 'fight' ? vx : 0) - a.vx) * min(1, dt * 10);
    const run = clamp(a.sp / 3.2), dash = s.dash > 0; a.ph += dt * (dash ? 21 : 6.5 + run * 7.5);
    const P = { y: 0, sq: sin(time * 2.4 + (a.who === 'me' ? 0 : 1.4)) * 0.018, roll: 0, tilt: 0, aLx: -1.15, aRx: -1.15, aLz: 0.34, aRz: -0.34, hz: sin(time * 1.3 + (a.who === 'me' ? 0 : 2)) * 0.025, hx: 0, lz: 0 }, step = sin(a.ph);
    // saling hadap-hadapan; ngadep kamera cuma pas siap-siap & pas selesai
    const cam = result || (st.state === 'intro' && st.stateT < 0.95), want = cam ? 0 : Math.atan2(gx(a.foe.src.x) - x, gz(a.foe.src.y) - z); let dy = (want - a.yaw) % (PI * 2); if (dy > PI) dy -= PI * 2; if (dy < -PI) dy += PI * 2; a.yaw += dy * (1 - exp(-dt * (cam ? 9 : 11)));
    const front = cos(a.yaw), turn = sin(a.yaw); a.side += (clamp(0.35 - front * 1.4) - a.side) * min(1, dt * 10); // dari belakang, bantalnya dipegang di samping biar tetap kelihatan
    let foot = 0, holding = s.ammo > 0 && a.thr > 0.34 && a.hit > 0.4;
    if (run > 0.05) { P.y = abs(step) * 0.15 * run; P.sq += (abs(step) - 0.45) * 0.09 * run; P.roll = step * 0.075 * run - clamp(a.vx * 0.045, -0.2, 0.2); P.lz = clamp(vz * 0.04, -0.17, 0.17); P.hz = -step * 0.05 * run; foot = run; if (!holding) { P.aLx = -0.2 + step * 0.9; P.aRx = -0.2 - step * 0.9; P.aLz = -0.35; P.aRz = 0.35; } }
    else if (!holding) { P.aLx = P.aRx = -0.12; P.aLz = -0.28; P.aRz = 0.28; }
    if (dash) { P.sq -= 0.13; P.tilt = 0.2; P.roll -= clamp(a.vx * 0.03, -0.32, 0.32); a.dust -= dt; if (a.dust <= 0) { a.dust = 0.04; fx.puff(x - vx * 0.04, 0.14, z - vz * 0.04 + 0.1, 1, 0.75, 0.5); } }
    if (a.thr < 0.42) { const u = a.thr / 0.42, k = u < 0.3 ? 1 - u / 0.3 * 0.1 : (1 - u) / 0.7; P.aLx = P.aRx = -0.5 - 2.5 * k; P.aLz = 0.12; P.aRz = -0.12; P.tilt = u < 0.3 ? -0.08 : 0.2 * k; P.y += sin(u * PI) * 0.16; P.sq += 0.08 * sin(u * PI); }
    if (a.hit < 0.75) { const u = a.hit / 0.75, k = (1 - u) * (1 - u); P.sq -= 0.3 * k * cos(u * 13); P.roll += a.hs * 0.42 * k; P.hz += a.hs * 0.35 * k * cos(u * 9); P.tilt -= 0.25 * k; P.aLx = P.aRx = -0.4; P.aLz = -1.5 * (1 - u); P.aRz = 1.5 * (1 - u); }
    if (st.state === 'intro') { const h = abs(sin(time * 5.2 + (a.who === 'me' ? 0 : 0.8))); P.y += h * 0.2; P.sq += (h - 0.4) * 0.08; holding = true; P.aLx = P.aRx = -1.5 - h * 1.1; }
    if (holding && a.thr > 0.42 && a.hit > 0.75 && st.state === 'fight') { P.aRx += (-0.75 - P.aRx) * a.side; P.aRz += (1.15 - P.aRz) * a.side; P.aLx += ((run > 0.05 ? -0.2 + step * 0.9 : -0.15) - P.aLx) * a.side; P.aLz += (-0.3 - P.aLz) * a.side; }
    const win = result && (result.draw || result.won === (a.who === 'me')); a.end = result ? min(1, a.end + dt * 3) : 0;
    if (result && win) { const h = abs(sin(time * 7)); P.y = h * 0.55; P.sq = (h - 0.35) * 0.12; P.aLx = P.aRx = 0; P.aLz = -2.5 - sin(time * 14) * 0.2; P.aRz = 2.5 + sin(time * 14) * 0.2; P.hz = sin(time * 7) * 0.1; P.roll = 0; holding = false; }
    if (result && !win) { P.y = -0.06; P.sq = -0.13 + sin(time * 3) * 0.02; P.roll = sin(time * 2.6) * 0.09; P.hz = sin(time * 2.6 + 0.6) * 0.2; P.hx = 0.12; P.aLx = P.aRx = -0.25; P.aLz = -0.55; P.aRz = 0.55; holding = false; foot = 0; }
    const c = a.cur, k = 1 - exp(-dt * 20), kf = 1 - exp(-dt * 34); for (const n in c) c[n] += (P[n] - c[n]) * (n === 'y' || a.hit < 0.5 || a.thr < 0.42 ? kf : k);
    a.root.position.set(x, 0, z); a.body.position.y = max(-0.1, c.y); a.body.scale.set(1 - c.sq * 0.6, 1 + c.sq, 1 - c.sq * 0.6); a.body.rotation.set(c.tilt * front + c.lz, a.yaw, c.roll - c.tilt * turn, 'ZXY');
    a.head.rotation.set(c.hx - c.tilt * 0.6, front > 0 ? -clamp(a.yaw, -0.6, 0.6) * 0.5 : 0, (c.hz - c.roll * 0.5) * (front < 0 ? -1 : 1));
    a.arms[0].rotation.set(c.aLx, 0, c.aLz); a.arms[1].rotation.set(c.aRx, 0, c.aRz);
    a.feet.forEach((f, i) => { const q = sin(a.ph + (i ? PI : 0)); f.position.z = 0.05 + q * 0.2 * foot + (a.end && !win ? 0.22 * a.end : 0); f.position.y = 0.13 + max(0, cos(a.ph + (i ? PI : 0))) * 0.13 * foot; f.rotation.x = -(a.end && !win ? 0.9 * a.end : 0) - q * 0.25 * foot; });
    a.ears.forEach((e) => { const u = e.userData, soft = a.kind === 'kelinci' ? 1 : 0.25; e.rotation.z = u.z - u.s * (abs(step) * 0.16 * run + (a.end && !win ? 0.75 : 0)) * soft + sin(time * 1.6 + u.s) * 0.03 * soft; e.rotation.x = (-c.y * 1.1 - run * 0.18) * soft; });
    a.pop += ((holding ? 1 : 0) - a.pop) * min(1, dt * (holding ? 13 : 40)); a.held.visible = a.pop > 0.03; if (a.held.visible) { const up = clamp((-c.aLx - 1.15) / 1.6); const sd = a.side * (1 - up); a.held.position.set(0.74 * sd, 0.66 + up * 1.5 + 0.2 * sd, (0.52 - up * 0.42) * (1 - sd) + 0.3 * sd); a.held.rotation.set(-0.12 - up * 0.5, 0.35 * sd, sin(time * 3) * 0.03 - 0.3 * sd); a.held.scale.setScalar(a.pop * (1 + sin(a.pop * PI) * 0.35)); }
    a.stars.visible = a.hit < 0.9 || Boolean(result && !win); if (a.stars.visible) { a.stars.rotation.y = time * 5.5; a.stars.children.forEach((s2) => (s2.rotation.y = -time * 5.5)); }
    a.flash(s.inv > 0 ? (Math.floor(s.inv * 13) % 2 ? 0.5 : 0) : 0);
    a.shade.position.set(x, 0.06, z + 0.02); a.shade.material.opacity = 0.5 - min(0.25, c.y * 0.5);
  }

  const box = (a, wide) => { const x = gx(a.src.x), z = gz(a.src.y), m = 1.2 + wide, up = result ? 3.5 : 2.55; return [[x - m, 0, z + 0.95], [x + m, 0, z + 0.95], [x - m, up, z - 0.9], [x + m, up, z - 0.9]]; };
  return {
    pad: S.pad, stage: S,
    resize() { S.resize(); if (!S.W) return; const a = (S.H - S.pad.top - S.pad.bottom) / S.W, d = PITCH[0] + (PITCH[1] - PITCH[0]) * clamp((a - 0.75) / 0.45); S.tilt(d); for (const k of ['me', 'opp']) A[k].lean.rotation.x = (-d / 2 * PI) / 180; },
    throwBy(who) { A[who].thr = 0; },
    dash(who) { const a = A[who]; fx.puff(gx(a.src.x), 0.2, gz(a.src.y), 7, 1.1, 1.5); },
    hit(who, pl) { const a = A[who], x = gx(a.src.x), z = gz(a.src.y); a.hit = 0; a.hs = (pl?.vx || 0) >= 0 ? -1 : 1; const f = pl && fly.get(pl.id); if (f) f.hit = true;
      fx.feathers(x, 1.3, z, 26, 3.4); fx.puff(x, 1.2, z + 0.2, 7, 1.3, 2); fx.word(['PUKK!', 'BUKK!', 'KENA!'][Math.floor(Math.random() * 3)], x, 2.75, z - 0.6, who === 'me' ? '#e0457b' : '#7b45c9'); S.shake(who === 'me' ? 0.2 : 0.11); },
    over(r) { result = r; if (r.won || r.draw) fx.feathers(gx(me.x), 2.6, gz(me.y), 30, 4); if (!r.won) fx.feathers(gx(opp.x), 2.6, gz(opp.y), 30, 4); },
    reset() { result = null; fx.clear(); for (const [id, f] of fly) { f.hit = true; kill(id, f); } A.me.hit = A.opp.hit = A.me.thr = A.opp.thr = 9; },
    frame(dt, st) {
      time += dt; S.resize(); if (!S.W) return;
      for (const pl of st.pillows) { let f = fly.get(pl.id); if (!f) fly.set(pl.id, (f = pillowMesh(pl))); f.t += dt; f.seen = time; const x = gx(pl.x), z = gz(pl.y), y = 1.12 + sin(min(1, f.t * 2.4) * PI) * 0.32, ang = Math.atan2(pl.vx, pl.vy);
        f.o.position.set(x, y, z); f.o.rotation.set(f.t * 11, ang, 0.35, 'YXZ'); f.s.position.set(x, 0.065, z); f.trail -= dt; if (f.trail <= 0) { f.trail = 0.045; fx.puff(x, y, z, 1, 0.55, 0.3); if (Math.random() < 0.3) fx.feathers(x, y, z, 1, 0.5); } }
      for (const [id, f] of fly) if (f.seen !== time) kill(id, f);
      for (let i = drop.length; i--;) { const d = drop[i], p = d.o.position; d.t += dt; d.vy -= 13 * dt; p.x += d.vx * dt; p.z += d.vz * dt; p.y += d.vy * dt; if (p.y < 0.2) { p.y = 0.2; d.vy = abs(d.vy) > 1.5 ? -d.vy * 0.3 : 0; d.vx *= 0.6; d.vz *= 0.6; } const lie = p.y <= 0.21 ? 1 : 0; d.o.rotation.x += lie ? (Math.round((d.o.rotation.x - PI / 2) / PI) * PI + PI / 2 - d.o.rotation.x) * min(1, dt * 14) : dt * 6; const s = 1.12 * clamp((1.5 - d.t) * 3.5); d.o.scale.setScalar(max(0.001, s)); if (d.t > 1.5) { d.o.removeFromParent(); drop.splice(i, 1); } }
      poseActor(A.me, dt, st); poseActor(A.opp, dt, st); fx.update(dt, time);
      ring.position.x = gx(me.x); ring.position.z = gz(me.y); const pu = 1 + sin(time * 4) * 0.04; ring.scale.setScalar(pu); ring.material.opacity = me.dash > 0 ? 0.4 : 0.85;
      // kamera: ngikutin kalian berdua, maju kalau deket-deketan
      if (st.state === 'intro' && open < 0.01) { S.aim([[-SIDE + 0.4, 0, HZ], [SIDE - 0.4, 0, HZ], [0, 4.3, BACK]]); S.moveCam(1); }
      open = min(1, open + dt * 0.8);
      S.aim(result ? [...box(result.won ? A.me : result.draw ? A.me : A.opp, 0.7), ...(result.draw ? box(A.opp, 0.3) : [])] : [...box(A.me, 0), ...box(A.opp, 0)], result ? 16.5 : 21.5, 0.42);
      S.moveCam(1 - exp(-dt * (st.state === 'intro' ? 2.4 : 3.6)));
      S.render(dt, time);
    },
    destroy() { S.destroy(); },
  };
}
