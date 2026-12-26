// Lembar belanja: beli karakter / hewan / aksesoris (koin atau uang), tambah koin, dan perayaan pas pembayarannya masuk.
// Aturan & harganya di js/etalase.js. Dipanggil dari layar pet (js/pet.js), ganti karakter (js/karakter.js) & pas balik dari bayar (js/main.js).
import { esc } from './util.js';
import { GRADE } from './grade.js';
import { HEWAN } from './rupa.js';
import { gradeOf, harga, rupiah, terbuka, bisaUang, milik, bayar, pesanan, lupakanPesanan, cekPesanan, segarkanMilik, hargaNaik, sisaBonus, klaimBonus, PAKET } from './etalase.js';
import { CONFIG } from './config.js';
import { ISI, KE, nilaiPaket, paketku, paketGame, paketLevel } from './paket.js';
import { isiPaketList } from './offer.js';
import { track } from './track.js';

let alat = { sfx() {}, toast() {}, confetti() {}, koin: async () => 0, beliKoin: async () => false, klaim: async () => {}, namaPet: (k) => k, namaAcc: (k) => k, pakai() {}, sibuk: () => false };
/** alat: { sfx, toast, confetti, koin(): isi dompet, beliKoin(id), klaim(), namaPet(k), namaAcc(id), pakai(id) } */
export const pasangBelanja = (a) => { alat = { ...alat, ...a }; };

export const pil = (g) => `<span class="gr" style="--g:${GRADE[g].c}">${GRADE[g].n}</span>`;
const nama = (id) => { const x = id.slice(2); return id[0] === 'p' ? alat.namaPet(x) : id[0] === 'k' ? HEWAN[x]?.n || x : alat.namaAcc(x); };
const gambar = (id) => { const x = id.slice(2); return id[0] === 'p' ? `/img/pets/muka/${x}.webp` : id[0] === 'a' ? `/img/pets/acc/${x}.webp` : `/img/karakter/${x}.webp`; };
const apa = (id) => { const g = gradeOf(id); return id[0] === 'p' && g === 3 ? 'Punya jurus & mainan sendiri' : id[0] === 'k' && g >= 2 ? 'Kepakai di semua game' : ''; };
const X = '<button type="button" class="bl-x" data-bl="tutup" aria-label="Tutup"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';

let el = null, sibuk = false;
function tutup() { const e = el; el = null; if (!e) return; e.classList.remove('on'); document.removeEventListener('keydown', esc_); setTimeout(() => e.remove(), 240); }
const esc_ = (e) => { if (e.key === 'Escape') tutup(); };
function buka(html, klik, label, kelas = '') {
  if (el) el.remove(); else document.addEventListener('keydown', esc_);
  const e = el = document.createElement('div'); e.className = `bl ${kelas}`; e.innerHTML = `<div class="bl-kotak" role="dialog" aria-modal="true" aria-label="${esc(label)}">${X}${html}</div>`;
  e.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-bl]'); if (ev.target === e || b?.dataset.bl === 'tutup') { alat.sfx('click'); tutup(); return; }
    if (!b || b.disabled || sibuk) return; sibuk = true; b.classList.add('muter'); try { await klik(b.dataset.bl, b); } finally { sibuk = false; b.classList.remove('muter'); }
  });
  document.body.appendChild(e); requestAnimationFrame(() => e.classList.add('on'));
}
async function keBayar(id) {
  alat.sfx('click');
  try { await bayar(id); await new Promise((r) => setTimeout(r, 4000)); } catch (e) { alat.sfx('bad'); alat.toast(e.message === 'Failed to fetch' ? 'Butuh internet buat bayar, coba lagi ya' : e.message); }
}

