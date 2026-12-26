// 🐥 Peliharaan Kita (ala Pou / Tamagotchi): satu peliharaan bareng, dirawat berdua dari HP masing-masing.
// Status (kenyang/bersih/senang/energi) turun pelan sesuai waktu nyata. Tiap rawat dapet XP & koin 🪙 → beli aksesoris 3D & karpet di toko.
// Kalau dua-duanya ngerawat di hari yang sama: bonus XP "kompak".
// Disimpen di Supabase per pasangan (supabase/migration-7.sql). Demo & contoh: disimpen di HP ini aja.
import { ikon } from './ikon.js';
import { CONFIG } from './config.js';
import { whoAmI } from './profile.js';
import { getNames, getFace, getPhoto } from './personal.js';
import { esc } from './util.js';
import { createPet3D } from './pet3d.js';
import { SHOP, RUGS, upgradeShop, rugHex, shopHTML, shopTabs } from './pet-shop.js';
import { track as trackDaily } from './daily.js';
import { setPet } from './stats.js';
import { dariServer, pilihan, tungguKirim, versiCms } from './rupa.js';
import { kepala } from './kunci.js';
import { gradeOf, harga, terbuka, milik, dariKoin, segarkanMilik, bisaUang, rupiah, sisaBonus } from './etalase.js';
import { GRADE, GRADE_PET, KOIN } from './grade.js';
import { bukaBeli, bukaKoin, bukaPaket } from './belanja.js';
import { boleh } from './paket.js';

const { url = '', anonKey = '' } = CONFIG.cloud || {};
const SIM = CONFIG.demo || Boolean(CONFIG.showcase);
const LOCAL = `lq-pet-${CONFIG.slug || CONFIG.showcase || 'demo'}`;
const FOODS = [
  { em: '🍎', name: 'Apel', h: 12 }, { em: '🍙', name: 'Onigiri', h: 20 },
  { em: '🍗', name: 'Ayam', h: 28 }, { em: '🍭', name: 'Permen', h: 8, f: 10 },
];
// Pilihan hewan: model 3D-nya di pet-model.js (dicari pakai k), gambar kecil buat menu pilih di img/pets/muka/<k>.webp
const ANIMALS = [ // urut grade: Normal, Rare, Epic, Legendary (js/grade.js)
  { k: 'kucing', m: 'cat', em: '🐱', label: 'Kucing', name: 'Oyen' }, { k: 'anjing', m: 'dog', em: '🐶', label: 'Anjing', name: 'Choco' },
  { k: 'kelinci', m: 'bunny', em: '🐰', label: 'Kelinci', name: 'Bunny' }, { k: 'ayam', m: 'chick', em: '🐥', label: 'Anak Ayam', name: 'Mochi' },
  { k: 'panda', m: 'panda', em: '🐼', label: 'Panda', name: 'Bambu' }, { k: 'pinguin', m: 'penguin', em: '🐧', label: 'Pinguin', name: 'Pingu' },
  { k: 'rubah', m: 'fox', em: '🦊', label: 'Rubah', name: 'Rubi' }, { k: 'koala', m: 'koala', em: '🐨', label: 'Koala', name: 'Kolo' },
  { k: 'babi', m: 'pig', em: '🐷', label: 'Babi', name: 'Pinky' }, { k: 'monyet', m: 'monkey', em: '🐵', label: 'Monyet', name: 'Momo' }, { k: 'landak', m: 'hog', em: '🦔', label: 'Landak', name: 'Duri' },
  { k: 'harimau', m: 'tiger', em: '🐯', label: 'Harimau', name: 'Belang' }, { k: 'singa', m: 'lion', em: '🦁', label: 'Singa', name: 'Leo' },
  { k: 'beruang', m: 'polar', em: '🐻', label: 'Beruang Kutub', name: 'Salju' }, { k: 'gajah', m: 'elephant', em: '🐘', label: 'Gajah', name: 'Dumbo' }, { k: 'rusa', m: 'deer', em: '🦌', label: 'Rusa', name: 'Rudi' },
  { k: 'naga', em: '🐲', label: 'Naga', name: 'Ryu' }, { k: 'dino', em: '🦖', label: 'Dino', name: 'Rexi' }, { k: 'unicorn', em: '🦄', label: 'Unicorn', name: 'Luna' }, { k: 'phoenix', em: '🐦‍🔥', label: 'Phoenix', name: 'Ember' },
];
const animalOf = (s) => ANIMALS.find((a) => a.k === s.kind);
// Paket biasa cuma dapet kucing; Premium (dan versi contoh) bebas pilih semua
const FREE_PET = 'kucing';
const isBasic = () => CONFIG.plan === 'basic' && !CONFIG.showcase;
// Coba gratis: cuma beberapa hewan & barang toko yang kebuka, sisanya buat versi lengkap
const trial = () => Boolean(CONFIG.showcase);
const TRIAL_PETS = () => ANIMALS.filter((a) => !GRADE_PET[a.k]).map((a) => a.k);
let askFull = () => {}; // diisi di initPet (butuh toast)
const NM = () => getNames();
const ACT = { makan: 'kasih makan', mandi: 'mandiin', main: 'ngajak main', tidur: 'nidurin', bangun: 'bangunin' };
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
const clamp = (v) => Math.max(0, Math.min(100, v));
const levelOf = (xp) => 1 + Math.floor(Math.sqrt(xp / 30));
const xpAt = (l) => (l - 1) * (l - 1) * 30;

