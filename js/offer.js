// Kartu harga satu paket (Love Quest Lengkap): nilai tiap fitur dicoret & ditotal, lalu harga yang dibayar.
// Dipakai di landing, coba gratis, dan halaman /bayar biar isinya sama persis.
import { CONFIG } from './config.js';
import { esc } from './util.js';

export const rp = (n) => `Rp${Number(n).toLocaleString('id-ID')}`;
export const offerPrice = () => CONFIG.offer?.price || 99000;
export const offerTotal = () => (CONFIG.offer?.items || []).reduce((a, it) => a + (it.value || 0), 0);
export const offerSave = () => Math.max(0, Math.round((1 - offerPrice() / Math.max(1, offerTotal())) * 100));
export const BUY_URL = '/bayar';

// Daftar fitur + nilainya. compact = tanpa judul (dipakai di dalam kartu lain)
export function offerList() {
  return `<ul class="of-list">${(CONFIG.offer?.items || []).map((it) => `
    <li><span class="of-ic" aria-hidden="true">${it.icon}</span><span class="of-tx">${esc(it.text)}</span><s class="of-val">${rp(it.value)}</s></li>`).join('')}
  </ul>`;
}

// Kotak total: total nilai dicoret → harga bayar
export function offerTotalBox() {
  return `<div class="of-total">
    <div class="of-sum"><span>Total nilai semua fitur</span><s>${rp(offerTotal())}</s></div>
    <div class="of-pay"><span>Kamu cukup bayar</span><b>${rp(offerPrice())}</b><em>sekali bayar · selamanya</em></div>
    ${offerSave() ? `<span class="of-badge">Hemat ${offerSave()}%</span>` : ''}
  </div>`;
}

// Kartu lengkap (landing & bayar)
export function offerCard({ cta = true, title = true } = {}) {
  const perks = CONFIG.offer?.perks || [];
  return `<article class="of-card">
    ${title ? `<div class="of-head"><span class="of-kicker">💞 1 paket, semua fitur</span><h3>${esc(CONFIG.offer?.name || 'Love Quest')}</h3></div>` : ''}
    ${offerList()}
    ${offerTotalBox()}
    ${perks.length ? `<ul class="of-perks">${perks.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
    ${cta ? `<a class="btn big of-go" href="${BUY_URL}" data-buy>Beli sekarang · ${rp(offerPrice())}</a>` : ''}
  </article>`;
}

// Bar beli yang nempel di bawah layar
export function buyBar({ note = 'sekali bayar, selamanya' } = {}) {
  return `<div class="buy-bar-in">
    <span class="bb-price"><s>${rp(offerTotal())}</s><b>${rp(offerPrice())}</b><small>${esc(note)}</small></span>
    <a class="btn bb-go" href="${BUY_URL}" data-buy>Beli sekarang</a>
  </div>`;
}
