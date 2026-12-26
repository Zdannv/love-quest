// Panggung peliharaan 3D: kamar (pet-room.js) + hewan (pet-model.js) + aksesoris (pet-acc.js), dirender pakai three.js (MIT: js/vendor/three-LICENSE.txt).
// three.js baru dimuat pas layar peliharaan dibuka, jadi halaman lain nggak jadi berat.
// Semua gerakan dihitung dari kode: tiap saat ada "pose tujuan", badan ngejar pose itu pelan-pelan biar mulus.
import { buildPet, HEAD, BODY, blob, fur } from './pet-model.js';
import { buildRoom, moodAt, BED } from './pet-room.js';
import { buildAcc } from './pet-acc.js';

let THREE = null;
const lib = async () => (THREE ||= await import('./vendor/three.module.min.js'));
const { sin, abs, PI, min, max } = Math;
const clamp01 = (v) => max(0, min(1, v)), ease = (t) => t * t * (3 - 2 * t);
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
  const cur = { y: 0, sq: 0, roll: 0, hx: 0, hy: 0, hz: 0, aL: 0, aR: 0, ax: 0, ear: 0, mouth: 0, wag: 1 }, cam = { x: 0, y: 1.95, z: 6.7, tx: 0, ty: 1.02, tz: 0 };
  const clock = new T.Clock(); let time = 0, slow = 0, frames = 0;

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
    const P = { y: 0, sq: sin(time * 2.3) * 0.014, roll: 0, hx: 0, hy: 0, hz: sin(time * 0.9) * 0.02, aL: 0.1, aR: 0.1, ax: 0, ear: 0, mouth: 0, wag: 1, eye: 'open', spin: 0 }, p = holder.position;
    let fast = 12;
    if (sleeping) { // jalan ke kasur dulu, baru merem
      if (inBed > 0 || go(BED.x, BED.z + 0.02, 1.7, dt, P)) inBed = min(1, inBed + dt / 0.8);
      if (inBed) { const k = ease(inBed); p.x = BED.x; p.z = BED.z + 0.02; holder.rotation.y += (-0.12 - holder.rotation.y) * min(1, dt * 5); P.sq = -0.05 + sin(time * 1.5) * 0.022; P.hx = 0.2 * k; P.hz = 0.17 * k + sin(time * 1.5) * 0.012; P.eye = 'shut'; P.ear = 0.3; P.wag = 0.1; P.y = 0.1 * k; fast = 5; }
    } else {
      if (inBed > 0) { inBed = max(0, inBed - dt / 0.5); if (!inBed) { play('yawn'); target = { ...REST, run: true }; } }
      if (low()) { P.eye = 'sad'; P.ear = 0.45; P.hx += 0.07; P.wag = 0.35; }
      if (stats.energy < 25) { blinkV = max(blinkV, 0.42); P.hx += 0.05; }
      if (view === 'mandi') { P.y += bath * 0.13; P.aL = P.aR = 0.85 + sin(time * 5) * 0.25; P.eye = 'open'; P.ear = 0; }
      if (clip) { clipT += dt; if (clipT >= clip.d) clip = null; else clip.f(P, clipT, clipT / clip.d); }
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
    const k = 1 - Math.exp(-dt * fast), kh = 1 - Math.exp(-dt * 26); for (const n in cur) cur[n] += (P[n] - cur[n]) * (n === 'mouth' || n === 'y' ? kh : k);
    const lie = ease(inBed), q = cur.sq; p.y = max(0, cur.y); sizeNow += (size - sizeNow) * min(1, dt * 3);
    holder.scale.setScalar(sizeNow); pet.body.scale.set(1 - q * 0.6, 1 + q, 1 - q * 0.6); pet.body.rotation.z = cur.roll; pet.root.rotation.y = P.spin;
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
    camera.position.set(cam.tx + (cam.x - cam.tx) * f + sin(time * 0.35) * 0.05 + gx * 0.05, cam.ty + (cam.y - cam.ty) * f, cam.tz + (cam.z - cam.tz) * f); camera.lookAt(cam.tx, cam.ty, cam.tz); camera.updateProjectionMatrix();
  }
  function tick() {
    raf = requestAnimationFrame(tick); if (!running) return; fit(); if (!W) return;
    const real = clock.getDelta(), dt = min(0.05, real); step(dt); room.update(dt, time); aim(dt); renderer.render(scene, camera);
    // HP yang ngos-ngosan: turunin ketajaman, terus matiin bayangan
    if (++frames > 20 && real < 0.4) {
      slow = max(0, slow + (real > 0.03 ? 1 : -0.6));
      if (slow > 45) { slow = 0; if (ratio > 1.25) { ratio = max(1.25, ratio - 0.5); renderer.setPixelRatio(ratio); W = 0; } else room.sun.castShadow = false; }
    }
  }
  const v3 = new T.Vector3(), ray = new T.Raycaster(), ndc = new T.Vector2();
  function headPos(mouth = false) { // posisi kepala / mulut di layar
    if (!pet || !W) return null;
    pet.head.updateWorldMatrix(true, false); v3.set(0, mouth ? -0.2 : HEAD.ry, mouth ? HEAD.rz : 0).applyMatrix4(pet.head.matrixWorld).project(camera);
    return { x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H };
  }
  function aimAt(x, y) { const r = el.getBoundingClientRect(); ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
  function touch(x, y) { if (!pet) return null; aimAt(x, y); return ray.intersectObjects([pet.head.children[0], pet.torso], false)[0] || null; }

  return {
    el, load, headPos,
    start() { if (running) return; running = true; clock.getDelta(); cancelAnimationFrame(raf); fit(); aim(0, true); raf = requestAnimationFrame(tick); },
    stop() { running = false; cancelAnimationFrame(raf); },
    act(n) { if (sleeping || !pet) return; target = null; play(n); idleT = max(idleT, 4); },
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
    get info() { return { calls: renderer.info.render.calls, tri: renderer.info.render.triangles, ratio, shadow: room.sun.castShadow, view, inBed, clip: Boolean(clip), sleeping, kind, foam: foamN, outfit: outfitId, running }; },
  };
}
