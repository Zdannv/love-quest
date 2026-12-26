// Panggung peliharaan 3D: kamar (pet-room.js) + hewan (pet-model.js) + aksesoris (pet-acc.js), dirender pakai three.js (MIT: js/vendor/three-LICENSE.txt).
// three.js baru dimuat pas layar peliharaan dibuka, jadi halaman lain nggak jadi berat.
// Semua gerakan dihitung dari kode: tiap saat ada "pose tujuan", badan ngejar pose itu pelan-pelan biar mulus.
import { buildPet, HEAD, BODY, blob, fur } from './pet-model.js';
import { buildRoom, moodAt, BED } from './pet-room.js';
import { buildAcc } from './pet-acc.js';
import { kepak } from './mewah.js';

let THREE = null;
const lib = async () => (THREE ||= await import('./vendor/three.module.min.js'));
const { sin, abs, PI, min, max } = Math;
const clamp01 = (v) => max(0, min(1, v)), ease = (t) => t * t * (3 - 2 * t);
const TINGGI = { pesta: 0.4, santa: 0.3, tinggi: 0.32, halo: 0.3, mahkota: 0.24, berlian: 0.38, galaksi: 0.42, topi: 0.16 }; // tinggi topi, biar gelembung ngobrolnya nggak nutupin
const REST = { x: 0, z: 0.12 }; // tempat duduk biasanya (tengah karpet)

