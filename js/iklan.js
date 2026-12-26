// Iklan di paket Gratis: strip kecil di atas menu bawah + iklan layar penuh tiap beberapa kali main (bisa ditutup setelah 5 detik).
// Isinya diatur di /owner (Pengaturan → Iklan). Selama belum ada sponsor, yang tampil ajakan naik paket. Paket lain: nggak ada iklan sama sekali.
import { CONFIG } from './config.js';
import { esc } from './util.js';
import { isi } from './paket.js';
import { track } from './track.js';
import { bukaPaket } from './belanja.js';

const PROMO = [
  { judul: 'Masak Bareng', teks: 'Ada di paket Normal', tombol: 'Lihat', gambar: '/img/g/cook.webp', buka: { game: 'cook', judul: 'Masak Bareng' } },
  { judul: 'Pelihara pet bareng', teks: 'Dirawat kalian berdua', tombol: 'Lihat', gambar: '/img/pets/muka/kucing.webp', polos: true, buka: { fitur: 'pet' } },
  { judul: 'Bom Cinta', teks: 'Ada di paket Premium', tombol: 'Lihat', gambar: '/img/g/bomb.webp', buka: { game: 'bomb', judul: 'Bom Cinta' } },
  { judul: 'Ada Naga di Premium', teks: 'Gratis 1 pet Legendary', tombol: 'Lihat', gambar: '/img/pets/muka/naga.webp', polos: true, buka: { fitur: 'legendary' } },
  { judul: 'Main tanpa iklan', teks: 'Sekali bayar, selamanya', tombol: 'Lihat', gambar: '/img/g/pillow.webp', buka: { fitur: 'iklan' } },
];
const web = (u) => (/^https?:\/\//i.test(String(u || '')) ? String(u) : '');
const setelan = () => CONFIG.iklan || {};
export const adaIklan = () => Boolean(isi().iklan) && setelan().aktif !== false;
const daftar = () => { const s = (Array.isArray(setelan().daftar) ? setelan().daftar : []).filter((x) => x?.judul && web(x.link)).map((x) => ({ ...x, link: web(x.link), gambar: web(x.gambar), tombol: x.tombol || 'Lihat' })); return s.length ? s : PROMO; };

const KEY = `lq-iklan-${CONFIG.slug || 'demo'}`;
let c = { main: 0, urut: 0 }; try { c = { ...c, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
const simpan = () => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} };
const giliran = () => { const d = daftar(), x = d[c.urut % d.length]; c.urut++; simpan(); return x; };
const kotak = (x, dalam, kelas) => (x.link ? `<a class="${kelas}" href="${esc(x.link)}" target="_blank" rel="noopener noreferrer sponsored nofollow" data-ik="klik">${dalam}</a>` : `<button type="button" class="${kelas}" data-ik="klik">${dalam}</button>`);
const foto = (x) => (x.gambar ? `<img class="${x.polos ? 'polos' : ''}" src="${esc(x.gambar)}" alt="" draggable="false" referrerpolicy="no-referrer">` : '');
const diklik = (x) => { track('iklan_klik'); if (x.buka) bukaPaket(x.buka); };

// ---------- Strip di atas menu bawah (layarnya diatur main.js lewat show) ----------
let bar = null, barT = 0;
const DI = ['home', 'online', 'talk'];
export function iklanBar(layar) {
  const on = adaIklan() && DI.includes(layar);
  document.body.classList.toggle('ada-iklan', on); if (!on) { clearInterval(barT); barT = 0; return; }
  if (!bar) {
    bar = document.createElement('aside'); bar.className = 'ik-bar'; bar.setAttribute('aria-label', 'Iklan'); document.body.appendChild(bar);
    bar.addEventListener('click', (e) => { if (e.target.closest('[data-ik]')) diklik(bar.isi); });
  }
  gantiBar(); clearInterval(barT); barT = setInterval(() => { if (!document.hidden) gantiBar(); }, 30000);
}
function gantiBar() {
  const x = bar.isi = giliran();
  bar.innerHTML = kotak(x, `${foto(x)}<span><b>${esc(x.judul)}</b><small>${esc(x.teks || '')}</small></span><em>${esc(x.tombol)}</em>`, 'ik-in') + '<i aria-hidden="true">Iklan</i>';
  track('iklan_tampil', { once: true });
}

// ---------- Layar penuh habis main ----------
let el = null, hitung = 0;
export function tutupIklan() { clearInterval(hitung); const e = el; el = null; if (!e) return; document.removeEventListener('keydown', kunci, true); e.classList.remove('on'); setTimeout(() => e.remove(), 220); }
const kunci = (e) => { if (!el) return; if (e.key === 'Escape') { if (!el.x.disabled) tutupIklan(); e.stopPropagation(); } else if (e.key === 'Tab') { const f = [...el.querySelectorAll('a,button:not(:disabled)')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus(); } };
/** dipanggil tiap satu game kelar; tampil tiap `jeda` kali main */
export function iklanHabisMain() {
  if (!adaIklan()) return; c.main++; simpan();
  if (el || c.main % Math.max(1, Number(setelan().jeda) || 2)) return;
  const x = giliran(), e = el = document.createElement('div'); let sisa = 5;
  e.className = 'ik'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', 'Iklan');
  e.innerHTML = `<div class="ik-atas"><span>Iklan</span><button type="button" class="ik-x" data-ik="tutup" disabled aria-label="Tutup iklan">${sisa}</button></div>
    <div class="ik-tengah">${foto(x)}<h2>${esc(x.judul)}</h2><p>${esc(x.teks || '')}</p>${kotak(x, esc(x.tombol), 'btn')}</div>
    <button type="button" class="ik-lepas" data-ik="lepas">Main tanpa iklan</button>`;
  e.x = e.querySelector('.ik-x');
  e.addEventListener('click', (ev) => {
    const a = ev.target.closest('[data-ik]')?.dataset.ik; if (!a) return;
    if (a === 'klik') { diklik(x); if (x.buka) tutupIklan(); } else { tutupIklan(); if (a === 'lepas') bukaPaket({ fitur: 'iklan' }); }
  });
  document.addEventListener('keydown', kunci, true); document.body.appendChild(e); requestAnimationFrame(() => e.classList.add('on')); e.querySelector('.btn').focus({ preventScroll: true });
  hitung = setInterval(() => { if (document.hidden) return; if (--sisa > 0) { e.x.textContent = sisa; return; } clearInterval(hitung); e.x.disabled = false; e.x.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'; }, 1000);
  track('iklan_tampil');
}