/** beli satu barang. beres(id) dipanggil kalau langsung kebuka (pakai koin) */
export async function bukaBeli(id, { beres } = {}) {
  if (paketku() === 'free') return bukaPaket({ fitur: id[0] === 'p' ? 'pet' : 'karakter' });
  let koin = 0; try { koin = await alat.koin(); } catch {}
  const g = gradeOf(id), h = harga(id), uang = bisaUang() && h.rp, gratis = g === 3 && sisaBonus(id[0]), kurang = h.koin ? h.koin - koin : 0, n = nama(id), ket = apa(id);
  buka(`
    <div class="bl-gambar" style="--g:${GRADE[g].c}"><img src="${gambar(id)}" alt="" width="176" height="176"></div>
    ${pil(g)}<h2>${esc(n)}</h2>
    <p>${ket ? `${ket}. ` : ''}Kebuka buat kalian berdua, selamanya.</p>
    ${gratis ? `<button type="button" class="btn" data-bl="bonus">Ambil gratis</button><small class="bl-dompet">Jatah bonus Premium: 1 ${id[0] === 'p' ? 'pet' : 'karakter'} Legendary</small>` : ''}
    ${h.koin ? `<button type="button" class="btn ${kurang > 0 ? 'ghost' : ''}" data-bl="${kurang > 0 ? 'tambah' : 'koin'}">${kurang > 0 ? `Kurang ${kurang} 🪙 lagi` : `Buka pakai ${h.koin} 🪙`}</button>` : ''}
    ${uang && !gratis ? `<button type="button" class="btn ${h.koin && kurang <= 0 ? 'ghost' : ''}" data-bl="uang">Beli ${rupiah(h.rp)}</button>` : ''}
    ${!uang && !h.koin && !gratis ? '<button type="button" class="btn" disabled>Segera hadir</button>' : ''}
    ${h.koin ? `<small class="bl-dompet">Koin kalian: ${koin} 🪙</small>` : ''}`, async (act) => {
    if (act === 'uang') return keBayar(id);
    if (act === 'bonus') return yakinBonus(id, beres);
    if (act === 'tambah') { alat.sfx('click'); return bukaKoin({ kurang }); }
    try {
      const ok = await alat.beliKoin(id); if (!ok && !terbuka(id)) { alat.sfx('bad'); alat.toast('Koinnya belum cukup'); return; }
      tutup(); alat.sfx('win'); alat.confetti(140); alat.toast(`${n} kebuka! 🎉`); beres?.(id);
    } catch { alat.sfx('bad'); alat.toast('Belum kesimpen, cek internet terus coba lagi ya'); }
  }, `Beli ${n}`);
}

// Bonus Premium: sekali pilih nggak bisa ditukar, jadi ditanya dulu
function yakinBonus(id, beres) {
  alat.sfx('click'); const n = nama(id);
  setTimeout(() => buka(`
    <div class="bl-gambar" style="--g:${GRADE[3].c}"><img src="${gambar(id)}" alt="" width="176" height="176"></div>
    ${pil(3)}<h2>Yakin pilih ${esc(n)}?</h2><p>Jatahnya cuma satu ${id[0] === 'p' ? 'pet' : 'karakter'}, nggak bisa ditukar lagi.</p>
    <button type="button" class="btn" data-bl="ya">Pilih ${esc(n)}</button><button type="button" class="btn ghost" data-bl="tutup">Pikir-pikir dulu</button>`, async () => {
    let ok = false; try { ok = await klaimBonus(id); } catch {}
    if (!ok) { alat.sfx('bad'); alat.toast('Belum kesimpen, cek internet terus coba lagi ya'); return; }
    beres?.(id); rayakan(id);
  }, `Pilih ${n}`), 0);
}
const LEGENDARY = ['naga', 'dino', 'unicorn', 'phoenix'], pilihan = (j) => (sisaBonus(j) ? LEGENDARY.filter((x) => !terbuka(`${j}:${x}`)) : []);
/** jatah Legendary gratis yang masih bisa dipilih: ['k', 'p'] */
export const adaBonus = () => ['k', 'p'].filter((j) => pilihan(j).length);
/** pilih Legendary gratis: karakter dulu, terus pet (yang jatahnya masih ada) */
export function bukaBonus() {
  const baris = (j, judul, isi) => isi.length ? `<h3>${judul}</h3><div class="bl-bonus">${isi.map((x) => `<button type="button" data-bl="${j}:${x}"><img src="${gambar(`${j}:${x}`)}" alt="" width="84" height="84"><b>${esc(nama(`${j}:${x}`))}</b></button>`).join('')}</div>` : '';
  const isi = baris('k', 'Karakter', pilihan('k')) + baris('p', 'Pet', pilihan('p'));
  if (!isi) return;
  buka(`${pil(3)}<h2>Pilih bonus Legendary kalian</h2><p>Gratis dari paket Premium.</p>${isi}`, async (id) => yakinBonus(id), 'Bonus Legendary');
}

