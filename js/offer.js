// Kartu 3 paket: Gratis, Normal, Premium. Dipakai di landing & coba gratis; halaman /bayar pakai isi yang sama.
// Isi & nilai tiap benefit di js/paket.js (BENEFIT), harganya dari setelan owner (CONFIG.prices).
import { CONFIG } from './config.js';
import { esc } from './util.js';
import { ISI, rincian, nilaiPaket } from './paket.js';

export const rp = (n) => `Rp${Number(n).toLocaleString('id-ID')}`;
export const offerPrice = () => CONFIG.offer?.price || 99000; // Premium
export const hargaPaket = (p) => (p === 'free' ? 0 : p === 'normal' ? CONFIG.prices?.normal || 49000 : offerPrice());
/** nilai semua isinya kalau dihitung satu-satu (yang dicoret) */
export const offerTotal = (p = 'custom') => nilaiPaket(p);
export const BUY_URL = '/bayar', linkPaket = (p) => `/bayar?paket=${p === 'free' ? 'gratis' : p === 'custom' ? 'premium' : p}`;
const SLOGAN = { free: 'Coba dulu berdua', normal: 'Buat main rutin', custom: 'Paling lengkap' };

/** isi paket. Yang lebih dari paket di bawahnya di-highlight, nilainya dicoret. kosong = ikut nampilin yang nggak didapet (biar kartunya sejajar) */
export function isiPaketList(p, { dari = null, kosong = false } = {}) {
  const isi = rincian(p, dari).filter((x) => kosong || !x.kosong || x.minus), total = nilaiPaket(p, dari), bawah = !dari && { normal: 'Gratis', custom: 'Normal' }[p];
  return `<ul class="pk-isi">${bawah ? `<li class="pk-judul">Lebih dari ${bawah}</li>` : ''}${isi.map((x) => `<li class="${x.minus ? 'min strip' : x.kosong ? 'min' : x.naik && !dari ? 'naik' : ''}"><span>${esc(x.teks)}</span>${x.nilai ? `<s>${rp(x.nilai)}</s>` : ''}</li>`).join('')}${total ? `<li class="pk-total"><span>Kalau satu-satu</span><s>${rp(total)}</s></li>` : ''}</ul>`;
}
const ringkas = (n) => `Rp${Math.round(n / 1000)}rb`;

/** tiga kartu paket */
export function offerCard() {
  return `<div class="pk3">${['free', 'normal', 'custom'].map((p) => `<article class="pk pk-${p}">
      <header><div><h3>${ISI[p].nama}</h3><small>${SLOGAN[p]}</small></div>${offerTotal(p) > hargaPaket(p) ? `<span class="pk-hemat">Hemat ${ringkas(offerTotal(p) - hargaPaket(p))}</span>` : ''}</header>
      <p class="pk-harga">${offerTotal(p) > hargaPaket(p) ? `<s>${rp(offerTotal(p))}</s>` : ''}<b>${p === 'free' ? 'Rp0' : rp(hargaPaket(p))}</b><small>${p === 'free' ? 'tanpa kartu, tanpa bayar' : 'sekali bayar, selamanya'}</small></p>
      ${isiPaketList(p, { kosong: true })}
      <a class="btn big" href="${linkPaket(p)}" ${p === 'free' ? 'data-gratis' : `data-buy="${p}"`}>${p === 'free' ? 'Mulai gratis' : `Ambil ${ISI[p].nama}`}</a>
    </article>`).join('')}</div>`;
}

/** bar yang nempel di bawah layar */
export function buyBar({ note = 'Paket' } = {}) {
  return `<div class="buy-bar-in">
    <span class="bb-price"><b>Mulai gratis</b><small>${esc(note)} mulai ${rp(hargaPaket('normal'))}</small></span>
    <a class="btn bb-go" href="${linkPaket('free')}" data-gratis>Bikin game kalian</a>
  </div>`;
}