// Gerakan sekali jalan: t = detik berjalan, u = 0…1. Ngubah pose P.
const CLIPS = {
  happy: { d: 1.15, f(P, t, u) { const h = abs(sin(u * PI * 2)); P.y += h * 0.26; P.sq += (h - 0.35) * 0.1; P.aL = P.aR = 2.2; P.eye = 'joy'; P.mouth = 0.75; P.ear = -0.18 * h; P.wag = 3; } },
  dance: { d: 2.7, f(P, t, u) { const b = sin(t * 9.4), e = u > 0.74 ? (u - 0.74) / 0.26 : 0; P.y += abs(b) * 0.1; P.sq += abs(b) * 0.05; P.roll += b * 0.13 * (1 - e); P.hz += -b * 0.14 * (1 - e); P.aL = 1.2 + b * 0.95; P.aR = 1.2 - b * 0.95; P.spin = ease(e) * PI * 2; P.eye = 'joy'; P.mouth = 0.6; P.wag = 3; } },
  eat: { d: 2.1, f(P, t, u) { const c = abs(sin(t * 11)); P.mouth = t < 0.18 ? 1 : u < 0.8 ? c * 0.62 : 0; P.hx += u < 0.8 ? 0.05 + c * 0.05 : -0.06; P.sq -= c * 0.018; P.aL = P.aR = 0.35; P.ax = -1.1; P.eye = u > 0.24 ? 'joy' : 'open'; P.wag = 2.4; } },
  sad: { d: 1.9, f(P, t, u) { const k = min(1, u * 5, (1 - u) * 5); P.hx += 0.24 * k; P.hz += sin(t * 5) * 0.07 * k; P.ear = 0.7 * k; P.eye = 'sad'; P.sq -= 0.05 * k; P.wag = 0.2; } },
  wave: { d: 1.7, f(P, t, u) { const k = min(1, u * 6, (1 - u) * 6); P.aR = 0.2 + 2.35 * k + sin(t * 13) * 0.35 * k; P.hz += -0.12 * k; P.roll += -0.05 * k; P.eye = u > 0.2 && u < 0.85 ? 'joy' : 'open'; P.mouth = 0.55 * k; P.wag = 2; } },
  yawn: { d: 1.9, f(P, t, u) { const k = sin(min(1, u * 1.15) * PI); P.mouth = k; P.hx -= 0.24 * k; P.aL = P.aR = 0.2 + 2.3 * k; P.sq += 0.06 * k; P.eye = 'shut'; } },
  jump: { d: 0.62, f(P, t, u) { P.y += sin(u * PI) * 0.4; P.sq += sin(u * PI * 2) * 0.1; P.aL = P.aR = 2.4 * sin(u * PI); P.eye = 'joy'; P.mouth = 0.6; P.wag = 3; } },
  shake: { d: 0.9, f(P, t, u) { const k = sin(u * PI); P.hz += sin(t * 46) * 0.2 * k; P.roll += -sin(t * 46) * 0.08 * k; P.eye = 'shut'; P.ear = sin(t * 46) * 0.4 * k; } },
  tilt: { d: 1.8, f(P, t, u) { const k = min(1, u * 5, (1 - u) * 5); P.hz += 0.24 * k; P.ear = -0.12 * k; } },
  peek: { d: 2.4, f(P, t, u) { const k = min(1, u * 5, (1 - u) * 5); P.hy += sin(u * PI * 2) * 0.55 * k; } },
  // ---- Jurus Legendary: terbang + nyembur api, ngaum, naik pelangi, terbakar terus lahir lagi ----
  naga: { d: 4.3, f(P, t, u) { const n = ease(clamp01(t / 0.7)) * ease(clamp01((4.3 - t) / 0.6)), a = t > 1 && t < 3.1; P.y += n * (0.62 + sin(t * 3.4) * 0.06); P.aL = P.aR = 0.2 + n * 1.3; P.wag = 2; P.hx += a ? -0.05 + sin(t * 24) * 0.02 : 0; P.mouth = a ? 1 : 0; P.hy += a ? sin((t - 1) * 3) * 0.42 : 0; P.roll += sin(t * 2.2) * 0.06 * n; P.eye = a ? 'open' : t > 3.1 ? 'joy' : 'open'; P.spin = t < 0.75 ? ease(t / 0.75) * PI * 2 : 0; } },
  dino: { d: 3.4, f(P, t, u) { const siap = clamp01(t / 0.45) * (t < 0.55 ? 1 : 0), a = t > 0.55 && t < 2.1, k = a ? min(1, (t - 0.55) * 8, (2.1 - t) * 5) : 0, h = t > 2.1 && t < 3.1 ? abs(sin(((t - 2.1) / 0.5) * PI)) : 0; P.sq += -0.12 * siap + 0.09 * k; P.hx += 0.2 * siap - 0.3 * k; P.mouth = k; P.hz += sin(t * 40) * 0.07 * k; P.aL = P.aR = 0.2 + k * 2.1; P.gede = 1 + 0.2 * k; P.y += h * 0.34; P.eye = a ? 'shut' : t > 2.1 ? 'joy' : 'open'; P.wag = 3; } },
  unicorn: { d: 4.4, f(P, t, u) { const n = ease(clamp01(t / 0.8)) * ease(clamp01((4.4 - t) / 0.7)); P.y += n * (0.55 + sin(t * 4) * 0.08); P.roll += sin(t * 2) * 0.1 * n; P.aL = P.aR = 0.3 + n * 1.5; P.eye = 'joy'; P.mouth = 0.5 * n; P.spin = t > 1 && t < 2.4 ? ease((t - 1) / 1.4) * PI * 4 : 0; P.wag = 3; P.geser = sin(t * 1.43) * 0.55 * n; } },
  phoenix: { d: 4.8, f(P, t, u) { const naik = ease(clamp01(t / 1.1)); if (t < 1.5) { P.y += naik * 0.45; P.aL = P.aR = 0.2 + naik * 1.6; P.spin = ease(clamp01(t / 1.5)) * PI * 4; P.gede = t > 1.15 ? max(0.02, 1 - (t - 1.15) / 0.3) : 1; P.eye = 'shut'; } else if (t < 2.5) { P.gede = 0.02; P.y += 0.02; } else { const v = t - 2.5, b = 1 + Math.exp(-v * 5) * sin(v * 17) * 0.35; P.gede = clamp01(v / 0.22) * b; P.y += clamp01(v / 0.3) * clamp01((4.8 - t) / 0.7) * 0.5; P.aL = P.aR = 2.2 * clamp01((4.6 - t) / 0.6); P.eye = 'joy'; P.mouth = 0.8 * clamp01((4.4 - t) / 0.4); P.wag = 3; } } },
  hop: { d: 0.5, f(P, t, u) { P.y += sin(u * PI) * 0.13; P.sq += sin(u * PI * 2) * 0.06; } },
};
// Kamera: tiap layar punya sudut sendiri [posisi x y z, arah lihat x y z]
const VIEW = { home: [0, 1.95, 6.7, 0, 1.02, 0], toko: [0, 1.7, 5.7, 0, 0.98, 0], pilih: [0, 1.75, 5.9, 0, 0.95, 0], mandi: [0, 2.15, 5.4, 0, 0.93, 0.1], main: [0, 1.95, 6.9, 0, 1.15, 0], bobo: [0.6, 1.85, 4.7, 0.82, 0.74, -0.5] };

