// Kartu Deep Talk: pilih topik dulu, terus kartunya dibuka satu-satu di depan api unggun, gantian yang jawab.
// Kartu bawaan (talk-cards.js) + pertanyaan tambahan dari CMS (CONFIG.talkCustom). Yang belum pernah kebuka keluar duluan, yang disukai bisa disimpen.
import { ikon as gambarIkon } from './ikon.js';
import { CONFIG } from './config.js';
import { TALK_CARDS, TALK_CATS } from './talk-cards.js';
import { fill, getNames, getFace, getChars } from './personal.js';
import { esc, shuffle } from './util.js';
import { bump } from './stats.js';
import { track as trackDaily } from './daily.js';
import { on as onNet, send as sendNet, peer as peerNet } from './online.js';

const $ = (s) => document.querySelector(s);

// Coba gratis: cuma beberapa kartu tiap topik yang kebuka, sisanya ada di versi lengkap
const TRIAL_PER_CAT = 4;
const trial = () => Boolean(CONFIG.showcase);
function allCards() {
  const cards = [];
  for (const [cat, list] of Object.entries(TALK_CARDS)) list.slice(0, trial() ? TRIAL_PER_CAT : list.length).forEach((q) => cards.push({ cat, q }));
  (CONFIG.talkCustom || []).filter((q) => q && q.trim()).forEach((q) => cards.push({ cat: 'custom', q: q.trim() }));
  return cards;
}
// Satu kartu tetap buat hari ini (sama di dua HP): dipajang di beranda & halaman topik
export function kartuHariIni() {
  const c = allCards(); if (!c.length) return null;
  const hari = Math.floor((Date.now() + 7 * 36e5) / 864e5); return c[(hari * 37 + 11) % c.length];
}

// Catatan di HP: kartu yang udah pernah kebuka & yang disimpen
const kunci = (n) => `lq-talk-${n}-${CONFIG.slug || (CONFIG.showcase ? `contoh-${CONFIG.showcase}` : 'demo')}`;
const baca = (n) => { try { return JSON.parse(localStorage.getItem(kunci(n))) || []; } catch { return []; } };
const tulis = (n, v) => { try { localStorage.setItem(kunci(n), JSON.stringify(v)); } catch {} };

const KET = { ringan: 'Buat pemanasan', kenangan: 'Inget-inget yang dulu', deep: 'Yang jarang ditanyain', masadepan: 'Rencana berdua', receh: 'Biar ketawa dulu', custom: 'Ditulis khusus buat kamu', simpan: 'Yang kalian simpen' };

