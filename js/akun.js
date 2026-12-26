// "Profil kamu" di Pengaturan: pasangan ganti nama & foto karakternya sendiri (pembelinya lewat CMS). Cuma di game yang pakai PIN.
import { CONFIG } from './config.js';
import { panggil, keluar } from './kunci.js';
import { getNames, getFace, getChars } from './personal.js';
import { whoAmI } from './profile.js';
import { ikon } from './ikon.js';
import { esc } from './util.js';

const pasangan = () => Boolean(CONFIG.kunci) && whoAmI() === 'pasangan';
/** Paket lama Rp29.000 memang tanpa foto muka */
export const bisaGantiFoto = () => pasangan() && CONFIG.plan !== 'basic';
export const profilTeks = () => (!pasangan() ? 'Nama & foto diganti di CMS' : bisaGantiFoto() ? 'Ganti nama & foto karakter' : 'Ganti nama');

function lembar(judul) {
  const el = document.createElement('div'); el.className = 'set-ov ak';
  el.innerHTML = `<div class="set-card" role="dialog" aria-label="${judul}"><div class="set-head"><b>${judul}</b><button class="set-x" type="button" data-x aria-label="Tutup">✕</button></div><div class="ak-isi"></div></div>`;
  document.body.appendChild(el); setTimeout(() => el.classList.add('show'), 20);
  const tutup = () => { el.classList.remove('show'); setTimeout(() => el.remove(), 250); };
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-x]')) tutup(); });
  return { el, isi: el.querySelector('.ak-isi'), tutup };
}
const GAGAL = 'Belum kesimpen. Cek internet terus coba lagi ya';
const simpan = async (isi) => { try { return (await panggil('profil_ganti', isi)) === true; } catch { return false; } };
const muat = () => setTimeout(() => location.reload(), 900); // muat ulang: nama & mukanya kepakai di banyak tempat (3D, home, pet)

