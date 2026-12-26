// CMS: PIN buat buka game. Lihat, salin, ganti PIN + tau nama & foto yang diganti sendiri sama pasangannya dari dalam game.
// Servernya di supabase/migration-16.sql. Kalau belum dijalankan, `kunci` tetap null & CMS-nya sama kayak dulu.
import { ikon } from './ikon.js';
import { esc } from './util.js';
import { salinTombol } from './salin.js';
import { sibuk } from './masuk.js';

/** null = servernya belum kenal PIN; { pin, nama, muka } — pin null = game lama yang PIN-nya belum dinyalain */
export let kunci = null;
let X = null; // { sb, contoh, nama(r), toast, berubah() }
const acak = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0');

export async function muatPin(ctx) {
  X = ctx; kunci = null;
  if (X.contoh) { kunci = { pin: '140226', nama: null, muka: null }; return; }
  try { const { data, error } = await X.sb.rpc('pin_lihat'); if (!error && data) kunci = data; } catch { /* belum ada / lagi offline */ }
}
/** Pembeli ganti nama / foto pasangannya di CMS → yang dari dalam game nggak dipakai lagi */
export async function lepasProfil(nama, muka) {
  if (X.contoh || !kunci || !(nama || muka)) return true;
  const { error } = await X.sb.rpc('profil_lepas', { p_nama: nama, p_muka: muka }); return !error;
}

export function renderPin() {
  const baris = document.querySelector('#pin-baris'), isi = document.querySelector('#pin-isi'), pin = kunci?.pin;
  baris.hidden = !pin; if (pin) baris.querySelector('b').textContent = pin;
  if (!kunci) { isi.replaceChildren(); return; }
  const dia = esc(X.nama('pasangan'));
  isi.innerHTML = pin ? `<p class="muted small">Pertama kali buka link, ${dia} masukin PIN ini. Cukup sekali di HP-nya, habis itu langsung kebuka. Yang nggak tau PIN-nya nggak bisa masuk.</p>
      <div class="pin-gede"><b>${esc(pin)}</b><button type="button" class="tb-salin" data-pin="salin">${ikon('copy', '')}Salin</button></div>
      <form class="pin-ganti"><label>Ganti PIN<input name="pin" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="misal tanggal jadian"></label><button type="button" class="alat" data-pin="acak">${ikon('dice-five', '')}Acak</button><button type="submit" class="btn small-btn" disabled>Simpan PIN</button></form>
      <p class="muted small pin-cat">Habis diganti, semua HP harus masukin PIN yang baru sekali lagi.</p>`
    : `<p class="muted small">Sekarang siapa pun yang punya link-nya bisa buka game kalian. Nyalain PIN biar cuma kamu & ${dia} yang bisa masuk. Masukinnya cukup sekali di tiap HP.</p><button type="button" class="btn small-btn" data-pin="nyala">${ikon('gembok', '')}Nyalain PIN</button>`;
}
async function simpan(pin, btn) {
  const beres = sibuk(btn, 'Nyimpen…'); let r = null;
  if (X.contoh) r = { ...kunci, pin }; else try { const { data, error } = await X.sb.rpc('pin_simpan', { p_pin: pin }); if (!error && data?.pin) r = data; } catch { /* di bawah */ }
  if (!r) { beres(); X.toast('PIN-nya belum kesimpen, cek internet terus coba lagi ya'); return; }
  const baru = !kunci.pin; kunci = r; renderPin(); X.berubah(); X.toast(baru ? 'PIN nyala. Kirim PIN-nya ke pasanganmu ya' : 'PIN udah ganti');
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-pin]'); if (!b) return; const k = b.dataset.pin;
  if (k === 'salin') { if (!(await salinTombol(b, kunci.pin, b.parentElement.querySelector('b')))) X.toast('Tahan PIN-nya, terus pilih Salin'); }
  else if (k === 'nyala') simpan(acak(), b);
  else { const i = b.closest('form').pin; i.value = acak(); i.dispatchEvent(new Event('input', { bubbles: true })); }
});
document.querySelector('#pin-isi').addEventListener('input', (e) => { const i = e.target; i.value = i.value.replace(/\D/g, '').slice(0, 6); i.form.querySelector('[type=submit]').disabled = i.value.length < 6 || i.value === kunci.pin; e.stopPropagation(); });
document.querySelector('#pin-isi').addEventListener('submit', (e) => { e.preventDefault(); const f = e.target; if (/^\d{6}$/.test(f.pin.value)) simpan(f.pin.value, f.querySelector('[type=submit]')); });
