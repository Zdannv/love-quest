// Surat rahasia: amplop yang dibuka sendiri (dibalik → segelnya dipecahin → suratnya keluar), kertasnya, dan pesan yang digosok.
// Dipakai game (js/main.js) & CMS (js/cms-surat.js), jadi yang diliat pas ngatur sama persis kayak yang kebuka di game.
// Pilihan tiap surat disimpen di isi CMS: suratGaya[nomor surat] = { kertas, amplop, segel, tulisan, stiker, bingkai, efek, foto, rahasia }.
import { CONFIG } from './config.js';
import { esc } from './util.js';
import { ikon } from './ikon.js';

export const KERTAS = { klasik: 'Klasik', buku: 'Buku tulis', kebun: 'Kebun', malam: 'Malam', pos: 'Pos udara', piknik: 'Piknik', laut: 'Laut', jadul: 'Jadul', kotak: 'Kotak-kotak', titik: 'Polkadot' };
export const AMPLOP = { ungu: ['#9470ee', '#7347d8', '#5a33b8'], biru: ['#6fb1f2', '#4590e0', '#2f72bd'], hijau: ['#7cc49a', '#4fa477', '#37805a'], kuning: ['#ffd46b', '#f5b83a', '#d69520'], merah: ['#ee7a86', '#d94f60', '#b33849'], krem: ['#f3e2c4', '#e5cb9f', '#c9aa77'], cokelat: ['#c79a6c', '#ab7c4e', '#875d36'], malam: ['#4b3a86', '#33265f', '#221843'] };
export const SEGEL = { hati: 'heart', bintang: 'star', mahkota: 'crown', bulan: 'moon', tapak: 'paw-print', inisial: null };
export const TULISAN = { // z = ukuran, t = tinggi baris
  tangan: { nama: 'Tulis tangan', font: 'Caveat', z: 25, t: 34 }, rapi: { nama: 'Rapi', font: 'Patrick Hand', z: 20.5, t: 32 }, latin: { nama: 'Romantis', font: 'Dancing Script', z: 23, t: 36 }, ketik: { nama: 'Mesin tik', font: 'Special Elite', z: 16.5, t: 30 },
};
export const STIKER = { peluk: 'Peluk', sayang: 'Sayang', muah: 'Muah', kangen: 'Kangen', maaf: 'Maaf', ngambek: 'Ngambek', ngakak: 'Ngakak', semangat: 'Semangat', bobo: 'Bobo', laper: 'Laper' };
export const BINGKAI = { polaroid: 'Polaroid', strip: 'Photobooth', hati: 'Bentuk hati', tanpa: 'Tanpa foto' };
export const EFEK = { hati: 'Hati', kelopak: 'Kelopak bunga', bintang: 'Bintang', salju: 'Salju', tanpa: 'Nggak usah' };
/** jadi sekali tap. Urutannya = gaya bawaan surat 1–10, jadi tiap surat udah beda walau nggak diatur */
export const GAYA = [
  ['Klasik', { kertas: 'klasik', amplop: 'ungu', segel: 'hati', tulisan: 'tangan', stiker: 'peluk', bingkai: 'polaroid', efek: 'hati' }],
  ['Buku tulis', { kertas: 'buku', amplop: 'biru', segel: 'bintang', tulisan: 'rapi', stiker: 'ngakak', bingkai: 'polaroid', efek: 'bintang' }],
  ['Kebun', { kertas: 'kebun', amplop: 'hijau', segel: 'hati', tulisan: 'latin', stiker: 'sayang', bingkai: 'polaroid', efek: 'kelopak' }],
  ['Pos udara', { kertas: 'pos', amplop: 'krem', segel: 'inisial', tulisan: 'rapi', stiker: 'kangen', bingkai: 'polaroid', efek: 'hati' }],
  ['Malam', { kertas: 'malam', amplop: 'malam', segel: 'bulan', tulisan: 'tangan', stiker: 'bobo', bingkai: 'hati', efek: 'bintang' }],
  ['Piknik', { kertas: 'piknik', amplop: 'merah', segel: 'tapak', tulisan: 'tangan', stiker: 'laper', bingkai: 'strip', efek: 'kelopak' }],
  ['Laut', { kertas: 'laut', amplop: 'biru', segel: 'bintang', tulisan: 'rapi', stiker: 'semangat', bingkai: 'polaroid', efek: 'hati' }],
  ['Jadul', { kertas: 'jadul', amplop: 'cokelat', segel: 'inisial', tulisan: 'ketik', stiker: 'muah', bingkai: 'strip', efek: 'tanpa' }],
  ['Kotak-kotak', { kertas: 'kotak', amplop: 'kuning', segel: 'bintang', tulisan: 'rapi', stiker: 'ngakak', bingkai: 'strip', efek: 'bintang' }],
  ['Polkadot', { kertas: 'titik', amplop: 'ungu', segel: 'mahkota', tulisan: 'latin', stiker: 'peluk', bingkai: 'hati', efek: 'hati' }],
];
const SAH = { kertas: KERTAS, amplop: AMPLOP, segel: SEGEL, tulisan: TULISAN, bingkai: BINGKAI, efek: EFEK };
/** gaya surat nomor wi: bawaannya + yang dipilih sendiri. Pilihan yang nggak dikenal diabaikan */
export function gayaSurat(wi, semua = CONFIG.suratGaya) {
  const g = { ...GAYA[wi % GAYA.length][1], foto: null, rahasia: '' }, p = semua?.[wi] || {};
  for (const [k, isi] of Object.entries(SAH)) if (Object.hasOwn(isi, p[k])) g[k] = p[k];
  if (p.stiker === '' || Object.hasOwn(STIKER, p.stiker)) g.stiker = p.stiker;
  if (/^(https:|blob:|data:image\/)/.test(p.foto || '')) g.foto = p.foto;
  if (typeof p.rahasia === 'string') g.rahasia = p.rahasia.trim().slice(0, 160);
  return g;
}

