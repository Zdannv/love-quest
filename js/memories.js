// Halaman Koleksi: semua pesan & surat yang udah kebuka (bisa dibaca lagi), lencana, dan papan skor berdua.
// Semua dihitung dari data yang udah ada di HP (progres level, streak, main berdua, Deep Talk, peliharaan, rekor), jadi nggak nambah kuota server.
import { ikon } from './ikon.js';
import { esc } from './util.js';
import { getStats } from './stats.js';
import { getNames } from './personal.js';
import { amplopKecil, gayaSurat } from './surat.js';

// ctx dari main.js: { worlds: [{ name, icon, done, total }], stars, maxStars, levelsDone, levelsTotal, streak, duoDone, duoTotal, bests, names, faces }
function badges(c) {
  const st = getStats(), pet = st.pet || {};
  const B = [];
  // icon = emoji (dipakai di gambar yang dibagiin), ik = gambar di layar
  const GB = { '🌱': 'plant', '⭐': 'star', '👑': 'crown', '🔥': 'fire', '💪': 'barbell', '🌟': 'shooting-star', '💍': 'diamond', '💞': 'heart', '🥊': 'boxing-glove', '💌': 'envelope-simple', '🗺️': 'map-trifold', '💬': 'chat-circle-dots', '🫶': 'hand-heart', '📚': 'books', '🐣': 'egg', '🍼': 'baby', '🏅': 'medal', '🎮': 'game-controller', '🏆': 'trophy' };
  const add = (group, icon, title, desc, cur, goal) => B.push({ group, icon, ik: GB[icon], title, desc, cur: Math.min(cur, goal), goal, ok: cur >= goal });
  add('Petualangan', '🌱', 'Langkah pertama', 'Selesaiin 1 level', c.levelsDone, 1);
  c.worlds.forEach((w, i) => add('Petualangan', w.icon, `Tamat ${w.name}`, `Selesaiin semua level dunia ${i + 1}`, w.done, w.total));
  add('Petualangan', '⭐', 'Kolektor bintang', `Kumpulin ${c.duoOnly ? 150 : 100} bintang`, c.stars, c.duoOnly ? 150 : 100);
  add('Petualangan', '👑', 'Juara petualangan', `Dapet semua ${c.maxStars} bintang`, c.stars, c.maxStars);
  add('Streak', '🔥', 'Nyala 3 hari', 'Main berdua 3 hari berturut-turut', c.streak.longest, 3);
  add('Streak', '💪', 'Seminggu kompak', 'Streak 7 hari', c.streak.longest, 7);
  add('Streak', '🌟', 'Dua minggu', 'Streak 14 hari', c.streak.longest, 14);
  add('Streak', '💍', 'Sebulan nggak putus', 'Streak 30 hari', c.streak.longest, 30);
  add('Berdua', '💞', 'Main bareng pertama', 'Selesaiin 1 game berdua', st.duoGames, 1);
  add('Berdua', '🥊', 'Jagoan duel', 'Menang 10 kali main berdua', st.duoWins, 10);
  if (c.duoOnly) add('Berdua', '💌', 'Surat rahasia', `Tamatin ${c.letterAt} level berdua`, c.duoDone, c.letterAt);
  else add('Berdua', '🗺️', 'Petualang berdua', `Tamatin ${c.duoTotal} level berdua`, c.duoDone, c.duoTotal);
  add('Deep Talk', '💬', 'Mulai ngobrol', 'Buka 10 kartu Deep Talk', st.talkCards, 10);
  add('Deep Talk', '🫶', 'Makin kenal', 'Buka 50 kartu Deep Talk', st.talkCards, 50);
  add('Deep Talk', '📚', 'Semua kartu', 'Buka 100 kartu Deep Talk', st.talkCards, 100);
  add('Peliharaan', '🐣', 'Orang tua baru', 'Pilih peliharaan kalian', pet.kind ? 1 : 0, 1);
  add('Peliharaan', '🍼', 'Tumbuh bareng', 'Peliharaan level 5', pet.lvl || 0, 5);
  add('Peliharaan', '🏅', 'Peliharaan juara', 'Peliharaan level 10', pet.lvl || 0, 10);
  add('Game', '🎮', 'Penjelajah game', 'Mainin 10 jenis game beda', st.types.length, 10);
  if (!c.duoOnly) add('Game', '🏆', 'Pemecah rekor', 'Pecahin rekor di 3 game mode skor', Object.values(c.bests).filter((v) => v > 0).length, 3);
  return B;
}