export function bukaProfil({ sfx, toast }) {
  const r = whoAmI() || 'pasangan', L = lembar('Profil kamu'), muka = getFace(r), nama = getNames()[r], bisa = pasangan(), foto = bisaGantiFoto();
  const gbr = `<i style="${muka ? `background-image:url('${esc(muka)}')` : ''}">${muka ? '' : getChars()[r]?.emoji || ''}</i>`;
  L.isi.innerHTML = `${foto ? `<button type="button" class="ak-muka" data-ak="foto">${gbr}<span>${ikon('camera', '')}Ganti foto</span></button>` : `<div class="ak-muka">${gbr}${bisa ? '' : `<b>${esc(nama)}</b>`}</div>`}
    ${bisa ? `<form class="ak-form"><label>Nama kamu<input name="nama" maxlength="20" autocomplete="off" value="${esc(nama)}" required></label><p class="gb-kabar salah" role="alert" hidden></p><button class="btn" type="submit" disabled>Simpan nama</button></form>`
    : `<a class="set-btn" href="/admin" target="_blank" rel="noopener"><span class="set-ic">${ikon('pencil-simple', '')}</span><span class="set-t"><b>Buka CMS</b><small>Ganti nama, foto, pesan, surat, dan PIN</small></span><span>›</span></a>`}
    <button class="set-btn danger" type="button" data-ak="keluar"><span class="set-ic">${ikon('door-open', '')}</span><span class="set-t"><b>Keluar dari HP ini</b><small>Nanti masukin PIN lagi</small></span><span>›</span></button>`;
  L.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ak]'); if (!b) return; sfx('click');
    if (b.dataset.ak === 'foto') { L.tutup(); gantiFoto({ sfx, toast }); }
    else if (!b.classList.contains('confirm')) { b.classList.add('confirm'); b.querySelector('b').textContent = 'Yakin? Tap sekali lagi buat keluar'; } else keluar();
  });
  const f = L.isi.querySelector('form'); if (!f) return; const b = f.querySelector('.btn'), salah = f.querySelector('.gb-kabar'), rapi = () => f.nama.value.trim().replace(/\s+/g, ' ');
  f.oninput = () => { b.disabled = !rapi() || rapi() === nama; salah.hidden = true; };
  f.onsubmit = async (e) => {
    e.preventDefault(); if (b.disabled) return; const n = rapi(), bilang = (t) => { salah.hidden = false; salah.textContent = t; sfx('bad'); };
    if (/[<>"&\\]/.test(n)) return bilang('Namanya pakai huruf, angka, atau emoji aja ya');
    b.disabled = true; b.textContent = 'Nyimpen…'; if (await simpan({ p_nama: n })) { sfx('win'); toast(`Halo ${n}! Nama kamu udah ganti`); muat(); return; }
    b.disabled = false; b.textContent = 'Simpan nama'; bilang(GAGAL);
  };
}

/** pilih foto → geser & gedein biar mukanya pas di lingkaran → simpan */
export function gantiFoto({ sfx, toast }) {
  const L = lembar('Ganti foto'); let img = null, x = 0, y = 0, z = 1;
  L.isi.innerHTML = `<div class="ak-crop kosong"><canvas width="520" height="520" aria-label="Geser fotonya biar mukanya pas"></canvas><span>${ikon('user', '')}</span></div><label class="ak-zoom" hidden><span>${ikon('magnifying-glass', '')}</span><input type="range" min="100" max="350" value="100" aria-label="Gedein foto"></label>
    <p class="ak-tips">Pilih foto yang mukanya keliatan jelas.</p><p class="gb-kabar salah" role="alert" hidden></p>
    <button type="button" class="btn" data-simpan hidden>Pakai foto ini</button><label class="btn ak-pilih">${ikon('camera', '')}<span>Pilih foto</span><input type="file" accept="image/*"></label>`;
  const $ = (s) => L.isi.querySelector(s), c = $('canvas'), g = c.getContext('2d'), S = 520, salah = $('.gb-kabar'), bilang = (t) => { salah.hidden = !t; salah.textContent = t || ''; };
  const ukur = () => { const k = (S / Math.min(img.width, img.height)) * z; return [img.width * k, img.height * k]; };
  const lukis = (gg = g, n = S) => { const [w, h] = ukur(), mx = (w - S) / 2, my = (h - S) / 2; x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); const s = n / S; gg.fillStyle = '#fff'; gg.fillRect(0, 0, n, n); gg.drawImage(img, ((S - w) / 2 + x) * s, ((S - h) / 2 + y) * s, w * s, h * s); };
  $('input[type=file]').onchange = async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return; bilang('');
    let baru; try { baru = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { baru = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = URL.createObjectURL(file); }); }
    if (!baru?.width) { bilang('Fotonya nggak kebaca. Coba yang lain ya'); return; }
    img = baru; x = y = 0; z = 1; $('.ak-zoom input').value = 100; $('.ak-crop').classList.remove('kosong'); $('.ak-zoom').hidden = $('[data-simpan]').hidden = false; $('.ak-pilih').classList.add('ghost'); $('.ak-pilih span').textContent = 'Pilih yang lain'; $('.ak-tips').textContent = 'Geser fotonya biar mukanya pas di lingkaran.'; lukis();
  };
  $('.ak-zoom input').oninput = (e) => { const b = e.target.value / 100; x *= b / z; y *= b / z; z = b; lukis(); };
  let tarik = null; c.onpointerdown = (e) => { if (!img) return; tarik = [e.clientX, e.clientY]; try { c.setPointerCapture(e.pointerId); } catch {} };
  c.onpointermove = (e) => { if (!tarik) return; const k = S / c.getBoundingClientRect().width; x += (e.clientX - tarik[0]) * k; y += (e.clientY - tarik[1]) * k; tarik = [e.clientX, e.clientY]; lukis(); }; c.onpointerup = c.onpointercancel = () => { tarik = null; };
  $('[data-simpan]').onclick = async (e) => {
    const b = e.currentTarget, k = document.createElement('canvas'); k.width = k.height = 400; lukis(k.getContext('2d'), 400); b.disabled = true; b.textContent = 'Nyimpen…'; bilang('');
    if (await simpan({ p_muka: k.toDataURL('image/jpeg', 0.84) })) { sfx('win'); toast('Foto kamu udah ganti'); muat(); return; }
    b.disabled = false; b.textContent = 'Pakai foto ini'; sfx('bad'); bilang(GAGAL);
  };
}
