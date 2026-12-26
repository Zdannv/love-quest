// Halaman masuk (CMS & owner): panggung + kartu formulir. Isinya section di dalam #masuk; yang nggak `hidden` itu yang tampil.
import { ikon } from './ikon.js';

const kotak = document.querySelector('#masuk'), pesan = document.querySelector('#masuk-pesan');
document.querySelectorAll('[data-ikon]').forEach((el) => el.insertAdjacentHTML('afterbegin', ikon(el.dataset.ikon, '')));

const kini = () => [...kotak.querySelectorAll('section')].find((s) => !s.hidden);
const taruh = () => { const t = kini()?.querySelector('form .btn'); if (t && t.previousElementSibling !== pesan) t.before(pesan); }; // pesannya pas di atas tombol
const cek = () => { const on = Boolean(kini()); taruh(); if (kotak.hidden === on) kotak.hidden = !on; document.body.classList.toggle('di-masuk', on); };
new MutationObserver(cek).observe(kotak, { attributes: true, attributeFilter: ['hidden'], subtree: true });
cek();

/** jenis: 'bad' (gagal) | 'ok' (berhasil) */
export function pesanMasuk(teks, jenis = 'bad') {
  taruh(); pesan.hidden = !teks; pesan.className = `masuk-pesan ${jenis}`;
  pesan.innerHTML = teks ? ikon(jenis === 'ok' ? 'check-circle' : 'warning', '') : ''; if (teks) { const s = document.createElement('span'); s.textContent = teks; pesan.appendChild(s); if (document.body.classList.contains('di-masuk')) pesan.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
}
/** tombol lagi kerja: const beres = sibuk(btn, 'Masuk…'); … beres() */
export function sibuk(btn, teks) {
  const asli = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<i class="muter"></i>${teks}`;
  return (jadi) => { btn.disabled = false; btn.innerHTML = jadi || asli; };
}
// Tombol mata: lihat / sembunyikan password
document.querySelectorAll('.pass-eye').forEach((b) => {
  const input = b.previousElementSibling, gambar = () => { const tampak = input.type === 'text'; b.innerHTML = ikon(tampak ? 'eye-slash' : 'eye', ''); b.setAttribute('aria-label', tampak ? 'Sembunyikan password' : 'Lihat password'); };
  b.addEventListener('click', () => { input.type = input.type === 'password' ? 'text' : 'password'; gambar(); }); gambar();
});
