// Peta Petualangan: satu peta bergambar tiap dunia. Kalian berdua berdiri di level sekarang, jalannya ninggalin jejak kaki,
// dan suratnya disembunyiin: 3 potongan ngumpet di peta (kebuka abis level 3, 6, 9), suratnya sendiri di "harta" ujung jalan (level 12).
// Isi suratnya nggak pernah bocor duluan, dan suratnya selalu bisa dibuka abis level 12 walau potongannya nggak dicari.
// Gambarnya dibuat lovequest-iklan/tools/peta.mjs → /img/peta/<dunia>.webp (k = kecil, h/b = harta tertutup/kebuka, t = tempat ngumpet).
import { CONFIG } from './config.js';
import { jalur, RASIO } from './peta-titik.js';
import { DUO_LEVELS, SEMUA_LEVEL, DUO_WORLDS, DUNIA_MAIN, PER_WORLD, DUO_NAMES, DUO_ICONS, duoStars, duoUnlocked, duoCleared, letterLevel, letterOf } from './duo-levels.js';
import { ISI, paketLevel, jumlahSurat } from './paket.js';
import { sampul, gameColor } from './game-look.js';
import { getNames, getFace, getChars, fill } from './personal.js';
import { rupaOf, warnaBaju } from './rupa.js';
import { confetti } from './confetti.js';
import { esc } from './util.js';

const gbr = (wi, j = '') => `/img/peta/${wi}${j}.webp`;
const TANAH = ['#94dc88', '#ffc3da', '#ffe0a0', '#3b2f92', '#a3dc8c', '#4c9c86', '#e6f1ff', '#ffdcae', '#6f5cc0', '#cdeebb'];
export const HARTA = ['tulip raksasa', 'toples permen', 'botol di pantai', 'peti bintang', 'kotak pos', 'jamur ajaib', 'bola salju', 'kado kejutan', 'piring terbang', 'kotak cincin'];
const UMPET = ['semaknya', 'permennya', 'kerangnya', 'awannya', 'pot bunganya', 'jamurnya', 'gundukan saljunya', 'popcornnya', 'batunya', 'buketnya'];
const slug = CONFIG.slug || CONFIG.showcase || 'demo', KEPING = `lq-keping-${slug}`, POSISI = `lq-peta-pos-${slug}`;
const baca = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } }, tulis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const tenang = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Potongan surat ----------
const punyaKeping = (wi, k) => baca(KEPING, []).includes(`${wi}-${k}`);
/** potongan ke-k (0–2): 'belum' (levelnya belum beres) | 'ada' (udah ada di peta, belum ditemu) | 'dapet' */
export const keping = (wi, k) => (wi >= jumlahSurat() ? 'paket' : punyaKeping(wi, k) || duoCleared(letterLevel(wi)) ? 'dapet' : duoCleared(wi * PER_WORLD + (k + 1) * 3) ? 'ada' : 'belum');
/** level ini barusan munculin potongan yang belum ditemu? */
export const kepingBaru = (L) => Boolean(L && !L.track && L.num % 3 === 0 && L.num % PER_WORLD && keping(L.world, ((L.num - 1) % PER_WORLD + 1) / 3 - 1) === 'ada');
// Amplop yang kesusun dari 4 potongan. ada = [bool × 4]
const amplop = (ada, baru = -1) => `<svg viewBox="0 0 96 68" aria-hidden="true">${[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y], i) => `<svg x="${x * 49}" y="${y * 35}" width="47" height="33" viewBox="${x * 48} ${y * 34} 48 34" class="${ada[i] ? 'ada' : ''} ${i === baru ? 'baru' : ''}"><rect class="a1" x="0" y="0" width="96" height="68" rx="11"/><path class="a2" d="M4 8 48 40 92 8"/><path class="a3" d="M48 48c-11-7-14-12-14-17a7.6 7.6 0 0 1 14-4 7.6 7.6 0 0 1 14 4c0 5-3 10-14 17Z"/></svg>`).join('')}</svg>`;

const amplopKecil = '<svg viewBox="0 0 96 68"><rect class="a1" width="96" height="68" rx="11"/><path class="a2" d="M4 8 48 40 92 8"/><path class="a3" d="M48 48c-11-7-14-12-14-17a7.6 7.6 0 0 1 14-4 7.6 7.6 0 0 1 14 4c0 5-3 10-14 17Z"/></svg>';