export async function createPet3D() {
  await lib();
  const T = THREE, el = document.createElement('div'); el.className = 'pet3d';
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: Boolean(window.__lqTest) });
  let ratio = min(window.devicePixelRatio || 1, 2); renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.outputColorSpace = T.SRGBColorSpace;
  el.appendChild(renderer.domElement);

  const css = getComputedStyle(document.documentElement), theme = { main: css.getPropertyValue('--pink').trim() || '#9a68e6', accent: css.getPropertyValue('--accent2').trim() || '#f0567f' };
  const scene = new T.Scene(); scene.background = new T.Color(theme.main).lerp(new T.Color('#fff'), 0.7);
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 40), room = buildRoom(T, theme); scene.add(room.group);
  const holder = new T.Group(); scene.add(holder);
  // bayangan lembut di bawah badan
  const bc = document.createElement('canvas'); bc.width = bc.height = 64; { const x = bc.getContext('2d'), g = x.createRadialGradient(32, 32, 3, 32, 32, 31); g.addColorStop(0, 'rgba(70,30,60,.6)'); g.addColorStop(1, 'rgba(70,30,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  const blot = new T.Mesh(new T.PlaneGeometry(1.25, 1.05), new T.MeshBasicMaterial({ map: new T.CanvasTexture(bc), transparent: true, depthWrite: false })); blot.rotation.x = -PI / 2; blot.position.y = 0.044; scene.add(blot);
  // busa di kepala (nambah pas digosok)
  const foam = new T.InstancedMesh(blob(0.075, 0.075, 0.075, 2, 12), fur({ color: '#ffffff' }, 0.4), 60); foam.count = 0; foam.castShadow = true; foam.frustumCulled = false;

  let pet = null, kind = null, outfitId = null, outfit = null, pop = 0, size = 1, sizeNow = 1;
  let sleeping = false, inBed = 0, stats = { hunger: 80, clean: 80, fun: 80, energy: 80 }, view = 'home', bath = 0, foamN = 0, foamAt = [];
  let clip = null, clipT = 0, idleT = 3, blinkT = 2, blinkV = 0, target = null, running = false, raf = 0, W = 0, H = 0, hopT = 0;
  let gaze = { x: 0, y: 0, t: 0 }, gx = 0, gy = 0, hour = new Date().getHours() + new Date().getMinutes() / 60;
  const cur = { y: 0, sq: 0, roll: 0, hx: 0, hy: 0, hz: 0, aL: 0, aR: 0, ax: 0, ear: 0, mouth: 0, wag: 1, gede: 1, geser: 0 }, cam = { x: 0, y: 1.95, z: 6.7, tx: 0, ty: 1.02, tz: 0 };
  const clock = new T.Clock(); let time = 0, slow = 0, frames = 0;

  // Bara, asap & bintang buat jurus: satu kumpulan benda kecil, dipakai gantian
  const NB = 150, bara = new T.InstancedMesh(blob(1, 1, 1, 2, 10), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95 }), NB), BR = Array.from({ length: NB }, () => ({ l: 0 })), bm = new T.Matrix4(), bcol = new T.Color(); let bi = 0, getar = 0, cahaya = 0, terbang = null, lariX = 0; bara.frustumCulled = false; bara.visible = false; scene.add(bara); for (let i = 0; i < NB; i++) bara.setColorAt(i, bcol.set('#fff'));
  const nyala = new T.PointLight('#ff8a2a', 0, 7, 1.6); nyala.position.set(0, 1.3, 1); scene.add(nyala);
  const API = ['#ff4a2e', '#ff7a1e', '#ffb02e', '#ffe066'], NYALA = ['#fff3b0', '#ffc93d', '#ff8a24', '#f0452c', '#8d6a78'].map((c) => new T.Color(c));
  function lempar(x, y, z, vx, vy, vz, warna, s, umur, g = 0) { const b = BR[bi = (bi + 1) % NB]; Object.assign(b, { x, y, z, vx, vy, vz, s, l: umur, m: umur, g, api: API.includes(warna) }); bara.setColorAt(bi, bcol.set(warna)); bara.instanceColor.needsUpdate = true; bara.visible = true; }
  function stepBara(dt) { if (!bara.visible) return; let ada = false; for (let i = 0; i < NB; i++) { const b = BR[i]; if (b.l <= 0) { bm.makeScale(0, 0, 0); bara.setMatrixAt(i, bm); continue; } ada = true; b.l -= dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y = max(0.03, b.y + b.vy * dt); b.z += b.vz * dt; const k = clamp01(1 - b.l / b.m), s = b.s * (k < 0.25 ? 0.4 + k * 2.4 : (1 - (k - 0.25) / 0.75) ** 0.7); if (b.api) { const q = min(3.99, k * 4), n = q | 0; bara.setColorAt(i, bcol.copy(NYALA[n]).lerp(NYALA[n + 1], q - n)); bara.instanceColor.needsUpdate = true; } bm.makeScale(s, s * (b.api ? 1.25 : 1), s).setPosition(b.x, b.y, b.z); bara.setMatrixAt(i, bm); } bara.instanceMatrix.needsUpdate = true; if (!ada) bara.visible = false; }
  // Pelangi di belakang unicorn: numbuh dari kiri ke kanan
  let pelangi = null; const buatPelangi = () => { const g = new T.Group(); ['#ff7f9f', '#ffb35c', '#ffe26b', '#7fe0a0', '#6cc6ff', '#b08cff'].forEach((c, i) => { const m = new T.Mesh(new T.TorusGeometry(1.62 - i * 0.105, 0.056, 10, 60, PI), new T.MeshBasicMaterial({ color: c, transparent: true })); m.geometry.setDrawRange(0, 0); g.add(m); }); g.position.set(0, 0.03, -0.62); scene.add(g); return g; };
  const acak = (a, b) => a + Math.random() * (b - a); let jatuhT = 0;
  function efekJurus(dt) { // dipanggil tiap frame selama jurusnya jalan
    const n = clip && clip.jurus, t = clipT, p = holder.position; kepak.v = terbang !== null || (n && n !== 'dino') ? 4.2 : 1;
    if (n === 'naga' && t > 1.05 && t < 3.05) { v3.set(0, -0.16, 0.66).applyMatrix4(pet.head.matrixWorld); const a = pet.head.rotation.y + holder.rotation.y; for (let i = 0; i < 3; i++) { const q = acak(3, 4.4), b = a + acak(-0.17, 0.17); lempar(v3.x, v3.y, v3.z, Math.sin(b) * q, acak(-0.75, 0.15), Math.cos(b) * q, API[(Math.random() * 4) | 0], acak(0.09, 0.2), acak(0.4, 0.62), -1.6); } cahaya = 9; }
    if (n === 'dino') { if (t > 0.55 && t < 2.1) { getar = max(getar, 0.075); if (Math.random() < 0.5) lempar(acak(-1.4, 1.4), 0.05, acak(-0.3, 1), acak(-0.4, 0.4), acak(0.5, 1.3), 0.2, '#f3e4d3', acak(0.06, 0.13), 0.8, 1); } for (const w of [2.6, 3.1]) if (t >= w && t - dt < w) { getar = 0.13; for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; lempar(p.x + Math.cos(a) * 0.4, 0.06, p.z + sin(a) * 0.3, Math.cos(a) * 1.6, acak(0.4, 0.9), sin(a) * 1.2, '#f3e4d3', acak(0.09, 0.15), 0.7, 1); } } }
    if (n === 'unicorn') { pelangi ||= buatPelangi(); const k = ease(clamp01((t - 0.3) / 1.2)), h = clamp01((4.3 - t) / 0.6); pelangi.visible = true; pelangi.children.forEach((m) => { m.geometry.setDrawRange(0, Math.round((m.geometry.index.count * k) / 6) * 6); m.material.opacity = h; }); if (Math.random() < 0.55) lempar(p.x + acak(-0.4, 0.4), p.y + acak(0.3, 1.2), p.z - 0.2, acak(-0.3, 0.3), acak(-0.5, 0.2), 0.1, ['#ff9fc6', '#ffe08a', '#8fdcf5', '#c7b2ff'][(Math.random() * 4) | 0], acak(0.035, 0.07), 1, 0.6); } else if (pelangi) pelangi.visible = false;
    if (n === 'phoenix') { const inti = t > 0.35 && t < 2.5; if (inti) { const r = t < 1.4 ? 0.55 : 0.28; for (let i = 0; i < 3; i++) { const a = Math.random() * PI * 2; lempar(p.x + Math.cos(a) * r, p.y + acak(0.05, t < 1.4 ? 1.1 : 0.3), p.z + sin(a) * r + 0.1, -Math.cos(a) * 0.4, acak(1, 2.2), 0, API[(Math.random() * 4) | 0], acak(0.08, 0.17), acak(0.4, 0.7)); } cahaya = 8; } if (t >= 2.5 && t - dt < 2.5) { getar = 0.09; cahaya = 16; for (let i = 0; i < 46; i++) { const a = Math.random() * PI * 2, q = acak(1.2, 3.4); lempar(p.x, 0.6, p.z + 0.1, Math.cos(a) * q, acak(0.4, 3.6), sin(a) * q * 0.6, API[(Math.random() * 4) | 0], acak(0.06, 0.15), acak(0.6, 1.1), 3); } } }
    cahaya = max(0, cahaya - dt * 26); nyala.intensity = cahaya; nyala.position.set(p.x, p.y + 1, p.z + 1.1); getar = max(0, getar - dt * 0.22); stepBara(dt);
  }
  function fit() {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height || (r.width === W && r.height === H)) return;
    W = r.width; H = r.height; renderer.setSize(W, H, false); camera.aspect = W / H;
  }
  const setMood = (now) => room.setMood(sleeping ? 'bobo' : moodAt(hour), now);
  setMood(true);

  async function load(k) {
    if (k === kind && pet) return;
    kind = k;
    if (outfit) { outfit.removeFromParent(); outfit = null; }
    foam.removeFromParent();
    if (pet) { holder.remove(pet.root); pet.dispose(); }
    pet = buildPet(T, k); holder.add(pet.root); pet.head.add(foam); mountOutfit(); look(); pet.dim(room.dim);
    if (sleeping) pet.eyes('shut'); else play('wave');
  }
  function mountOutfit() {
    if (outfit) { outfit.removeFromParent(); outfit = null; }
    if (!pet || !outfitId) return;
    outfit = buildAcc(T, outfitId); if (outfit) { pet.head.add(outfit); pop = 1; }
  }
  function look() { if (!pet) return; const c = stats.clean; pet.dirt(c >= 45 ? 0 : 0.25 + (1 - c / 45) * 0.6); room.setFood(clamp01(0.15 + stats.hunger / 100)); }
  function play(n) { clip = CLIPS[n] || null; clipT = 0; }
  const low = () => stats.hunger < 30 || stats.clean < 30 || stats.fun < 30;

  // Lompat-lompat kecil ke (x, z). true = nyampe
  function go(x, z, sp, dt, P) {
    const p = holder.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < 0.05) { hopT = 0; return true; }
    let da = Math.atan2(dx, dz) - holder.rotation.y; da = ((((da + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI; holder.rotation.y += da * min(1, dt * 9);
    hopT += dt * (sp > 1.4 ? 3.3 : 2.3); const h = abs(sin(hopT * PI)), v = min(d, sp * dt * (0.45 + h * 0.8));
    P.y += h * 0.13; P.sq += (h - 0.4) * 0.1; P.roll += sin(hopT * PI) * 0.06; P.aL = P.aR = 0.3 + h * 0.5; P.wag = 2; P.ear = -0.15 * h;
    p.x += (dx / d) * v; p.z += (dz / d) * v; return false;
  }

  function step(dt) {
    time += dt; if (!pet) return;
    const P = { y: 0, sq: sin(time * 2.3) * 0.014, roll: 0, hx: 0, hy: 0, hz: sin(time * 0.9) * 0.02, aL: 0.1, aR: 0.1, ax: 0, ear: 0, mouth: 0, wag: 1, eye: 'open', spin: 0, gede: 1, geser: 0 }, p = holder.position;
    let fast = 12;
    if (sleeping) { // jalan ke kasur dulu, baru merem
      if (inBed > 0 || go(BED.x, BED.z + 0.02, 1.7, dt, P)) inBed = min(1, inBed + dt / 0.8);
      if (inBed) { const k = ease(inBed); p.x = BED.x; p.z = BED.z + 0.02; holder.rotation.y += (-0.12 - holder.rotation.y) * min(1, dt * 5); P.sq = -0.05 + sin(time * 1.5) * 0.022; P.hx = 0.2 * k; P.hz = 0.17 * k + sin(time * 1.5) * 0.012; P.eye = 'shut'; P.ear = 0.3; P.wag = 0.1; P.y = 0.1 * k; fast = 5; }
    } else {
      if (inBed > 0) { inBed = max(0, inBed - dt / 0.5); if (!inBed) { play('yawn'); target = { ...REST, run: true }; } }
      if (low()) { P.eye = 'sad'; P.ear = 0.45; P.hx += 0.07; P.wag = 0.35; }
      if (stats.energy < 25) { blinkV = max(blinkV, 0.42); P.hx += 0.05; }
      if (view === 'mandi') { P.y += bath * 0.13; P.aL = P.aR = 0.85 + sin(time * 5) * 0.25; P.eye = 'open'; P.ear = 0; }
      if (terbang !== null) { // mainan Legendary: ngikutin jari sambil terbang
        const d = terbang - p.x, v = max(-3.6, min(3.6, d * 9)); p.x += v * dt; lariX += (v - lariX) * min(1, dt * 10); P.y += pet.bisaTerbang ? 0.34 + sin(time * 5) * 0.05 : abs(sin(time * 9)) * 0.1 * min(1, abs(lariX)); P.roll += -lariX * 0.09; P.hz += -lariX * 0.05; P.aL = P.aR = 0.9; P.eye = 'open'; P.wag = 3; if (clip) { clipT += dt; if (clipT >= clip.d) clip = null; else { P.mouth = 0.8 * (1 - clipT / clip.d); P.eye = 'joy'; } }
      } else if (clip) { clipT += dt; if (clipT >= clip.d) clip = null; else clip.f(P, clipT, clipT / clip.d); }
      else if (target) { if (go(target.x, target.z, target.run ? 1.7 : 0.95, dt, P)) target = null; }
      else { // diem: sesekali kepo, miringin kepala, lompat kecil, atau jalan-jalan
        idleT -= dt;
        if (idleT <= 0 && view !== 'mandi') {
          idleT = 4 + Math.random() * 5; const r = Math.random();
          if (stats.energy < 45 && r < 0.35) play('yawn'); else if (r < 0.35) play('tilt'); else if (r < 0.55) play('peek'); else if (r < 0.7) play('hop');
          else if (view === 'home' && !low()) target = Math.hypot(p.x - REST.x, p.z - REST.z) > 0.25 ? { ...REST } : { x: (Math.random() - 0.5) * 1.1, z: 0.1 + Math.random() * 0.45 };
        }
      }
      if (!target || clip) holder.rotation.y += (0 - holder.rotation.y) * min(1, dt * 6); // balik ngadep kamera
      if (gaze.t > 0) gaze.t -= dt;
      const on = gaze.t > 0 ? 1 : 0; gx += (gaze.x * on - gx) * min(1, dt * 7); gy += (gaze.y * on - gy) * min(1, dt * 7); P.hy += gx * 0.42; P.hx += -gy * 0.22;
    }
    // kedip
    blinkT -= dt; if (blinkT < 0) { blinkT = 1.8 + Math.random() * 3.2; blinkV = 1.6; }
    blinkV = max(0, blinkV - dt * 9);
    pet.eyes(P.eye); pet.blink(min(1, blinkV)); pet.look(gx, gy);
    // kejar pose
    const k = 1 - Math.exp(-dt * fast), kh = 1 - Math.exp(-dt * 26); for (const n in cur) cur[n] += (P[n] - cur[n]) * (n === 'mouth' || n === 'y' || n === 'gede' ? kh : k);
    const lie = ease(inBed), q = cur.sq; p.y = max(0, cur.y); sizeNow += (size - sizeNow) * min(1, dt * 3);
    holder.scale.setScalar(max(0.01, sizeNow * cur.gede)); if (abs(cur.geser) > 0.002) pet.root.position.x = cur.geser; else pet.root.position.x = 0; pet.body.scale.set(1 - q * 0.6, 1 + q, 1 - q * 0.6); pet.body.rotation.z = cur.roll; pet.root.rotation.y = P.spin;
    pet.head.position.set(0.03 * lie, HEAD.y - 0.2 * lie, 0.1 * lie); pet.head.rotation.set(cur.hx, cur.hy, cur.hz);
    pet.arms.forEach((a, i) => { const r = abs(a.userData.rest); a.rotation.z = a.userData.sd * (r + (i ? cur.aR : cur.aL)); a.rotation.x = (r > 0.3 ? 0 : -0.32) + cur.ax; });
    pet.ears.forEach((e) => { const u = e.userData, tw = sin(time * 1.7 + u.sd) > 0.985 ? sin(time * 40) * 0.12 : 0; e.rotation.z = u.rz - u.sd * (cur.ear * (u.type === 'long' ? 1.5 : 0.75) + tw) * (u.type === 'flop' ? -0.3 : 1); });
    pet.tail.rotation.y = sin(time * (2 + cur.wag * 3.4)) * 0.13 * cur.wag; pet.tail.rotation.z = sin(time * 1.6) * 0.03;
    if (pet.trunk) { pet.trunk.rotation.x = sin(time * 1.4) * 0.08 - cur.mouth * 0.55; pet.trunk.rotation.y = sin(time * 1.1) * 0.12; }
    pet.mouth(cur.mouth); pet.dim(room.dim);
    if (outfit) {
      if (outfit.userData.bob != null) { outfit.position.y = outfit.userData.bob + sin(time * 2.4) * 0.03; outfit.rotation.y = time * 0.7; }
      if (pop > 0) { pop = max(0, pop - dt * 2.6); outfit.scale.setScalar(1 + sin(pop * PI) * 0.3); }
    }
    blot.position.x = p.x; blot.position.z = p.z; blot.material.opacity = (0.75 - min(0.5, p.y * 1.5)) * (1 - lie) * (view === 'mandi' ? 0.4 : 1); blot.scale.setScalar(sizeNow * (1 - min(0.35, p.y * 0.8)));
    // bak mandi & selimut
    const bt = view === 'mandi' ? 1 : 0; bath += (bt - bath) * min(1, dt * 6); if (abs(bath - bt) < 0.004) bath = bt;
    room.tub.visible = bath > 0.01; if (room.tub.visible) { room.tub.position.set(REST.x, 0.03, REST.z); room.tub.scale.setScalar(max(0.01, bath * (1 + sin(bath * PI) * 0.12)) * sizeNow); }
    room.quilt.visible = lie > 0.05; if (room.quilt.visible) { room.quilt.position.set(BED.x, 0.16 * lie + 0.06, BED.z + 0.03); room.quilt.scale.set(lie, lie * (1 + sin(time * 1.5) * 0.02), lie).multiplyScalar(sizeNow); }
  }

  function aim(dt, now) {
    const v = VIEW[sleeping && inBed > 0.02 ? 'bobo' : view] || VIEW.home, k = now ? 1 : min(1, dt * 3.6), a = camera.aspect || 0.7;
    ['x', 'y', 'z', 'tx', 'ty', 'tz'].forEach((n, i) => { cam[n] += (v[i] - cam[n]) * k; });
    const f = a < 0.66 ? 1 + (0.66 / a - 1) * 0.72 : 1; // layar sempit → mundur dikit
    camera.position.set(cam.tx + (cam.x - cam.tx) * f + sin(time * 0.35) * 0.05 + gx * 0.05, cam.ty + (cam.y - cam.ty) * f, cam.tz + (cam.z - cam.tz) * f); camera.lookAt(cam.tx, cam.ty, cam.tz); if (getar > 0) { camera.position.x += sin(time * 83) * getar; camera.position.y += sin(time * 71 + 1) * getar; } camera.updateProjectionMatrix();
  }
  function tick() {
    raf = requestAnimationFrame(tick); if (!running) return; fit(); if (!W) return;
    const real = clock.getDelta(), dt = min(0.05, real); step(dt); if (pet) efekJurus(dt); room.update(dt, time); aim(dt); renderer.render(scene, camera);
    // HP yang ngos-ngosan: turunin ketajaman, terus matiin bayangan
    if (++frames > 20 && real < 0.4) {
      slow = max(0, slow + (real > 0.03 ? 1 : -0.6));
      if (slow > 45) { slow = 0; if (ratio > 1.25) { ratio = max(1.25, ratio - 0.5); renderer.setPixelRatio(ratio); W = 0; } else room.sun.castShadow = false; }
    }
  }
  const v3 = new T.Vector3(), ray = new T.Raycaster(), ndc = new T.Vector2();
  function headPos(mouth = false) { // posisi kepala / mulut di layar
    if (!pet || !W) return null;
    pet.head.updateWorldMatrix(true, false); v3.set(0, mouth ? -0.2 : HEAD.ry + (outfit && TINGGI[outfitId] ? TINGGI[outfitId] : pet.bisaTerbang || kind === 'dino' ? 0.3 : 0), mouth ? HEAD.rz : 0).applyMatrix4(pet.head.matrixWorld).project(camera);
    return { x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H };
  }
  function aimAt(x, y) { const r = el.getBoundingClientRect(); ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
  function touch(x, y) { if (!pet) return null; aimAt(x, y); return ray.intersectObjects([pet.head.children[0], pet.torso], false)[0] || null; }

  return {
    el, load, headPos,
    start() { if (running) return; running = true; clock.getDelta(); cancelAnimationFrame(raf); fit(); aim(0, true); raf = requestAnimationFrame(tick); },
    stop() { running = false; cancelAnimationFrame(raf); },
    act(n) { if (sleeping || !pet) return; target = null; play(n); idleT = max(idleT, 4); },
    /** jurus hewan Legendary. Balikin lamanya (detik), 0 = nggak punya */
    jurus() { const c = CLIPS[kind]; if (sleeping || !pet || !c) return 0; c.jurus = kind; target = null; clip = c; clipT = 0; idleT = 6; return c.d; },
    /** terbang ngikutin jari: x = piksel layar, null = selesai */
    terbang(x) { if (x === null) { if (terbang !== null) { terbang = null; target = { ...REST, run: true }; } return; } const r = el.getBoundingClientRect(), L = Math.tan((camera.fov * PI) / 360) * camera.aspect * camera.position.distanceTo(holder.position); terbang = max(-1, min(1, ((x - r.left) / r.width) * 2 - 1)) * L * 0.86; },
    setSleep(v, now) { // now = langsung di posisi (pas layar baru dibuka)
      if (sleeping === v) return; sleeping = v; target = null; clip = null; setMood(now);
      if (v && now) { inBed = 1; holder.position.set(BED.x, 0.1, BED.z); aim(0, true); }
    },
    setSize(s) { size = s; if (!pet) sizeNow = s; },
    setStats(s) { stats = s; look(); },
    setOutfit(id) { if (id === outfitId) return; outfitId = id; mountOutfit(); },
    setRug(h) { room.setRug(h); },
    setPhoto(u) { room.setPhoto(u); },
    setHour(h) { hour = h; setMood(); },
    setView(v) {
      if (view === v) return; view = v; target = null;
      const p = holder.position, away = Math.hypot(p.x - REST.x, p.z - REST.z) > 0.12;
      if (v === 'mandi') { p.x = REST.x; p.z = REST.z; play('hop'); } else { foamN = 0; foam.count = 0; foamAt = []; if (v !== 'home' && away && !sleeping) target = { ...REST, run: true }; }
    },
    // Lirik ke arah jari / bola
    lookAt(x, y, sec = 1.4) { const r = el.getBoundingClientRect(), h = headPos(); if (!h) return; gaze = { x: max(-1, min(1, (x - r.left - h.x) / (W * 0.4))), y: max(-1, min(1, (h.y - (y - r.top) + 30) / (H * 0.4))), t: sec }; },
    // Gosok: busa nempel di titik yang kena jari (muka dibiarin kelihatan)
    rub(x, y) {
      const h = touch(x, y); if (!h) return false;
      if (foamN >= 60 || h.object !== pet.head.children[0]) return true;
      const p = pet.head.worldToLocal(h.point.clone()); if ((abs(p.x) < 0.34 && p.y < 0.12 && p.y > -0.32) || foamAt.some((q) => q.distanceTo(p) < 0.075)) return true;
      const s = 0.65 + Math.random() * 0.75; foamAt.push(p); foam.setMatrixAt(foamN, new T.Matrix4().makeScale(s, s, s).setPosition(p)); foam.count = ++foamN; foam.instanceMatrix.needsUpdate = true; return true;
    },
    fadeDirt(k) { if (pet && stats.clean < 45) pet.dirt((0.25 + (1 - stats.clean / 45) * 0.6) * (1 - k)); },
    walkTo(x, y) { // tap lantai → jalan ke situ
      if (sleeping || !pet || view !== 'home') return false;
      aimAt(x, y); const p = new T.Vector3(); if (!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), p) || p.z > 3.5) return false;
      target = { x: max(-0.75, min(0.75, p.x)), z: max(-0.35, min(0.75, p.z)), run: true }; clip = null; return true;
    },
    hit: (x, y) => Boolean(touch(x, y)),
    get anchor() { return pet && { ...HEAD, body: BODY }; },
    get info() { return { jurus: clip?.jurus || '', bara: BR.filter((b) => b.l > 0).length, x: holder.position.x, calls: renderer.info.render.calls, tri: renderer.info.render.triangles, ratio, shadow: room.sun.castShadow, view, inBed, clip: Boolean(clip), sleeping, kind, foam: foamN, outfit: outfitId, running }; },
  };
}
