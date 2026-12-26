// Toko peliharaan: koin 🪙 bareng (satu dompet berdua) dari ngerawat, dipakai beli aksesoris 3D & warna karpet.
// Bentuk 3D aksesorisnya ada di pet-acc.js, di sini cuma daftar harga & tampilan tokonya.
import { esc } from './util.js';
import { GRADE, GRADE_ACC, KOIN } from './grade.js';
import { harga, rupiah, bisaUang } from './etalase.js';

export const SHOP = [
  { id: 'pita', em: '🎀', name: 'Pita', price: 30 },
  { id: 'topi', em: '🧢', name: 'Topi', price: 50 },
  { id: 'kacamata', em: '🕶️', name: 'Kacamata', price: 60 },
  { id: 'bunga', em: '🌸', name: 'Bando Bunga', price: 70 },
  { id: 'pesta', em: '🥳', name: 'Topi Pesta', price: 80 },
  { id: 'headset', em: '🎧', name: 'Headphone', price: 100 },
  { id: 'santa', em: '🎅', name: 'Topi Santa', price: 120 },
  { id: 'tinggi', em: '🎩', name: 'Topi Tinggi', price: 150 },
  { id: 'halo', em: '😇', name: 'Lingkaran Malaikat', price: 180 },
  { id: 'mahkota', em: '👑', name: 'Mahkota', price: 250, lvl: 5 },
  { id: 'berlian', em: '💎', name: 'Mahkota Berlian', price: KOIN[2], g: 2 },
  { id: 'galaksi', em: '🪐', name: 'Tata Surya', price: 0, g: 3 }, // cuma pakai uang
];
export const RUGS = [
  { id: 'pink', hex: '#ffc7dc', name: 'Pink', price: 0 },
  { id: 'mint', hex: '#bdf0d6', name: 'Mint', price: 25 },
  { id: 'langit', hex: '#c4e4ff', name: 'Langit', price: 25 },
  { id: 'lemon', hex: '#fff0a8', name: 'Lemon', price: 25 },
  { id: 'lavender', hex: '#e2d2ff', name: 'Lavender', price: 35 },
  { id: 'peach', hex: '#ffd6bf', name: 'Peach', price: 35 },
];
// Dulu aksesoris kebuka per level (disimpen sebagai emoji). Yang udah kebuka tetap jadi milik mereka.
const LEGACY = { '🎀': 'pita', '🧢': 'topi', '🕶️': 'kacamata', '🎩': 'tinggi', '👑': 'mahkota' };
const LEGACY_LVL = { pita: 2, topi: 3, kacamata: 4, tinggi: 5, mahkota: 7 };

export function upgradeShop(s, lvl) {
  if (s.coins == null) { // pertama kali ada toko: modal awal + aksesoris lama tetap punya
    s.coins = 30 + lvl * 10;
    s.owned = Object.keys(LEGACY_LVL).filter((k) => LEGACY_LVL[k] <= lvl);
  }
  if (!Array.isArray(s.owned)) s.owned = [];
  if (!Array.isArray(s.rugs)) s.rugs = ['pink'];
  if (LEGACY[s.outfit]) s.outfit = LEGACY[s.outfit];
  if (s.outfit && !s.owned.includes(s.outfit)) s.outfit = null;
  if (!RUGS.some((r) => r.id === s.rug)) s.rug = 'pink';
  return s;
}
export const rugHex = (s) => (RUGS.find((r) => r.id === s.rug) || RUGS[0]).hex;

export const shopTabs = (tab) => `<div class="shop-tabs"><button data-shoptab="acc" class="${tab === 'acc' ? 'on' : ''}">Aksesoris</button><button data-shoptab="rug" class="${tab === 'rug' ? 'on' : ''}">Karpet</button><button type="button" data-sv="buka">Streak</button></div>`;
// coba = barang yang lagi dicobain { t: 'acc' | 'rug', id }
export function shopHTML(s, lvl, tab, trial = false, coba = null) {
  const item = (it, kind, i) => {
    const own = kind === 'acc' ? s.owned.includes(it.id) : s.rugs.includes(it.id) || !it.price, G = kind === 'acc' ? GRADE_ACC[it.id] || 0 : 0;
    const on = kind === 'acc' ? s.outfit === it.id : s.rug === it.id, tri = coba?.t === kind && coba.id === it.id;
    const tl = trial && !own && i >= (kind === 'acc' ? 4 : 3); // coba gratis: sisanya buat versi lengkap
    const lock = tl || (it.lvl && lvl < it.lvl && !own);
    const tag = on ? '<em class="on">Dipakai</em>' : own ? '<em class="own">Pakai</em>' : tl ? '<em>🔒</em>' : lock ? `<em>🔒 Lv ${it.lvl}</em>` : it.price ? `<em class="${s.coins >= it.price ? 'buy' : 'poor'}">🪙 ${it.price}</em>` : `<em class="buy">${bisaUang() ? rupiah(harga(`a:${it.id}`).rp) : 'Segera'}</em>`;
    const pic = kind === 'acc' ? `<img src="/img/pets/acc/${it.id}.webp" alt="" width="64" height="64">` : `<span class="si-rug" style="--rug:${it.hex}"></span>`;
    return `<button class="shop-item ${on ? 'on' : ''} ${tri ? 'try' : ''} ${lock ? 'lock' : ''}" data-${kind === 'acc' ? 'shop' : 'rug'}="${it.id}" ${tl ? 'data-trial="1"' : ''}${G ? ` style="--g:${GRADE[G].c}"` : ''}>${G ? `<u>${GRADE[G].n}</u>` : ''}${pic}<b>${esc(it.name)}</b>${tag}</button>`;
  };
  return `<div class="pet-shop"><div class="shop-grid">${tab === 'rug' ? RUGS.map((r, i) => item(r, 'rug', i)).join('') : SHOP.map((a, i) => item(a, 'acc', i)).join('')}</div></div>`;
}
