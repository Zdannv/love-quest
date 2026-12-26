// Penyelamat Streak 🧊: kelupaan main sehari, streaknya nggak jadi putus.
// 1 gratis tiap bulan (nggak numpuk) + cadangan yang dibeli pakai koin bareng (maks 3). 1 biji nyelamatin 1 hari.
import { esc } from './util.js';
import { getSaver, pakaiSaver, beliSaver, HARGA_SAVER, MAKS_SAVER } from './pet.js';

const hariNama = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('id-ID', { weekday: 'long', timeZone: 'UTC' });
const bulanDepan = () => { const [y, m] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date()).split('-').map(Number); return new Date(Date.UTC(y, m, 1, 12)).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', timeZone: 'UTC' }); };
export const stok = (sv) => (sv ? (sv.gratis ? 1 : 0) + sv.cadangan : 0);
const kelewat = (p) => { const h = [...p.hari].reverse().map(hariNama); return h.length < 2 ? h[0] : `${h.slice(0, -1).join(', ')} & ${h.at(-1)}`; };

/** baris di kartu streak */
export function barisSaver(sv, putus) {
  if (!sv) return '';
  if (putus) return `<button type="button" class="sv-putus" data-sv="buka"><span class="sv-es" aria-hidden="true">🧊</span><span class="sv-t"><b>Streak ${putus.lama} hari putus!</b><small>${esc(kelewat(putus))} kelewat</small></span><em>Selamatkan</em></button>`;
  return `<button type="button" class="sv-baris" data-sv="buka"><span class="sv-es" aria-hidden="true">🧊</span><span class="sv-t"><b>Penyelamat streak</b><small>${stok(sv) ? 'Buat jaga-jaga kalau kelupaan' : `Gratis lagi ${bulanDepan()}`}</small></span><em>${stok(sv)}</em></button>`;
}

function isi(sv, putus) {
  const n = stok(sv), perlu = putus?.hari.length || 0, cukup = n >= perlu, kurang = HARGA_SAVER - sv.koin, penuh = sv.cadangan >= MAKS_SAVER;
  return `<div class="sv"><button type="button" class="pr-x sv-x" data-sv="tutup" aria-label="Tutup">✕</button>
    <div class="sv-gambar ${putus ? 'putus' : ''}" aria-hidden="true"><span>🔥</span><i>🧊</i></div>
    <h2>${putus ? `Streak ${putus.lama} hari putus!` : 'Penyelamat streak'}</h2>
    <p class="sv-p">${putus ? `${esc(kelewat(putus))} kalian kelupaan main. ${cukup ? `Pakai ${perlu} penyelamat, streaknya nyambung lagi.` : `Butuh ${perlu} penyelamat, kalian baru punya ${n}.`}` : 'Kelupaan main sehari? Pakai ini, streak kalian nggak jadi putus.'}</p>
    ${putus && cukup ? `<button type="button" class="btn sv-pakai" data-sv="pakai">Selamatkan, pakai ${perlu} 🧊</button>` : ''}
    <div class="sv-stok"><div class="${sv.gratis ? 'ada' : ''}"><small>Gratis tiap bulan</small><b>${sv.gratis ? 'Siap dipakai' : 'Udah kepakai'}</b><span>${sv.gratis ? 'Buat bulan ini' : `Ada lagi ${bulanDepan()}`}</span></div>
      <div class="${sv.cadangan ? 'ada' : ''}"><small>Cadangan</small><b>${sv.cadangan} dari ${MAKS_SAVER}</b><span>Beli pakai koin</span></div></div>
    <div class="sv-koin"><span>Koin kalian</span><b>${sv.koin} 🪙</b></div>
    <button type="button" class="btn ${putus && cukup ? 'ghost' : ''}" data-sv="beli" ${penuh || kurang > 0 ? 'disabled' : ''}>${penuh ? 'Cadangan udah penuh' : kurang > 0 ? `Kurang ${kurang} 🪙 lagi` : `Beli 1 cadangan · ${HARGA_SAVER} 🪙`}</button>
    <p class="sv-cara"><b>Cara dapet koin:</b> main game bareng, beresin misi harian, sama rawat pet kalian.</p></div>`;
}

/** alat: { modal(html), tutup(), toast, sfx, confetti, putus(): info streak, segarkan() } */
export function initSaver(alat) {
  let sibuk = false;
  const buka = async () => { try { alat.modal(isi(await getSaver(), alat.putus())); } catch { alat.toast('Butuh internet buat buka ini, coba lagi ya'); } };
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-sv]'); if (!b || b.disabled) return; const act = b.dataset.sv;
    if (act === 'tutup') { alat.sfx('click'); alat.tutup(); return; }
    if (act === 'buka') { alat.sfx('click'); buka(); return; }
    if (sibuk) return; sibuk = true; b.disabled = true;
    try {
      if (act === 'beli') { const ok = await beliSaver(); alat.sfx(ok ? 'coin' : 'bad'); alat.toast(ok ? '1 penyelamat streak masuk cadangan 🧊' : 'Koinnya belum cukup'); await buka(); await alat.segarkan(); }
      if (act === 'pakai') {
        const p = alat.putus(); if (!p) { alat.tutup(); return; }
        const ok = await pakaiSaver(p.hari); alat.tutup(); await alat.segarkan();
        if (ok) { alat.sfx('freeze'); setTimeout(() => alat.sfx('win'), 380); alat.confetti(130); alat.toast(`Streak ${p.jadi} hari kalian selamat! 🔥`); } else alat.toast('Udah diselamatin, atau penyelamatnya habis');
      }
    } catch { alat.sfx('bad'); alat.toast('Belum kesimpen, cek internet terus coba lagi ya'); }
    finally { sibuk = false; b.disabled = false; }
  });
  return { buka };
}
