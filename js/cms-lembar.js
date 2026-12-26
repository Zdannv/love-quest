// Lembar "Pilih contoh" di CMS: daftar contoh per kategori, tap langsung kepasang. Dipakai buat pesan, surat, kuis & Deep Talk.
import { esc } from './util.js';
import { ikon } from './ikon.js';
import { kertasHtml, pasangSurat } from './surat.js';

const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const el = () => document.querySelector('#lembar');

/** [kurung siku] = bagian yang diisi sendiri, ditandain warna */
export const tandai = (t) => esc(t).replace(/\[([^\]]+)\]/g, '<mark>$1</mark>');

export function pasangLembar(html, klik) {
  const d = el(); d.innerHTML = html; d.oninput = d.onchange = null;
  d.onclick = (e) => { if (e.target === d || e.target.closest('[data-x]')) d.close(); else klik(e); };
  d.onclose = () => { d.innerHTML = ''; d.onclick = d.oninput = d.onchange = null; d.dispatchEvent(new Event('tertutup')); };
  if (!d.open) d.showModal();
}
export const tutupLembar = () => el().open && el().close();

export const kepalaLembar = (judul, sub, mundur) => `<header class="lbr-atas">${mundur ? `<button type="button" class="lbr-b" data-mundur aria-label="Kembali">${ikon('arrow-left', '')}</button>` : ''}
  <div><h2>${esc(judul)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div><button type="button" class="lbr-b" data-x aria-label="Tutup">${X}</button></header>`;

/**
 * kategori: { 'Gombal': [item, …] }; kartu(item) = isi HTML satu kartu; pilih(item) dipanggil pas ditap.
 * banyak = boleh milih lebih dari satu (lembarnya nggak nutup), dipakai(item) = udah kepasang
 */
export function bukaContoh({ judul, sub = '', kategori, kartu, pilih, dipakai = () => false, banyak = false, buka = null, kelas = '' }) {
  const nama = Object.keys(kategori); let aktif = nama.includes(buka) ? buka : nama[0];
  const isi = () => kategori[aktif].map((it, i) => `<button type="button" class="lbr-k ${dipakai(it) ? 'on' : ''}" data-k="${i}">${kartu(it)}${dipakai(it) ? ikon('check-circle', '') : ''}</button>`).join('');
  pasangLembar(`<div class="lbr-isi ${kelas}" tabindex="-1" autofocus>${kepalaLembar(judul, sub)}
    ${nama.length > 1 ? `<div class="lbr-kat" role="tablist">${nama.map((k) => `<button type="button" role="tab" data-kat="${esc(k)}" aria-selected="${k === aktif}">${esc(k)}</button>`).join('')}</div>` : ''}
    <div class="lbr-daftar">${isi()}</div></div>`, (e) => {
    const d = el(), kat = e.target.closest('[data-kat]'), k = e.target.closest('[data-k]'), daftar = d.querySelector('.lbr-daftar');
    if (kat) { aktif = kat.dataset.kat; d.querySelectorAll('[data-kat]').forEach((b) => b.setAttribute('aria-selected', String(b === kat))); daftar.innerHTML = isi(); daftar.scrollTop = 0; kat.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); return; }
    if (!k) return;
    const it = kategori[aktif][+k.dataset.k];
    if (banyak) { pilih(it); daftar.innerHTML = isi(); return; }
    if (pilih(it, aktif) !== false) d.close();
  });
}

/** Surat kayak yang kebuka di game. o = isi pasangSurat (js/surat.js); pakai = tombol buat masang; amplop = dari amplopnya dulu */
export function bukaSurat({ judul, pakai, mundur, amplop = false, ...o }) {
  pasangLembar(`<div class="lbr-isi surat-buka" tabindex="-1" autofocus>${kepalaLembar(judul, '', mundur)}
    <div class="lbr-daftar"><div class="surat" ${amplop ? '' : 'data-tahap="baca"'}>${amplop ? '' : kertasHtml({ ...o, tandai })}</div></div>
    ${pakai ? '<footer class="lbr-bawah"><button type="button" class="btn" data-pakai>Pakai surat ini</button></footer>' : ''}</div>`, (e) => {
    if (e.target.closest('[data-mundur]')) mundur();
    else if (e.target.closest('[data-pakai]')) { el().close(); pakai(); }
  });
  if (amplop) pasangSurat(el().querySelector('.surat'), { ...o, tandai });
}