// ---------- Naik paket ----------
const ALASAN = { pet: ['Pelihara pet bareng', 'normal'], bagi: ['Bagikan hasil & pesan', 'normal'], koleksi: ['Arsip pesan & surat', 'normal'], karakter: ['Karakter lainnya', 'normal'], surat: ['Surat rahasia', 'normal'], hewan: ['Semua hewan', 'custom'], chat: ['Chat berdua', 'custom'], iklan: ['Main tanpa iklan', 'normal'], legendary: ['Bonus Legendary', 'custom'] };
/** lembar naik paket. Isi salah satu: game (id), level (nomor), fitur (kunci di ALASAN); kosong = semua pilihan */
export function bukaPaket({ game, level, fitur, judul } = {}) {
  const dari = paketku(), min = game ? paketGame(game) : level ? paketLevel(level) : ALASAN[fitur]?.[1] || 'normal', apa = game ? judul : level ? `Level ${level}` : ALASAN[fitur]?.[0];
  const pilih = KE[dari].filter((k) => ISI[k].t >= ISI[min].t); if (!pilih.length) return;
  track('naik_buka');
  const kartu = (k) => `<article class="bl-pk ${k}"><header><b>${ISI[k].nama}</b><span>${nilaiPaket(k, dari) > hargaNaik(k) ? `<s>${rupiah(nilaiPaket(k, dari))}</s> ` : ''}<strong>${rupiah(hargaNaik(k))}</strong></span></header>${isiPaketList(k, { dari })}<button type="button" class="btn ${k === 'custom' || pilih.length === 1 ? '' : 'ghost'}" data-bl="paket:${k}" ${bisaUang() ? '' : 'disabled'}>${bisaUang() ? `Naik ke ${ISI[k].nama}` : 'Segera hadir'}</button></article>`;
  buka(`<h2>${apa ? `${esc(apa)} ada di paket ${ISI[min].nama}` : 'Buka lebih banyak'}</h2><p>Sekali bayar buat berdua, selamanya. ${dari === 'free' ? 'Yang udah kalian mainin tetap kebawa.' : 'Kalian cuma bayar selisihnya.'}</p><div class="bl-pks">${pilih.map(kartu).join('')}</div>`, (act) => keBayar(act), 'Naik paket', 'lebar');
}
const NAIK = `lq-naik-${CONFIG.slug || 'demo'}`;
/** paketnya berubah (habis bayar / dinaikin dari HP pasangan): muat ulang biar isinya ngikut */
export function muatPaketBaru(ke) {
  try { const t = JSON.parse(sessionStorage.getItem(NAIK) || 'null'); if (t && Date.now() - t.t < 20000) return false; sessionStorage.setItem(NAIK, JSON.stringify({ ke, t: Date.now() })); } catch { return false; }
  location.reload(); return true;
}
function sambutPaket() {
  let t = null; try { t = JSON.parse(sessionStorage.getItem(NAIK) || 'null'); } catch {}
  if (!t || t.beres || t.ke !== paketku()) return; try { sessionStorage.setItem(NAIK, JSON.stringify({ ...t, beres: 1 })); } catch {}
  segarkanMilik().then(() => {
    const bonus = adaBonus().length; alat.sfx('win'); alat.confetti(200);
    buka(`<div class="bl-gambar dapet" style="--g:${t.ke === 'custom' ? '#b86200' : '#7a3ff2'}"><span class="bl-tk gede">${t.ke === 'custom' ? '👑' : '💖'}</span></div>
      <h2>Kalian sekarang ${ISI[t.ke].nama}!</h2><p>${t.ke === 'custom' ? 'Semua game, 120 level & chat udah kebuka.' : '10 game, 60 level & pet udah kebuka.'}</p>
      <button type="button" class="btn" data-bl="${bonus ? 'bonus' : 'tutup'}">${bonus ? 'Pilih bonus Legendary' : 'Gas main'}</button>`, () => bukaBonus(), 'Paket baru');
  });
}

/** paket koin. Kalau bayarnya belum bisa: kasih tau cara dapet koin aja */
export async function bukaKoin({ kurang = 0 } = {}) {
  if (paketku() === 'free') return bukaPaket();
  let koin = 0; try { koin = await alat.koin(); } catch {}
  const dasar = harga(PAKET[0].id).rp / PAKET[0].n;
  buka(`
    <h2 class="bl-jk">Koin kalian <b>${koin} 🪙</b></h2>
    ${bisaUang() ? `<div class="bl-paket">${PAKET.map((p) => { const rp = harga(p.id).rp, bonus = Math.round((p.n / (rp / dasar) - 1) * 100); return `<button type="button" data-bl="${p.id}" class="${p.pas ? 'pas' : ''}"><span class="bl-tk">🪙</span><b>${p.n.toLocaleString('id-ID')}</b>${bonus > 0 ? `<em>Bonus ${bonus}%</em>` : '<em class="kosong"></em>'}<strong>${rupiah(rp)}</strong></button>`; }).join('')}</div>` : ''}
    <div class="bl-cara"><b>${kurang ? `Kurang ${kurang} koin lagi. ` : ''}Dapet koin gratis dari:</b>
      <ul><li><i>🎮</i>Main game bareng<em>+3 tiap main</em></li><li><i>🎯</i>Misi harian<em>tiap hari</em></li><li><i>🎁</i>Kado di layar Pet<em>10–25 sehari</em></li><li><i>🐾</i>Ngerawat pet<em>+2 tiap makan</em></li></ul></div>`, (act) => keBayar(act), 'Tambah koin');
}