const fmtDay = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
const BAGI = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7.5 8 12 3.6 16.5 8M5 12.5V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5.5"/></svg>';

// Papan skor berdua: total menang tiap orang + per game (data dari server, diisi belakangan)
// all = { sumo: { pasangan, pengirim, draw }, ... } · names/faces/icons/gameName dari main.js
export function renderH2H(el, all, { names, faces, icon, gameName, bagikan, sfx, bukaGame }) {
  if (!el) return;
  const games = Object.entries(all).filter(([, g]) => g.pasangan + g.pengirim + g.draw > 0).sort((a, b) => (b[1].pasangan + b[1].pengirim) - (a[1].pasangan + a[1].pengirim));
  const A = games.reduce((s, [, g]) => s + g.pasangan, 0), Bn = games.reduce((s, [, g]) => s + g.pengirim, 0), D = games.reduce((s, [, g]) => s + g.draw, 0);
  const ava = (r) => `<span class="h2h-ava ${(r === 'pasangan' ? A > Bn : Bn > A) ? 'lead' : ''}">${faces[r] ? `<img src="${esc(faces[r])}" alt="">` : '💖'}</span>`;
  el.innerHTML = `
    <div class="h2h-top">
      <div class="h2h-side">${ava('pasangan')}<em>${A}</em><b>${esc(names.pasangan)}</b></div>
      <div class="h2h-mid"><b>${!games.length ? 'VS' : A === Bn ? 'Imbang' : 'Unggul'}</b>${!games.length ? '' : `<small>${A === Bn ? (D ? `seri ${D}x` : 'sama kuat') : `${Math.abs(A - Bn)} kemenangan`}</small>`}</div>
      <div class="h2h-side">${ava('pengirim')}<em>${Bn}</em><b>${esc(names.pengirim)}</b></div>
    </div>
    ${games.length ? `<div class="h2h-list">${games.map(([k, g]) => {
      const tot = Math.max(1, g.pasangan + g.pengirim);
      return `<button type="button" class="h2h-row" data-h2h-game="${esc(k)}"><span class="h2h-gi">${icon(k)}</span><span class="h2h-gn">${esc(gameName(k))}</span>
        <span class="h2h-bar"><i style="width:${(g.pasangan / tot) * 100}%"></i></span><span class="h2h-sc">${g.pasangan} – ${g.pengirim}</span></button>`;
    }).join('')}</div><button type="button" class="btn kl-bagi" data-h2h-bagi>${BAGI}Bagikan papan skor</button>` : '<p class="kl-kosong">Belum ada duel. Main bareng dulu, nanti skornya kecatat di sini.</p>'}`;
  el.querySelectorAll('[data-h2h-game]').forEach((b) => b.addEventListener('click', () => { sfx?.('pop'); bukaGame?.(b.dataset.h2hGame, all[b.dataset.h2hGame]); }));
  el.querySelector('[data-h2h-bagi]')?.addEventListener('click', () => { sfx?.('click'); bagikan({ jenis: 'papan', judul: A === Bn ? 'Imbang terus!' : `${A > Bn ? names.pasangan : names.pengirim} unggul!`, skor: [A, Bn], pose: A === Bn ? 'peluk' : A > Bn ? 'menang-f' : 'menang-m', game: games.map(([k, g]) => ({ nama: gameName(k), a: g.pasangan, b: g.pengirim })) }); });
}

