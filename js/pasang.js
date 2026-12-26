// Pasang Love Quest jadi aplikasi di HP (PWA). Android: jendela pasang bawaan Chrome. iPhone & yang lain nggak punya jendela itu,
// jadi dikasih langkahnya. Dibuka dari Instagram / TikTok dll nggak bisa dipasang: disuruh buka di Safari / Chrome dulu.
import { salin } from './salin.js';

const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), ANDROID = /Android/i.test(UA);
export const terpasang = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
/** lagi dibuka di dalam aplikasi lain (bukan browser beneran) */
export const dalamAplikasi = (ua = UA) => /Instagram|FBAN|FBAV|FB_IAB|musical_ly|TikTok|BytedanceWebview|Line\/|Twitter|Snapchat|; wv\)/i.test(ua);

let tawaran = window.__pasang || null, beres = false; const nunggu = [];
const kabari = () => nunggu.forEach((f) => f());
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); tawaran = e; kabari(); });
window.addEventListener('appinstalled', () => { tawaran = null; beres = true; kabari(); });
export const onPasang = (f) => { nunggu.push(f); if (tawaran) f(); };
export const bisaLangsung = () => Boolean(tawaran);
export const perluPasang = () => !beres && !terpasang();

const svg = (d) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IK = { bagi: svg('<path d="M12 15V3.500M8 7l4-4 4 4M7 11H5.500v9.500h13V11H17"/>'.replaceAll('.500', '.5')), tambah: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>'.replaceAll('.500', '.5')), titik: svg('<g fill="currentColor" stroke="none"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></g>'),
  garis: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'), hp: svg('<rect x="6" y="2.500" width="12" height="19" rx="3"/><path d="M10 18.500h4"/>'.replaceAll('.500', '.5')), salin: svg('<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 5.500A2 2 0 0 0 14 4H6a2 2 0 0 0-2 2v8a2 2 0 0 0 1.500 2"/>'.replaceAll('.500', '.5')), alamat: svg('<rect x="3" y="4" width="18" height="13" rx="2.500"/><path d="M12 7.500v5M9.500 10.500l2.500 2.500 2.500-2.500M8 21h8"/>'.replaceAll('.500', '.5')) };
/** langkah sesuai HP & browsernya */
export function langkah(ua = UA, ios = IOS, android = ANDROID) {
  if (dalamAplikasi(ua)) { const b = ios ? 'Safari' : 'Chrome'; return { salin: b, isi: [[IK.salin, 'Salin link game kalian', 'Tombolnya di bawah'], [IK.hp, `Buka ${b}, tempel linknya`, 'Dari sini belum bisa dipasang'], [IK.tambah, 'Buka Pengaturan lagi', 'Terus pilih Pasang di HP']] }; }
  if (ios) return { isi: [[IK.bagi, 'Tap tombol Share', 'Nggak kelihatan? Tap ••• dulu'], [IK.tambah, 'Pilih "Tambah ke Layar Utama"', 'Atau "Add to Home Screen", geser ke bawah dikit'], [IK.hp, 'Tap "Tambah"', 'Habis itu buka dari ikonnya']] };
  if (android) { const sam = /SamsungBrowser/i.test(ua); return { isi: [[sam ? IK.garis : IK.titik, sam ? 'Tap menu di kanan bawah' : 'Tap titik tiga di kanan atas', 'Menu browsernya'], [IK.tambah, sam ? 'Pilih "Tambahkan ke Layar depan"' : 'Pilih "Instal aplikasi"', sam ? 'Ada di "Tambahkan halaman ke"' : 'Atau "Tambahkan ke layar utama"'], [IK.hp, sam ? 'Tap "Tambah"' : 'Tap "Instal"', 'Habis itu buka dari ikonnya']] }; }
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) return { isi: [[IK.garis, 'Klik menu File', 'Di pojok kiri atas layar'], [IK.tambah, 'Pilih "Tambahkan ke Dock"', 'Atau "Add to Dock"']] };
  return { isi: [[IK.alamat, 'Klik ikon pasang', 'Di ujung kanan kolom alamat'], [IK.tambah, 'Klik "Instal"', 'Nggak ada? Coba pakai Chrome atau Edge']] };
}
/** pencet "Pasang": langsung kalau bisa, kalau nggak tampilin langkahnya */
export async function pasang({ sfx = () => {}, toast = () => {} } = {}) {
  if (tawaran) {
    const t = tawaran; tawaran = null;
    try { await t.prompt(); const h = await t.userChoice; if (h?.outcome === 'accepted') { beres = true; toast('Sip! Ikonnya ada di layar utama HP kamu'); } kabari(); return; } catch { /* udah kepakai: tampilin langkahnya */ }
  }
  const L = langkah(), el = document.createElement('div'); el.className = 'set-ov';
  el.innerHTML = `<div class="set-card ps" role="dialog" aria-label="Pasang di HP"><div class="set-head"><b>${L.salin ? `Buka di ${L.salin} dulu` : 'Pasang di HP'}</b><button class="set-x" type="button" data-ps-x aria-label="Tutup">✕</button></div>
    <ol class="ps-isi">${L.isi.map(([i, b, k]) => `<li><span class="ps-ik">${i}</span><span><b>${b}</b><small>${k}</small></span></li>`).join('')}</ol>
    ${L.salin ? '<input class="ps-link" type="text" readonly hidden aria-label="Link game kalian">' : ''}
    <button type="button" class="btn" data-ps-${L.salin ? 'salin' : 'x'}>${L.salin ? 'Salin link' : 'Oke'}</button></div>`;
  if (L.salin) el.querySelector('.ps-link').value = location.href;
  document.body.appendChild(el); setTimeout(() => el.classList.add('show'), 20);
  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-ps-salin]')) { sfx('click'); if (await salin(location.href)) toast(`Link disalin, tempel di ${L.salin} ya`); else { const k = el.querySelector('.ps-link'); k.hidden = false; k.focus(); k.select(); toast('Tahan link-nya, terus pilih Salin'); } return; }
    if (e.target === el || e.target.closest('[data-ps-x]')) { sfx('click'); el.classList.remove('show'); setTimeout(() => el.remove(), 250); }
  });
}
