// Isi 3 paket: Gratis (free), Normal (normal), Premium (custom). Semua kunci di game, CMS & halaman harga ngikut berkas ini.
// 'basic' = paket lama Rp29.000, nggak dijual lagi; isinya tetap kayak pas dibeli.
// Normal = 10 game, 60 level & 5 surat, tapi fiturnya lengkap. Bedanya sama Premium: jumlah game, level & surat, chat, Deep Talk isi sendiri,
// dan karakter & pet yang kebuka gratis (plus bonus Legendary).
// fitur: bagi = tombol bagikan, koleksi = arsip pesan & surat, notif = notifikasi HP, tanya = pertanyaan Deep Talk sendiri dari CMS
// Paketnya dibaca dari server (get_couple). Yang dijaga server: isi CMS, pet, belanja & chat (supabase/migration-15.sql).
import { CONFIG } from './config.js';

export const GAME_GRATIS = ['pillow', 'fight'];
export const GAME_NORMAL = ['pillow', 'fight', 'sumo', 'cook', 'balloon', 'tebak', 'popco', 'math', 'penalty', 'fly']; // urutan ini juga urutan levelnya
export const ISI = {
  free: { nama: 'Gratis', t: 0, game: GAME_GRATIS, level: 2, hewan: [], karakter: ['kelinci', 'beruang'], fitur: [], iklan: true },
  basic: { nama: 'Love Quest', t: 1, game: null, level: 120, hewan: null, karakter: null, fitur: ['pet', 'bagi', 'koleksi', 'streak', 'notif', 'tanya'] },
  normal: { nama: 'Normal', t: 2, game: GAME_NORMAL, level: 60, hewan: ['kucing', 'anjing', 'kelinci'], karakter: ['kelinci', 'beruang', 'kucing'], fitur: ['pet', 'bagi', 'koleksi', 'streak', 'notif', 'tema'] },
  custom: { nama: 'Premium', t: 3, game: null, level: 120, hewan: null, karakter: null, fitur: ['pet', 'bagi', 'koleksi', 'streak', 'notif', 'tema', 'chat', 'tanya'] },
};
export const KOIN_NORMAL = 100; // hewan & karakter Normal yang nggak kebagian di paket Normal: bisa dibuka pakai koin
const bebas = () => CONFIG.demo || Boolean(CONFIG.showcase); // halaman depan & coba gratis: nggak ikut aturan paket
export const paketku = () => (!bebas() && ISI[CONFIG.plan] ? CONFIG.plan : 'custom');
export const isi = (p = paketku()) => ISI[p] || ISI.custom;
export const boleh = (fitur) => isi().fitur.includes(fitur);
// Level petualangan punya nama jenis sendiri buat game yang di menu bebas namanya lain
const SAMA = { flyco: 'fly', memoryco: 'memory' };
export const gameBoleh = (id) => { const g = isi().game; return !g || id === 'talk' || g.includes(SAMA[id] || id); };
/** paket paling murah yang ngebuka game ini: 'free' | 'normal' | 'custom' */
export const paketGame = (id) => { const x = SAMA[id] || id; return GAME_GRATIS.includes(x) ? 'free' : GAME_NORMAL.includes(x) ? 'normal' : 'custom'; };
export const paketLevel = (num) => (num <= ISI.free.level ? 'free' : num <= ISI.normal.level ? 'normal' : 'custom');
/** surat rahasia yang bisa kebuka: satu tiap dunia (12 level) tamat */
export const jumlahSurat = () => Math.floor(isi().level / 12);
// Isi kartu paket, urutannya sama di semua kartu biar sejajar: [tulisan, nilainya kalau dibeli satu-satu]. Yang ada nilainya tampil dicoret;
// harga coret paket = jumlahnya. Legendary ikut harga asli di toko (js/grade.js: Rp20.000 × 2). Teks aja = paket itu nggak punya (tampil redup).
const BENEFIT = [
  { free: ['Custom nama & muka karakter', 0], normal: ['Custom nama & muka karakter', 0], basic: ['Custom nama', 0] },
  { free: ['2 game berdua', 0], normal: ['10 game berdua', 40000], custom: ['20+ game berdua', 80000], basic: ['20+ game berdua', 80000] },
  { free: ['Custom 2 level', 0], normal: ['Custom 60 level & 5 surat rahasia', 30000], custom: ['Custom 120 level & 10 surat rahasia', 60000], basic: ['Custom 120 level & 10 surat rahasia', 60000] },
  { free: ['Deep Talk default', 0], normal: ['Deep Talk default', 0], custom: ['Custom Deep Talk', 15000], basic: ['Custom Deep Talk', 15000] },
  { free: 'Pet', normal: ['3 pet & 3 karakter Normal', 20000], custom: ['Semua pet & karakter Normal', 35000], basic: ['1 pet & semua karakter Normal', 15000] },
  { free: 'Chat berdua', normal: 'Chat berdua', custom: ['Chat berdua', 35000], basic: 'Chat berdua' },
  { free: 'Bonus Legendary', normal: 'Bonus Legendary', custom: ['Bonus 1 pet & 1 karakter Legendary', 40000], basic: 'Bonus Legendary' },
  { free: 'Tema & lagu', normal: ['Custom tema & lagu', 15000], basic: 'Tema & lagu' },
  { free: 'Streak & notifikasi', normal: ['Streak & notifikasi', 10000] },
  { free: 'Arsip pesan & surat', normal: ['Arsip pesan & surat', 5000] },
  { free: 'Tombol bagikan', normal: ['Tombol bagikan', 5000] },
  { free: { minus: 'Ada iklannya' }, normal: ['Tanpa iklan', 20000] },
].map((b) => ({ custom: b.normal, basic: b.normal, ...b }));
const BAWAH = { normal: 'free', custom: 'normal' }, sama = (a, b) => String(a) === String(b);
/** isi kartu paket p: { teks, nilai, naik = lebih dari paket di bawahnya, kosong = nggak dapet }.
 *  dari = paket yang udah dipunya: cuma yang nambah, nilainya selisihnya */
export const rincian = (p, dari = null) => BENEFIT.map((b) => {
  const a = b[p], punya = Array.isArray(a), d = b[dari]; if (dari && (!punya || sama(a, d))) return null;
  return { teks: punya ? a[0] : a.minus || a, minus: Boolean(a.minus), nilai: punya ? a[1] - (Array.isArray(d) ? d[1] : 0) : 0, kosong: !punya, naik: punya && Boolean(BAWAH[p]) && !sama(a, b[BAWAH[p]]) };
}).filter(Boolean);
export const nilaiPaket = (p, dari = null) => rincian(p, dari).reduce((n, x) => n + x.nilai, 0);
export const KE = { free: ['normal', 'custom'], basic: ['custom'], normal: ['custom'], custom: [] }; // bisa naik ke mana aja
/** harga naik paket (cadangan; yang beneran dipakai pas bayar dihitung server: harga_naik) */
export function hargaNaikDari(dari, ke) {
  const p = CONFIG.prices || {}, penuh = { normal: p.normal || 49000, custom: p.custom || 99000 };
  return dari === 'normal' ? Math.max(1000, penuh.custom - penuh.normal) : dari === 'basic' ? p.upgrade || 20000 : penuh[ke];
}