/** huruf suratnya baru diambil kalau kepakai */
export function muatTulisan(...k) {
  for (const x of k) { const f = TULISAN[x]?.font; if (!f || f === 'Caveat' || document.querySelector(`link[data-tulisan="${x}"]`)) continue; const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.tulisan = x; l.href = `https://fonts.googleapis.com/css2?family=${f.replace(/ /g, '+')}&display=swap`; document.head.append(l); }
}

const tenang = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const awal = (t) => esc([...String(t || '').trim()][0]?.toUpperCase() || '');
const LILIN = 'M50 3c9 0 13 5 21 7s14 4 18 12 2 14 5 21 4 13-1 20-4 13-10 19-13 5-20 9-15 6-24 2-14-2-21-7S8 74 6 66s-1-13-3-21 2-14 6-21 8-10 16-13S41 3 50 3Z';
const segel = (g, nama, dari) => { const i = `<span>${SEGEL[g.segel] ? ikon(SEGEL[g.segel], '') : `<b>${awal(nama)}${awal(dari)}</b>`}</span>`, s = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${LILIN}"/><circle cx="49.500" cy="50" r="33"/></svg>${i}`; return `<i class="sg"><i class="a">${s}</i><i class="b">${s}</i></i>`; };
const warna = (g) => { const [a, b, c] = AMPLOP[g.amplop]; return `--a1:${a};--a2:${b};--a3:${c}`; };
const SAKU = '<svg viewBox="0 0 340 230" preserveAspectRatio="none" aria-hidden="true"><path class="sisi" d="M0 12 158 124q12 9 24 0L340 12v206q0 12-12 12H12q-12 0-12-12Z"/><path class="bawah" d="M4 226 152 112q18-13 36 0l148 114q-3 4-8 4H12q-5 0-8-4Z"/></svg>';
const TUTUP = '<svg viewBox="0 0 340 150" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H340V10L188 142q-18 14-36 0L0 10Z"/></svg>';

/** amplop kecil (Koleksi & CMS) */
export const amplopKecil = (g, nama = '', dari = '') => `<span class="am kecil" style="${warna(g)}"><span class="am-saku">${SAKU}</span><span class="am-tutup">${TUTUP}</span>${segel(g, nama, dari)}</span>`;

const fotoHtml = (g, foto, nama, dari) => {
  const f = g.foto || foto; if (!f || g.bingkai === 'tanpa') return '';
  const img = `<img loading="lazy" decoding="async" src="${esc(f)}" alt="Foto kalian">`;
  if (g.bingkai === 'strip') return `<figure class="lt-strip">${img.repeat(3)}<figcaption>Love Quest</figcaption></figure>`;
  if (g.bingkai === 'hati') return `<figure class="lt-hati"><span>${img}</span></figure>`;
  return `<figure class="lt-polaroid">${img}<figcaption>${esc(nama)} &amp; ${esc(dari)}</figcaption></figure>`;
};
const gosokHtml = (g, buka) => (g.rahasia ? `<div class="lt-gosok ${buka ? 'buka' : ''}"><small>${buka ? 'Pesan rahasia' : 'Gosok di sini, ada pesan rahasianya'}</small><p>${esc(g.rahasia)}</p></div>` : '');
/** kertas suratnya. isi = teks (nama udah keganti), foto = foto berdua (dipakai kalau surat ini nggak punya foto sendiri) */
export function kertasHtml({ isi, nama, dari, foto = null, gaya: g, no = '', tandai = esc, gosok = false }) {
  const T = TULISAN[g.tulisan]; muatTulisan(g.tulisan);
  return `<article class="letter k-${g.kertas}" style="--lf:'${T.font}';--lz:${T.z}px;--lh:${T.t}px"><i class="lt-hias" aria-hidden="true"></i>
    ${no ? `<p class="letter-no" id="letter-no">${esc(no)}</p>` : ''}<h2>Buat ${esc(nama)}</h2>${fotoHtml(g, foto, nama, dari)}
    <div class="letter-body" id="letter-body">${isi.trim().split(/\n\s*\n/).map((p, k) => `<p style="--k:${k}">${tandai(p).replaceAll('\n', '<br>')}</p>`).join('')}</div>
    <div class="lt-bawah">${g.stiker ? `<span class="lt-stiker"><img src="/img/stiker/${g.stiker}.webp" alt=""></span>` : ''}<p class="letter-sign">${esc(dari)}</p></div>${gosokHtml(g, gosok)}</article>`;
}

// ---------- Yang jatuh pas suratnya kebuka ----------
const JATUH = {
  hati: ['#ff5d8f', '#ff8fb1', '#8f62f0'], bintang: ['#ffc93d', '#ffe08a', '#b79bff'], salju: ['#fff', '#d9ecff', '#eef6ff'], kelopak: ['#ffb3cd', '#ffd0df', '#f98db0'],
};
const BENTUK = { hati: () => ikon('heart', ''), bintang: () => ikon('star', ''), salju: () => ikon('snowflake', ''), kelopak: () => '<svg viewBox="0 0 20 20" fill="currentColor"><path d="M10 1c6 4 8 10 3 17-1-2-2-3-3-3s-2 1-3 3C2 11 4 5 10 1Z"/></svg>' };
export function jatuhkan(efek, host) {
  if (!JATUH[efek] || tenang()) return; host.querySelector('.lt-jatuh')?.remove();
  const el = document.createElement('div'), r = (a, b) => a + Math.random() * (b - a); el.className = 'lt-jatuh'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = Array.from({ length: 22 }, (_, i) => `<i style="left:${r(0, 97).toFixed(1)}%;--u:${r(13, 27).toFixed(0)}px;--g:${r(-70, 70).toFixed(0)}px;--p:${r(180, 620).toFixed(0)}deg;color:${JATUH[efek][i % 3]};animation-duration:${r(3.6, 6.4).toFixed(2)}s;animation-delay:${r(0, 2.4).toFixed(2)}s">${BENTUK[efek]()}</i>`).join('');
  host.append(el); setTimeout(() => el.remove(), 9200);
}

// ---------- Pesan yang digosok ----------
function pasangGosok(kotak, { sfx, selesai }) {
  if (!kotak || kotak.classList.contains('buka')) return;
  const c = document.createElement('canvas'), R = kotak.getBoundingClientRect(), k = R.width / (kotak.offsetWidth || 1) || 1, w = Math.round(kotak.offsetWidth), h = Math.round(kotak.offsetHeight), d = Math.min(2, devicePixelRatio || 1);
  if (!w || !h) return; c.width = w * d; c.height = h * d; c.tabIndex = 0; c.setAttribute('role', 'button'); c.setAttribute('aria-label', 'Buka pesan rahasia');
  const x = c.getContext('2d', { willReadFrequently: true }); x.scale(d, d);
  const cat = x.createLinearGradient(0, 0, w, h); cat.addColorStop(0, '#b9a2f5'); cat.addColorStop(.5, '#d9ccff'); cat.addColorStop(1, '#9d80ec'); x.fillStyle = cat; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,255,.28)'; const hati = new Path2D('M8 14S1 10 1 5a3.600 3.600 0 0 1 7-1 3.600 3.600 0 0 1 7 1c0 5-7 9-7 9Z');
  for (let j = 0, n = 0; j < h; j += 30, n++) for (let i = n % 2 ? 6 : 24; i < w; i += 36) { x.save(); x.translate(i, j + 7); x.fill(hati); x.restore(); }
  x.font = "600 16px Fredoka, sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; const t = 'Gosok di sini', lb = x.measureText(t).width + 34; x.fillStyle = '#fff'; x.beginPath(); x.roundRect ? x.roundRect((w - lb) / 2, h / 2 - 18, lb, 36, 18) : x.rect((w - lb) / 2, h / 2 - 18, lb, 36); x.fill(); x.fillStyle = '#6236c9'; x.fillText(t, w / 2, h / 2 + 1);
  kotak.append(c); x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = 40;
  let ditekan = false, akhir = null, langkah = 0, beres = false;
  const buka = () => { if (beres) return; beres = true; c.classList.add('ilang'); kotak.classList.add('buka'); kotak.querySelector('small').textContent = 'Pesan rahasia'; sfx?.('win'); selesai?.(); setTimeout(() => c.remove(), 450); };
  const cek = () => { const p = x.getImageData(0, 0, c.width, c.height).data; let ilang = 0, n = 0; for (let i = 3; i < p.length; i += 4 * 47) { n++; if (p[i] < 60) ilang++; } if (ilang / n > .5) buka(); };
  const di = (e) => { const b = c.getBoundingClientRect(), s = b.width / w || k; return [(e.clientX - b.left) / s, (e.clientY - b.top) / s]; };
  c.addEventListener('pointerdown', (e) => { ditekan = true; akhir = di(e); c.setPointerCapture?.(e.pointerId); x.beginPath(); x.arc(...akhir, 20, 0, 7); x.fill(); });
  c.addEventListener('pointermove', (e) => { if (!ditekan || beres) return; const p = di(e); x.beginPath(); x.moveTo(...akhir); x.lineTo(...p); x.stroke(); akhir = p; if (++langkah % 9 === 0) cek(); });
  for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { ditekan = false; if (!beres) cek(); });
  c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); buka(); } });
}