function rayakan(id) {
  const koin = id.startsWith('koin:'), n = koin ? `+${Number(id.slice(5)).toLocaleString('id-ID')} koin` : nama(id), g = koin ? 0 : gradeOf(id);
  const lagi = g === 3 ? adaBonus()[0] : null; alat.sfx('win'); alat.confetti(180);
  buka(`
    <div class="bl-gambar dapet" style="--g:${koin ? '#e59a00' : GRADE[g].c}">${koin ? '<span class="bl-tk gede">🪙</span>' : `<img src="${gambar(id)}" alt="" width="176" height="176">`}</div>
    ${koin ? '' : pil(g)}<h2>${esc(n)}${koin ? '' : ' kebuka!'}</h2>
    <p>${koin ? 'Udah masuk ke dompet kalian berdua.' : 'Punya kalian berdua, selamanya.'}</p>
    <button type="button" class="btn" data-bl="pakai">${koin ? 'Belanja' : id[0] === 'p' ? 'Pelihara sekarang' : 'Pakai sekarang'}</button>${lagi ? `<button type="button" class="btn ghost" data-bl="lagi">Pilih ${lagi === 'p' ? 'pet' : 'karakter'} gratisnya</button>` : ''}`, (act) => { if (act === 'lagi') { setTimeout(bukaBonus, 0); return; } tutup(); if (act === 'pakai') alat.pakai(id); }, `${n} masuk`);
}

// ---------- Balik dari halaman bayar ----------
let ngecek = false;
/** cek pesanan terakhir. sabar = tungguin beberapa kali (baru balik dari halaman bayar) */
export async function cekBayar({ id = pesanan()?.id, sabar = false } = {}) {
  if (!id || ngecek) return; ngecek = true;
  try {
    for (let i = 0; i < (sabar ? 8 : 1); i++) {
      if (i) await new Promise((r) => setTimeout(r, 2500));
      const v = await cekPesanan(id).catch(() => null); if (!v) continue;
      if (v.status === 'paid' && v.item?.startsWith('paket:')) { lupakanPesanan(); const ke = v.item.slice(6); if (paketku() !== ke && ISI[paketku()].t < ISI[ke].t) muatPaketBaru(ke); else { try { sessionStorage.setItem(NAIK, JSON.stringify({ ke, t: Date.now() })); } catch {} sambutPaket(); } return; }
      if (v.status === 'paid') { lupakanPesanan(); await segarkanMilik(); await alat.klaim().catch(() => {}); rayakan(v.item); return; }
      if (v.status === 'dobel') { lupakanPesanan(); alat.toast('Ini udah dibeli duluan. Chat kami ya, uangnya dibalikin'); return; }
      if (v.status === 'failed') { lupakanPesanan(); if (sabar) alat.toast('Pembayarannya batal. Nggak ada yang kepotong kok'); return; }
    }
    if (sabar) alat.toast('Pembayarannya belum masuk. Kalau udah bayar, nanti kebuka sendiri');
  } finally { ngecek = false; }
}
/** dipanggil sekali pas aplikasi kebuka */
export function mulaiBelanja() {
  const u = new URL(location.href), id = u.searchParams.get('beli');
  if (id) { ['beli', 'order_id', 'status_code', 'transaction_status'].forEach((k) => u.searchParams.delete(k)); history.replaceState(null, '', u.pathname + u.search + u.hash); }
  const dulu = milik().koin.length; segarkanMilik().then((m) => { if (m.koin.length && (m.koin.length !== dulu || !id)) alat.klaim().catch(() => {}); });
  sambutPaket(); cocokinPaket();
  if (id || pesanan()) cekBayar({ id: id || pesanan().id, sabar: Boolean(id) });
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (pesanan()) cekBayar({ sabar: false }); else if (Date.now() - cekT > 60000) cocokinPaket(); });
}
// Paketnya dinaikin dari HP pasangan pas aplikasi ini lagi kebuka / nganggur di belakang
let cekT = 0;
function cocokinPaket() {
  cekT = Date.now();
  segarkanMilik().then((m) => { if (ISI[m.plan]?.t > ISI[paketku()].t && !el && !alat.sibuk()) muatPaketBaru(m.plan); });
}
