// Karakter kalian: jenis hewannya & warnanya. Dipilih di js/karakter.js, dipakai semua layar & game 3D (js/game3d.js buildOrang).
// Disimpan di data bareng (js/pet.js) + diinget di HP ini biar langsung kepakai pas aplikasinya dibuka.
import { CONFIG } from './config.js';
import { isi as isiPaket } from './paket.js';

// g = grade: 0 Normal (gratis), 1 Rare (koin), 2 Epic (koin / uang), 3 Legendary (uang). Harganya di js/etalase.js
export const HEWAN = {
  kelinci: { n: 'Kelinci', c: 'rabbit', g: 0 }, beruang: { n: 'Beruang', c: 'bear', g: 0 }, kucing: { n: 'Kucing', c: 'cat', g: 0 }, anjing: { n: 'Anjing', c: 'dog', g: 0 },
  ayam: { n: 'Ayam', c: 'chick', g: 1 }, kodok: { n: 'Kodok', c: 'frog', g: 1 }, panda: { n: 'Panda', c: 'panda', g: 1 }, koala: { n: 'Koala', c: 'koala', g: 1 }, rubah: { n: 'Rubah', c: 'fox', g: 1 },
  harimau: { n: 'Harimau', c: 'tiger', g: 2 }, singa: { n: 'Singa', c: 'lion', g: 2 }, kitsune: { n: 'Kitsune', c: 'fox', g: 2 },
  naga: { n: 'Naga', c: 'naga', g: 3 }, dino: { n: 'Dino', c: 'dino', g: 3 }, unicorn: { n: 'Unicorn', c: 'unicorn', g: 3 }, phoenix: { n: 'Phoenix', c: 'phoenix', g: 3 },
};
// c: [bajunya, bagian terangnya, aksennya]
export const WARNA = {
  ungu: { n: 'Ungu', c: ['#dcb8ff', '#fff6fd', '#ff9fc0'] }, biru: { n: 'Biru', c: ['#7dbcff', '#f3fbff', '#ffe0a3'] },
  pink: { n: 'Pink', c: ['#ffa3c7', '#fff5f9', '#ff6f9f'] }, merah: { n: 'Merah', c: ['#ff7a76', '#fff4ef', '#ffd59a'] },
  jeruk: { n: 'Oranye', c: ['#ffad5e', '#fff6e8', '#ff7f5c'] }, kuning: { n: 'Kuning', c: ['#ffd95c', '#fffbe9', '#ff9f57'] },
  hijau: { n: 'Hijau', c: ['#86d998', '#f5fff1', '#ffcf70'] }, tosca: { n: 'Tosca', c: ['#66d6d0', '#effffd', '#ffb0c8'] },
  cokelat: { n: 'Cokelat', c: ['#cb9a70', '#fff2df', '#ff9d8c'] }, abu: { n: 'Abu-abu', c: ['#a7b1c4', '#fafbff', '#ff9fb8'] },
  hitam: { n: 'Hitam', c: ['#575a76', '#f3f3ff', '#c5a8ff'] }, putih: { n: 'Putih', c: ['#f6f1ff', '#e7dbfb', '#ffa3c7'] },
};
const KEY = `lq-rupa-${CONFIG.slug || CONFIG.showcase || 'demo'}`, ROLE = { f: 'pasangan', m: 'pengirim' };
const sah = (r) => (r && HEWAN[r.h] && WARNA[r.w] ? { h: r.h, w: r.w } : null);
// Dari CMS: siapa = yang bikin game ini 'cowok' / 'cewek'; rupa = { v, pasangan: {h,w}, pengirim: {h,w} } karakter awal yang dipilihin di sana.
// v = kapan terakhir diganti di CMS. Pilihan di dalam game cuma berlaku buat v yang sama, jadi yang paling baru yang kepakai.
export const COWOK = { h: 'beruang', w: 'biru' }, CEWEK = { h: 'kelinci', w: 'ungu' };
const asli = !CONFIG.demo && !CONFIG.showcase, cms = (asli && CONFIG.rupa) || {}, V = Number(cms.v) || 0;
export const dariCms = asli && Boolean(CONFIG.siapa || V);
/** hewan yang boleh dipilih di CMS: yang Normal & ada di paketnya. Sisanya dibuka di dalam game */
export const hewanCms = () => { const k = isiPaket().karakter; return Object.keys(HEWAN).filter((h) => HEWAN[h].g === 0 && (!k || k.includes(h))); };
const awal = (r, d) => { const s = sah(cms[r]); return s && hewanCms().includes(s.h) ? s : d; };
export const BAWAAN = asli && CONFIG.siapa === 'cewek' ? { pasangan: awal('pasangan', COWOK), pengirim: awal('pengirim', CEWEK) } : { pasangan: awal('pasangan', CEWEK), pengirim: awal('pengirim', COWOK) };
let isi = (() => { try { const v = JSON.parse(localStorage.getItem(KEY)) || {}; if ((v.v || 0) !== V) throw 0; return { v: V, pasangan: sah(v.pasangan), pengirim: sah(v.pengirim) }; } catch { return { v: V, pasangan: null, pengirim: null }; } })();

/** yang dipilih sendiri aja (null = masih bawaan) */
export const pilihan = (role) => isi[role];
/** yang dipakai: { pasangan: {h,w}, pengirim: {h,w} }. Warnanya nggak boleh sama, biar di game nggak ketuker. */
export function rupaBerdua() {
  const a = isi.pasangan || BAWAAN.pasangan; let b = isi.pengirim || BAWAAN.pengirim;
  if (a.w === b.w) b = { ...b, w: [BAWAAN.pengirim.w, BAWAAN.pasangan.w, 'biru', 'ungu'].find((w) => w !== a.w) };
  return { pasangan: a, pengirim: b };
}
export const rupaOf = (slot) => rupaBerdua()[ROLE[slot] || slot];
/** warna bajunya: [baju, terang, aksen] */
export const warnaBaju = (slot) => WARNA[rupaOf(slot).w].c;
// Pilihan yang belum nyampe server (internetnya putus): dikirim lagi pas data bareng dibuka, dan nggak ketimpa isi server yang lama
const TUNGGU = `${KEY}-kirim`;
export const tungguKirim = (role) => { try { if (role === undefined) return localStorage.getItem(TUNGGU); if (role) localStorage.setItem(TUNGGU, role); else localStorage.removeItem(TUNGGU); } catch {} return null; };
export const versiCms = V;
export function dariServer(rp) { if (!rp || (Number(rp.v) || 0) !== V) return; const t = tungguKirim(), v = { ...rp }; if (t) delete v[t]; setRupa(v); }
/** simpan di HP ini. Balikin true kalau ada yang berubah (layar yang lagi kebuka dikabarin lewat 'lq:rupa') */
export function setRupa(baru) {
  const v = { ...isi }; for (const r of ['pasangan', 'pengirim']) if (sah(baru?.[r])) v[r] = sah(baru[r]);
  if (JSON.stringify(v) === JSON.stringify(isi)) return false;
  isi = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {}
  document.dispatchEvent(new CustomEvent('lq:rupa')); return true;
}
