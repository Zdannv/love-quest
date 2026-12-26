// Chat berdua (paket Premium). Pesannya di server (tabel chats, lewat fungsi chat_* di migration-15); disimpen juga di HP biar langsung kebaca pas dibuka.
// Kalau dua-duanya lagi buka game: dikabarin lewat sambungan Main Berdua (js/online.js), jadi langsung muncul. Selain itu dicek berkala + notifikasi HP.
import { CONFIG } from './config.js';
import { esc } from './util.js';
import { boleh } from './paket.js';
import { fxScan } from './fx.js';
import { salin } from './salin.js';
import { on, send, isOnline, playerLook, sambung } from './online.js';
import { whoAmI, askProfile } from './profile.js';
import { pushState, enablePush } from './streak.js';
import { kepala } from './kunci.js';

export const STIKER = { peluk: 'Peluk', kangen: 'Kangen!', sayang: 'Sayang kamu', muah: 'Muah', ngambek: 'Ngambek', maaf: 'Maaf ya', gas: 'Gas main!', ngakak: 'Wkwkwk', bobo: 'Met bobo', oke: 'Oke!', laper: 'Laper', semangat: 'Semangat!' };
const { url = '', anonKey = '', pushFunction } = CONFIG.cloud || {}, SRV = url.replace(/\/$/, ''), SLUG = CONFIG.slug;
export const adaChat = () => !CONFIG.demo && !CONFIG.showcase && Boolean(SRV && SLUG);
const $ = (s) => document.querySelector(s), KEY = `lq-chat-${SLUG}`, MAKS = 600;
const lain = () => (whoAmI() === 'pasangan' ? 'pengirim' : 'pasangan');
const svg = (d, n = 24) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

async function rpc(nama, isi) {
  const r = await fetch(`${SRV}/rest/v1/rpc/${nama}`, { method: 'POST', headers: { apikey: anonKey, 'Content-Type': 'application/json', ...kepala() }, body: JSON.stringify({ p_slug: SLUG, ...isi }) });
  if (!r.ok) throw Object.assign(new Error(`chat ${r.status}`), { kode: r.status }); return r.json();
}

let alat = { sfx() {}, toast() {}, buka() {} }, pesan = [], baca = { pasangan: 0, pengirim: 0 }, antre = [], kebuka = false, habis = false, belumAda = false, tikT = 0, ngetikT = 0, pilih = null, muatT = null, el = null;
try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v?.pesan)) { pesan = v.pesan; baca = { ...baca, ...v.baca }; } } catch {}
const simpan = () => { try { localStorage.setItem(KEY, JSON.stringify({ pesan: pesan.slice(-60), baca })); } catch {} };
const akhir = () => pesan.at(-1)?.id || 0;
export const belumDibaca = () => { const aku = whoAmI(); return aku ? pesan.filter((m) => m.p !== aku && m.k !== 'hapus' && m.id > (baca[aku] || 0)).length : 0; };
function gabung(baru) {
  const peta = new Map(pesan.map((m) => [m.id, m])); let tambah = 0; for (const m of baru) { if (!peta.has(m.id)) tambah++; peta.set(m.id, m); }
  pesan = [...peta.values()].sort((a, b) => a.id - b.id); return tambah;
}

