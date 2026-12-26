// Riwayat main di Koleksi → Skor: tiap hasil bisa dipencet buat liat detailnya lagi, dibagiin, atau diulang.
// Datanya dari data bareng (js/pet.js recordMatch): { i: id, g: game, w: 'f'|'m'|'d'|0, o: penulisnya, j: judul, d: detail, t: detik, l: id level, n: nomor level, b: bintang, c: koin }
import { esc } from './util.js';

const PANAH = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7.5 8 12 3.6 16.5 8M5 12.5V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5.5"/></svg>';
const PERAN = { f: 'pasangan', m: 'pengirim' };
const fmt = (o) => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', ...o });
const hariKe = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date(t * 1000));
const jam = (t) => fmt({ hour: '2-digit', minute: '2-digit' }).format(new Date(t * 1000)).replace(':', '.');
export function kapan(t, now = Date.now()) {
  const d = hariKe(t); if (d === hariKe(now / 1000)) return `Hari ini ${jam(t)}`; if (d === hariKe(now / 1000 - 86400)) return `Kemarin ${jam(t)}`;
  return fmt({ day: 'numeric', month: 'short' }).format(new Date(t * 1000));
}
// Teksnya ditulis dari sudut HP yang nyimpen ("Kamu 5 · Raka 3") → ganti nama, biar sama di dua HP
const netral = (s, e, names) => String(s || '').replace(/\bkamu\b/gi, names[PERAN[e.o]] || 'Kamu');
const judul = (e, names) => (e.w === 'd' ? 'Seri!' : e.w ? `${names[PERAN[e.w]]} menang!` : netral(e.j, e, names) || 'Main bareng');
const nama = (e, a) => `${a.gameName(e.g)}${e.n ? ` · Level ${e.n}` : ''}`;
const muka = (r, a, raja) => `<span class="h2h-ava ${raja ? 'lead' : ''}">${a.faces[r] ? `<img src="${esc(a.faces[r])}" alt="">` : a.emoji?.[r] || '💖'}</span>`;
const bintang = (n) => `<span class="rw-bintang" aria-label="${n} bintang">${[0, 1, 2].map((k) => `<u class="${k < n ? 'on' : ''}">★</u>`).join('')}</span>`;

const baris = (e, a, diGame = false) => `<button type="button" class="rw" data-rw="${esc(e.i)}"><span class="rw-ic" aria-hidden="true">${diGame ? (e.w && e.w !== 'd' ? muka(PERAN[e.w], a) : '🤝') : a.icon(e.g)}</span><span class="rw-t"><b>${esc(judul(e, a.names))}</b><small>${esc(diGame ? netral(e.d, e, a.names) || kapan(e.t) : nama(e, a))}</small></span><span class="rw-k">${e.b ? bintang(e.b) : ''}<small>${kapan(e.t)}</small></span></button>`;
export function renderRiwayat(el, riw, a, semua = false) {
  if (!el) return; const n = semua ? riw.length : Math.min(6, riw.length);
  el.innerHTML = riw.length ? `${riw.slice(0, n).map((e) => baris(e, a)).join('')}${riw.length > n ? `<button type="button" class="rw-semua" data-rw-semua>Lihat semua (${riw.length})</button>` : ''}` : '<p class="kl-kosong">Belum ada riwayat. Mulai dari game berikutnya, hasilnya kecatat di sini.</p>';
  el.onclick = (ev) => {
    const b = ev.target.closest('[data-rw]'); if (b) { a.sfx?.('pop'); bukaMain(riw.find((e) => e.i === b.dataset.rw), a); }
    else if (ev.target.closest('[data-rw-semua]')) { a.sfx?.('click'); renderRiwayat(el, riw, a, true); }
  };
}