const fresh = () => ({ kind: null, name: 'Mochi', xp: 0, hunger: 70, clean: 70, fun: 70, energy: 80, sleep: false, at: Date.now(), log: [], daily: { d: today(), pasangan: false, pengirim: false, bonus: false }, outfit: null });
function decay(s, now = Date.now()) {
  const h = Math.max(0, (now - (s.at || now)) / 3.6e6);
  s.hunger = clamp(s.hunger - 4 * h); s.clean = clamp(s.clean - 2.5 * h); s.fun = clamp(s.fun - 3.5 * h);
  s.energy = clamp(s.energy + (s.sleep ? 14 : -2) * h);
  if (s.sleep && s.energy >= 100) s.sleep = false; // bangun sendiri kalau udah seger
  s.at = now;
  upgradeShop(s, levelOf(s.xp || 0));
  if (s.daily?.d !== today()) s.daily = { d: today(), pasangan: false, pengirim: false, bonus: false };
  return s;
}
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'barusan' : m < 60 ? `${m} menit lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : `${Math.round(m / 1440)} hari lalu`; };

async function rpc(name, body) {
  if (SIM || !url || !CONFIG.slug) throw new Error('lokal');
  const res = await fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: anonKey, 'Content-Type': 'application/json', ...kepala() }, body: JSON.stringify({ p_slug: CONFIG.slug, ...body }) });
  if (!res.ok) throw new Error(`pet ${res.status}`);
  return res.status === 204 ? null : res.json();
}
let local = false;
async function load() {
  const s = await loadRaw();
  if (s?.kind) setPet({ name: s.name, kind: s.kind, m: animalOf(s)?.m, lvl: levelOf(s.xp || 0) });
  return s;
}
async function loadRaw() {
  if (!local) {
    try { const s = await rpc('pet_get', {}); dariServer(s?.rp); dariKoin(s?.mk); return decay(s || fresh()); } catch { local = true; }
  }
  try { return decay(JSON.parse(localStorage.getItem(LOCAL)) || fresh()); } catch { return fresh(); }
}
async function save(s) {
  try { localStorage.setItem(LOCAL, JSON.stringify(s)); } catch {}
  if (s?.kind) setPet({ name: s.name, kind: s.kind, m: animalOf(s)?.m, lvl: levelOf(s.xp || 0) });
  if (!local) { try { await rpc('pet_save', { p_state: s }); } catch { local = true; } }
}

const WHO = () => whoAmI() || 'pasangan';
// ---------- Data bareng selain peliharaannya: riwayat skor, koin dari main game, penyelamat streak ----------
// Selalu ambil yang terbaru → ubah → simpan, terus dicek lagi sebentar kemudian: kalau HP satunya nyimpen barengan & punya kita ketimpa,
// ditulis ulang. Jadi fn harus aman dipanggil dua kali (balikin false kalau udah kecatat).
const pakaiHP = SIM || !url || !CONFIG.slug;
async function baca() {
  if (pakaiHP) { try { return decay(JSON.parse(localStorage.getItem(LOCAL)) || fresh()); } catch { return fresh(); } }
  const s = await rpc('pet_get', {}); dariServer(s?.rp); dariKoin(s?.mk); return decay(s || fresh());
}
async function tulis(s) {
  if (s.riw && JSON.stringify(s).length > 17000) s.riw = s.riw.slice(0, 12); // batas server 20.000 huruf
  if (!pakaiHP && (await rpc('pet_save', { p_state: s })) === false) throw new Error('nggak kesimpen');
  try { localStorage.setItem(LOCAL, JSON.stringify(s)); } catch {}
}
let antre = Promise.resolve();
function ubah(fn, ada) {
  const kerja = antre.then(async () => { const s = await baca(); if (fn(s) === false) return { s, ok: false }; await tulis(s); return { s, ok: true }; });
  antre = kerja.catch(() => {});
  if (!pakaiHP) kerja.then(({ ok }) => { if (ok) setTimeout(() => { antre = antre.then(async () => { const s = await baca(); if (!ada(s) && fn(s) !== false) await tulis(s); }).catch(() => {}); }, 1500 + Math.random() * 900); }).catch(() => {});
  return kerja;
}
// Koin dari tantangan harian (masuk ke dompet bareng). Sekalian nyatet berapa misi hari ini yang udah beres per orang,
// biar HP pasangan bisa nampilin "Dia udah 2/3 hari ini".
export function grantCoins(n, { done } = {}) {
  const w = WHO(), d = today(), udah = (s) => s.dq?.d === d && (s.dq[w] || 0) >= done;
  return ubah((s) => {
    if (done != null) { if (udah(s)) return false; if (s.dq?.d !== d) s.dq = { d }; s.dq[w] = done; }
    s.coins = (s.coins || 0) + n;
  }, (s) => done == null || udah(s));
}
// Hasil main berdua: papan skor (duel), riwayat, & koin. Yang nulis cuma satu HP (pemenang; seri / satu tim: HP "pasangan"), biar nggak dobel.
// id = nomor pertandingan (sama di dua HP), biar HP satunya tau udah kecatat apa belum.
export const KOIN_MAIN = 3, KOIN_LEVEL = 5, KOIN_MAKS = 40; // koin dari main game: maks segini sehari
const RIWAYAT = 40, SAKU = { pasangan: 'f', pengirim: 'm', draw: 'd' };
export async function recordMatch({ id, game, menang = null, judul = '', detail = '', level = null, nomor = 0, bintang = 0, papan = false }) {
  const i = String(id), d = today(), t = Math.round(Date.now() / 1000), ada = (s) => (s.riw || []).some((e) => e.i === i);
  const { s } = await ubah((s) => {
    if (ada(s)) return false;
    if (papan && menang) { const g = ((s.h2h ||= {})[game] ||= { pasangan: 0, pengirim: 0, draw: 0 }); g[menang]++; g.last = id; g.at = Date.now(); }
    if (s.mn?.d !== d) s.mn = { d, n: 0 };
    const c = Math.max(0, Math.min(level ? KOIN_LEVEL : KOIN_MAIN, KOIN_MAKS - s.mn.n)); s.mn.n += c; s.coins = (s.coins || 0) + c;
    const e = { i, g: game, w: SAKU[menang] || 0, o: SAKU[WHO()], t }; if (!e.w && judul) e.j = judul.slice(0, 60); if (detail) e.d = detail.slice(0, 90); if (level) { e.l = level; e.n = nomor; } if (bintang) e.b = bintang; if (c) e.c = c;
    s.riw = [e, ...(s.riw || [])].slice(0, RIWAYAT);
  }, ada);
  return s;
}
export const getShared = () => baca();
/** simpan karakter pilihan (js/rupa.js) ke data bareng, biar HP pasangan ikut lihat. Gagal = dicoba lagi pas aplikasinya dibuka */
export function simpanRupa(role) {
  tungguKirim(role); const cocok = (s) => (Number(s.rp?.v) || 0) === versiCms, sama = (s) => { const a = cocok(s) && s.rp?.[role], b = pilihan(role); return !b || (a?.h === b.h && a?.w === b.w); };
  return ubah((s) => { if (sama(s)) return false; s.rp = { ...(cocok(s) ? s.rp : {}), ...(versiCms ? { v: versiCms } : {}), [role]: pilihan(role) }; }, sama).then(() => tungguKirim(null));
}
if (tungguKirim()) setTimeout(() => simpanRupa(tungguKirim()).catch(() => {}), 4000);

// ---------- Belanja (tampilannya di js/belanja.js) ----------
export const isiDompet = async () => (await baca()).coins || 0;
export const namaPet = (k) => ANIMALS.find((a) => a.k === k)?.label || k;
export const namaAcc = (id) => SHOP.find((x) => x.id === id)?.name || id;
/** buka karakter / hewan / aksesoris pakai koin bareng. true = berhasil */
export async function beliPakaiKoin(id) {
  const h = harga(id).koin, ada = (s) => (s.mk || []).includes(id); if (!h) return false;
  const { s, ok } = await ubah((s) => { if (ada(s) || (s.coins || 0) < h) return false; s.coins -= h; s.mk = [...(s.mk || []), id]; if (id[0] === 'a' && !s.owned.includes(id.slice(2))) s.owned.push(id.slice(2)); }, ada);
  dariKoin(s.mk); if (ok) document.dispatchEvent(new Event('lq-koin')); return ok;
}
/** yang dibayar pakai uang → masukin ke data bareng: koinnya ditambah (tiap pesanan cuma sekali), aksesorisnya masuk lemari */
export async function klaimBelanja() {
  const m = milik(), acc = m.beli.filter((x) => x.startsWith('a:')).map((x) => x.slice(2)); if (!m.koin.length && !acc.length) return false;
  const sudah = (s) => m.koin.every((k) => (s.kb || []).includes(k.id)) && acc.every((x) => s.owned.includes(x));
  const { ok } = await ubah((s) => { if (sudah(s)) return false; for (const k of m.koin) if (!(s.kb || []).includes(k.id)) { s.coins = (s.coins || 0) + k.n; s.kb = [...(s.kb || []), k.id]; } for (const x of acc) if (!s.owned.includes(x)) s.owned.push(x); }, sudah);
  if (ok) document.dispatchEvent(new Event('lq-koin')); return ok;
}

// ---------- Penyelamat streak (tampilannya di js/penyelamat.js) ----------
export const HARGA_SAVER = 120, MAKS_SAVER = 3;
const bulan = () => today().slice(0, 7), KEY_SV = `lq-sv-${CONFIG.slug || CONFIG.showcase || 'demo'}`;
const saverOf = (s) => ({ gratis: s.sv?.pakai !== bulan(), cadangan: s.sv?.n || 0, hari: Array.isArray(s.sv?.hari) ? s.sv.hari : [], koin: s.coins || 0 });
export async function getSaver() { const v = saverOf(await baca()); try { localStorage.setItem(KEY_SV, JSON.stringify(v.hari)); } catch {} return v; }
export const hariSelamat = () => { try { return JSON.parse(localStorage.getItem(KEY_SV)) || []; } catch { return []; } }; // buat pas offline
export async function pakaiSaver(hari) {
  const { ok } = await ubah((s) => {
    const sv = (s.sv ||= {}), v = saverOf(s), baru = hari.filter((d) => !v.hari.includes(d)); let perlu = baru.length;
    if (!perlu || (v.gratis ? 1 : 0) + v.cadangan < perlu) return false;
    if (v.gratis) { sv.pakai = bulan(); perlu--; } // yang gratis dipakai duluan
    sv.n = v.cadangan - perlu; sv.hari = [...v.hari, ...baru].sort().slice(-60);
  }, (s) => hari.every((d) => s.sv?.hari?.includes(d)));
  return ok;
}
export async function beliSaver() {
  const id = Math.random().toString(36).slice(2, 8), ada = (s) => (s.sv?.bl || []).includes(id);
  const { ok } = await ubah((s) => {
    const n = s.sv?.n || 0; if (ada(s) || n >= MAKS_SAVER || (s.coins || 0) < HARGA_SAVER) return false;
    s.coins -= HARGA_SAVER; s.sv = { ...s.sv, n: n + 1, bl: [...(s.sv?.bl || []), id].slice(-4) };
  }, ada);
  if (ok) document.dispatchEvent(new Event('lq-koin'));
  return ok;
}
export async function getH2H() { const s = await load(); return s.h2h || {}; }
export async function partnerDaily(role) { const s = await load(); return s.dq?.d === today() ? s.dq[role] || 0 : 0; }

const THUMB = (a) => `/img/pets/muka/${a.k}.webp`;
// Hewan Legendary: tombol jurusnya, bunyinya [detik, suara], sama mainan khususnya (tangkap yang ini, hindari yang itu)
const JURUS = {
  naga: { em: '🔥', t: 'Semburan api', bunyi: [[0.1, 'whoosh'], [1, 'api']], main: 'Berburu permata', ambil: ['💎', '💎', '🪙'], hindar: '💣' },
  dino: { em: '💥', t: 'Auman raksasa', bunyi: [[0.55, 'aum'], [2.6, 'thud'], [3.1, 'thud']], main: 'Hujan daging', ambil: ['🍖', '🍖', '🍗'], hindar: '🌋' },
  unicorn: { em: '🌈', t: 'Jembatan pelangi', bunyi: [[0.35, 'pelangi'], [1.7, 'ding']], main: 'Tangkap bintang', ambil: ['🌟', '🌟', '💖'], hindar: '💣' },
  phoenix: { em: '🔥', t: 'Lahir kembali', bunyi: [[0.2, 'api'], [2.5, 'boom'], [2.7, 'gold']], main: 'Kumpulin api', ambil: ['🔥', '🔥', '🌟'], hindar: '🌊' },
};
const PENCIL = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 20l1-4.2L16.2 4.6a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 19z" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/></svg>';
const CLOSE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
// 4 tombol rawat: meterannya nempel di tombol. w = kata buat kondisi [penuh, lumayan, tipis]
const CARE = [
  { k: 'makan', em: '🍙', ik: 'bowl-food', t: 'Makan', s: 'hunger', c: '#ff9a3d', w: ['kenyang', 'mulai laper', 'laper!'] },
  { k: 'mandi', em: '🛁', ik: 'bathtub', t: 'Mandi', s: 'clean', c: '#3fa9ff', w: ['wangi', 'agak bau', 'bau!'] },
  { k: 'main', em: '⚽', ik: 'soccer-ball', t: 'Main', s: 'fun', c: '#3dbb63', w: ['seneng', 'biasa aja', 'bosen!'] },
  { k: 'tidur', em: '💤', ik: 'moon-stars', t: 'Tidur', s: 'energy', c: '#8c6df0', w: ['seger', 'mulai capek', 'ngantuk!'] },
];

export function initPet({ sfx, toast }) {
  askFull = (t) => { toast(t); setTimeout(() => document.querySelector('.showcase-bar [data-paket]')?.click(), 1200); };
  const root = document.querySelector('#pet-root');
  let st = null, busy = false, poll = 0, chatPoll = 0, raf = 0;
  // mode = isi panel bawah: null (rawat) · feed · bath · play · shop · name · pick
  let mode = null, shopTab = 'acc', coba = null, pickKind = null, opened = false;
  const $ = (s) => root.querySelector(s);

  // Ambil data terbaru → ubah → simpan (biar perawatan dari HP pasangan nggak ketimpa)
  async function act(kind, apply) {
    if (busy) return;
    busy = true;
    try {
      const s = await load();
      const who = WHO();
      const msg = apply(s, who);
      if (msg === false) { st = s; render(); return; }
      const before = levelOf(s.xp);
      let bonus = '';
      if (ACT[kind]) { // ganti nama / aksesoris nggak diitung ngerawat
        s.daily[who] = true;
        if (s.daily.pasangan && s.daily.pengirim && !s.daily.bonus) { s.daily.bonus = true; s.xp += 30; s.coins += 15; bonus = ' · Kalian kompak hari ini! +30 XP +15 🪙 💞'; }
        s.log = [{ w: who, a: kind, t: Date.now() }, ...(s.log || [])].slice(0, 6);
        setTimeout(() => trackDaily('pet'), 0); // misi harian "rawat peliharaan"
      }
      await save(s);
      st = s;
      if (levelOf(s.xp) > before) { s.coins += 20; await save(s); sfx('win'); burst('⭐', 10); toast(`${s.name} naik ke level ${levelOf(s.xp)}! 🎉 +20 🪙`); }
      else if (msg) toast(msg + bonus);
      render();
    } finally { busy = false; }
  }

  function mood(s) {
    if (s.sleep) return { em: '💤', t: 'Lagi bobo… sstt' };
    if (s.hunger < 30) return { em: '🍙', t: 'Laper… 🥺' };
    if (s.clean < 30) return { em: '🫧', t: 'Pengen mandi' };
    if (s.energy < 25) return { em: '💤', t: 'Ngantuk banget' };
    if (s.fun < 30) return { em: '⚽', t: 'Bosen, ajak main dong' };
    return { em: '💖', t: 'Seneng banget!' };
  }
  const intip = () => !boleh('pet'); // paket Gratis: hewannya bisa dilihat & digoyang aja
  const locked = (a) => { const cur = st?.kind; if (intip()) return 'paket'; if (trial() && !TRIAL_PETS().includes(a.k) && a.k !== cur) return 'trial'; if (isBasic() && a.k !== FREE_PET && a.k !== cur) return '1'; return a.k !== cur && !terbuka(`p:${a.k}`) ? 'beli' : ''; };

  // ---------- Kerangka layar: panggung 3D di atas, panel di bawah. Dibikin sekali, isinya aja yang ganti ----------
  function shell() {
    if ($('.petx')) return;
    root.innerHTML = `
      <div class="petx">
        <div class="petx-stage" id="pet-room">
          <div class="pet-3d-slot" id="pet-3d-slot"><div class="petx-wait"><span>🐾</span>Nyiapin kamarnya…</div></div>
          <div class="pet-bubble" hidden></div>
          <span class="pet-zzz" id="pet-zzz" hidden>💤</span>
          <div class="petx-hud"></div>
          <div class="pet-layer" id="pet-layer"></div>
        </div>
        <div class="petx-dock"></div>
      </div>`;
    const dock = $('.petx-dock'), ukur = () => { if (dock.offsetHeight) document.body.style.setProperty('--petx-dock', `${dock.offsetHeight}px`); };
    if (window.ResizeObserver) new ResizeObserver(ukur).observe(dock);
  }
  // Ganti isi cuma kalau beda, biar animasi & gambar nggak kedip
  const memo = new Map();
  function put(sel, html) { const el = $(sel); if (!el || (memo.get(sel) === html && el.firstChild)) return el; memo.set(sel, html); el.innerHTML = html; return el; }

  function hud(s, lvl) {
    const giftOk = !s.sleep && !s.daily['gift_' + WHO()];
    const xp = Math.round(((s.xp - xpAt(lvl)) / (xpAt(lvl + 1) - xpAt(lvl))) * 100);
    return `
      <button class="petx-name" data-pet="rename" aria-label="Ganti nama ${esc(s.name)}">
        <span class="petx-lv" style="--v:${xp}"><b>${lvl}</b></span>
        <span class="petx-nm"><b>${esc(s.name)}</b><small>Level ${lvl}</small></span>${PENCIL}
      </button>
      <button class="pet-coins" id="pet-coins" data-pet="koin" aria-label="Koin kalian ${s.coins}, tap buat tambah"><i>🪙</i><b>${s.coins}</b><u aria-hidden="true">+</u></button>
      <div class="petx-rail">
        <button data-pet="toko"><span>🛍️</span>Toko</button>
        <button data-pet="swap"><span>🐾</span>Ganti</button>
        ${GRADE_PET[s.kind] === 3 && !s.sleep ? `<button data-pet="jurus" class="petx-jurus"><span>${JURUS[s.kind].em}</span>Jurus</button>` : ''}
        ${giftOk ? '<button data-pet="gift" class="petx-gift"><span>🎁</span>Kado</button>' : ''}
      </div>`;
  }

  // ---------- Panel bawah ----------
  const headRow = (title, sub = '') => `<div class="petx-head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button class="petx-x" data-pet="tutup" aria-label="Tutup">${CLOSE}</button></div>`;
  const face = (who) => { const f = getFace(who), n = NM()[who]; return f ? `<img src="${esc(f)}" alt="">` : `<u>${esc((n || '?')[0].toUpperCase())}</u>`; };

  function dockCare(s) {
    const n = NM(), me = WHO(), you = me === 'pasangan' ? 'pengirim' : 'pasangan', D = s.daily, last = s.log?.[0];
    const line = D.pasangan && D.pengirim ? 'Kalian kompak hari ini 💞' : D[you] ? `${esc(n[you])} udah ngerawat. Giliran kamu!` : D[me] ? `Tinggal nunggu ${esc(n[you])}` : 'Rawat berdua hari ini';
    const small = last ? `${esc(n[last.w] || '')} ${ACT[last.a] || last.a} · ${ago(last.t)}` : D.bonus ? 'Bonus +30 XP udah masuk' : 'Kalau dua-duanya ngerawat: +30 XP';
    return `
      <div class="petx-care">${CARE.map((c) => {
    const v = Math.round(s[c.s]), low = v < 30, off = c.k !== 'tidur' && (s.sleep || (c.k === 'main' && s.energy < 10)), up = c.k === 'tidur' && s.sleep;
    return `<button data-pet="${c.k}" class="${low ? 'low' : ''}" style="--v:${v};--c:${low ? '#ff4d6d' : c.c};--b:${c.c}" ${off ? 'disabled' : ''} aria-label="${up ? 'Bangunin' : c.t}, ${v} persen"><span class="pc-ring"><span>${ikon(up ? 'sun' : c.ik, '')}</span></span><b>${up ? 'Bangun' : c.t}</b><small>${v < 30 ? c.w[2] : v < 65 ? c.w[1] : c.w[0]}</small></button>`;
  }).join('')}</div>
      <div class="petx-duo">
        <span class="petx-faces">${['pasangan', 'pengirim'].map((w) => `<i class="${D[w] ? 'ok' : ''}">${face(w)}</i>`).join('')}</span>
        <span class="petx-duo-t"><b>${line}</b><small>${small}</small></span>
        ${local && !SIM ? '<small class="pet-local">📱 disimpen di HP ini</small>' : ''}
      </div>`;
  }
  const dockFeed = (s) => `${headRow(`${esc(s.name)} mau makan apa?`)}
      <div class="petx-meter" style="--v:${Math.round(s.hunger)}"><b></b></div>
      <div class="petx-foods">${FOODS.map((f, i) => `<button data-food="${i}"><span>${f.em}</span><b>${f.name}</b></button>`).join('')}</div>`;
  const dockBath = (s) => `${headRow(`Gosok ${esc(s.name)} pakai jari`, 'Sampai badannya penuh busa')}<div class="petx-meter air" style="--v:0"><b></b></div>`;
  const dockPlay = () => `${headRow('Jangan sampai bolanya jatuh!', 'Tap bolanya terus')}<div class="petx-score"><span><b id="pet-score">0</b> sundulan</span><span><b id="pet-time">12</b> detik</span></div>`;
  const dockMain = (s) => `${headRow(`Main apa sama ${esc(s.name)}?`)}<div class="petx-foods dua"><button data-pet="terbang"><span>${JURUS[s.kind].ambil[0]}</span><b>${JURUS[s.kind].main}</b></button><button data-pet="bola"><span>⚽</span><b>Sundul bola</b></button></div>`;
  const dockName = (s) => `${headRow('Ganti nama')}<form class="petx-form" id="pet-form"><input id="pet-nama" maxlength="16" value="${esc(s.name)}" autocomplete="off" aria-label="Nama peliharaan"><button class="btn">Simpan</button></form>`;
  function dockShop(s, lvl) {
    const it = coba && (coba.t === 'acc' ? SHOP : RUGS).find((x) => x.id === coba.id);
    const kurang = it ? it.price - s.coins : 0;
    return `<div class="petx-head">${shopTabs(shopTab)}<button class="petx-x" data-pet="tutup" aria-label="Tutup toko">${CLOSE}</button></div>
      ${shopHTML(s, lvl, shopTab, trial(), coba)}
      ${it ? `<div class="petx-buy"><span><b>${esc(it.name)}</b><small>${it.g < 2 && kurang > 0 ? `Koinnya kurang ${kurang} 🪙` : 'Cocok nggak?'}</small></span><button class="btn" data-pet="beli">${it.g >= 2 ? 'Lihat harga' : kurang > 0 ? 'Tambah koin' : `Beli 🪙 ${it.price}`}</button></div>` : ''}`;
  }
  function dockPick() {
    const cur = st?.kind, a = ANIMALS.find((x) => x.k === pickKind) || ANIMALS[0], first = !cur, l = locked(a), h = harga(`p:${a.k}`);
    const kunci = (x) => { const v = locked(x); return `<button data-pick="${x.k}" class="${pickKind === x.k ? 'on' : ''} ${v ? 'locked' : ''}" aria-label="${x.label}${v ? ', masih dikunci' : ''}"><img src="${THUMB(x)}" alt="" width="72" height="72" loading="lazy">${v ? '<i>🔒</i>' : ''}<b>${x.label}</b></button>`; };
    const grup = GRADE.map((G, g) => { const isi = ANIMALS.filter((x) => GRADE_PET[x.k] === g), buat = isi.find((x) => locked(x) === 'beli'), ada = Boolean(buat), hp = harga(`p:${(buat || isi[0]).k}`), rp = bisaUang() && hp.rp ? rupiah(hp.rp) : ''; return `<h3 style="--g:${G.c}"><span>${G.n}</span>${ada ? `<small>${[hp.koin ? `${hp.koin} 🪙` : '', rp].filter(Boolean).join(' atau ')}</small>` : ''}</h3>${isi.map(kunci).join('')}`; }).join('');
    const tombol = !l ? `<button class="btn">${first ? 'Rawat' : 'Ganti jadi'} ${a.label}</button>`
      : l === 'trial' ? '<button class="btn" type="button" data-pet="versi">Ada di versi kalian 💌</button>'
      : l === 'paket' ? '<button class="btn" type="button" data-pet="paket">Pelihara bareng</button>'
      : l === '1' ? '<button class="btn" type="button" data-pet="hewan">Buka semua hewan</button>'
      : `<button class="btn" type="button" data-pet="bukapet">Buka ${a.label} · ${sisaBonus('p') && GRADE_PET[a.k] === 3 ? 'gratis' : h.koin ? `${h.koin} 🪙` : bisaUang() ? rupiah(h.rp) : 'segera'}</button>`;
    return `
      <div class="petx-head"><div><h2>${intip() ? 'Intip dulu pet-nya' : first ? 'Pilih peliharaan kalian' : 'Ganti hewan'}</h2><p>${intip() ? 'Dirawat berdua mulai dari paket Normal' : first ? 'Dirawat berdua dari HP masing-masing' : 'Level & koinnya tetap kebawa'}</p></div>${first || intip() ? '' : `<button class="petx-x" data-pet="tutup" aria-label="Tutup">${CLOSE}</button>`}</div>
      ${isBasic() ? '<p class="pet-lock-note">Paket kalian dapet <b>Kucing</b>. Hewan lain ada di <b>Premium</b>.</p>' : ''}
      <div class="petx-pets pet-choose">${grup}</div>
      <form class="petx-form" id="pet-pick">${!l && (first || !st.named) ? `<input id="pet-nama" maxlength="16" placeholder="Namanya ${a.name}?" autocomplete="off" aria-label="Nama peliharaan">` : ''}${tombol}</form>`;
  }

  function render() {
    shell();
    if (!st) return;
    const s = st;
    if (!s.kind || !animalOf(s) || intip()) mode = 'pick';
    if (mode === 'pick' && !pickKind) pickKind = animalOf(s)?.k || FREE_PET;
    const lvl = levelOf(s.xp || 0), pt = $('.petx'), form = $('#pet-nama')?.value;
    pt.dataset.mode = mode || 'care';
    put('.petx-hud', s.kind && mode !== 'pick' ? hud(s, lvl) : '');
    if (mode !== 'bath' && mode !== 'play' && mode !== 'fly') put('.petx-dock', mode === 'feed' ? dockFeed(s) : mode === 'shop' ? dockShop(s, lvl) : mode === 'name' ? dockName(s) : mode === 'pick' ? dockPick() : mode === 'pilihmain' ? dockMain(s) : dockCare(s));
    if (mode === 'pick' && form && $('#pet-nama')) $('#pet-nama').value = form;
    $('.pet-bubble').hidden = mode === 'pick' || mode === 'pilihmain' || (mode === 'shop' && Boolean(coba)) || mode === 'bath' || mode === 'play' || mode === 'fly';
    $('#pet-zzz').hidden = !s.sleep || mode === 'pick';
    stage(s, lvl);
    if (!mode) chatter(true);
  }

  // ---------- Panggung 3D (kalau HP-nya nggak bisa 3D, pakai gambar) ----------
  let p3 = null, p3fail = false, p3wait = null, follow = 0, sadT = 0;
  async function ensure3d() {
    if (p3 || p3fail) return p3;
    p3wait ||= createPet3D().then((x) => {
      p3 = x; if (window.__lqTest) window.__pet3d = x;
      const f = [getFace('pasangan'), getFace('pengirim')].filter(Boolean), one = getPhoto() || CONFIG.photos?.letter;
      if (f.length === 2) p3.setPhoto(f); else if (one) p3.setPhoto([one]);
    }).catch(() => { p3fail = true; });
    await p3wait;
    return p3;
  }
  async function stage(s, lvl) {
    const slot = $('#pet-3d-slot'), P = await ensure3d();
    const kind = mode === 'pick' ? pickKind : s.kind;
    if (!P) { if (kind) slot.innerHTML = `<img class="petx-flat ${s.sleep ? 'sleep' : ''}" src="/img/pets/muka/${kind}.webp" alt="">`; flatPos(); return; }
    if (!root.contains(slot) || s !== st || !kind) return;
    const fresh3d = P.el.parentNode !== slot;
    if (fresh3d) slot.append(P.el);
    P.setSize(mode === 'pick' ? 1 : Math.min(1.12, 0.9 + lvl * 0.02));
    P.setStats(mode === 'pick' ? { hunger: 90, clean: 90, fun: 90, energy: 90 } : s);
    P.setRug(coba?.t === 'rug' ? RUGS.find((r) => r.id === coba.id).hex : rugHex(s));
    P.setSleep(Boolean(s.sleep) && mode !== 'pick', fresh3d || !opened);
    P.setView({ bath: 'mandi', play: 'main', fly: 'main', pilihmain: 'main', shop: 'toko', pick: 'pilih' }[mode] || 'home');
    P.setOutfit(mode === 'pick' ? null : coba?.t === 'acc' ? coba.id : s.outfit);
    try { await P.load(kind); } catch { return; }
    opened = true; slot.classList.add('on'); P.start();
  }
  function flatPos() { const r = $('#pet-room'), w = r.clientWidth, y = r.clientHeight * 0.86 - Math.min(w * 0.62, 260); $('.pet-bubble').style.transform = `translate(${w / 2}px, ${y - 4}px) translate(-50%, -100%)`; $('#pet-zzz').style.transform = `translate(${w / 2 + 80}px, ${y + 10}px)`; }
  // gelembung & 💤 ngikutin kepala; sesekali sedih kalau lagi laper/kotor/bosen
  function followLoop() {
    follow = requestAnimationFrame(followLoop);
    if (!p3) return;
    const h = p3.headPos(); if (!h) return;
    const b = $('.pet-bubble'), z = $('#pet-zzz'), w = $('#pet-room')?.clientWidth || 390;
    if (b && !b.hidden) { const half = b.offsetWidth / 2 + 10, x = Math.max(half, Math.min(w - half, h.x)); b.style.transform = `translate(${x.toFixed(1)}px, ${Math.max(118, h.y - 34).toFixed(1)}px) translate(-50%, -100%)`; b.style.setProperty('--tip', `${(h.x - x).toFixed(1)}px`); }
    if (z && !z.hidden) { z.style.visibility = p3.info.inBed > 0.8 ? '' : 'hidden'; z.style.transform = `translate(${Math.min(w - 46, h.x + 98)}px, ${h.y - 6}px)`; }
    spawnCoin();
    if (st && !st.sleep && !mode && (st.hunger < 30 || st.clean < 30 || st.fun < 30) && performance.now() - sadT > 9000) { sadT = performance.now(); p3.act('sad'); }
  }

  // ---------- Mandi: gosok sampai penuh busa ----------
  let cleanup = () => {};
  function bath() {
    const room = $('#pet-room'), layer = $('#pet-layer');
    mode = 'bath'; memo.delete('.petx-dock'); $('.petx-dock').innerHTML = dockBath(st); render();
    layer.innerHTML = '<span class="pet-soap">🧼</span>';
    const soap = layer.firstChild, bar = $('.petx-meter'); let rubbed = 0, last = null, tick = 0;
    const mv = (e) => {
      const r = room.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      soap.style.transform = `translate(${x - 26}px, ${y - 26}px)`;
      if (last && (e.buttons !== 0 || e.pointerType === 'touch')) {
        const d = Math.min(60, Math.hypot(x - last[0], y - last[1])), on = p3 ? p3.rub(e.clientX, e.clientY) : true;
        rubbed += on ? d : d * 0.4;
        if (++tick % 4 === 0) { bub('🫧', x + (Math.random() - 0.5) * 50, y + (Math.random() - 0.5) * 40); if (tick % 24 === 0) sfx('pop'); }
        const k = Math.min(1, rubbed / 1700); bar.style.setProperty('--v', Math.round(k * 100)); p3?.fadeDirt(k);
        if (k >= 1 && mode === 'bath') {
          mode = null; cleanup(); sfx('win'); burst('✨', 12);
          act('mandi', (s) => { s.clean = 100; s.fun = clamp(s.fun + 5); s.xp += 10; s.coins += 6; return `${s.name} wangi & bersih! ✨ +10 XP · +6 🪙`; }).then(() => { p3?.act('shake'); setTimeout(() => p3?.act('dance'), 950); });
          return;
        }
      }
      last = [x, y];
    };
    const dn = (e) => { last = null; mv(e); };
    room.addEventListener('pointerdown', dn); room.addEventListener('pointermove', mv);
    cleanup = () => { room.removeEventListener('pointerdown', dn); room.removeEventListener('pointermove', mv); layer.innerHTML = ''; cleanup = () => {}; };
  }
  // ---------- Main bola: tap terus biar nggak jatuh ----------
  function play() {
    const room = $('#pet-room'), layer = $('#pet-layer');
    mode = 'play'; memo.delete('.petx-dock'); $('.petx-dock').innerHTML = dockPlay(); render();
    layer.innerHTML = '<button class="pet-ball" id="pet-ball" aria-label="Bola">⚽</button>';
    cleanup = () => { cancelAnimationFrame(raf); layer.innerHTML = ''; cleanup = () => {}; };
    const ball = $('#pet-ball'); let r = room.getBoundingClientRect(), R = 34, x = r.width / 2, y = r.height * 0.3, vx = 150, vy = -140, rot = 0, score = 0, last = performance.now(), jumpT = 0; const t0 = last;
    ball.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); score++; sfx('pop'); vy = -330 - Math.random() * 120; vx = (Math.random() - 0.5) * 420; $('#pet-score').textContent = score; bub('✨', x, y); if (performance.now() - jumpT > 620) { jumpT = performance.now(); p3?.act('jump'); } });
    const tick = (now) => {
      if (mode !== 'play') return;
      const dt = Math.min(0.04, (now - last) / 1000); last = now; r = room.getBoundingClientRect();
      vy += 520 * dt; x += vx * dt; y += vy * dt; rot += vx * dt * 1.4;
      if (x < R || x > r.width - R) { vx = -vx; x = Math.max(R, Math.min(r.width - R, x)); }
      if (y > r.height - R - 6) { y = r.height - R - 6; vy = -Math.abs(vy) * 0.8 - 60; }
      if (y < R + 60) { y = R + 60; vy = Math.abs(vy) * 0.5; }
      ball.style.transform = `translate(${x - R}px, ${y - R}px) rotate(${rot}deg)`;
      p3?.lookAt(r.left + x, r.top + y, 0.4);
      const left = 12 - (now - t0) / 1000; $('#pet-time').textContent = Math.max(0, Math.ceil(left));
      if (left <= 0) {
        mode = null; cleanup();
        act('main', (s) => { s.fun = clamp(s.fun + 10 + score * 3); s.energy = clamp(s.energy - 8); s.xp += 4 + score; const c = 2 + Math.min(8, Math.floor(score / 2)); s.coins += c; return `${s.name} seneng banget! ${score} sundulan ⚽ +${4 + score} XP · +${c} 🪙`; }).then(() => p3?.act('dance'));
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  // ---------- Toko: tap = dicoba dulu di hewannya, baru dibeli ----------
  function shopClick(el) {
    const t = el.dataset.rug ? 'rug' : 'acc', id = el.dataset.rug || el.dataset.shop, it = (t === 'rug' ? RUGS : SHOP).find((x) => x.id === id), lvl = levelOf(st.xp);
    if (t === 'rug' && (st.rugs.includes(id) || !it.price)) { sfx('click'); coba = null; act('karpet', (s) => { s.rug = id; return ''; }); return; }
    if (t === 'acc' && st.owned.includes(id)) { sfx('click'); coba = null; act('outfit', (s) => { s.outfit = s.outfit === id ? null : id; return ''; }).then(() => st.outfit && p3?.act('happy')); return; }
    if (it.lvl && lvl < it.lvl) { sfx('bad'); toast(`${it.name} kebuka di level ${it.lvl} 🔒 Rawat terus ${st.name} ya!`); return; }
    sfx('click'); coba = coba?.id === id && coba.t === t ? null : { t, id }; render(); if (coba?.t === 'acc') p3?.act('tilt');
  }
  function beli() {
    const { t, id } = coba, it = (t === 'rug' ? RUGS : SHOP).find((x) => x.id === id);
    if (st.coins < it.price) { poor(it.price); return; }
    coba = null;
    if (t === 'rug') act('beli', (s) => { if (s.coins < it.price || s.rugs.includes(id)) return false; s.coins -= it.price; s.rugs.push(id); s.rug = id; return `Karpet ${it.name} kebeli! 🧶 −${it.price} 🪙`; }).then(cheer);
    else act('beli', (s) => { if (s.coins < it.price || s.owned.includes(id)) return false; s.coins -= it.price; s.owned.push(id); s.outfit = id; return `Yay, ${it.name} ${it.em} kebeli & langsung dipakai! −${it.price} 🪙`; }).then(cheer);
  }
  function poor(price) { sfx('bad'); const c = $('#pet-coins'); c?.classList.remove('shake'); void c?.offsetWidth; c?.classList.add('shake'); toast(`Koinnya kurang ${price - st.coins} 🪙 Rawat ${st.name} dulu biar dapet koin!`); }
  function cheer() { sfx('win'); p3?.act('dance'); burst('✨', 10); }
  // ---------- Jurus hewan Legendary (gerakannya di pet3d.js). Sekali sehari per orang dapet hadiah ----------
  let jurusT = 0;
  function jurus() {
    const J = JURUS[st?.kind]; if (!J || !p3 || mode || st.sleep || performance.now() < jurusT) return;
    const d = p3.jurus(); if (!d) return; jurusT = performance.now() + d * 1000; const pt = $('.petx'), k = `jr_${WHO()}`; pt.dataset.jurus = '1';
    for (const [t, n] of J.bunyi) setTimeout(() => sfx(n), t * 1000);
    setTimeout(() => { delete pt.dataset.jurus; if (st && !st.daily[k] && !mode) act('jurus', (s) => { if (s.daily[k]) return false; s.daily[k] = true; s.fun = clamp(s.fun + 10); s.xp += 5; s.coins += 5; return `${J.t}! +5 XP · +5 🪙`; }); }, d * 1000);
  }
  // Lagi dilihat-lihat di menu pilih: hewan Legendary pamer jurusnya sekali
  let pamerT = 0;
  function pamer(k) {
    clearTimeout(pamerT); if (GRADE_PET[k] !== 3) return; const boleh = () => mode === 'pick' && pickKind === k && p3?.info.kind === k;
    pamerT = setTimeout(() => { if (!boleh() || !p3.jurus()) return; for (const [t, n] of JURUS[k].bunyi) setTimeout(() => { if (boleh()) sfx(n); }, t * 1000); }, 1500);
  }
  // ---------- Mainan khusus Legendary: geser jari, hewannya terbang nangkep yang jatuh ----------
  function terbang() {
    const room = $('#pet-room'), layer = $('#pet-layer'), J = JURUS[st.kind];
    mode = 'fly'; memo.delete('.petx-dock'); $('.petx-dock').innerHTML = `${headRow(J.main, 'Geser jari ke kiri & kanan')}<div class="petx-score"><span><b id="pet-score">0</b> ${J.ambil[0]}</span><span><b id="pet-nyawa">3</b> ❤️</span><span><b id="pet-time">20</b> detik</span></div>`; render();
    layer.innerHTML = '<div class="pet-fly-area"></div>'; const area = layer.firstChild, jatuh = []; let score = 0, nyawa = 3, last = performance.now(), muncul = 500, aman = 0; const t0 = last;
    const geser = (e) => { e.preventDefault(); p3?.terbang(e.clientX); }; area.addEventListener('pointerdown', geser); area.addEventListener('pointermove', geser);
    { const r = room.getBoundingClientRect(); p3?.terbang(r.left + r.width / 2); }
    cleanup = () => { cancelAnimationFrame(raf); p3?.terbang(null); layer.innerHTML = ''; cleanup = () => {}; };
    const tick = (now) => {
      if (mode !== 'fly') return; const dt = Math.min(0.04, (now - last) / 1000), t = (now - t0) / 1000; last = now; const r = room.getBoundingClientRect(), h = p3?.headPos(true);
      muncul -= dt * 1000; if (muncul <= 0) { muncul = Math.max(330, 720 - t * 20) * (0.8 + Math.random() * 0.4); const buruk = Math.random() < 0.24 + t * 0.006, o = document.createElement('span'); o.className = `pet-jatuh ${buruk ? 'buruk' : ''}`; o.textContent = buruk ? J.hindar : J.ambil[(Math.random() * J.ambil.length) | 0]; layer.append(o); jatuh.push({ o, buruk, x: 34 + Math.random() * (r.width - 68), y: -40, v: 190 + t * 7 + Math.random() * 60, r: Math.random() * 360 }); }
      for (let i = jatuh.length - 1; i >= 0; i--) { const j = jatuh[i]; j.y += j.v * dt; j.r += dt * 70; j.o.style.transform = `translate(${(j.x - 24).toFixed(1)}px, ${(j.y - 24).toFixed(1)}px) rotate(${j.buruk ? 0 : Math.sin(j.r / 40) * 14}deg)`;
        const kena = h && Math.abs(j.x - h.x) < 66 && Math.abs(j.y - (h.y - 18)) < 58;
        if (kena && (!j.buruk || now > aman)) { jatuh.splice(i, 1); j.o.remove(); if (j.buruk) { nyawa--; aman = now + 900; sfx('thud'); p3?.act('shake'); $('#pet-nyawa').textContent = nyawa; bub('💥', j.x, j.y); } else { score++; sfx('coin'); $('#pet-score').textContent = score; bub('✨', j.x, j.y); if (score % 5 === 0) p3?.act('happy'); } }
        else if (j.y > r.height + 50) { jatuh.splice(i, 1); j.o.remove(); } }
      $('#pet-time').textContent = Math.max(0, Math.ceil(20 - t));
      if (t >= 20 || nyawa <= 0) { mode = null; cleanup(); sfx(nyawa > 0 ? 'win' : 'lose'); act('main', (s) => { s.fun = clamp(s.fun + 14 + score * 2); s.energy = clamp(s.energy - 8); s.xp += 5 + score; const c = 2 + Math.min(12, Math.floor(score / 2)); s.coins += c; return `${s.name} nangkep ${score} ${J.ambil[0]} +${5 + score} XP · +${c} 🪙`; }).then(() => p3?.act('dance')); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  // Hiasan terbang (hati, kilau, gelembung)
  function bub(em, x, y) { const room = $('#pet-room'); if (!room) return; const b = document.createElement('span'); b.className = 'pet-bub'; b.textContent = em; b.style.left = `${x}px`; b.style.top = `${y}px`; b.style.setProperty('--dx', `${((Math.random() - 0.5) * 50).toFixed(0)}px`); room.append(b); setTimeout(() => b.remove(), 1200); }
  function burst(em, n, x0, y0) {
    const room = $('#pet-room'); if (!room) return;
    const h = p3?.headPos(), x = x0 ?? h?.x ?? room.clientWidth / 2, y = y0 ?? h?.y ?? room.clientHeight / 2;
    for (let i = 0; i < n; i++) bub(em, x + (Math.random() - 0.5) * (n > 3 ? 190 : 60), y + (Math.random() - 0.3) * (n > 3 ? 130 : 40));
  }
  // ---- Kado harian (masing-masing sekali sehari) ----
  function openGift(btn) {
    if (btn.classList.contains('open')) return;
    btn.classList.add('open'); sfx('gold');
    setTimeout(() => {
      const coins = 10 + Math.floor(Math.random() * 16);
      act('kado', (s) => { const k = 'gift_' + WHO(); if (s.daily[k]) return false; s.daily[k] = true; s.coins += coins; return `Kado harian: +${coins} 🪙 🎁`; }).then(() => { p3?.act('happy'); burst('🪙', 8); });
    }, 450);
  }
  // ---- Koin nyasar di kamar (tap buat ambil, maks 15 sehari) ----
  let coinAt = performance.now() + 8000;
  function spawnCoin() {
    if (!st || !st.kind || st.sleep || mode || busy || performance.now() < coinAt) return;
    coinAt = performance.now() + 15000 + Math.random() * 15000;
    const room = $('#pet-room'); if (!room || room.querySelector('.pet-coin') || (st.daily.tap || 0) >= 15) return;
    const c = document.createElement('button'); c.className = 'pet-coin'; c.textContent = '🪙'; c.setAttribute('aria-label', 'Ambil koin');
    c.style.left = `${14 + Math.random() * 66}%`; c.style.top = `${74 + Math.random() * 16}%`;
    c.addEventListener('click', (e) => { e.stopPropagation(); c.remove(); sfx('coin'); act('koin', (s) => { if ((s.daily.tap || 0) >= 15) return false; s.daily.tap = (s.daily.tap || 0) + 1; s.coins += 1; return ''; }); });
    room.append(c); setTimeout(() => c.remove(), 9000);
  }
  // ---- Makanan terbang dari tombol ke mulut ----
  function flyFood(btn, em, done) {
    const room = $('#pet-room'), h = p3?.headPos(true); if (!room || !h) { done(); return; }
    const L = room.getBoundingClientRect(), b = btn.getBoundingClientRect(), x0 = b.left + b.width / 2 - L.left, y0 = b.top + b.height / 2 - L.top;
    const f = document.createElement('span'); f.className = 'pet-fly'; f.textContent = em; room.append(f);
    f.animate([{ transform: `translate(${x0}px, ${y0}px) translate(-50%,-50%) scale(1)` }, { transform: `translate(${(x0 + h.x) / 2}px, ${Math.min(y0, h.y) - 60}px) translate(-50%,-50%) scale(1.25)`, offset: 0.5 }, { transform: `translate(${h.x}px, ${h.y}px) translate(-50%,-50%) scale(.35)` }], { duration: 640, easing: 'ease-in-out' }).onfinish = () => { f.remove(); burst('✨', 3, h.x, h.y); done(); };
  }
  // ---- Ngobrol: gelembung ganti-ganti tiap beberapa detik ----
  let chatT = 0, chatI = 0;
  function chatter(now) {
    const el = $('.pet-bubble'); if (!el || !st?.kind || mode) return;
    if (st.sleep) { const t = `💤 ${mood(st).t}`; if (el.dataset.t !== t) { el.dataset.t = t; el.textContent = t; } return; }
    if (!now && performance.now() - chatT < 7000) return;
    chatT = performance.now();
    const m = mood(st), n = NM(), it = SHOP.find((x) => x.id === st.outfit);
    const lines = m.em !== '💖' ? [`${m.em} ${m.t}`] : [`💖 ${m.t}`, `🥺 Kangen ${n.pasangan}…`, `👀 ${n.pengirim} mana ya?`, '🎾 Main yuk!', '💞 Aku sayang kalian berdua', '🍓 Laper dikit nih hehe', ...(it ? [`${it.em} Liat ${it.name.toLowerCase()} baruku!`] : ['🛍️ Beliin aku aksesoris dong']), '👆 Elus-elus aku dong'];
    chatI = now ? 0 : (chatI + 1 + Math.floor(Math.random() * 2)) % lines.length;
    if (el.dataset.t === lines[chatI]) return;
    el.dataset.t = lines[chatI]; el.textContent = lines[chatI]; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  }

  // ---- Elus (geser jari di badannya) & tap lantai buat nyuruh jalan ----
  let stroke = null, elusT = -1e9;
  root.addEventListener('pointermove', (e) => {
    if (!mode && p3 && st && !st.sleep && e.target.closest?.('#pet-room')) p3.lookAt(e.clientX, e.clientY);
    if (!stroke || mode || !p3 || !p3.hit(e.clientX, e.clientY)) return;
    stroke.d += Math.hypot(e.clientX - stroke.x, e.clientY - stroke.y); stroke.x = e.clientX; stroke.y = e.clientY;
    if (Math.random() < 0.12) { const r = $('#pet-room').getBoundingClientRect(); bub('💗', e.clientX - r.left, e.clientY - r.top - 20); }
    if (stroke.d > 260 && !stroke.done) {
      stroke.done = true; p3.act('happy'); sfx('good');
      if (performance.now() - elusT > 45000) { elusT = performance.now(); act('elus', (s) => { s.fun = clamp(s.fun + 6); s.xp += 2; s.coins += 1; return `${s.name} suka dielus 🥰 +2 XP · +1 🪙`; }); }
    }
  });
  addEventListener('pointerup', () => { stroke = null; });
  root.addEventListener('pointerdown', (e) => {
    if (mode || !p3 || !st || st.sleep || !e.target.closest('#pet-room') || e.target.closest('button')) return;
    const r = $('#pet-room').getBoundingClientRect();
    if (!p3.hit(e.clientX, e.clientY)) { if (p3.walkTo(e.clientX, e.clientY)) bub('👣', e.clientX - r.left, e.clientY - r.top); return; }
    stroke = { x: e.clientX, y: e.clientY, d: 0 };
    p3.act('happy'); sfx('pop'); burst('💖', 3, e.clientX - r.left, e.clientY - r.top - 30);
  });

  document.addEventListener('lq:milik', () => { if (st && document.querySelector('#screen-pet.active') && !['bath', 'play', 'fly'].includes(mode)) render(); });
  function tutup() { cleanup(); mode = null; coba = null; pickKind = null; render(); }
  document.addEventListener('lq-koin', async () => { if (!st || !document.querySelector('#screen-pet.active')) return; st = await load(); render(); }); // koinnya kepakai di luar toko (Penyelamat Streak)
  root.addEventListener('submit', (e) => {
    e.preventDefault(); if (busy) return;
    const v = $('#pet-nama')?.value.trim().slice(0, 16) || ''; document.activeElement?.blur?.();
    if (e.target.id === 'pet-form') { mode = null; if (v && v !== st.name) act('nama', (s) => { s.name = v; s.named = true; return `Namanya sekarang ${s.name} 💕`; }).then(() => p3?.act('happy')); else render(); return; }
    if (e.target.id !== 'pet-pick') return;
    const a = ANIMALS.find((x) => x.k === pickKind); if (!a || locked(a)) return;
    mode = null; pickKind = null; sfx('win');
    act('pilih', (s) => { const first = !s.kind; s.kind = a.k; if (v) { s.name = v; s.named = true; } else if (first || !s.named) s.name = a.name; return first ? `Halo, ${s.name}! ${a.em} Rawat bareng yaa 💞` : `Sekarang peliharaan kalian ${a.label} ${a.em}`; }).then(() => { p3?.act('dance'); burst('💖', 10); });
  });
  root.addEventListener('click', (e) => {
    const pick = e.target.closest('[data-pick]');
    if (pick) {
      sfx('click'); if (pickKind !== pick.dataset.pick) { pickKind = pick.dataset.pick; const y = $('.petx-pets').scrollTop; render(); $('.petx-pets').scrollTop = y; pamer(pickKind); }
      return;
    }
    const f = e.target.closest('[data-food]');
    if (f) {
      if (busy || f.disabled) return;
      const food = FOODS[+f.dataset.food];
      if (st && st.hunger >= 96) { toast(`${st.name} udah kenyang 😋`); p3?.act('sad'); return; }
      sfx('good'); root.querySelectorAll('[data-food]').forEach((b) => { b.disabled = true; });
      flyFood(f, food.em, () => {
        p3?.act('eat'); sfx('pop'); memo.delete('.petx-dock');
        act('makan', (s) => { if (s.hunger >= 96) { toast(`${s.name} udah kenyang 😋`); return false; } s.hunger = clamp(s.hunger + food.h); if (food.f) s.fun = clamp(s.fun + food.f); s.xp += 6; s.coins += 2; return `${s.name} makan ${food.em} nyam nyam! +6 XP · +2 🪙`; });
      });
      return;
    }
    const tb = e.target.closest('[data-shoptab]');
    if (tb) { sfx('click'); shopTab = tb.dataset.shoptab; coba = null; render(); return; }
    const sh = e.target.closest('[data-shop],[data-rug]');
    if (sh && sh.dataset.trial) { sfx('bad'); askFull('Barang ini kebuka di versi kalian 💌 Di coba gratis cuma beberapa yang bisa dibeli'); return; }
    if (sh && !busy) { shopClick(sh); return; }
    const b = e.target.closest('[data-pet]');
    if (!b || busy || !st) return;
    const k = b.dataset.pet; sfx('click');
    if (k === 'tutup') { tutup(); return; }
    if (k === 'versi') { askFull('Hewan ini bisa kalian pelihara di versi kalian 💌'); return; }
    if (k === 'paket' || k === 'hewan') { bukaPaket({ fitur: k === 'paket' ? 'pet' : 'hewan' }); return; }
    if (k === 'bukapet') { const id = `p:${pickKind}`; bukaBeli(id, { beres: async () => { st = await load(); if (mode === 'pick') { render(); p3?.act('dance'); } } }); return; }
    if (k === 'koin') { if (trial()) { askFull('Koinnya dikumpulin dari main di versi kalian 💌'); return; } bukaKoin(); return; }
    if (k === 'jurus') { jurus(); return; }
    if (k === 'bola') { mode = null; play(); return; }
    if (k === 'terbang') { mode = null; terbang(); return; }
    if (k === 'beli') { const it = coba && (coba.t === 'acc' ? SHOP : RUGS).find((x) => x.id === coba.id); if (!it) return; if (it.g >= 2) bukaBeli(`a:${it.id}`, { beres: async () => { st = await load(); coba = null; act('pakai', (s) => { s.outfit = it.id; return ''; }); } }); else if (it.price > st.coins) bukaKoin({ kurang: it.price - st.coins }); else beli(); return; }
    if (mode) { tutup(); if (!['toko', 'swap', 'rename'].includes(k)) return; }
    if (k === 'makan') { mode = 'feed'; render(); }
    if (k === 'mandi') bath();
    if (k === 'main') { if (GRADE_PET[st.kind] === 3 && p3) { mode = 'pilihmain'; render(); } else play(); }
    if (k === 'tidur') act(st.sleep ? 'bangun' : 'tidur', (s) => { s.sleep = !s.sleep; s.xp += 3; return s.sleep ? `${s.name} bobo dulu 💤` : `${s.name} bangun! ☀️`; });
    if (k === 'gift') openGift(b);
    if (k === 'toko') { mode = 'shop'; render(); }
    if (k === 'rename') { mode = 'name'; render(); const i = $('#pet-nama'); i?.focus(); i?.select(); }
    if (k === 'swap') { mode = 'pick'; pickKind = st.kind; render(); const g = $('.petx-pets'), on = g?.querySelector('.on'); if (on) g.scrollTop = Math.max(0, on.offsetTop - g.offsetTop - 44); }
  });

  let lagiBuka = null;
  return {
    /** habis beli: langsung dipelihara / dipakai (id: "p:naga", "a:berlian", "koin:500") */
    async tunjukin(id) {
      await lagiBuka; if (!st) return; const [j, x] = id.split(':');
      if (j === 'koin' || !st.kind) { mode = st.kind ? 'shop' : 'pick'; if (j === 'p') pickKind = x; render(); return; }
      if (j === 'p') { const a = ANIMALS.find((q) => q.k === x); await act('pilih', (s) => { s.kind = x; if (!s.named) s.name = a.name; return `Halo, ${s.name}! Rawat bareng yaa 💞`; }); burst('💖', 10); }
      if (j === 'a') await act('pakai', (s) => { if (!s.owned.includes(x)) s.owned.push(x); s.outfit = x; return ''; });
      setTimeout(() => p3?.act('dance'), 400);
    },
    open() { return (lagiBuka = this.buka()); },
    async buka() {
      const d = new Date(); mode = null; coba = null; pickKind = null; opened = false;
      shell(); ensure3d().then((P) => P?.setHour(d.getHours() + d.getMinutes() / 60));
      cancelAnimationFrame(follow); followLoop();
      const srv = segarkanMilik(); st = await load(); if (!st.kind) await srv; render(); srv.then(() => klaimBelanja()).catch(() => {});
      clearInterval(poll); clearInterval(chatPoll);
      chatPoll = setInterval(() => chatter(false), 1000);
      poll = setInterval(async () => { if (mode || busy || document.hidden) return; const s = await load(); if (mode || busy) return; st = s; render(); }, 20000);
    },
    close() { clearInterval(poll); clearInterval(chatPoll); mode = null; coba = null; cleanup(); cancelAnimationFrame(raf); cancelAnimationFrame(follow); p3?.stop(); },
  };
}
