// Pertama kali buka link game: masukin PIN dari pembelinya, terus pilih "kamu yang mana". Sekali aja per HP.
// Browser yang lagi login di CMS (pembelinya) langsung masuk tanpa PIN.
// JANGAN impor rupa.js / personal.js / paket.js / profile.js di sini: isi game-nya belum ada, nanti mereka kebaca kosong.
import { CONFIG } from './config.js';
import { ikon } from './ikon.js';
import { panggil, simpanKunci } from './kunci.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const PESAN = { salah: 'PIN-nya belum pas. Coba lagi ya', tunggu: 'Kebanyakan salah. Coba lagi 10 menit lagi ya', putus: 'Internetnya lagi putus. Coba lagi ya' };
const { url = '', anonKey = '' } = CONFIG.cloud || {}, W = (ms) => new Promise((r) => setTimeout(r, ms));
const aku = (slug, r) => { try { if (r) { localStorage.setItem(`lq-me-${slug}`, r); localStorage.setItem(`lq-player-${slug}`, r); } return localStorage.getItem(`lq-me-${slug}`); } catch { return r || null; } }; // sama kayak js/profile.js & js/streak.js

async function dariCms(slug) {
  const ref = (url.match(/\/\/([a-z0-9]+)\./) || [])[1]; let ada = null; try { ada = localStorage.getItem(`sb-${ref}-auth-token`); } catch {}
  if (!ada) return false;
  try {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'), { data } = await createClient(url, anonKey).auth.getSession(), t = data?.session?.access_token;
    const r = t && (await panggil('game_masuk_pembeli', {}, { slug, masuk: t })); if (!r?.kunci) return false;
    simpanKunci(slug, r.kunci); if (!aku(slug)) aku(slug, 'pengirim'); return true;
  } catch { return false; }
}

/** Selesai kalau udah masuk. Balikannya fungsi buat nutup halamannya (dipanggil pas game-nya siap) */
export async function gerbang(slug, depan = {}) {
  if (await Promise.race([dariCms(slug), W(6000).then(() => false)])) return () => {};
  const N = { pasangan: depan.names?.pasangan || 'Pasangan', pengirim: depan.names?.pengirim || 'yang bikin' };
  const sah = (r) => (r && /^(kelinci|beruang|kucing|anjing)$/.test(r.h) && /^[a-z]+$/.test(r.w) ? `${r.h}-${r.w}` : null), D = depan.siapa === 'cewek' ? ['beruang-biru', 'kelinci-ungu'] : ['kelinci-ungu', 'beruang-biru'];
  const G = { pasangan: sah(depan.rupa?.pasangan) || D[0], pengirim: sah(depan.rupa?.pengirim) || D[1] };
  const el = document.createElement('div'); el.className = 'gb'; document.body.appendChild(el);
  el.innerHTML = `<div class="gb-kartu">
    <div class="gb-pang" aria-hidden="true">${['pasangan', 'pengirim'].map((r) => `<span class="gb-o ${r}"><img src="/img/cms/${G[r]}.webp" alt=""><i></i></span>`).join('')}<img class="gb-logo" src="/icons/icon-192.png?v=2" alt=""></div>
    <div class="gb-isi">
      <h1>Ada kado buat ${esc(N.pasangan)}</h1><p>Masukin PIN dari ${esc(N.pengirim)}. Cukup sekali di HP ini.</p>
      <form novalidate><label class="gb-pin"><input name="pin" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-label="PIN 6 angka" enterkeyhint="go"><span aria-hidden="true">${'<b></b>'.repeat(6)}</span></label><p class="gb-kabar" role="status"></p></form>
      <a class="gb-teks" href="https://wa.me/?text=${encodeURIComponent('PIN Love Quest kita berapa? 👀')}" target="_blank" rel="noopener">${ikon('whatsapp', '')}Tanya PIN ke ${esc(N.pengirim)}</a>
    </div></div>`;
  document.body.classList.remove('booting');
  const f = el.querySelector('form'), i = f.pin, kotak = [...f.querySelectorAll('b')], kabar = f.querySelector('.gb-kabar');
  const gambar = () => kotak.forEach((b, n) => { b.textContent = i.value[n] || ''; b.classList.toggle('kini', n === Math.min(i.value.length, 5) && document.activeElement === i); });
  const tutup = () => { el.classList.add('hilang'); setTimeout(() => el.remove(), 420); };
  await new Promise((beres) => {
    let sibuk = false;
    const kirim = async () => {
      if (sibuk || i.value.length < 6) return; sibuk = true; i.readOnly = true; kabar.className = 'gb-kabar'; kabar.innerHTML = '<i class="gb-muter"></i>Ngecek PIN…';
      let r; try { r = await panggil('game_masuk', { p_pin: i.value }, { slug }); } catch { r = { error: 'putus' }; }
      if (r?.kunci || r?.error === 'tanpa') { simpanKunci(slug, r.kunci || ''); i.blur(); beres(); return; } // tanpa = PIN-nya baru aja dimatiin pembelinya
      sibuk = false; i.readOnly = false; if (r?.error !== 'putus') i.value = ''; gambar(); kabar.className = 'gb-kabar salah'; kabar.textContent = PESAN[r?.error] || PESAN.putus; f.classList.remove('goyang'); void f.offsetWidth; f.classList.add('goyang');
    };
    i.addEventListener('input', () => { const v = i.value.replace(/\D/g, '').slice(0, 6); if (v !== i.value) i.value = v; if (v) { kabar.textContent = ''; kabar.className = 'gb-kabar'; } gambar(); if (v.length === 6) kirim(); });
    ['focus', 'blur'].forEach((n) => i.addEventListener(n, gambar)); f.addEventListener('submit', (e) => { e.preventDefault(); kirim(); }); gambar();
    if (matchMedia('(hover: hover)').matches) i.focus(); // di HP keyboard-nya jangan nutupin duluan
  });
  if (!aku(slug)) await new Promise((beres) => {
    el.querySelector('.gb-isi').innerHTML = `<h1>Kamu yang mana?</h1><p>Biar gamenya tau ini HP siapa.</p><div class="gb-pilih">${['pasangan', 'pengirim'].map((r) => `<button type="button" data-gb="${r}"><span><img src="/img/cms/${G[r]}.webp" alt=""><i></i></span><b>${esc(N[r])}</b></button>`).join('')}</div>`;
    el.querySelector('.gb-pilih').addEventListener('click', (e) => { const b = e.target.closest('[data-gb]'); if (!b) return; aku(slug, b.dataset.gb); b.classList.add('on'); beres(); });
  });
  el.classList.add('masuk'); return tutup;
}