// ---------- Ambil dari server ----------
let ambilJalan = null;
function ambil({ kabarin = false } = {}) {
  return (ambilJalan ||= (async () => {
    try {
      // 20 pesan terakhir ikut diambil lagi, biar pesan yang ditarik ikut berubah
      const lama = akhir(), aku = whoAmI(), v = await rpc('chat_list', { p_after: Math.max(0, (pesan.at(-20)?.id || 1) - 1), p_limit: 60 });
      if (!v) return; belumAda = false;
      const datang = v.pesan.filter((m) => m.id > lama && m.p !== aku && m.k !== 'hapus');
      if (v.pesan.length >= 60 && v.pesan[0].id > lama) { pesan = []; habis = false; } // kelamaan nggak buka: yang di tengah belum keambil, mulai dari yang terbaru
      gabung(v.pesan); for (const r of ['pasangan', 'pengirim']) baca[r] = Math.max(baca[r] || 0, v.baca?.[r] || 0);
      simpan(); if (kebuka) { gambar(); dibaca(); } else if (kabarin && datang.length) banner(datang.at(-1));
      lencana();
    } catch (e) { if (e.kode === 404) belumAda = true; }
  })().finally(() => { ambilJalan = null; }));
}
/** tandain udah kebaca sampai pesan terakhir dia */
function dibaca() {
  const aku = whoAmI(), id = pesan.filter((m) => m.p !== aku).at(-1)?.id || 0; if (!aku || document.hidden || !kebuka || id <= (baca[aku] || 0)) return;
  baca[aku] = id; simpan(); lencana(); rpc('chat_baca', { p_player: aku, p_id: id }).catch(() => {}); send('chat-baca', { id });
}
export function lencana() {
  const n = boleh('chat') ? belumDibaca() : 0, b = $('#hm-chat');
  if (b) { b.hidden = !adaChat() || belumAda; b.classList.toggle('kunci', !boleh('chat')); b.querySelector('i').textContent = !boleh('chat') ? '' : n > 9 ? '9+' : n || ''; b.setAttribute('aria-label', !boleh('chat') ? 'Chat berdua, ada di paket Premium' : n ? `Chat berdua, ${n} pesan baru` : 'Chat berdua'); }
  $('.tabbar [data-tab="home"]')?.classList.toggle('dot', n > 0);
}

// ---------- Kirim ----------
let kirimJalan = Promise.resolve();
function kirim(k, b) {
  const aku = whoAmI(), isi = b.trim(); if (!aku || !isi) return;
  const m = { id: `t${Date.now()}${Math.random()}`, p: aku, k, b: isi, t: new Date().toISOString(), st: 'jalan' }; antre.push(m); alat.sfx('pop'); gambar(true); proses(m);
}
function proses(m) {
  kirimJalan = kirimJalan.then(async () => { // satu-satu, biar urutannya nggak ketuker
    try {
      const r = await rpc('chat_send', { p_player: m.p, p_kind: m.k, p_body: m.b });
      if (r?.error) { m.st = 'gagal'; alat.toast(r.error === 'pelan' ? 'Pelan-pelan, coba lagi sebentar ya' : r.error === 'paket' ? 'Chat berdua ada di paket Premium' : 'Pesannya nggak bisa dikirim'); gambar(); return; }
      antre = antre.filter((x) => x !== m); gabung([r]); simpan(); gambar(); send('chat-baru', { id: r.id });
      // Dia lagi nggak buka chatnya → notifikasi HP
      setTimeout(() => { if ((baca[lain()] || 0) < r.id) notif(); }, isOnline() ? 3000 : 0);
    } catch { m.st = 'gagal'; gambar(); }
  });
}
function notif() { if (pushFunction) fetch(`${SRV}/functions/v1/${pushFunction}`, { method: 'POST', headers: { apikey: anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'chat', slug: SLUG, player: whoAmI() }) }).catch(() => {}); }