let tab = 'pesan';
export function renderKoleksi(root, c, alat) {
  const { sfx, bagikan, main } = alat;
  const B = badges(c), got = B.filter((b) => b.ok), st = getStats(), P = c.pesan, buka = P.filter((p) => p.ok), S = c.surat, sb = S.filter((s) => s.open);
  const first = [c.streak.firstDay, st.first].filter(Boolean).sort()[0];
  const hari = first ? Math.max(1, Math.floor((Date.now() - new Date(`${first}T00:00:00+07:00`)) / 864e5) + 1) : 1;
  const TAB = [['pesan', '💬', 'Pesan', buka.length, P.length], ['surat', '💌', 'Surat', sb.length, S.length], ['lencana', '🏅', 'Lencana', got.length, B.length], ['skor', '🏆', 'Skor', st.duoGames, null]];
  const isiPesan = () => {
    if (!buka.length) return `<div class="kl-awal"><span aria-hidden="true">💬</span><b>Belum ada pesan yang kebuka</b><p>Tiap level yang kalian beresin ngebuka satu pesan dari ${esc(c.names.pengirim)}.</p><button type="button" class="btn" data-kl-main>Main level 1</button></div>`;
    return c.worlds.map((w, wi) => {
      const di = P.filter((p) => p.world === wi), ok = di.filter((p) => p.ok), sisa = di.length - ok.length; if (!ok.length) return '';
      return `<h3 class="kl-h">${esc(w.name)}<small>${ok.length}/${di.length}</small></h3><div class="kl-pesan">${ok.map((p) => `<button type="button" class="kl-note" data-kl-pesan="${p.num}" style="--c:${['#fff1b8', '#ffdbe7', '#dff0ff', '#e6dcff', '#d9f5e2'][p.num % 5]};--r:${[-1.4, 1.1, -0.6, 1.6, 0.4][p.num % 5]}deg"><small>Level ${p.num}</small><span>${esc(p.teks)}</span></button>`).join('')}${sisa ? `<div class="kl-sisa"><b>${sisa} pesan lagi</b><small>nunggu di dunia ini</small></div>` : ''}</div>`;
    }).join('') + (c.contoh ? '<button type="button" class="btn kl-lanjut" data-paket>Tulis pesan versi kalian</button>' : c.duoDone < c.duoTotal ? '<button type="button" class="btn kl-lanjut" data-kl-main>Buka pesan berikutnya</button>' : '');
  };
  const isiSurat = () => `<div class="kl-surat">${S.map((s) => (s.open ? `<button type="button" class="kl-amplop ${s.read ? '' : 'baru'}" data-go="letter" data-letter="${s.wi}">${amplopKecil(gayaSurat(s.wi), getNames().pasangan, getNames().pengirim)}<b>Surat ${s.wi + 1}</b><small>${s.read ? esc(s.world) : 'Belum dibaca'}</small></button>` : `<div class="kl-amplop kunci">${amplopKecil({ ...gayaSurat(s.wi), segel: 'hati' })}<b>Surat ${s.wi + 1}</b><small>Beresin level ${s.level}</small></div>`)).join('')}</div>`;
  const isiLencana = () => [...new Set(B.map((b) => b.group))].map((g) => `<h3 class="kl-h">${g}<small>${B.filter((b) => b.group === g && b.ok).length}/${B.filter((b) => b.group === g).length}</small></h3><div class="kl-lencana">${B.map((b, i) => [b, i]).filter(([b]) => b.group === g).map(([b, i]) => `<${b.ok ? `button type="button" data-kl-lencana="${i}"` : 'div'} class="kl-l ${b.ok ? 'ok' : ''}"><i>${b.ik ? ikon(b.ik) : b.icon}</i><b>${esc(b.title)}</b><small>${esc(b.desc)}</small>${b.ok ? '' : `<span class="kl-bar"><u style="width:${Math.round((b.cur / b.goal) * 100)}%"></u></span><em>${b.cur}/${b.goal}</em>`}</${b.ok ? 'button' : 'div'}>`).join('')}</div>`).join('');
  const jalan = [
    first && ['🎁', 'Pertama buka Love Quest', fmtDay(first)], c.levelsDone && ['🗺️', `${c.levelsDone} level petualangan`, `${c.stars} bintang kekumpul`], c.streak.bothDays && ['🔥', `${c.streak.bothDays} hari main berdua`, `streak terpanjang ${c.streak.longest} hari`],
    st.duoGames && ['🎮', `${st.duoGames} game dimainin berdua`, `${st.duoWins} kali menang`], st.talkCards && ['💬', `${st.talkCards} kartu Deep Talk`, 'udah dibuka'], st.pet?.kind && ['🐾', `${esc(st.pet.name || 'Peliharaan')} level ${st.pet.lvl || 1}`, 'dirawat berdua'],
  ].filter(Boolean);
  const isiSkor = () => `<section class="h2h-board" id="mem-h2h"><p class="kl-kosong">Lagi ngambil skor…</p></section><h3 class="kl-h">Riwayat main</h3><div class="rw-list" id="mem-riw"></div>${jalan.length ? `<h3 class="kl-h">Perjalanan kalian</h3><ol class="kl-jalan">${jalan.map(([i, t, d]) => `<li><span aria-hidden="true">${i}</span><div><b>${t}</b><small>${d}</small></div></li>`).join('')}</ol>` : ''}`;
  root.innerHTML = `
    <div class="kl-hero"><div><b>Hari ke-${hari}</b><small>${esc(c.names.pasangan)} &amp; ${esc(c.names.pengirim)}</small></div><span class="kl-foto" id="kl-foto" aria-hidden="true"></span></div>
    <div class="kl-tab" role="tablist">${TAB.map(([id, ic, t, n, m]) => `<button type="button" role="tab" data-kl-tab="${id}"><i aria-hidden="true">${ic}</i><b>${t}</b><small>${n}${m ? `/${m}` : ' game'}</small></button>`).join('')}</div>
    <div class="kl-isi" id="kl-isi"></div>`;
  const pasang = () => { root.querySelectorAll('[data-kl-tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.klTab === tab)); const isi = root.querySelector('#kl-isi'); isi.innerHTML = { pesan: isiPesan, surat: isiSurat, lencana: isiLencana, skor: isiSkor }[tab](); isi.dataset.tab = tab; if (tab === 'skor') alat.isiSkor?.(); };
  pasang();
  import('./layar3d.js').then((L) => L.foto('peluk', 700, 560)).then((f) => { const h = root.querySelector('#kl-foto'); if (!h) return; if (f) { const k = document.createElement('canvas'); k.width = f.width; k.height = f.height; k.getContext('2d').drawImage(f, 0, 0); h.replaceChildren(k); } else h.innerHTML = ['pasangan', 'pengirim'].map((r) => (c.faces[r] ? `<img src="${esc(c.faces[r])}" alt="">` : `<u>${c.names[`${r}Emoji`]}</u>`)).join(''); }).catch(() => {});
  root.onclick = (e) => {
    const t = e.target.closest('[data-kl-tab]'), p = e.target.closest('[data-kl-pesan]'), l = e.target.closest('[data-kl-lencana]');
    if (t && t.dataset.klTab !== tab) { sfx('click'); tab = t.dataset.klTab; pasang(); } else if (e.target.closest('[data-kl-main]')) main();
    else if (p) { sfx('pop'); bacaPesan(buka, buka.findIndex((x) => x.num === +p.dataset.klPesan), c.names.pengirim, { sfx, bagikan }); }
    else if (l) { sfx('pop'); const b = B[+l.dataset.klLencana]; bagikan({ jenis: 'lencana', icon: b.icon, judul: b.title, ket: b.desc, pose: 'sorak' }); }
  };
}

// Pesan yang udah kebuka dibaca lagi: bisa digeser ke pesan sebelum / sesudahnya & dibagiin
function bacaPesan(daftar, i, dari, { sfx, bagikan }) {
  const el = document.createElement('div'); el.className = 'kl-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.appendChild(el);
  const tutup = () => { el.classList.remove('show'); document.removeEventListener('keydown', kunci); setTimeout(() => el.remove(), 220); }, kunci = (e) => { if (e.key === 'Escape') tutup(); else if (e.key === 'ArrowLeft') geser(-1); else if (e.key === 'ArrowRight') geser(1); }, geser = (d) => { const n = i + d; if (n < 0 || n >= daftar.length) return; i = n; sfx('flip'); isi(); };
  const isi = () => { const p = daftar[i]; el.innerHTML = `<div class="kl-baca" style="--c:${['#fff1b8', '#ffdbe7', '#dff0ff', '#e6dcff', '#d9f5e2'][p.num % 5]}"><small>Level ${p.num} · ${esc(p.game)}</small><p>${esc(p.teks)}</p><em>dari ${esc(dari)}</em></div>
    <div class="kl-aksi"><button type="button" data-d="-1" aria-label="Pesan sebelumnya" ${i ? '' : 'disabled'}><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 5.5-6.5 6.5 6.5 6.5"/></svg></button><button type="button" class="btn" data-bagi>${BAGI}Bagikan</button><button type="button" data-d="1" aria-label="Pesan berikutnya" ${i < daftar.length - 1 ? '' : 'disabled'}><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 5.5 6.5 6.5-6.5 6.5"/></svg></button></div><button type="button" class="kl-tutup">Tutup</button>`; };
  isi(); setTimeout(() => el.classList.add('show'), 20); document.addEventListener('keydown', kunci);
  el.addEventListener('click', (e) => { const d = e.target.closest('[data-d]'); if (d) geser(+d.dataset.d); else if (e.target.closest('[data-bagi]')) { sfx('click'); const p = daftar[i]; tutup(); bagikan({ jenis: 'pesan', teks: p.teks, label: `Pesan level ${p.num}`, dari }); } else if (e.target === el || e.target.closest('.kl-tutup')) { sfx('click'); tutup(); } });
}
