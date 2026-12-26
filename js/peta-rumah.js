// Peta "Jalan Pulang Berdua": 10 rumah di satu jalan berkelok. Bintang tiap rumah kesimpen (id level `t-coop-<nomor>`, ikut disamain
// sama HP pasangan), jadi besok bisa lanjut dari rumah terakhir atau ngulang rumah mana aja.
import { esc } from './util.js';
import { DUO_LEVELS, duoStars } from './duo-levels.js';

export const RUMAH = ['Pulang Bareng', 'Kolam Warna-warni', 'Tombol Ajaib', 'Lompat Pegas', 'Gerbang Atas', 'Lift Ungu', 'Lendir Hijau', 'Pegas & Gerbang', 'Lift Dua Kali', 'Jalan Pulang'];
const N = RUMAH.length, W = 360, JARAK = 112, ATAS = 128, BAWAH = 74, H = ATAS + BAWAH + JARAK * (N - 1);
const titik = (i) => [W / 2 + Math.sin(i * 1.15 + 0.5) * 92, H - BAWAH - i * JARAK];

// Bintang tiap rumah: dari Main Terus, ditambah level Jalan Pulang di Petualangan (rumahnya sama)
export function bintangRumah(stars = duoStars()) {
  const out = RUMAH.map((_, k) => stars[`t-coop-${k}`] || 0);
  for (const L of DUO_LEVELS) if (L.type === 'coop') out[L.params.level] = Math.max(out[L.params.level], stars[L.id] || 0);
  return out;
}
const bukaSampai = (b) => Math.min(N - 1, b.reduce((m, s, i) => (s ? i : m), -1) + 1);
/** rumah berikutnya yang belum pernah kesampean (kalau udah semua: mulai lagi dari awal) */
export const lanjutKe = (b = bintangRumah()) => { const i = b.findIndex((s) => !s); return i < 0 ? 0 : Math.min(i, bukaSampai(b)); };