export function initTalk({ sfx, bagi }) {
  const cards = allCards(), scr = $('#screen-talk');
  const fullCount = (c) => (c === 'semua' ? Object.values(TALK_CARDS).reduce((a, l) => a + l.length, 0) + cards.filter((x) => x.cat === 'custom').length : c === 'custom' ? cards.filter((x) => x.cat === 'custom').length : TALK_CARDS[c]?.length || 0);
  let cat = 'semua', deck = [], total = 0, drawn = 0, busy = false, locked = false, kartu = null;
  let sync = false; // Deep Talk Bareng: kartu yang ditarik dikirim ke HP pasangan juga
  let api = null, apiTunggu = false;

  const isi = (c) => (c === 'simpan' ? baca('simpan') : cards.filter((x) => c === 'semua' || x.cat === c));
  const nama = (c) => (c === 'semua' ? 'Campur semua' : c === 'simpan' ? 'Tersimpan' : fill(TALK_CATS[c].name));
  const IKON_TOPIK = { semua: 'cards', simpan: 'heart', ringan: 'sun', kenangan: 'camera', deep: 'moon-stars', masadepan: 'house-line', receh: 'smiley-wink', custom: 'envelope-simple' };
  const ikon = (c) => gambarIkon(IKON_TOPIK[c] || 'chat-circle-dots', '');
  const warna = (c) => (c === 'semua' ? 'var(--pink)' : c === 'simpan' ? '#ff6f8f' : TALK_CATS[c].color);

  // ---------- Api unggun 3D (js/layar3d.js), dimuat belakangan; tanpa itu langit malamnya tetap ada ----------
  function bingkai() {
    if (!api) return; const main = scr.classList.contains('main'), bg = $('#tk-bg').getBoundingClientRect();
    if (main) { const a = $('.tk-deck').getBoundingClientRect(), b = $('.tk-turn').getBoundingClientRect(), lega = b.top - a.bottom; api.bingkai('main', lega > 90 ? [a.bottom - bg.top + 4, bg.bottom - b.top + 2] : [bg.height * 0.3, 40]); }
    else api.bingkai('hero', [$('.tk-top').getBoundingClientRect().bottom - bg.top - 6, Math.max(0, bg.bottom - $('.tk-sheet').getBoundingClientRect().top) + 4]);
  }
  async function nyala() {
    if (api || apiTunggu || navigator.connection?.saveData) { bingkai(); return; } apiTunggu = true;
    try { const L = await import('./layar3d.js'); if (!scr.classList.contains('active')) return; const a = await L.unggun($('#tk-bg')); if (!scr.classList.contains('active')) { a?.destroy(); return; } api = a; bingkai(); if (kartu) api.giliran(siapa() === 'pasangan' ? 'f' : 'm'); }
    catch (e) { console.warn('api unggun 3D nggak jalan', e); } finally { apiTunggu = false; }
  }
  new ResizeObserver(() => { if (scr.classList.contains('active')) { fitQ(); bingkai(); } }).observe($('#tk-play'));

  // ---------- Halaman topik ----------
  function topik() {
    const lihat = new Set(baca('lihat')), simpanan = baca('simpan'), hari = kartuHariIni(), cats = Object.keys(TALK_CATS).filter((c) => cards.some((x) => x.cat === c));
    $('#tk-today').innerHTML = hari ? `<small>Kartu hari ini</small><b>${esc(fill(hari.q))}</b><span class="tk-buka">Buka kartunya</span>` : '';
    const kotak = (c, lebar) => {
      const list = isi(c), n = list.filter((x) => lihat.has(x.q)).length;
      return `<button type="button" class="tk-cat ${lebar ? 'lebar' : ''}" data-cat="${c}" style="--tc:${warna(c)}"><span class="tc-ic" aria-hidden="true">${ikon(c)}</span><span class="tc-tx"><b>${esc(nama(c))}</b><small>${c === 'semua' ? 'Kartunya diacak dari semua topik' : KET[c]}</small></span>
        ${c === 'simpan' ? `<em>${list.length}</em>` : `<span class="tc-pr"><i style="width:${list.length ? (n / list.length) * 100 : 0}%"></i></span><em>${trial() ? `${list.length} gratis` : `${n}/${list.length}`}</em>`}</button>`;
    };
    $('#talk-cats').innerHTML = kotak('semua', true) + cats.map((c) => kotak(c, false)).join('') + (simpanan.length ? kotak('simpan', cats.length % 2 === 0) : '');
  }
  function newDeck(ulang) {
    const semua = isi(cat), lihat = new Set(baca('lihat')), baru = semua.filter((x) => !lihat.has(x.q));
    if (cat !== 'simpan' && !trial() && baru.length && !ulang) { deck = shuffle([...baru]); drawn = semua.length - baru.length; } else { deck = shuffle([...semua]); drawn = 0; }
    total = semua.length;
  }
  function masuk() { scr.classList.add('main'); $('#tk-play').hidden = false; $('#tk-home').hidden = true; document.body.classList.add('tk-main'); window.scrollTo(0, 0); bingkai(); }
  function keluar() { scr.classList.remove('main'); $('#tk-play').hidden = true; $('#tk-home').hidden = false; document.body.classList.remove('tk-main'); kartu = null; $('#talk-card').classList.remove('flipped'); api?.giliran(null); topik(); bingkai(); }

  // ---------- Kartu ----------
  // Tulisan pertanyaan nyesuaiin ukuran kartu: mulai dari lebar kartu, dikecilin sampai semuanya muat (nggak kepotong)
  function fitQ() {
    const p = $('#talk-q'), front = p?.parentElement; if (!p || !front || !front.clientWidth) return;
    let size = Math.min(30, Math.max(17, front.clientWidth * 0.09)); p.style.fontSize = `${size}px`;
    for (let i = 0; i < 26 && front.scrollHeight > front.clientHeight + 1 && size > 13; i++) { size -= 1; p.style.fontSize = `${size}px`; }
  }
  let mulai = 0; // siapa yang jawab duluan: gantian tiap kartu
  const siapa = () => (mulai % 2 ? 'pengirim' : 'pasangan');
  const muka = (r) => { const f = getFace(r); return `<i>${f ? `<img src="${esc(f)}" alt="">` : getChars()[r].emoji}</i>`; };
  function draw() {
    if (busy) return;
    if (!deck.length && drawn > 0 && !locked) { if (trial()) { showLocked(); return; } habis(); return; }
    locked = false;
    if (!deck.length) newDeck(true);
    const card = deck.pop(); mulai++;
    show(card);
    if (sync) sendNet('talk', { card, mulai });
  }
  /** balik kartunya: dekati = isi kartu baru, dipasang pas kartunya lagi miring */
  function balik(pasang) {
    const el = $('#talk-card'), tadi = el.classList.contains('flipped'); busy = true; sfx('flip'); el.classList.toggle('pergi', tadi); el.classList.toggle('datang', !tadi);
    setTimeout(() => { pasang(el); el.classList.add('flipped'); fitQ(); el.classList.remove('pergi', 'datang'); void el.offsetWidth; el.classList.add('datang'); setTimeout(() => { busy = false; }, 180); }, tadi ? 230 : 0);
  }
  // Coba gratis: kartu yang kebuka udah habis → kartu "kebuka di versi kalian"
  function showLocked() {
    locked = true; kartu = null; const more = fullCount(cat) - isi(cat).length;
    balik((el) => { el.style.setProperty('--talk', 'var(--pink)'); $('#talk-cat').className = ''; $('#talk-cat').innerHTML = '🔒 Versi lengkap'; $('#talk-q').textContent = `Masih ada ${more} kartu lagi di topik ini, plus kartu yang kamu tulis sendiri.`; $('#talk-turn').innerHTML = '<span class="talk-buy" data-paket>Bikin versi kalian</span>'; $('#talk-next').textContent = 'Ulangi dari awal'; tombol(); });
  }
  function habis() {
    locked = true; kartu = null; api?.seneng(); sfx('win');
    balik((el) => { el.style.setProperty('--talk', warna(cat)); $('#talk-cat').className = 'ikon'; $('#talk-cat').innerHTML = ikon(cat); $('#talk-q').textContent = 'Kartu di topik ini udah habis. Kalian keren, nggak semua orang berani jawab semuanya!'; $('#talk-turn').innerHTML = ''; $('#talk-next').textContent = 'Kocok lagi'; tombol(); });
  }
  function tombol() { const ada = Boolean(kartu); $('#tk-save').disabled = $('#tk-share').disabled = !ada; const s = ada && baca('simpan').some((x) => x.q === kartu.q); $('#tk-save').classList.toggle('on', s); $('#tk-save').setAttribute('aria-pressed', s); }
  function show(card) {
    drawn++; bump('talkCards'); trackDaily('talk'); const l = baca('lihat'); if (!l.includes(card.q)) tulis('lihat', [...l, card.q]);
    if (!scr.classList.contains('main')) masuk();
    balik((el) => {
      const info = TALK_CATS[card.cat] || TALK_CATS.ringan, r = siapa(); kartu = card;
      el.style.setProperty('--talk', info.color); $('#talk-cat').className = cat === card.cat ? 'ikon' : ''; $('#talk-cat').innerHTML = cat === card.cat ? ikon(card.cat) : `${ikon(card.cat)} ${esc(fill(info.name))}`; $('#talk-q').textContent = fill(card.q);
      $('#talk-turn').innerHTML = `${muka(r)}<span><b>${esc(getNames()[r])}</b> jawab duluan</span>`;
      $('#talk-prog').style.width = `${Math.min(100, (drawn / Math.max(1, total)) * 100)}%`; $('#talk-left').textContent = sync ? `Bareng ${peerNet()?.name || ''}` : `${Math.min(drawn, total)}/${total}`;
      $('#tk-judul').textContent = nama(cat); $('#talk-next').textContent = 'Kartu berikutnya'; tombol(); api?.giliran(r === 'pasangan' ? 'f' : 'm');
    });
  }
  function buka(c, dulu) { cat = c; newDeck(); if (dulu) { deck = deck.filter((x) => x.q !== dulu.q); deck.push(dulu); } locked = false; masuk(); draw(); }

  $('#talk-cats').addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (b) { sfx('click'); buka(b.dataset.cat); } });
  $('#tk-today').addEventListener('click', () => { sfx('click'); buka('semua', kartuHariIni()); });
  $('#tk-back').addEventListener('click', () => { sfx('click'); keluar(); });
  $('#talk-next').addEventListener('click', draw);
  $('#tk-share').addEventListener('click', () => { if (kartu) { sfx('click'); bagi?.({ jenis: 'talk', teks: fill(kartu.q), topik: fill((TALK_CATS[kartu.cat] || TALK_CATS.ringan).name) }); } });
  $('#tk-save').addEventListener('click', () => { if (!kartu) return; const s = baca('simpan'), ada = s.some((x) => x.q === kartu.q); tulis('simpan', ada ? s.filter((x) => x.q !== kartu.q) : [...s, { cat: kartu.cat, q: kartu.q }]); sfx(ada ? 'click' : 'pop'); if (!ada) api?.seneng(); tombol(); });
  // kartunya bisa ditap atau digeser
  let geser = null; const kc = $('#talk-card');
  kc.addEventListener('pointerdown', (e) => { geser = { x: e.clientX, y: e.clientY }; });
  kc.addEventListener('click', (e) => { if (e.target.closest('[data-paket]')) return; geser = null; draw(); });
  kc.addEventListener('pointercancel', (e) => { if (geser && Math.abs(e.clientX - geser.x) > 40) draw(); geser = null; });

  onNet('talk', (d) => { if (!sync || !d.card || !TALK_CATS[d.card.cat]) return; if (d.mulai) mulai = d.mulai; else mulai++; deck = deck.filter((x) => x.q !== d.card.q); if (!total) newDeck(); locked = false; busy = false; show(d.card); });

  topik();
  return {
    setSync(v) { sync = v; scr.classList.toggle('synced', v); $('#tk-sub').textContent = v ? `Bareng ${peerNet()?.name || 'pasangan'}` : ''; },
    // Tiap buka layar ini: mulai dari halaman topik
    reset() { cat = 'semua'; total = 0; drawn = 0; keluar(); nyala(); },
    hariIni() { const h = kartuHariIni(); if (h) buka('semua', h); },
    tutup() { document.body.classList.remove('tk-main'); api?.destroy(); api = null; },
  };
}