function lembar(html, a, klik) {
  document.querySelector('.rw-ov')?.remove();
  const el = document.createElement('div'); el.className = 'kl-ov rw-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.innerHTML = `<div class="rw-kartu"><button type="button" class="rw-x" data-x aria-label="Tutup">✕</button>${html}</div>`; document.body.appendChild(el);
  const tutup = () => { el.classList.remove('show'); document.removeEventListener('keydown', esk); setTimeout(() => el.remove(), 220); }, esk = (e) => { if (e.key === 'Escape') tutup(); };
  document.addEventListener('keydown', esk); setTimeout(() => el.classList.add('show'), 20);
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-x]')) { a.sfx?.('click'); tutup(); } else klik(e, tutup); });
}
const AKSI = '<div class="rw-aksi"><button type="button" class="btn" data-bagi>' + PANAH + 'Bagikan</button><button type="button" class="btn ghost" data-main>Main lagi</button></div>';

/** detail satu hasil main */
export function bukaMain(e, a) {
  if (!e) return; const t = judul(e, a.names), d = netral(e.d, e, a.names), W = PERAN[e.w];
  lembar(`<span class="rw-besar" aria-hidden="true">${a.icon(e.g)}</span><p class="rw-game">${esc(nama(e, a))}</p><h2>${esc(t)}</h2>
    <div class="rw-duo">${muka('pasangan', a, W === 'pasangan')}${muka('pengirim', a, W === 'pengirim')}</div>${e.b ? bintang(e.b) : ''}
    ${d && d !== t ? `<p class="rw-detail">${esc(d)}</p>` : ''}<p class="rw-kapan">${esc(fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(e.t * 1000)))}, ${jam(e.t)}${e.c ? ` · +${e.c} 🪙` : ''}</p>${AKSI}`, a, (ev, tutup) => {
    if (ev.target.closest('[data-bagi]')) { a.sfx?.('click'); a.bagikan({ jenis: 'skor', label: nama(e, a), judul: t, bintang: e.b || null, ket: d && d !== t ? d : '', pose: W === 'pasangan' ? 'menang-f' : W === 'pengirim' ? 'menang-m' : 'sorak' }); }
    else if (ev.target.closest('[data-main]')) { a.sfx?.('click'); tutup(); a.mainLagi?.(e.g, e.l || null); }
  });
}
/** semua skor satu game: total sepanjang masa + pertandingan terakhirnya */
export function bukaGame(k, g, riw, a) {
  const di = riw.filter((e) => e.g === k), x = g.pasangan, y = g.pengirim, n = x + y + g.draw, unggul = x === y ? null : x > y ? 'pasangan' : 'pengirim', t = unggul ? `${a.names[unggul]} unggul!` : 'Imbang terus!';
  lembar(`<span class="rw-besar" aria-hidden="true">${a.icon(k)}</span><p class="rw-game">${esc(a.gameName(k))}</p><h2>${esc(t)}</h2>
    <div class="rw-papan"><div>${muka('pasangan', a, unggul === 'pasangan')}<b>${esc(a.names.pasangan)}</b></div><strong>${x}<i>–</i>${y}</strong><div>${muka('pengirim', a, unggul === 'pengirim')}<b>${esc(a.names.pengirim)}</b></div></div>
    <p class="rw-kapan">${n} kali duel${g.draw ? ` · seri ${g.draw}x` : ''}${g.at ? ` · terakhir ${kapan(g.at / 1000).toLowerCase()}` : ''}</p>
    ${di.length ? `<div class="rw-list dalam">${di.slice(0, 12).map((e) => baris(e, a, true)).join('')}</div>` : ''}${AKSI}`, a, (ev, tutup) => {
    const b = ev.target.closest('[data-rw]'); if (b) { a.sfx?.('pop'); bukaMain(di.find((e) => e.i === b.dataset.rw), a); return; }
    if (ev.target.closest('[data-bagi]')) { a.sfx?.('click'); a.bagikan({ jenis: 'papan', judul: unggul ? `${a.names[unggul]} jagonya ${a.gameName(k)}!` : `Imbang di ${a.gameName(k)}!`, skor: [x, y], pose: !unggul ? 'peluk' : unggul === 'pasangan' ? 'menang-f' : 'menang-m', game: [] }); }
    else if (ev.target.closest('[data-main]')) { a.sfx?.('click'); tutup(); a.mainLagi?.(k, null); }
  });
}