// ---------- Tampilan ----------
const hari = (t) => { const d = new Date(t), n = new Date(), beda = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); return beda <= 0 ? 'Hari ini' : beda === 1 ? 'Kemarin' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', ...(d.getFullYear() !== n.getFullYear() && { year: 'numeric' }) }); };
const jam = (t) => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
const emojiAja = (s) => s.length <= 24 && /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\u200d|\ufe0f|\s)+$/u.test(s) && [...s.replace(/[\u200d\ufe0f\s]/g, '')].length <= 4;
const tulis = (s) => esc(s).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`).replace(/\n/g, '<br>');
function gelembung(m, i, arr) {
  const aku = whoAmI(), punyaku = m.p === aku, seb = arr[i - 1], ses = arr[i + 1], baru = !seb || hari(seb.t) !== hari(m.t), dekat = (a) => a && a.p === m.p && Math.abs(new Date(a.t) - new Date(m.t)) < 3e5;
  const stiker = m.k === 'stiker' && STIKER[m.b], gede = m.k === 'teks' && emojiAja(m.b), isi = m.k === 'hapus' ? 'Pesan ditarik' : stiker ? `<img src="/img/stiker/${m.b}.webp" alt="Stiker: ${esc(STIKER[m.b])}" width="150" height="150">` : m.k === 'stiker' ? 'Stiker' : tulis(m.b);
  const akhirku = punyaku && !arr.slice(i + 1).some((x) => x.p === aku), st = m.st === 'gagal' ? '<button type="button" class="ch-ulang" data-ch="ulang">Gagal. Kirim lagi</button>' : m.st ? 'Ngirim…' : akhirku ? ((baca[lain()] || 0) >= m.id ? 'Dibaca' : 'Terkirim') : '';
  const aksi = pilih === m.id && m.k !== 'hapus' && !m.st ? `<div class="ch-aksi">${m.k === 'teks' ? '<button type="button" data-ch="salin">Salin</button>' : ''}${punyaku ? '<button type="button" data-ch="tarik">Tarik pesan</button>' : ''}</div>` : '';
  return `${baru ? `<p class="ch-hari">${hari(m.t)}</p>` : ''}<div class="ch-b ${punyaku ? 'aku' : 'dia'} ${dekat(seb) && !baru ? 'sambung' : ''} ${dekat(ses) ? '' : 'ujung'} ${stiker ? 'stiker' : gede ? 'gede' : ''} ${m.k === 'hapus' ? 'hapus' : ''}" data-id="${esc(String(m.id))}"><div class="ch-isi" tabindex="0">${isi}<small>${jam(m.t)}</small></div>${aksi}${st ? `<span class="ch-st">${st}</span>` : ''}</div>`;
}
function gambar(bawah = false) {
  const kotak = $('#ch-isi'); if (!kebuka || !kotak) return;
  const nempel = bawah || kotak.scrollHeight - kotak.scrollTop - kotak.clientHeight < 90, tinggi = kotak.scrollHeight, atas = kotak.scrollTop, semua = [...pesan, ...antre], html = semua.map(gelembung).join('') || `<div class="ch-kosong"><img src="/img/stiker/peluk.webp" alt="" width="190" height="190"><b>Cuma kalian berdua di sini</b><p>Kirim chat pertama buat ${esc(playerLook(lain()).name)}</p></div>`;
  if (kotak.html !== html) { kotak.html = html; kotak.innerHTML = html; fxScan?.(kotak); if (nempel) kotak.scrollTop = kotak.scrollHeight; else if (kotak.sedangLama) kotak.scrollTop = atas + (kotak.scrollHeight - tinggi); else kotak.scrollTop = atas; }
  $('#ch-turun').hidden = nempel;
}
function status() {
  const s = $('#ch-status'); if (!s) return; const n = Date.now() < ngetikT ? 'lagi ngetik…' : isOnline() ? 'online' : ''; s.textContent = n; s.classList.toggle('on', Boolean(n));
}
async function lama() {
  const kotak = $('#ch-isi'); if (muatT || habis || !pesan.length) return; muatT = true;
  try { const v = await rpc('chat_list', { p_after: 0, p_before: pesan[0].id, p_limit: 40 }); if (v?.pesan) { habis = v.pesan.length < 40; gabung(v.pesan); kotak.sedangLama = true; gambar(); kotak.sedangLama = false; } } catch {} finally { muatT = null; }
}
const tinggiLayar = () => { const v = window.visualViewport; if (kebuka && v) { el.style.setProperty('--ch-t', `${Math.round(v.height)}px`); el.style.setProperty('--ch-y', `${Math.round(v.offsetTop)}px`); } };
async function barNotif() {
  const b = $('#ch-notif'); let s = ''; try { s = await pushState(); } catch {}
  let tutup = 0; try { tutup = Number(localStorage.getItem(`${KEY}-notif`)) || 0; } catch {}
  b.hidden = !['ok', 'ios-install'].includes(s) || Date.now() - tutup < 14 * 864e5; if (b.hidden) return; const n = esc(playerLook(lain()).name);
  b.innerHTML = s === 'ok' ? `<span>Biar tau pas ${n} ngechat</span><button type="button" data-ch="notif">Nyalain notif</button>` : `<span>Mau dapet notif chat? Pasang dulu game-nya di layar utama lewat Share</span>`;
  b.insertAdjacentHTML('beforeend', `<button type="button" class="ch-x" data-ch="notif-x" aria-label="Tutup">${svg('<path d="m6.5 6.5 11 11m0-11-11 11"/>', 20)}</button>`);
}

function pasangLayar() {
  el = $('#screen-chat');
  el.innerHTML = `<header class="ch-atas"><button class="ch-ic" type="button" data-go="home" aria-label="Balik ke beranda">${svg('<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>', 26)}</button><span class="ch-ava" id="ch-ava"></span><h2><b id="ch-nama"></b><small id="ch-status" aria-live="polite"></small></h2></header>
    <div class="ch-notif" id="ch-notif" hidden></div>
    <div class="ch-isian" id="ch-isi" role="log" aria-label="Isi chat"></div>
    <button type="button" class="ch-turun" id="ch-turun" data-ch="turun" aria-label="Ke pesan terbaru" hidden>${svg('<path d="m6 9.5 6 6 6-6"/>')}</button>
    <form class="ch-tulis" id="ch-form"><button type="button" class="ch-ic" data-ch="stiker" aria-label="Stiker" aria-expanded="false">${svg('<path d="M13.5 20.5H7.5a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4v6z"/><path d="M13.5 20.5v-3a4 4 0 0 1 4-4h3"/><path d="M8.6 8.8h.01M14.4 8.8h.01M8.3 12.4c1 1.5 2.9 1.9 4.5 1"/>', 26)}</button>
      <textarea id="ch-teks" rows="1" maxlength="${MAKS}" placeholder="Tulis pesan" aria-label="Tulis pesan" enterkeyhint="send"></textarea><button type="submit" class="ch-kirim" aria-label="Kirim">${svg('<path d="M4.5 11.8 20 4.5l-5.2 15-3.4-6z"/><path d="m11.4 13.5 3.4-3.7"/>', 24)}</button></form>
    <div class="ch-stiker" id="ch-stiker" hidden>${Object.entries(STIKER).map(([k, t]) => `<button type="button" data-stiker="${k}"><img src="/img/stiker/${k}.webp" alt="${esc(t)}" width="92" height="92" loading="lazy"></button>`).join('')}</div>`;
  const teks = $('#ch-teks'), kotak = $('#ch-isi'), ukur = () => { teks.style.height = 'auto'; teks.style.height = `${Math.min(132, teks.scrollHeight)}px`; }; let tikKirim = 0;
  const lepas = () => { if (!teks.value.trim()) return; kirim('teks', teks.value); teks.value = ''; ukur(); teks.focus({ preventScroll: true }); };
  $('#ch-form').addEventListener('submit', (e) => { e.preventDefault(); lepas(); });
  teks.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); lepas(); } });
  teks.addEventListener('input', () => { ukur(); if (Date.now() - tikKirim > 2000 && teks.value) { tikKirim = Date.now(); send('chat-tik'); } });
  teks.addEventListener('focus', () => laci(false));
  kotak.addEventListener('scroll', () => { if (kotak.scrollTop < 90) lama(); $('#ch-turun').hidden = kotak.scrollHeight - kotak.scrollTop - kotak.clientHeight < 90; }, { passive: true });
  const ketuk = (e) => { if (e.target.closest('a,button')) return; const b = e.target.closest('.ch-b'), id = b && pesan.find((m) => String(m.id) === b.dataset.id)?.id; if (b || pilih != null) { pilih = id && pilih !== id ? id : null; gambar(); } };
  kotak.addEventListener('click', ketuk); kotak.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList.contains('ch-isi')) ketuk(e); });
  el.addEventListener('click', async (e) => {
    const s = e.target.closest('[data-stiker]'); if (s) { kirim('stiker', s.dataset.stiker); return; }
    const a = e.target.closest('[data-ch]')?.dataset.ch, id = e.target.closest('.ch-b')?.dataset.id; if (!a) return;
    if (a === 'stiker') { const buka = $('#ch-stiker').hidden; if (buka) teks.blur(); laci(buka); }
    if (a === 'turun') { kotak.scrollTo({ top: kotak.scrollHeight, behavior: 'smooth' }); }
    if (a === 'ulang') { const m = antre.find((x) => x.id === id); if (m) { m.st = 'jalan'; gambar(); proses(m); } }
    if (a === 'salin') { alat.toast((await salin(pesan.find((m) => String(m.id) === id).b)) ? 'Udah disalin' : 'Nggak bisa nyalin di browser ini'); pilih = null; gambar(); }
    if (a === 'tarik') { pilih = null; const m = pesan.find((x) => String(x.id) === id); try { if (await rpc('chat_hapus', { p_player: whoAmI(), p_id: m.id })) { gabung([{ ...m, k: 'hapus', b: '' }]); simpan(); send('chat-baru', { id: m.id }); } } catch { alat.toast('Belum bisa ditarik, cek internet ya'); } gambar(); }
    if (a === 'notif-x') { try { localStorage.setItem(`${KEY}-notif`, Date.now()); } catch {} $('#ch-notif').hidden = true; }
    if (a === 'notif') { try { await enablePush(); } catch {} barNotif(); }
  });
  window.visualViewport?.addEventListener('resize', tinggiLayar); window.visualViewport?.addEventListener('scroll', tinggiLayar);
}
function laci(buka) { $('#ch-stiker').hidden = !buka; el.querySelector('[data-ch="stiker"]').setAttribute('aria-expanded', String(buka)); const k = $('#ch-isi'); if (buka) k.scrollTop = k.scrollHeight; }

/** dipanggil show('chat') */
export async function bukaChat() {
  if (!el) pasangLayar(); kebuka = true; pilih = null; document.querySelector('.ch-masuk')?.remove();
  if (!whoAmI() && !(await askProfile({ sfx: alat.sfx }))) { alat.buka('home'); return; }
  const l = playerLook(lain()); $('#ch-nama').textContent = l.name; $('#ch-ava').innerHTML = l.face ? `<img src="${esc(l.face)}" alt="">` : l.emoji;
  $('#ch-isi').html = null; tinggiLayar(); laci(false); gambar(true); status(); dibaca(); barNotif(); sambung(); ambil(); detak();
}
export function tutupChat() { if (!kebuka) return; kebuka = false; detak(); }
// Pas chatnya kebuka: cek tiap 4 detik (atau 15 detik kalau sambungan langsungnya nyala). Selain itu tiap 45 detik.
function detak() {
  clearTimeout(tikT); if (!boleh('chat') || !adaChat()) return;
  tikT = setTimeout(async () => { if (!document.hidden && whoAmI() && !belumAda && !document.body.classList.contains('playing')) await ambil({ kabarin: true }); detak(); }, kebuka ? (isOnline() ? 15000 : 4000) : 45000);
}
// Pesan masuk pas lagi di layar lain
function banner(m) {
  if (document.body.classList.contains('playing') || document.hidden) return; document.querySelector('.ch-masuk')?.remove();
  const l = playerLook(lain()), b = document.createElement('button'); b.type = 'button'; b.className = 'ch-masuk';
  b.innerHTML = `<span class="ch-ava">${l.face ? `<img src="${esc(l.face)}" alt="">` : l.emoji}</span><span><b>${esc(l.name)}</b><small>${m.k === 'stiker' ? `Stiker: ${esc(STIKER[m.b] || '')}` : esc(m.b)}</small></span>`;
  b.onclick = () => { b.remove(); alat.sfx('click'); alat.buka('chat'); }; document.body.appendChild(b); requestAnimationFrame(() => b.classList.add('on')); alat.sfx('pop'); setTimeout(() => { b.classList.remove('on'); setTimeout(() => b.remove(), 300); }, 6000);
}

/** alat: { sfx, toast, buka(layar) } */
export function mulaiChat(a) {
  alat = { ...alat, ...a }; lencana(); if (!boleh('chat') || !adaChat()) return;
  on('chat-baru', () => ambil({ kabarin: true }));
  on('chat-tik', () => { ngetikT = Date.now() + 3500; status(); setTimeout(status, 3600); });
  on('chat-baca', (d) => { const r = lain(); if (Number(d.id) > (baca[r] || 0)) { baca[r] = Number(d.id); simpan(); gambar(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && whoAmI()) ambil({ kabarin: !kebuka }); });
  setInterval(status, 5000); if (whoAmI()) ambil(); detak();
}