// ---------- HTML ----------
// Jejak kaki berdua di jalan yang udah lewat, warnanya ngikut baju kalian
function jejak(J, sampai) {
  if (sampai <= 0) return '';
  const kaki = { pasangan: '', pengirim: '' }, W = 1000, H = W * RASIO; let s = 0;
  for (let k = 0.3; k < sampai - 0.12; k += 0.115) {
    const [a, b] = J.di(k), [c, d] = J.di(k + 0.03), x = a * W, y = b * H, q = Math.atan2((d - b) * H, (c - a) * W), der = (q * 180) / Math.PI;
    if (Math.abs(k - Math.round(k)) < 0.24) continue; // jangan nabrak tombol level
    for (const [r, sisi] of [['pasangan', -1], ['pengirim', 1]]) { const m = sisi * 24 + (s % 2 ? 8 : -8), px = x - Math.sin(q) * m, py = y + Math.cos(q) * m; kaki[r] += `<ellipse cx="${px.toFixed(0)}" cy="${py.toFixed(0)}" rx="10" ry="6.5" transform="rotate(${der.toFixed(0)} ${px.toFixed(0)} ${py.toFixed(0)})"/>`; }
    s++;
  }
  return `<svg class="pl-jejak" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${['pasangan', 'pengirim'].map((r) => `<g fill="${warnaBaju(r)[0]}">${kaki[r]}</g>`).join('')}</svg>`;
}
const HIDUP = [['terbang', 3, '🦋'], ['naik', 7], ['jalan', 1, '🦀'], ['kelip', 12, '', 'meteor'], ['terbang', 2, '🐝'], ['kunang', 11], ['turun', 16], ['naik', 4, '🎈'], ['kelip', 10, '', 'meteor'], ['turun', 11]];
function hidup(wi) { // yang gerak-gerak kecil di peta: kupu-kupu, salju, kunang-kunang, …
  const [j, n, em = '', plus] = HIDUP[wi], r = (i, a) => { const h = Math.sin(i * 91.7 + a * 37.3 + wi) * 43758.5; return h - Math.floor(h); };
  return `<div class="pl-hidup w${wi}" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${j}" style="left:${(6 + r(i, 1) * 86).toFixed(1)}%;top:${(8 + r(i, 2) * 80).toFixed(1)}%;--d:${(-r(i, 3) * 9).toFixed(1)}s;--l:${(0.75 + r(i, 4) * 0.6).toFixed(2)}">${em}</i>`).join('')}${plus ? '<i class="meteor"></i><i class="meteor dua"></i>' : ''}</div>`;
}
function tombol(L, stars, next, [u, v]) {
  const at = `style="left:${(u * 100).toFixed(2)}%;top:${(v * 100).toFixed(2)}%"`, hadiah = L.world < jumlahSurat() && L.num % 3 === 0 ? '<em class="lv-hd" aria-hidden="true">💌</em>' : '';
  if (L.num > DUO_LEVELS.length) return `<button type="button" class="lv locked paket" ${at} data-ol-paket="level" data-lv="${L.num}" aria-label="Level ${L.num}, ada di paket ${ISI[paketLevel(L.num)].nama}"><b>${L.num}</b><i class="lv-k" aria-hidden="true">🔒</i></button>`;
  const s = stars[L.id] || 0;
  if (!duoUnlocked(L, stars)) return `<button type="button" class="lv locked" ${at} data-pl-kunci="${L.num}" aria-label="Level ${L.num}, belum kebuka"><b>${L.num}</b>${hadiah}</button>`;
  return `<button type="button" class="lv ${s ? 'done' : ''} ${next?.id === L.id ? 'now' : ''}" ${at} data-duo="${L.id}" aria-label="Level ${L.num}, ${esc(DUO_NAMES[L.type])}${s ? `, ${s} bintang` : ''}">
      <span class="lv-g" style="--g:${gameColor(L.type)}">${sampul(L.type, DUO_ICONS[L.type])}</span><b>${L.num}</b>${s ? `<span class="lv-st" aria-hidden="true">${'★'.repeat(s)}<i>${'★'.repeat(3 - s)}</i></span>` : hadiah}</button>`;
}
const mepet = (v) => v * RASIO * 100 < 30; // terlalu dekat pinggir atas: kepala karakternya bisa kepotong
/** strip pilihan dunia */
export function duniaHtml(pilih, stars = duoStars()) {
  return `<div class="wds" role="tablist" aria-label="Pilih dunia">${DUO_WORLDS.map((w, wi) => {
    const lv = SEMUA_LEVEL.filter((L) => L.world === wi), n = lv.filter((L) => stars[L.id]).length, paket = wi >= DUNIA_MAIN ? paketLevel(wi * PER_WORLD + 1) : '', buka = !paket && duoUnlocked(lv[0], stars);
    return `<button type="button" role="tab" class="wd ${paket ? 'paket' : buka ? '' : 'locked'} ${n === PER_WORLD ? 'full' : ''}" data-ol-world="${wi}" aria-selected="${pilih === wi}" aria-label="${esc(w.name)}, ${paket ? `ada di paket ${ISI[paket].nama}` : buka ? `${n} dari ${PER_WORLD} level` : 'belum kebuka'}">
        <span class="wd-g"><img src="${gbr(wi, 'k')}" alt="" width="60" height="60" decoding="async">${paket ? `<u class="pk-tag ${paket}">${ISI[paket].nama}</u>` : buka ? `<u>${n === PER_WORLD ? '✓' : `${n}/${PER_WORLD}`}</u>` : '<u>🔒</u>'}</span><b>${esc(w.name)}</b></button>`; }).join('')}</div>`;
}
/** peta satu dunia. surat = { open, read } dunia ini, atau null kalau suratnya nggak ada di paket ini */
export function duniaPeta(wi, next, surat, stars = duoStars()) {
  const J = jalur(wi), w = DUO_WORLDS[wi], lv = SEMUA_LEVEL.filter((L) => L.world === wi), beres = lv.filter((L) => stars[L.id]).length, paket = wi >= DUNIA_MAIN ? paketLevel(wi * PER_WORLD + 1) : '';
  const buka = duoUnlocked(lv[0], stars), kp = [0, 1, 2].map((k) => keping(wi, k)), n = kp.filter((x) => x === 'dapet').length + (surat?.open ? 1 : 0), aktif = next?.world === wi, posisi = aktif ? next.num - 1 - wi * PER_WORLD : beres === PER_WORLD ? 11 : -1;
  const paketSurat = ISI[paketLevel(letterLevel(wi))].nama, [hu, hv] = J.harta, dimana = (u, v) => `style="left:${(u * 100).toFixed(2)}%;top:${(v * 100).toFixed(2)}%"`;
  return `<section class="pl" data-dunia="${wi}" style="--t:${TANAH[wi]}">
    <header class="pl-kepala"><span class="pl-jdl"><b>${esc(w.name)}</b><small>${paket ? `Ada di paket ${ISI[paket].nama}` : buka ? `Level ${wi * PER_WORLD + 1}–${(wi + 1) * PER_WORLD}` : `Kebuka abis level ${wi * PER_WORLD}`}</small></span>
      ${surat ? `<button type="button" class="pl-amplop ${surat.open ? 'utuh' : ''}" data-pl-amplop="${wi}" aria-label="Surat rahasia, ${n} dari 4 potongan">${amplop([...kp.map((x) => x === 'dapet'), surat.open])}<b>${n}/4</b></button>` : `<button type="button" class="pl-amplop kunci ${paketLevel(letterLevel(wi))}" data-ol-paket="surat" aria-label="Surat rahasia, ada di paket ${paketSurat}">${amplop([])}<b>${paketSurat}</b></button>`}</header>
    <div class="pl-peta" data-tidur>
      <img class="pl-bg" src="${gbr(wi)}" alt="" width="800" height="1760" decoding="async">
      ${jejak(J, posisi)}
      ${J.umpet.map(([u, v], k) => `<button type="button" class="pl-umpet ${kp[k]}" ${dimana(u, v)} ${kp[k] === 'dapet' ? 'disabled' : kp[k] === 'paket' ? 'data-ol-paket="surat"' : `data-pl-umpet="${k}"`} aria-label="${kp[k] === 'ada' ? 'Ada potongan surat di sini, tap buat ambil' : 'Tempat ngumpet'}">${kp[k] === 'ada' ? `<i class="pl-kertas" aria-hidden="true">${amplopKecil}</i>` : ''}<img src="${gbr(wi, 't')}" alt="" width="60" height="60" decoding="async"></button>`).join('')}
      ${lv.map((L, i) => tombol(L, stars, next, J.level[i])).join('')}
      ${surat?.open ? `<button type="button" class="pl-harta ${surat.read ? 'baca' : 'siap'}" ${dimana(hu, hv)} data-go="letter" data-letter="${wi}"><img src="${gbr(wi, surat.read ? 'b' : 'h')}" alt="" width="120" height="120" decoding="async"><b>${surat.read ? 'Baca lagi' : 'Buka suratnya'}</b></button>`
      : `<button type="button" class="pl-harta kunci ${surat ? '' : paketLevel(letterLevel(wi))}" ${dimana(hu, hv)} ${surat ? `data-pl-harta="${wi}"` : 'data-ol-paket="surat"'}><img src="${gbr(wi, 'h')}" alt="" width="120" height="120" decoding="async"><b>Surat rahasia${surat ? '' : `<u>${paketSurat}</u>`}</b></button>`}
      ${posisi >= 0 && aktif ? `<div class="pl-kita ${mepet(J.level[posisi][1]) ? 'atas' : ''}" aria-hidden="true" ${dimana(...J.level[posisi])}>${['pasangan', 'pengirim'].map((r) => `<span data-kita="${r}"><i>${getFace(r) ? `<img src="${esc(getFace(r))}" alt="">` : getChars()[r].emoji}</i></span>`).join('')}</div>` : ''}
      ${hidup(wi)}
    </div>
  </section>`;
}

// ---------- Dipasang abis HTML-nya masuk layar ----------
const orang = {}; // gambar 3D karakter kalian, disimpan biar nggak digambar ulang tiap petanya berubah
let raf = 0, geser = 0, lihat = null, L3 = null;
/** gambar 3D satu badan (300×420), sekali gambar dipakai di peta & panggung tab Main. null = HP-nya nggak bisa 3D */
export function gambarOrang(r) {
  const rupa = rupaOf(r), muka = getFace(r), emoji = getChars()[r].emoji, key = `${rupa.h}|${rupa.w}|${muka || emoji}`;
  if (orang[r]?.key !== key) orang[r] = { key, c: (async () => {
    const c = document.createElement('canvas'); c.width = 300; c.height = 420;
    try { L3 ||= await import('./layar3d.js'); await L3.potret(c, { rupa, face: muka, emoji, badan: true, putar: r === 'pasangan' ? 0.34 : -0.34 }); return c; } catch { return null; }
  })() };
  return orang[r].c;
}
/** taruh gambarnya di `tempat` (kanvas baru tiap tempat); yang udah sama nggak digambar lagi */
export async function taruhOrang(tempat, r) {
  const c = await gambarOrang(r), key = orang[r].key; if (!c || !tempat?.isConnected || tempat.dataset.isi === key) return;
  const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); tempat.replaceChildren(k); tempat.dataset.isi = key; tempat.classList.add('jadi');
}
const gambarKita = (el) => { for (const r of ['pasangan', 'pengirim']) taruhOrang(el.querySelector(`[data-kita="${r}"]`), r); };
/** jalan dari level a ke b (nomor 0–11 di dunia ini) */
function jalanKe(kita, J, a, b, beres) {
  cancelAnimationFrame(raf); const t0 = performance.now(), lama = Math.min(2600, 900 + Math.abs(b - a) * 500); kita.classList.add('jalan');
  const taruh = (k) => { const [u, v] = J.di(k); kita.style.left = `${u * 100}%`; kita.style.top = `${v * 100}%`; kita.classList.toggle('atas', mepet(v)); }; taruh(a);
  const langkah = (t) => { if (!kita.isConnected) return; const x = Math.min(1, (t - t0) / lama), e = x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2; taruh(a + (b - a) * e); if (x < 1) raf = requestAnimationFrame(langkah); else { kita.classList.remove('jalan'); beres?.(); } };
  raf = requestAnimationFrame(langkah);
}
/** el = wadah tab Petualangan. sfx, toast dari luar. */
export function pasangDunia(el, { wi, next, sfx, toast }) {
  const strip = el.querySelector('.wds'), peta = el.querySelector('.pl-peta'), aktif = strip?.querySelector('[aria-selected="true"]'); if (!peta) return;
  strip.scrollLeft = geser; strip.addEventListener('scroll', () => { geser = strip.scrollLeft; }, { passive: true });
  const ke = aktif.offsetLeft - (strip.clientWidth - aktif.offsetWidth) / 2; if (Math.abs(ke - geser) > 4) strip.scrollTo({ left: ke, behavior: geser && !tenang() ? 'smooth' : 'auto' });
  lihat?.disconnect(); lihat = new IntersectionObserver(([x]) => { if (x.isIntersecting) delete peta.dataset.tidur; else peta.dataset.tidur = ''; }); lihat.observe(peta); // di luar layar: animasinya berhenti
  const kita = el.querySelector('.pl-kita'); if (!kita || !next) return;
  setTimeout(() => { if (kita.isConnected && kita.offsetParent) gambarKita(el); }, 60);
  const dulu = baca(POSISI, null), kini = next.num - 1; if (!kita.offsetParent) return; // layarnya belum kebuka: jangan dianggap udah dilihat
  tulis(POSISI, kini); if (dulu === null || dulu >= kini) return;
  const J = jalur(wi), dunia = Math.floor(dulu / PER_WORLD) === wi, dari = dunia ? dulu % PER_WORLD : 0, sampai = kini % PER_WORLD;
  if (!dunia) toast?.(`Dunia baru: ${DUO_WORLDS[wi].name}!`);
  const tuju = el.querySelector('.lv.now'); setTimeout(() => tuju?.isConnected && tuju.scrollIntoView({ block: 'center', behavior: tenang() ? 'auto' : 'smooth' }), 120);
  if (dari === sampai || tenang()) return;
  const [u, v] = J.level[dari]; kita.style.left = `${u * 100}%`; kita.style.top = `${v * 100}%`; tuju?.classList.add('nunggu');
  setTimeout(() => { if (kita.isConnected) { sfx?.('boing'); jalanKe(kita, J, dari, sampai, () => { tuju?.classList.remove('nunggu'); sfx?.('pop'); }); } }, 520);
}

// ---------- Tap di peta ----------
const goyang = (b) => { b.classList.remove('goyang'); void b.offsetWidth; b.classList.add('goyang'); };
/** true kalau tap-nya urusan peta */
export function tapPeta(e, { sfx, toast, modal, ulang }) {
  const q = (s) => e.target.closest(s), peta = q('.pl'), wi = +peta?.dataset.dunia; let b;
  if ((b = q('[data-pl-kunci]'))) { sfx('bad'); goyang(b); toast(`Beresin level ${+b.dataset.plKunci - 1} dulu ya`); return true; }
  if ((b = q('[data-pl-harta]'))) { sfx('boing'); goyang(b); toast(`Suratnya kebuka abis level ${letterLevel(wi)} beres`); return true; }
  if ((b = q('[data-pl-amplop]'))) {
    sfx('click'); const ada = [0, 1, 2].map((k) => keping(wi, k)), k = ada.indexOf('ada'), blm = ada.indexOf('belum');
    if (k >= 0) { const u = peta.querySelector(`[data-pl-umpet="${k}"]`); u.scrollIntoView({ block: 'center', behavior: tenang() ? 'auto' : 'smooth' }); setTimeout(() => goyang(u), 420); toast('Ada potongan surat yang ngumpet di sini'); }
    else if (b.classList.contains('utuh')) peta.querySelector('.pl-harta').scrollIntoView({ block: 'center', behavior: tenang() ? 'auto' : 'smooth' });
    else toast(blm >= 0 ? `Potongan berikutnya muncul abis level ${wi * PER_WORLD + (blm + 1) * 3}` : `Potongan terakhir ada di ${HARTA[wi]}`);
    return true;
  }
  if ((b = q('[data-pl-umpet]'))) {
    const k = +b.dataset.plUmpet; goyang(b);
    if (keping(wi, k) !== 'ada') { sfx('boing'); toast(`Masih kosong. Cek lagi ${UMPET[wi]} abis level ${wi * PER_WORLD + (k + 1) * 3}`); return true; }
    sfx('gold'); tulis(KEPING, [...baca(KEPING, []), `${wi}-${k}`]); b.classList.add('ambil');
    setTimeout(() => { modal(kepingHtml(wi, k)); confetti(50); ulang(); }, tenang() ? 0 : 620); return true;
  }
  return false;
}
// Dapet potongan: amplopnya nyusun + satu petunjuk (isi suratnya tetap rahasia)
function kepingHtml(wi, k) {
  const n = getNames(), ada = [0, 1, 2].map((x) => keping(wi, x) === 'dapet'), kurang = 4 - ada.filter(Boolean).length, kata = fill(letterOf(wi)).split(/\s+/).filter(Boolean).length;
  return `<div class="ls kp"><p class="sr-kick">Surat rahasia · ${esc(DUO_WORLDS[wi].name)}</p><h2>Dapet potongan surat!</h2>
      <div class="kp-amplop">${amplop([...ada, false], k)}</div>
      <div class="ls-note open"><small>Petunjuk</small><p>${[`Suratnya dari ${esc(n.pengirim)}, buat ${esc(n.pasangan)}`, `Isinya ${kata} kata, dan semuanya masih rahasia`, `Suratnya disimpen di dalam ${HARTA[wi]}`][k]}</p></div>
      <p class="sr-detail">${kurang > 1 ? `${kurang} potongan lagi` : `Potongan terakhir ada di level ${letterLevel(wi)}`}</p>
      <div class="sr-act"><button type="button" class="btn" data-ol-act="close">Lanjut</button></div></div>`;
}

// ---------- Momen buka surat ----------
/** hartanya di-tap → goyang → kebuka → suratnya muncul. baca() dipanggil pas "Baca suratnya" dipencet. */
export function bukaHarta(wi, { sfx, baca: lanjut }) {
  document.querySelector('.hb')?.remove(); const n = getNames(), el = document.createElement('div'); let tahap = 0; const asal = document.activeElement;
  for (const j of ['h', 'b']) new Image().src = gbr(wi, j);
  el.className = 'hb'; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Surat rahasia');
  el.innerHTML = `<div class="hb-peta" style="background-image:url(${gbr(wi)})"></div><button type="button" class="hb-x" aria-label="Tutup">✕</button>
    <div class="hb-isi"><p class="hb-t"><small>${esc(DUO_WORLDS[wi].name)}</small><b>Surat rahasianya ketemu!</b></p>
      <button type="button" class="hb-harta" aria-label="Buka ${HARTA[wi]}"><span class="hb-sinar" aria-hidden="true"></span><img class="tutup" src="${gbr(wi, 'h')}" alt=""><img class="buka" src="${gbr(wi, 'b')}" alt=""></button>
      <p class="hb-k">Tap buat buka</p><button type="button" class="btn hb-baca" hidden>Baca suratnya</button></div>`;
  const tutup = () => { document.removeEventListener('keydown', esc_); el.classList.remove('on'); setTimeout(() => el.remove(), 260); asal?.isConnected && asal.focus?.({ preventScroll: true }); }, esc_ = (e) => { if (e.key === 'Escape') tutup(); };
  const terbuka = () => { if (!el.isConnected) return; tahap = 2; el.classList.remove('getar'); el.classList.add('buka'); sfx('win'); confetti(150); el.querySelector('.hb-k').textContent = `Dari ${n.pengirim}, buat ${n.pasangan}`; const b = el.querySelector('.hb-baca'); b.hidden = false; b.focus({ preventScroll: true }); };
  el.addEventListener('click', (e) => {
    if (e.target.closest('.hb-x')) { sfx('click'); tutup(); }
    else if (e.target.closest('.hb-baca')) { tutup(); lanjut(); }
    else if (!tahap) { tahap = 1; el.classList.add('getar'); sfx('boing'); if (tenang()) terbuka(); else { setTimeout(() => el.isConnected && sfx('boing'), 330); setTimeout(terbuka, 780); } }
  });
  document.addEventListener('keydown', esc_); document.body.append(el); requestAnimationFrame(() => el.classList.add('on')); el.focus({ preventScroll: true });
}