/**
 * Tampilin suratnya di `host`. Isinya sama kayak kertasHtml + { langsung, sfx, kebuka, digosok }.
 * langsung = nggak usah lewat amplop (atau HP-nya minta gerakan dikurangin); kebuka() dipanggil pas suratnya udah keliatan.
 */
export function pasangSurat(host, o) {
  const { gaya: g, nama, dari, sfx, langsung = false } = o; let tahap = 'depan'; const jam = [], nanti = (f, t) => jam.push(setTimeout(f, t));
  host._bersih?.(); host._bersih = () => jam.forEach(clearTimeout);
  const baca = () => { host.dataset.tahap = tahap = 'baca'; host.querySelector('.am-ruang')?.remove(); pasangGosok(host.querySelector('.lt-gosok'), { sfx, selesai: o.digosok }); };
  if (langsung || tenang()) { host.innerHTML = kertasHtml(o); baca(); o.kebuka?.(); return; }
  const prangko = g.foto || o.foto;
  host.innerHTML = `<div class="am-ruang"><button type="button" class="am besar" style="${warna(g)}" aria-label="Buka surat dari ${esc(dari)}">
      <span class="am-depan"><span class="am-prangko"><img src="${esc(prangko || '/img/cms/kelinci-ungu.webp')}" alt="" class="${prangko ? '' : 'kar'}"></span><svg class="am-cap" viewBox="0 0 120 60" aria-hidden="true"><circle cx="30" cy="30" r="24"/><circle cx="30" cy="30" r="17"/><path d="M58 16q8-6 16 0t16 0 16 0 14 0M58 28q8-6 16 0t16 0 16 0 14 0M58 40q8-6 16 0t16 0 16 0 14 0"/></svg>
        <span class="am-alamat"><small>Buat</small><b>${esc(nama)}</b><small>Dari ${esc(dari)}</small></span></span>
      <span class="am-belakang"><span class="am-isi k-${g.kertas}"></span><span class="am-saku">${SAKU}</span><span class="am-tutup">${TUTUP}</span>${segel(g, nama, dari)}</span></button>
    <p class="am-ket" aria-live="polite">Ada surat buat kamu</p></div>${kertasHtml(o)}`;
  host.dataset.tahap = 'depan'; const ket = host.querySelector('.am-ket');
  const balik = () => { if (tahap !== 'depan') return; tahap = 'putar'; host.dataset.tahap = 'putar'; sfx?.('click'); nanti(() => { host.dataset.tahap = tahap = 'segel'; ket.textContent = 'Tap segelnya buat buka'; }, 260); };
  const buka = () => {
    if (tahap !== 'segel') return; tahap = 'buka'; host.dataset.tahap = 'pecah'; ket.textContent = ''; sfx?.('pop');
    nanti(() => { host.dataset.tahap = 'tutup'; }, 260); nanti(() => { host.dataset.tahap = 'keluar'; sfx?.('win'); }, 800);
    nanti(() => { host.dataset.tahap = 'muncul'; jatuhkan(g.efek, host); o.kebuka?.(); }, 1420); nanti(baca, 2150);
  };
  host.querySelector('.am').addEventListener('click', () => (tahap === 'depan' ? balik() : buka()));
  nanti(balik, 1900);
}