const jalan = (() => { // garis halus lewat semua titik
  const P = RUMAH.map((_, i) => titik(i)), p = [[P[0][0] - 30, H + 20], ...P, [P[N - 1][0] + 10, P[N - 1][1] - 60]]; let d = `M${p[0]}`;
  for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c; d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`; if (i === p.length - 3) break; }
  return d;
})();
const ATAP = ['#ff8f7d', '#4fa8ff', '#ffb42e', '#ff6f9f', '#8f6bf0', '#7b5cf0', '#4cc16f', '#ff7a59', '#5a6bd8', '#ff5f8f'];
const rumah = (i, kunci) => { const c = kunci ? '#b9afd2' : ATAP[i], d = kunci ? '#efeaf8' : '#fff6e6', p = kunci ? '#cfc6e2' : '#c98b5e', g = i === N - 1; return `<svg viewBox="0 0 64 60" aria-hidden="true"><ellipse cx="32" cy="55" rx="27" ry="4.5" fill="rgba(60,30,90,.2)"/><rect x="13" y="25" width="38" height="29" rx="4" fill="${d}"/><path d="M44 8h6v12h-6z" fill="${c}"/><path d="M6 29 29.5 7.2a3.7 3.7 0 0 1 5 0L58 29a2.6 2.6 0 0 1-1.800 4.500H7.800A2.6 2.6 0 0 1 6 29Z" fill="${c}"/><path d="M9 31 32 9.7 34 11.5 14 33.5H7.800A2.6 2.6 0 0 1 9 31Z" fill="#fff" opacity=".28"/><rect x="26" y="37" width="12" height="17" rx="6" fill="${p}"/><rect x="17" y="38" width="6.5" height="7" rx="2" fill="${kunci ? '#d9d1ea' : '#ffd977'}"/><rect x="40.5" y="38" width="6.5" height="7" rx="2" fill="${kunci ? '#d9d1ea' : '#ffd977'}"/>${g ? '<path d="M32 27.5c-5-3.4-6.2-5.3-6.2-7.1a3.1 3.1 0 0 1 6.2-1 3.1 3.1 0 0 1 6.2 1c0 1.800-1.200 3.7-6.2 7.1Z" fill="#fff"/>' : ''}</svg>`; };
const HIAS = [['🌷', 40, 34], ['🌳', 316, 70], ['🍄', 318, 190], ['🌼', 30, 214], ['🌳', 36, 300], ['🌵', 322, 356], ['🍬', 40, 452], ['🌳', 324, 520], ['🌸', 34, 600], ['🍄', 322, 672], ['🌲', 36, 744], ['🌲', 322, 812], ['⭐', 52, 890], ['🌙', 300, 958]]; // x, jarak dari bawah
const muka = (l) => `<i>${l.face ? `<img src="${esc(l.face)}" alt="">` : l.emoji || '💖'}</i>`;

/** isi peta. orang = [{face, emoji}, …], di = rumah tempat kalian berdiri */
function isi(b, orang, di, bisaPencet = true) {
  const buka = bukaSampai(b), [ax, ay] = titik(di);
  return `<div class="pr-peta" style="height:${H}px"><svg class="pr-jalan" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><path d="${jalan}" fill="none" stroke="rgba(70,40,110,.18)" stroke-width="38" stroke-linecap="round" transform="translate(0 5)"/><path d="${jalan}" fill="none" stroke="#fff3da" stroke-width="34" stroke-linecap="round"/><path d="${jalan}" fill="none" stroke="#e9cf9f" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 15"/></svg>
    ${HIAS.map(([e, x, y]) => `<span class="pr-hias" style="left:${x}px;bottom:${Math.round((y * H) / 1066)}px" aria-hidden="true">${e}</span>`).join('')}
    ${RUMAH.map((nm, i) => { const [x, y] = titik(i), kunci = i > buka, t = bisaPencet ? 'button' : 'div'; return `<${t} ${bisaPencet ? `type="button" data-rumah="${i}" ${kunci ? 'disabled' : ''} aria-label="Level ${i + 1}, ${esc(nm)}${kunci ? ', masih dikunci' : `, ${b[i]} dari 3 bintang`}"` : ''} class="pr-n ${kunci ? 'kunci' : ''} ${i === di ? 'kini' : ''} ${i === N - 1 ? 'akhir' : ''} ${x > W / 2 ? 'ki' : 'ka'}" style="left:${x}px;top:${y}px">${rumah(i, kunci)}<b>${i + 1}</b>${kunci ? '' : `<span class="pr-st">${[0, 1, 2].map((k) => `<u class="${k < b[i] ? 'on' : ''}">★</u>`).join('')}</span>`}<em>${esc(nm)}</em></${t}>`; }).join('')}
    <div class="pr-kita" style="left:${ax}px;top:${ay}px" aria-hidden="true">${orang.map(muka).join('')}</div></div>`;
}

/** lembar pilih level (isi modal). dipencet: [data-rumah] */
export function petaHtml(orang) {
  const b = bintangRumah(), di = lanjutKe(b), total = b.reduce((a, s) => a + s, 0), tamat = b.every(Boolean);
  return `<div class="peta"><div class="pr-top"><div><b>Jalan Pulang Berdua</b><small>${b.filter(Boolean).length} dari ${N} rumah · ★ ${total}/${N * 3}</small></div><button type="button" class="pr-x" data-ol-act="close" aria-label="Tutup peta">✕</button></div>
    <div class="pr-gulung">${isi(b, orang, di)}</div>
    <div class="pr-bawah"><button type="button" class="btn" data-rumah="${di}">${tamat ? 'Main lagi dari level 1' : di ? `Lanjut level ${di + 1}` : 'Mulai level 1'}</button></div></div>`;
}
/** geser petanya biar rumah kalian kelihatan di tengah */
export function pasangPeta(root) { const g = root.querySelector('.pr-gulung'), k = root.querySelector('.pr-kita'); if (g && k) g.scrollTop = k.offsetTop - g.clientHeight * 0.55; }

/** di dalam game: kalian jalan dari rumah `dari` ke rumah `ke`. Balikin fungsi buat nutup. */
export function jalanKe(wrap, { dari, ke, b, orang }) {
  const el = document.createElement('div'), [x, y] = titik(ke); el.className = 'pr-antar'; el.innerHTML = `<div class="pr-gulung">${isi(b, orang, dari, false)}</div><div class="pr-judul"><small>Lanjut ke</small><b>Level ${ke + 1} · ${esc(RUMAH[ke])}</b></div>`; wrap.appendChild(el);
  const g = el.querySelector('.pr-gulung'), k = el.querySelector('.pr-kita'); g.scrollTop = (titik(dari)[1] + y) / 2 - g.clientHeight * 0.5; el.querySelectorAll('.pr-n')[ke]?.classList.remove('kunci');
  requestAnimationFrame(() => el.classList.add('show')); const t = setTimeout(() => { k.style.left = `${x}px`; k.style.top = `${y}px`; k.classList.add('jalan'); }, 520);
  return () => { clearTimeout(t); el.classList.remove('show'); setTimeout(() => el.remove(), 260); };
}
