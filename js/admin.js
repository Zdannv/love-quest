// CMS Love Quest: pembeli login, lalu mengedit isi game miliknya (tabel `couples`).
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { CONFIG, DEFAULT_LETTERS } from './config.js';
import { LEVEL_MAP } from './level-map.js';
import { DUO_LEVELS, SEMUA_LEVEL, DUNIA_MAIN, DUO_NAMES, DUO_WORLDS, PER_WORLD, pakaiPaket, letterLevel, letterPath, msgPath, pesanLama } from './duo-levels.js';
import { ISI, KE, hargaNaikDari } from './paket.js';
import { TRACKS, createPlayer } from './music.js';
import { THEMES, DEFAULT_THEME, DEFAULT_CHARACTERS } from './themes.js';
import { esc } from './util.js';
import { track } from './track.js';
import { loadSite } from './site.js';
import { PESAN, pesanBawaan } from './pesan.js';
import { CONTOH_PESAN, CONTOH_SURAT, CONTOH_TANYA, QUIZ_IDEAS, suratLama } from './cms-ideas.js';
import { bukaContoh, bukaSurat, tandai } from './cms-lembar.js';
import { aturGaya, gayaRingkas } from './cms-surat.js';
import { pasangKarakter, pilihSiapa, siapaHtml, rupaCms, gambarKarakter } from './cms-karakter.js';
import { gayaSurat } from './surat.js';
import { ikon } from './ikon.js';
import { pesanMasuk, sibuk } from './masuk.js'; // ikon [data-ikon], tombol mata & kartu masuk
import { salinTombol } from './salin.js';
import { kunci, muatPin, renderPin, lepasProfil } from './cms-pin.js';
await loadSite();

const $ = (s) => document.querySelector(s);
const views = { login: $('#view-login'), create: $('#view-create'), editor: $('#view-editor'), forgot: $('#view-forgot'), newpass: $('#view-newpass') };
const status = $('#status');

function show(name) {
  Object.entries(views).forEach(([k, el]) => (el.hidden = k !== name));
  $('#btn-logout').hidden = ['login', 'forgot', 'newpass'].includes(name);
  $('#save-bar').hidden = name !== 'editor';
}
/** pesan di atas halaman; di halaman masuk munculnya di dalam kartunya */
function setStatus(text, jenis) {
  status.hidden = !text;
  status.textContent = text || '';
  pesanMasuk(text, jenis);
}
let toastTimer = 0;
/** aksi: [tulisan tombol, fungsi], misal ['Urungkan', () => …] */
function toast(text, aksi) {
  const el = $('#toast');
  el.textContent = text;
  if (aksi) { const b = document.createElement('button'); b.type = 'button'; b.textContent = aksi[0]; b.onclick = () => { el.classList.remove('show'); aksi[1](); }; el.appendChild(b); }
  el.classList.toggle('aksi', Boolean(aksi));
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), aksi ? 6000 : 3000);
}

// ?contoh = lihat editor tanpa login (nggak ada yang disimpan)
const PREVIEW = new URLSearchParams(location.search).has('contoh');
// Dibuka dari link reset password di email? (dicek sebelum Supabase sempat ngapus tanda di URL)
const RECOVERY = /type=recovery/.test(location.hash) || new URLSearchParams(location.search).has('reset');
const { url, anonKey } = CONFIG.cloud;
if (!PREVIEW && (!url || !anonKey)) {
  setStatus('CMS belum disambungkan: isi `cloud.url` dan `cloud.anonKey` di js/config.js dulu.');
  throw new Error('cloud config kosong');
}
const sb = PREVIEW ? null : createClient(url, anonKey);

// ---------- Data ----------
let couple = null;   // baris dari tabel couples
let lepas = { nama: false, muka: false }; // yang diganti pembelinya sendiri: nama / foto dari dalam game nggak dipakai lagi (js/cms-pin.js)
let content = null;  // salinan content yang sedang diedit
let dirty = false;

function defaultContent() {
  const copy = (v) => JSON.parse(JSON.stringify(v));
  const d = {
    names: { pasangan: '', pengirim: '' },
    messages: copy(CONFIG.messages),
    stageMessages: copy(CONFIG.stageMessages),
    bonusMessages: copy(CONFIG.bonusMessages),
    quiz: copy(CONFIG.quiz),
    finalLetter: CONFIG.finalLetter,
    letters: copy(CONFIG.letters),
    duoMessages: [],
    music: 'ceria',
    theme: DEFAULT_THEME,
    characters: { ...DEFAULT_CHARACTERS },
    suratGaya: {},
    photos: { icon: null, letter: null, bonus: LEVEL_MAP.map(() => null), faces: { pasangan: null, pengirim: null } },
    talkCustom: [],
    profiles: { pasangan: null, pengirim: null },
  };
  for (let i = 0; i < SEMUA_LEVEL.length; i++) setPath(d, msgPath(i), pesanBawaan(i)); // contoh pesan tiap level (js/pesan.js)
  return d;
}

// Isi yang belum ada (misal game dibuat sebelum ada fitur baru) pakai bawaan
function withDefaults(c) {
  const d = defaultContent();
  const out = { ...d, ...c };
  out.names = { ...d.names, ...(c.names || {}) };
  out.characters = { ...d.characters, ...(c.characters || {}) };
  // Daftar pesan/kuis/foto yang lebih pendek (game lama sebelum ada dunia baru) diisi pakai bawaan
  const fill = (def, got) => def.map((x, i) => got?.[i] ?? x);
  for (const key of ['messages', 'stageMessages', 'bonusMessages', 'quiz', 'letters', 'duoMessages']) out[key] = fill(d[key], c[key]);
  // Yang kosong / masih contoh versi lama ditampilin pakai contoh sekarang, sama kayak yang muncul di game (duoMsg)
  for (let i = 0; i < SEMUA_LEVEL.length; i++) { const t = getPath(out, msgPath(i)); if (!t?.trim() || pesanLama(t)) setPath(out, msgPath(i), pesanBawaan(i)); }
  out.photos = {
    ...d.photos, ...(c.photos || {}),
    bonus: fill(d.photos.bonus, c.photos?.bonus),
    faces: { ...d.photos.faces, ...(c.photos?.faces || {}) },
  };
  out.talkCustom = Array.isArray(c.talkCustom) ? c.talkCustom : [];
  out.profiles = { ...d.profiles, ...(c.profiles || {}) };
  out.suratGaya = { ...(c.suratGaya || {}) }; // gaya tiap surat (js/surat.js)
  return out;
}

function randomSlug() {
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
}
function setPath(obj, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  const target = keys.reduce((o, k) => o[k], obj);
  target[last] = value;
}

let autoSaveTimer = 0;
function markDirty(on = true) {
  dirty = on;
  $('#save-bar').classList.toggle('dirty', on);
  $('#save-state').textContent = on ? 'Menyimpan sebentar lagi…' : 'Tersimpan';
  clearTimeout(autoSaveTimer);
  // Simpan otomatis 1 detik setelah berhenti ngedit, biar nggak ada yang hilang
  if (on) autoSaveTimer = setTimeout(() => save(null), 1000);
  if (on) updateProgress();
}

// ---------- Paket pembeli (isi tiap paket: js/paket.js) ----------
const paket = () => ISI[couple?.plan] || ISI.custom;
const punya = (fitur) => paket().fitur.includes(fitur);
const jmlSurat = () => Math.floor(paket().level / 12);
const bolehMuka = () => couple.plan !== 'basic', bolehKuis = () => !paket().game;
const SEMBUNYI = { letter: () => !jmlSurat(), quiz: () => !bolehKuis(), pin: () => !kunci, profile: () => Boolean(kunci) && (Boolean(kunci.pin) || !(content.profiles?.pasangan && content.profiles?.pengirim)) }; // udah ada PIN: tanggal lahir nggak dipakai lagi

// ---------- Kelengkapan isi game (kartu atas) ----------
const changed = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
/** udah ditulis / dipilih sendiri? (bukan contoh bawaan) */
const pesanku = (i) => { const t = getPath(content, msgPath(i)); return Boolean(t?.trim()) && t !== pesanBawaan(i); };
const suratku = (wi) => { const t = getPath(content, letterPath(wi)); return Boolean(t?.trim()) && t !== DEFAULT_LETTERS[wi] && !suratLama(t); };
function updateProgress() {
  if (!content || !$('#dash-todo')) return;
  const nm = content.names || {}, f = content.photos?.faces || {};
  const surat = [...Array(jmlSurat()).keys()].filter(suratku).length, own = DUO_LEVELS.filter((L) => pesanku(L.idx)).length;
  const quizOwn = content.quiz.filter((q, i) => changed(q, CONFIG.quiz[i])).length;
  const STEPS = [
    { sec: 'names', t: 'Nama', ok: !!(nm.pasangan?.trim() && nm.pengirim?.trim()) },
    { sec: 'chars', t: 'Karakter', ok: !!content.siapa },
    { sec: 'photos', t: 'Foto', ok: !!(content.photos?.letter || f.pasangan || f.pengirim) },
    { sec: 'pin', t: 'PIN', ok: Boolean(kunci?.pin) },
    { sec: 'profile', t: 'Tanggal lahir', ok: !!(content.profiles?.pasangan && content.profiles?.pengirim) },
    { sec: 'messages', t: 'Pesan', n: `${own}/${DUO_LEVELS.length}`, ok: own >= Math.min(5, DUO_LEVELS.length) },
    { sec: 'letter', t: 'Surat', n: `${surat}/${jmlSurat()}`, ok: surat > 0 },
    { sec: 'quiz', t: 'Kuis', ok: quizOwn > 0 },
  ].filter((x) => !SEMBUNYI[x.sec]?.());
  const done = STEPS.filter((x) => x.ok).length, pct = Math.round((done / STEPS.length) * 100);
  $('#dash-pct').textContent = `${pct}%`;
  $('#dash-bar').style.width = `${pct}%`;
  $('#dash-txt').textContent = done === STEPS.length ? 'Semua udah keisi. ' + (kunci?.pin ? 'Tinggal kirim link & PIN-nya!' : 'Tinggal kirim link-nya!') : 'Tap yang belum, langsung ke bagiannya.';
  $('#dash-todo').innerHTML = STEPS.map((x) => `<li><button type="button" class="${x.ok ? 'ok' : ''}" data-go-sec="${x.sec}">${x.ok ? ikon('check-circle', '') : '<i></i>'}${esc(x.t)}${x.n ? ` <small>${x.n}</small>` : ''}</button></li>`).join('');
  $('#dash-hi').textContent = nm.pengirim?.trim() ? `Hai, ${nm.pengirim.trim()}!` : 'Hai!';
  // tanda kecil di judul tiap bagian
  const state = Object.fromEntries(STEPS.map((x) => [x.sec, x]));
  document.querySelectorAll('.sec-state').forEach((el) => {
    const x = state[el.dataset.state] || { ok: el.dataset.state === 'talk' && content.talkCustom.length ? true : null };
    el.className = `sec-state ${x.ok === true ? 'ok' : x.ok === false ? 'todo' : 'opt'}`;
    el.textContent = x.n || (x.ok === true ? 'Udah' : x.ok === false ? 'Belum' : 'Opsional');
  });
  document.querySelectorAll('[data-tab-n]').forEach((el) => { const [k, wi] = el.dataset.tabN.split('.'), n = k === 'msg' ? DUO_LEVELS.filter((L) => L.world === +wi && pesanku(L.idx)).length : suratku(+wi) ? 1 : 0; el.textContent = n ? (k === 'msg' ? n : '') : ''; el.classList.toggle('ada', n > 0); });
}
/** nama & muka kalian di seluruh halaman (kartu atas, judul foto, tombol sisip nama) */
const namaOf = (r) => content?.names?.[r]?.trim() || (r === 'pasangan' ? 'pasanganmu' : 'kamu');
function refreshNama() {
  document.querySelectorAll('[data-nama]').forEach((el) => { el.textContent = namaOf(el.dataset.nama); });
  document.querySelectorAll('[data-muka]').forEach((el) => { el.innerHTML = karakter(el.dataset.muka); });
}
const karakter = (r) => { const f = bolehMuka() && content.photos.faces[r]; return `<img src="${gambarKarakter(rupaCms(content)[r])}" alt="">${f ? `<i style="background-image:url('${esc(f)}')"></i>` : '<i class="senyum"></i>'}`; };
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go-sec]'); if (!b) return;
  const d = document.querySelector(`details[data-sec="${b.dataset.goSec}"]`); if (!d) return;
  d.open = true;
  d.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

// Ikon garis kecil (pengganti emoji di tampilan CMS)
const svg = (d) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  lock: svg('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  play: svg('<path d="M7 5v14l12-7z" fill="currentColor"/>'),
  stop: svg('<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  user: svg('<circle cx="12" cy="9" r="4"/><path d="M4.5 20c1-3.6 4-5.5 7.5-5.5s6.5 1.9 7.5 5.5"/>'),
  eye: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  eyeOff: svg('<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'),
};

// ---------- Paket & masa aktif ----------
const fmtDate = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const todayWib = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());

function renderSubscription() {
  const panel = $('#sub-panel');
  const planName = couple.plan === 'basic' ? 'Love Quest' : `Paket ${paket().nama}`;
  if (!couple.paid_until) {
    // Gratis / sekali bayar: akses selamanya
    panel.className = `panel sub-panel ${KE[couple.plan]?.length ? 'naik' : ''}`;
    panel.innerHTML = `
      <div><div class="muted small">${esc(planName)}</div><b><span class="dot ok"></span>Aktif selamanya</b></div>
      <div class="row">${upgradeBtns()}</div>`;
    panel.hidden = !couple.active;
    return;
  }
  const daysLeft = Math.round((new Date(`${couple.paid_until}T00:00:00Z`) - new Date(`${todayWib()}T00:00:00Z`)) / 864e5);
  const expired = !couple.active || daysLeft < 0;
  const trial = couple.plan === 'basic' && !couple.note && daysLeft <= 3 && Date.now() - new Date(couple.created_at) < 4 * 864e5;
  const text = `Halo! Aku mau ${expired || trial ? 'bayar' : 'perpanjang'} Love Quest 💖\nKode game: ${couple.slug}\nEmail: ${couple.owner_email || '-'}`;
  const wa = CONFIG.whatsapp ? `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}` : '';
  panel.className = `panel sub-panel ${expired ? 'expired' : daysLeft <= 3 ? 'soon' : ''}`;
  panel.innerHTML = `
    <div>
      <div class="muted small">${esc(planName)}${trial ? ' · masa coba' : ''}</div>
      <b>${expired
        ? '<span class="dot bad"></span>Masa aktif habis, game-nya nggak bisa dibuka pasanganmu'
        : `<span class="dot ${daysLeft <= 3 ? 'warn' : 'ok'}"></span>Aktif sampai ${fmtDate(couple.paid_until)}${daysLeft <= 3 ? ` (${daysLeft === 0 ? 'hari ini terakhir' : `${daysLeft} hari lagi`})` : ''}`}</b>
    </div>
    ${wa ? `<a class="btn small-btn" href="${esc(wa)}" target="_blank" rel="noopener">${expired || trial ? 'Bayar via WhatsApp' : 'Perpanjang'}</a>` : ''}`;
  panel.hidden = false;
}

// ---------- Render editor ----------
function renderEditor() {
  pakaiPaket(ISI[couple.plan] ? couple.plan : 'custom');
  Object.entries(SEMBUNYI).forEach(([sec, f]) => { const d = document.querySelector(`details[data-sec="${sec}"]`); if (d) d.hidden = f(); });
  renderSubscription();
  // Server lokal nggak kenal /c/<kode> (itu diatur vercel.json), jadi pakai ?c= kalau lagi tes lokal
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const link = local ? `${location.origin}/?c=${couple.slug}` : `${location.origin}/c/${couple.slug}`;
  $('#game-link').textContent = link;
  $('#game-link').href = link;
  $('#btn-open').href = link;
  $('#btn-wa').href = `https://wa.me/?text=${encodeURIComponent(`Ada kado buat kamu 🎁💖 Buka ya: ${link}${kunci?.pin ? '\n\nPIN-nya tanya aku ya 😉' : ''}`)}`; // PIN-nya sengaja nggak ikut: kalau chat-nya keforward, orang lain tetap nggak bisa buka

  // Semua input berlabel data-path langsung terhubung ke `content`
  document.querySelectorAll('#view-editor [data-path]').forEach((el) => { el.value = getPath(content, el.dataset.path) ?? ''; });

  refreshNama(); renderPin();
  $('#talk-contoh').hidden = !punya('tanya');
  $('#talk-custom').value = content.talkCustom.join('\n'); $('#talk-custom').disabled = !punya('tanya'); $('#talk-kunci').innerHTML = punya('tanya') ? '' : upsellNote('Pertanyaan Deep Talk sendiri', 'custom');
  renderBirthdays();
  renderMusic();
  renderLook();
  renderKarakter();
  renderPhotos();
  renderLetters();
  renderMessages();
  renderQuiz();
  updateProgress();
  mulaiAwal();
}

// ---------- Panduan singkat pas pertama kali masuk CMS ----------
const TOUR = [
  ['users', 'Mulai dari nama & foto', 'Muka kalian langsung jadi karakter di game-nya.'],
  ['envelope-simple', 'Tulis pesan & surat', 'Bingung mulai dari mana? Tap "Pilih contoh", terus ubah dikit biar kamu banget.'],
  ['eye', 'Cek, terus kirim', 'Tap "Lihat hasilnya" buat ngecek. Udah pas? Kirim link & PIN-nya. Semua kesimpen otomatis.'],
];
function maybeTour(force = false) {
  const key = `lq-cms-tour-${couple?.slug || 'contoh'}`;
  try { if (!force && localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch { if (!force) return; }
  let i = 0;
  const el = document.createElement('div');
  el.className = 'tour';
  const paint = () => {
    const [ic, t, d] = TOUR[i];
    el.innerHTML = `<div class="tour-card"><span class="tour-ic">${ikon(ic, '')}</span><small>Langkah ${i + 1} dari ${TOUR.length}</small><h3>${t}</h3><p>${d}</p>
      <div class="tour-dots">${TOUR.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="tour-act"><button type="button" class="link-btn" data-t="skip">Lewati</button><button type="button" class="btn small-btn" data-t="next">${i === TOUR.length - 1 ? 'Mulai ngisi' : 'Lanjut'}</button></div></div>`;
  };
  paint();
  el.addEventListener('click', (e) => {
    const a = e.target.closest('[data-t]')?.dataset.t; if (!a) return;
    if (a === 'next' && i < TOUR.length - 1) { i++; paint(); return; }
    el.remove();
  });
  document.body.appendChild(el);
}
document.addEventListener('click', (e) => { if (e.target.closest('#btn-tour')) maybeTour(true); });

// ---------- Karakter kalian ----------
const ctxKarakter = (x = {}) => ({
  isi: () => content, hewan: ISI[couple.plan]?.karakter || ['kelinci', 'beruang', 'kucing', 'anjing'], nama: namaOf, karakter,
  berubah: () => { refreshNama(); if (jmlSurat()) renderLetters(); updateProgress(); markDirty(); }, ...x,
});
const renderKarakter = () => pasangKarakter($('#kr-editor'), ctxKarakter());
/** pertama kali masuk: kamu cowok / cewek → karakternya → panduan singkat. Yang udah milih di halaman bayar langsung ke karakternya */
function mulaiAwal() {
  try { if (localStorage.getItem(`lq-cms-tour-${couple?.slug || 'contoh'}`)) return; } catch { return; }
  if (content.siapa) { maybeTour(); return; }
  let titip = null; try { titip = localStorage.getItem('lq-siapa'); } catch {}
  const el = document.createElement('div'); el.className = 'tour';
  const kartu = () => {
    el.innerHTML = `<div class="tour-card awal"><h3>Pilih karakter kalian</h3><p>Ini yang main di semua game. Bisa diganti lagi kapan aja.</p><div class="awal-isi"></div><button type="button" class="btn" data-lanjut>Lanjut</button></div>`;
    pasangKarakter(el.querySelector('.awal-isi'), ctxKarakter({ siapa: false }));
  };
  const pilih = (s) => { pilihSiapa(content, s); ctxKarakter().berubah(); renderKarakter(); kartu(); };
  el.addEventListener('click', (e) => { const s = e.target.closest('.awal.satu [data-siapa]'); if (s) pilih(s.dataset.siapa); else if (e.target.closest('[data-lanjut]')) { el.remove(); renderKarakter(); maybeTour(); } });
  if (['cowok', 'cewek'].includes(titip)) pilih(titip);
  else el.innerHTML = `<div class="tour-card awal satu"><h3>Kamu yang mana?</h3><p>Biar karakternya nggak ketuker.</p>${siapaHtml(content)}</div>`;
  document.body.appendChild(el);
}

// Pesan, surat & kuis dibagi pakai tab, biar halamannya nggak kepanjangan
const worldOpen = { msg: 0, letter: 0, quiz: 0 };
const NAMA_TAB = { msg: (wi) => `Level ${wi * PER_WORLD + 1}–${(wi + 1) * PER_WORLD}`, letter: (wi) => `Surat ${wi + 1}`, quiz: (wi) => `Kuis ${wi + 1}` };
const worldTabs = (kind) => `<div class="world-tabs" role="tablist" data-tabs="${kind}">
  ${(kind === 'quiz' ? LEVEL_MAP : DUO_WORLDS.slice(0, kind === 'letter' ? jmlSurat() : DUNIA_MAIN)).map((w, wi) => `<button type="button" role="tab" data-world-tab="${wi}" aria-selected="${wi === worldOpen[kind]}">${NAMA_TAB[kind](wi)}${kind === 'quiz' ? '' : `<i data-tab-n="${kind}.${wi}"></i>`}</button>`).join('')}</div>`;
document.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-world-tab]');
  if (!tab) return;
  const box = tab.closest('[data-tabs]');
  const wi = +tab.dataset.worldTab;
  worldOpen[box.dataset.tabs] = wi;
  box.querySelectorAll('[data-world-tab]').forEach((b) => b.setAttribute('aria-selected', String(b === tab)));
  box.parentElement.querySelectorAll('.world-block').forEach((b) => { b.hidden = +b.dataset.world !== wi; });
  box.scrollTo({ left: tab.offsetLeft - (box.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
});

// Tombol nyisipin nama: di teksnya jadi {pasangan} / {pengirim}, di game otomatis jadi nama kalian
const sisipNama = () => `<span class="sisip"><small>Sebut nama</small>${['pasangan', 'pengirim'].map((r) => `<button type="button" data-sisip="{${r}}" data-nama="${r}">${esc(namaOf(r))}</button>`).join('')}</span>`;
const cap = (punyaku) => `<em class="cap ${punyaku ? 'ok' : ''}">${punyaku ? 'Punyamu' : 'Contoh'}</em>`;
const segarkan = (item, ok) => { const c = item?.querySelector('.cap'); if (c) c.outerHTML = cap(ok); };

// Pesan yang muncul tiap level beres
function renderMessages() {
  $('#message-list').innerHTML = (DUO_LEVELS.length < SEMUA_LEVEL.length ? upsellNote(`Pesan level ${DUO_LEVELS.length + 1}–${KE[couple.plan][0] === 'normal' ? 60 : 120}`) : '') + (DUNIA_MAIN > 1 ? worldTabs('msg') : '') + DUO_WORLDS.slice(0, DUNIA_MAIN).map((w, wi) => `
    <div class="world-block" data-world="${wi}" ${wi === worldOpen.msg ? '' : 'hidden'}>
      ${DUO_LEVELS.filter((D) => D.world === wi).map((D) => {
        const path = msgPath(D.idx), txt = getPath(content, path) ?? '';
        return `
        <div class="msg-item" data-idx="${D.idx}">
          <div class="msg-top"><label for="msg-${path}"><em>Level ${D.num}</em> ${esc(DUO_NAMES[D.type])}</label>${cap(pesanku(D.idx))}</div>
          <textarea id="msg-${path}" rows="2" data-path="${path}">${esc(txt)}</textarea>
          <small class="msg-prev" aria-live="polite">${esc(previewText(txt))}</small>
          <div class="msg-alat"><button type="button" class="alat" data-contoh-msg>${ikon('lightbulb', '')}Pilih contoh</button><button type="button" class="alat bulat" data-acak-msg aria-label="Ganti acak">${ikon('arrows-clockwise', '')}</button>${sisipNama()}</div>
        </div>`;
      }).join('')}
    </div>`).join('');
}
// Surat rahasia: satu tiap 12 level
function renderLetters() {
  $('#letter-list').innerHTML = (jmlSurat() && jmlSurat() < DUO_WORLDS.length ? upsellNote(`Surat ${jmlSurat() + 1}–${DUO_WORLDS.length}`) : '') + worldTabs('letter') + DUO_WORLDS.slice(0, jmlSurat()).map((w, wi) => `
    <div class="world-block" data-world="${wi}" ${wi === worldOpen.letter ? '' : 'hidden'}>
      <div class="letter-item" data-surat="${wi}">
        <div class="msg-top"><label for="srt-${wi}"><em>Surat ${wi + 1}</em> Kebuka setelah level ${letterLevel(wi)}</label>${cap(suratku(wi))}</div>
        <textarea id="srt-${wi}" data-path="${letterPath(wi)}" rows="12">${esc(getPath(content, letterPath(wi)) ?? '')}</textarea>
        <div class="msg-alat"><button type="button" class="alat" data-contoh-surat>${ikon('lightbulb', '')}Pilih contoh</button><button type="button" class="alat" data-lihat-surat>${ikon('eye', '')}Lihat hasilnya</button>${sisipNama()}</div>
        ${gayaRingkas(wi, content.suratGaya, namaOf('pasangan'), namaOf('pengirim'))}
      </div>
    </div>`).join('');
}

// {pasangan} / {pengirim} diganti nama beneran, biar kebayang muncul di game kayak apa
const isiNama = (t) => { const n = content?.names || {}; return String(t).replaceAll('{pasangan}', n.pasangan || CONFIG.defaultNames.pasangan).replaceAll('{pengirim}', n.pengirim || CONFIG.defaultNames.pengirim).replaceAll('{karakter2}', '🐻').replaceAll('{karakter}', '🐰'); };
const previewText = (t) => (/\{(pasangan|pengirim|karakter2?)\}/.test(t || '') ? `Di game: ${isiNama(t)}` : t?.trim() ? '' : 'Kosong, nanti pakai contoh');
function refreshPreviews() {
  document.querySelectorAll('.msg-item textarea[data-path]').forEach((ta) => { ta.parentElement.querySelector('.msg-prev').textContent = previewText(ta.value); });
}
/** pasang teks ke kotaknya; ada tombol Urungkan. [kurung siku] pertama langsung kesorot buat diganti */
function pasangTeks(ta, teks, pesan) {
  const lama = ta.value, isi = (t) => { ta.value = t; ta.dispatchEvent(new Event('input', { bubbles: true })); ta.classList.remove('flash'); void ta.offsetWidth; ta.classList.add('flash'); };
  isi(teks);
  const a = teks.indexOf('['), z = teks.indexOf(']', a);
  if (a >= 0 && z > a) setTimeout(() => { ta.focus(); ta.setSelectionRange(a, z + 1); }, 60);
  toast(a >= 0 ? 'Ganti yang di [kurung] pakai cerita kalian' : pesan, ['Urungkan', () => isi(lama)]);
}
// Tombol nama jangan sampai ngambil fokus dari kotak teksnya
document.addEventListener('pointerdown', (e) => { if (e.target.closest('[data-sisip]')) e.preventDefault(); });
document.addEventListener('click', (e) => {
  const item = e.target.closest('.msg-item, .letter-item'), ta = item?.querySelector('textarea'), kena = (x) => e.target.closest(`[data-${x}]`);
  if (item && kena('sisip')) {
    const k = kena('sisip').dataset.sisip, a = document.activeElement === ta ? ta.selectionStart : ta.value.length, z = document.activeElement === ta ? ta.selectionEnd : a;
    const depan = a && !/\s$/.test(ta.value.slice(0, a)) ? ' ' : '';
    ta.setRangeText(depan + k, a, z, 'end'); ta.focus(); ta.dispatchEvent(new Event('input', { bubbles: true }));
  } else if (item && kena('contoh-msg')) {
    bukaContoh({ judul: `Pesan level ${+item.dataset.idx + 1}`, sub: 'Tap buat masang. Bisa diubah lagi kok.', kategori: CONTOH_PESAN, kartu: (t) => `<span>${tandai(isiNama(t))}</span>`, dipakai: (t) => t === ta.value, buka: kategoriAkhir, pilih: (t, k) => { kategoriAkhir = k; pasangTeks(ta, t, 'Kepasang!'); } });
  } else if (item && kena('acak-msg')) {
    const semua = Object.values(PESAN).flat().filter((t) => t !== ta.value);
    pasangTeks(ta, semua[Math.floor(Math.random() * semua.length)], 'Udah diganti');
  } else if (item && kena('contoh-surat')) {
    const lihat = (x) => tampilSurat(x.isi, +item.dataset.surat, { judul: x.judul, mundur: daftar, pakai: () => pasangTeks(ta, x.isi, 'Suratnya kepasang!') });
    let kat = null;
    const daftar = () => bukaContoh({ judul: `Surat ${+item.dataset.surat + 1}`, sub: 'Tap buat baca dulu', kategori: CONTOH_SURAT, buka: kat, kelas: 'daftar-surat', dipakai: (x) => x.isi === ta.value, kartu: (x) => `<span><b>${esc(x.judul)}</b><small>${tandai(isiNama(x.isi.split('\n\n').slice(1).join(' ').slice(0, 110)))}…</small></span>`, pilih: (x, k) => { kat = k; lihat(x); return false; } });
    daftar();
  } else if (item && kena('lihat-surat')) tampilSurat(ta.value || DEFAULT_LETTERS[+item.dataset.surat], +item.dataset.surat, { judul: `Surat ${+item.dataset.surat + 1}`, amplop: true });
  else if (item && kena('gaya-surat')) bukaGaya(+item.dataset.surat, item);
  const q = e.target.closest('[data-contoh-kuis]');
  if (q) {
    const [wi, qi] = q.dataset.contohKuis.split('.').map(Number);
    bukaContoh({ judul: `Kuis ${wi + 1}, soal ${qi + 1}`, sub: 'Tap buat masang. Bisa diubah lagi kok.', kategori: { Kuis: QUIZ_IDEAS }, dipakai: (x) => x.q === content.quiz[wi][qi]?.q, kartu: (x) => `<span><b>${esc(isiNama(x.q))}</b><small>${x.options.map((o) => esc(isiNama(o))).join(' · ')}</small></span>`, pilih: (x) => {
      const lama = content.quiz[wi][qi], isi = (v) => { content.quiz[wi][qi] = v; renderQuiz(); markDirty(); };
      isi({ ...lama, q: x.q, options: [...x.options], answer: x.answer, yes: x.yes }); toast('Kepasang!', ['Urungkan', () => isi(lama)]);
    } });
  }
  if (e.target.closest('#talk-contoh')) {
    const kotak = $('#talk-custom'), tulis = (l) => { kotak.value = l.join('\n'); kotak.dispatchEvent(new Event('input', { bubbles: true })); }, baris = () => kotak.value.split('\n').map((x) => x.trim()).filter(Boolean);
    bukaContoh({ judul: 'Contoh pertanyaan', sub: 'Tap yang kamu mau, bisa lebih dari satu', kategori: CONTOH_TANYA, banyak: true, kartu: (t) => `<span>${esc(t)}</span>`, dipakai: (t) => baris().includes(t), pilih: (t) => tulis(baris().includes(t) ? baris().filter((x) => x !== t) : [...baris(), t]) });
  }
});
let kategoriAkhir = null; // kategori yang terakhir dibuka, biar nggak milih ulang tiap level
const namaSurat = () => ({ nama: content.names.pasangan || CONFIG.defaultNames.pasangan, dari: content.names.pengirim || CONFIG.defaultNames.pengirim });
const tampilSurat = (isi, wi, o) => bukaSurat({ isi: isiNama(isi), foto: content.photos.letter, gaya: gayaSurat(wi, content.suratGaya), no: `Surat ${wi + 1} dari ${jmlSurat()}`, ...namaSurat(), ...o });
/** lembar gaya surat: kertas, amplop, tulisan, stiker, foto, pesan rahasia */
function bukaGaya(wi, item) {
  const teks = () => item.querySelector('textarea').value || DEFAULT_LETTERS[wi];
  aturGaya({
    wi, ...namaSurat(), tandai, isi: () => isiNama(teks()), foto: () => content.photos.letter, semua: () => content.suratGaya,
    simpan: (v) => {
      const lama = content.suratGaya[wi]?.foto; content.suratGaya[wi] = { ...content.suratGaya[wi], ...v };
      if ('foto' in v && lama && lama !== v.foto && !PREVIEW) { const p = storagePath(lama); if (p) sb.storage.from('photos').remove([p]); }
      const k = item.querySelector('.srt-gaya'); if (k) k.outerHTML = gayaRingkas(wi, content.suratGaya, namaOf('pasangan'), namaOf('pengirim')); markDirty();
    },
    unggah: async (f) => { try { return await unggahFoto(f, 900); } catch (err) { console.error(err); toast('Fotonya gagal di-upload, coba lagi ya'); return null; } },
    coba: (mundur) => tampilSurat(teks(), wi, { judul: `Surat ${wi + 1}`, amplop: true, mundur }),
  });
}

function renderQuiz() {
  $('#quiz-list').innerHTML = worldTabs('quiz') + content.quiz.map((qs, wi) => `
    <div class="world-block" data-world="${wi}" ${wi === worldOpen.quiz ? '' : 'hidden'}>
      ${qs.map((q, qi) => `
        <div class="quiz-item">
          <div class="msg-top"><b class="q-num">Soal ${qi + 1}</b><button type="button" class="alat" data-contoh-kuis="${wi}.${qi}">${ikon('lightbulb', '')}Pilih contoh</button></div>
          <label class="q-label">Pertanyaan<input data-path="quiz.${wi}.${qi}.q" value="${esc(q.q)}"></label>
          <div class="opts">
            ${q.options.map((o, oi) => `<label>Pilihan ${'ABCD'[oi]}<input data-path="quiz.${wi}.${qi}.options.${oi}" value="${esc(o)}"></label>`).join('')}
          </div>
          <label>Jawaban benar
            <select data-path="quiz.${wi}.${qi}.answer" data-number>
              <option value="-1" ${q.answer === -1 ? 'selected' : ''}>Semua benar</option>
              ${[0, 1, 2, 3].map((i) => `<option value="${i}" ${q.answer === i ? 'selected' : ''}>${'ABCD'[i]}</option>`).join('')}
            </select>
          </label>
          <label>Balasan kalau benar<input data-path="quiz.${wi}.${qi}.yes" value="${esc(q.yes || '')}" placeholder="Benar! 💖"></label>
        </div>`).join('')}
    </div>`).join('');
}

// ---------- Lagu ----------
let previewCtx = null;
const preview = createPlayer(
  () => (previewCtx ||= new (window.AudioContext || window.webkitAudioContext)()),
  () => previewCtx.destination,
);
let previewing = null;

function renderMusic() {
  const opts = [...Object.entries(TRACKS).map(([id, t]) => [id, t.name]), ['off', 'Tanpa lagu']];
  $('#music-list').innerHTML = (isCustom() ? '' : upsellNote('Pilihan lagu')) + opts.map(([id, name]) => `
    <label class="music-opt ${isCustom() ? '' : 'locked'}">
      <input type="radio" name="music" value="${id}" ${content.music === id ? 'checked' : ''} ${isCustom() ? '' : 'disabled'}>
      <span>${esc(name)}</span>
      ${id === 'off' ? '' : `<button class="play-btn ${previewing === id ? 'on' : ''}" type="button" data-preview="${id}" aria-label="${previewing === id ? 'Stop' : 'Dengerin'}">${previewing === id ? ICON.stop : ICON.play}</button>`}
    </label>`).join('');
}

$('#music-list').addEventListener('change', (e) => {
  if (e.target.name !== 'music') return;
  content.music = e.target.value;
  markDirty();
});
$('#music-list').addEventListener('click', (e) => {
  const b = e.target.closest('[data-preview]');
  if (!b) return;
  e.preventDefault();
  if (previewing === b.dataset.preview) { preview.stop(); previewing = null; }
  else { preview.play(b.dataset.preview); previewing = b.dataset.preview; }
  renderMusic();
});

// ---------- Fitur paket Premium (tema, karakter, muka, lagu) ----------
const isCustom = () => punya('tema');
// Tombol naik paket: bayar otomatis (kalau Midtrans aktif), kalau nggak lewat WhatsApp
const harga = (ke) => `Rp${hargaNaikDari(couple.plan, ke).toLocaleString('id-ID')}`;
function upgradeBtn(ke = 'custom') {
  if (CONFIG.checkout?.enabled) return `<button type="button" class="btn small-btn ${ke === 'normal' ? 'ghost' : ''}" data-upgrade="${ke}">${ISI[ke].nama} ${harga(ke)}</button>`;
  const url = CONFIG.whatsapp ? `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(`Halo! Aku mau naik ke Love Quest ${ISI[ke].nama} 💖\nKode game: ${couple.slug}\nEmail: ${couple.owner_email || '-'}`)}` : '';
  return url ? `<a class="btn small-btn" href="${esc(url)}" target="_blank" rel="noopener">${ISI[ke].nama} via WhatsApp</a>` : '';
}
const upgradeBtns = () => (KE[couple.plan] || []).map(upgradeBtn).join('');
/** min = paket paling murah yang ngebuka ini */
function upsellNote(what, min) {
  const ke = min || KE[couple.plan]?.[0] || 'custom';
  return `<div class="locked-note">${ICON.lock}<span>${what} ada di paket <b>${ISI[ke].nama}</b>.</span>
    ${upgradeBtn(ke)}</div>`;
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-upgrade]'); if (!b) return;
  track('upgrade_click');
  if (PREVIEW) { toast('Mode contoh: upgrade nggak bisa dicoba di sini'); return; }
  if (dirty) await save(null);
  const teks = b.textContent; b.disabled = true; b.textContent = 'Nyiapin pembayaran…';
  try {
    const { data: { session } } = await sb.auth.getSession();
    const res = await fetch(`${url.replace(/\/$/, '')}/functions/v1/${CONFIG.checkout?.fn || 'checkout'}`, {
      method: 'POST', headers: { apikey: anonKey, Authorization: `Bearer ${session?.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'upgrade', ke: b.dataset.upgrade }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.redirect_url) throw new Error(d.error || `Error ${res.status}`);
    location.href = d.redirect_url;
  } catch (x) { toast(x.message); b.disabled = false; b.textContent = teks; }
});

function renderLook() {
  const isCustom = punya('tema');
  $('#look-editor').innerHTML = `
    ${isCustom ? '' : upsellNote('Ganti tema')}
    <fieldset class="look-fields" ${isCustom ? '' : 'disabled'}>
      <div class="tm-daftar">
        ${Object.entries(THEMES).map(([id, t]) => `<button type="button" class="tm ${content.theme === id ? 'on' : ''}" data-theme-id="${id}" aria-pressed="${content.theme === id}" style="--c:${t.vars['--pink']};--cd:${t.vars['--pink-deep']};--cs:${t.vars['--pink-soft']};--cb:${t.vars['--bg1']}"><i><u></u><u></u><s></s></i><span>${esc(t.name)}</span></button>`).join('')}
      </div>
    </fieldset>`;
}
$('#look-editor').addEventListener('click', (e) => {
  const b = e.target.closest('[data-theme-id]');
  if (!b || b.closest('fieldset')?.disabled) return;
  content.theme = b.dataset.themeId;
  renderLook();
  markDirty();
});
// ---------- Foto ----------
// Tiap foto: dipakai buat apa, contoh hasilnya, sama tips singkat. min = paket termurah yang ngebuka
const adaGame = (...id) => !paket().game || id.some((x) => paket().game.includes(x));
const paketFoto = { muka: () => (bolehMuka() ? null : KE[couple.plan][0]), surat: () => (jmlSurat() ? null : 'normal'), kenangan: () => (adaGame('puzzle', 'memory') ? null : 'custom') };
const judulMuka = (r) => `Muka <span data-nama="${r}">${esc(namaOf(r))}</span>`;
const PHOTO_SLOTS = [
  { key: 'faces.pasangan', jenis: 'muka', role: 'pasangan', judul: () => judulMuka('pasangan'), buat: () => (kunci?.muka && content.photos.faces.pasangan === kunci.muka ? `Ini foto yang dipasang sendiri sama ${esc(namaOf('pasangan'))} dari game.` : 'Jadi muka karakternya di semua game, Home, dan kamar pet.'), tips: 'Foto dekat, mukanya di tengah' },
  { key: 'faces.pengirim', jenis: 'muka', role: 'pengirim', judul: () => judulMuka('pengirim'), buat: 'Jadi muka karakter kamu, tempatnya sama.', tips: 'Foto dekat, mukanya di tengah' },
  { key: 'letter', jenis: 'surat', judul: () => 'Foto berdua', buat: () => `Ditempel di tiap surat rahasia${adaGame('puzzle') ? ', sama jadi gambar di Puzzle Bareng' : ''}.`, tips: 'Foto berdiri paling pas' },
  ...LEVEL_MAP.map((w, i) => ({ key: `bonus.${i}`, jenis: 'kenangan', i })),
];
const HASIL = { // contoh kecil: fotonya bakal keliatan kayak gimana
  muka: (s) => `<span class="kar">${karakter(s.role)}</span>`,
  surat: (s, src) => `<span class="ft-surat"><figure>${src ? `<img src="${esc(src)}" alt="">` : ikon('users', '')}</figure><u></u><u></u><u></u></span>`,
};
const tombolFoto = (key, src, teks = 'Pilih foto') => `<label class="btn small-btn file-btn ${src ? 'ghost' : ''}">${ikon('camera', '')}${src ? 'Ganti' : teks}<input type="file" accept="image/*" data-photo="${key}"></label>${src ? `<button class="link-btn" type="button" data-photo-del="${key}">Hapus</button>` : ''}`;

function renderPhotos() {
  const kunci = [...new Set(Object.values(paketFoto).map((f) => f()).filter(Boolean))], kenangan = PHOTO_SLOTS.filter((s) => s.jenis === 'kenangan');
  const kartu = PHOTO_SLOTS.filter((s) => s.jenis !== 'kenangan').map((s) => {
    const min = paketFoto[s.jenis](), src = min ? null : getPath(content.photos, s.key);
    return `
      <div class="ft ${min ? 'kunci' : ''}" data-foto="${s.key}">
        <div class="ft-lihat ${s.jenis}">${HASIL[s.jenis](s, src)}${min ? `<em>${ikon('gembok', '')}</em>` : ''}</div>
        <div class="ft-isi"><b>${s.judul()}</b><p>${typeof s.buat === 'function' ? s.buat() : s.buat}</p>
          ${min ? `<small>Ada di paket ${ISI[min].nama}</small>` : `<small>${s.tips}</small><div class="row">${tombolFoto(s.key, src)}</div>`}</div>
      </div>`;
  }).join('');
  const min = paketFoto.kenangan();
  $('#photo-list').innerHTML = `${kartu}
    <div class="ft lebar ${min ? 'kunci' : ''}">
      <div class="ft-isi"><b>Foto kenangan</b><p>Jadi gambar yang disusun di Puzzle Bareng, sama kartu di Kartu Kembar. Makin banyak, makin ganti-ganti.</p>${min ? `<small>Ada di paket ${ISI[min].nama}</small>` : ''}</div>
      <div class="ft-kenangan">${kenangan.map((s) => { const src = min ? null : getPath(content.photos, s.key); return `<div class="fk ${src ? 'ada' : ''}" ${src ? `style="background-image:url('${esc(src)}')"` : ''}>${min ? ikon('gembok', '') : src ? `<button type="button" data-photo-del="${s.key}" aria-label="Hapus foto kenangan ${s.i + 1}">${ikon('trash', '')}</button>` : ICON.plus}${min ? '' : `<input type="file" accept="image/*" data-photo="${s.key}" aria-label="Foto kenangan ${s.i + 1}">`}</div>`; }).join('')}</div>
    </div>` + kunci.map((k) => upsellNote(couple.plan === 'basic' ? 'Muka kalian' : k === 'custom' ? 'Foto kenangan' : 'Foto di surat', k)).join('');
}

function resizeImage(file, max = 800) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('gagal'))), 'image/jpeg', 0.8);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

function storagePath(publicUrl) {
  const marker = '/object/public/photos/';
  const i = publicUrl?.indexOf(marker) ?? -1;
  return i >= 0 ? decodeURIComponent(publicUrl.slice(i + marker.length)) : null;
}

/** kecilin & upload satu foto, balikin alamatnya (mode contoh: cuma ditampilin, nggak ke mana-mana) */
async function unggahFoto(file, max = 800) {
  const blob = await resizeImage(file, max); if (PREVIEW) return URL.createObjectURL(blob);
  const path = `${couple.owner}/${Date.now()}-${randomSlug()}.jpg`, { error } = await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' });
  if (error) throw error;
  return sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
}
$('#photo-list').addEventListener('change', async (e) => {
  const input = e.target.closest('[data-photo]');
  const file = input?.files?.[0];
  if (!file) return;
  const key = input.dataset.photo;
  const slot = PHOTO_SLOTS.find((x) => x.key === key);
  if (paketFoto[slot.jenis]()) { input.value = ''; return; }
  toast('Lagi upload foto…');
  try {
    const url = await unggahFoto(file, slot.jenis === 'muka' ? 500 : 800), old = storagePath(getPath(content.photos, key));
    setPath(content.photos, key, url); if (key === 'faces.pasangan') lepas.muka = true;
    if (old && !PREVIEW) sb.storage.from('photos').remove([old]);
    renderPhotos(); refreshNama(); renderKarakter(); if (PREVIEW) updateProgress();
    await save('Foto tersimpan!');
  } catch (err) {
    console.error(err);
    toast('Fotonya gagal di-upload, coba lagi ya');
  }
});

$('#photo-list').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-photo-del]');
  if (!b) return;
  const key = b.dataset.photoDel;
  const old = storagePath(getPath(content.photos, key));
  setPath(content.photos, key, null); if (key === 'faces.pasangan') lepas.muka = true;
  if (old) sb.storage.from('photos').remove([old]);
  renderPhotos(); refreshNama();
  if (PREVIEW) updateProgress();
  await save('Foto dihapus');
});

// ---------- Edit teks ----------
$('#view-editor').addEventListener('input', (e) => {
  const el = e.target.closest('[data-path]');
  if (!el) return;
  setPath(content, el.dataset.path, el.hasAttribute('data-number') ? Number(el.value) : el.value);
  if (el.dataset.path.startsWith('names.')) { refreshPreviews(); refreshNama(); if (el.dataset.path === 'names.pasangan') lepas.nama = true; }
  else el.parentElement.querySelector('.msg-prev')?.replaceChildren(previewText(el.value));
  const m = el.closest('.msg-item'), l = el.closest('.letter-item');
  if (m) segarkan(m, pesanku(+m.dataset.idx)); else if (l) segarkan(l, suratku(+l.dataset.surat));
  markDirty();
});
// Profil berdua: tanggal lahir → kode acak (sha256 dari kode game + tanggal), tanggal aslinya nggak disimpan
async function birthdayHash(date) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${couple.slug}|${date}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function renderBirthdays() {
  for (const r of ['pasangan', 'pengirim']) {
    $(`[data-bd-state="${r}"]`).textContent = content.profiles[r] ? 'Udah diisi. Isi lagi kalau mau ganti' : 'Belum diisi';
    $(`[data-bd-state="${r}"]`).classList.toggle('ok', !!content.profiles[r]);
  }
}
document.querySelectorAll('[data-birthday]').forEach((input) => input.addEventListener('change', async () => {
  if (!input.value) return;
  content.profiles[input.dataset.birthday] = await birthdayHash(input.value);
  input.value = '';
  renderBirthdays();
  markDirty();
  toast('Tanggal lahir tersimpan');
}));

// Kartu Deep Talk tambahan: satu pertanyaan per baris
$('#talk-custom').addEventListener('input', (e) => {
  content.talkCustom = e.target.value.split('\n').map((q) => q.trim()).filter(Boolean).slice(0, 100);
  markDirty();
});
$('#view-editor').addEventListener('change', (e) => {
  const el = e.target.closest('select[data-path]');
  if (!el) return;
  setPath(content, el.dataset.path, Number(el.value));
  markDirty();
});

let saving = null;
/** PIN + nama & foto yang diganti pasangannya dari dalam game: itu yang ditampilin di sini */
async function siapPin() {
  await muatPin({ sb, contoh: PREVIEW, nama: namaOf, toast, berubah: () => renderEditor() });
  if (kunci?.nama) content.names.pasangan = kunci.nama; if (kunci?.muka) content.photos.faces.pasangan = kunci.muka;
}
async function save(message = 'Tersimpan') {
  if (PREVIEW) { markDirty(false); if (message) toast('Mode contoh: perubahan nggak disimpan'); return false; }
  clearTimeout(autoSaveTimer);
  if (saving) await saving; // tunggu simpanan sebelumnya selesai
  saving = doSave(message);
  const ok = await saving;
  saving = null;
  return ok;
}
async function doSave(message) {
  const pill = $('#save-bar');
  $('#save-state').textContent = 'Menyimpan…';
  pill.classList.remove('failed');
  const { error } = await sb.from('couples').update({ content }).eq('id', couple.id), L = lepas; lepas = { nama: false, muka: false };
  if (error || !(await lepasProfil(L.nama, L.muka))) {
    lepas = { nama: L.nama || lepas.nama, muka: L.muka || lepas.muka };
    console.error(error);
    pill.classList.add('failed');
    $('#save-state').textContent = 'Gagal nyimpen, tap buat coba lagi';
    toast('Gagal nyimpen, cek internet terus coba lagi ya');
    return false;
  }
  dirty = false;
  $('#save-bar').classList.remove('dirty');
  $('#save-state').textContent = 'Tersimpan';
  if (message) toast(message);
  updateProgress();
  return true;
}
$('#save-bar').addEventListener('click', () => { if ($('#save-bar').classList.contains('failed')) save(); });

// Buka game: simpan dulu kalau masih ada perubahan
$('#btn-open').addEventListener('click', async (e) => {
  if (!dirty) return;
  e.preventDefault();
  const tab = window.open('', '_blank');
  const ok = await save(null);
  if (tab) tab.location.href = $('#btn-open').href;
  else if (ok) location.href = $('#btn-open').href;
});

$('#btn-copy').addEventListener('click', async (e) => {
  if (!(await salinTombol(e.currentTarget, $('#game-link').textContent, $('#game-link')))) toast('Tahan link-nya, terus pilih Salin');
});

// ---------- Akun ----------
const waLink = (text) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
$('#masuk-wa').href = waLink('Halo! Aku mau masuk ke CMS Love Quest, tapi login-nya nggak ketemu 🙏');

// ---------- Lupa password: link reset lewat email (Supabase Auth) ----------
$('#go-forgot').addEventListener('click', (e) => { e.preventDefault(); setStatus(''); $('#fg-email').value = $('#in-email').value; show('forgot'); });
$('#fg-back').addEventListener('click', (e) => { e.preventDefault(); setStatus(''); show('login'); });
$('#form-forgot').addEventListener('submit', async (e) => {
  e.preventDefault();
  const beres = sibuk($('#fg-go'), 'Ngirim…');
  const { error } = await sb.auth.resetPasswordForEmail($('#fg-email').value.trim(), { redirectTo: `${location.origin}/admin` });
  beres('Kirim lagi');
  // Sengaja nggak bilang emailnya terdaftar atau nggak (biar nggak bisa dipakai nebak email orang)
  if (error && !/not found|user/i.test(error.message)) { setStatus(`Gagal ngirim: ${error.message}. Coba lagi bentar lagi, atau chat admin.`); return; }
  setStatus('Kalau email itu terdaftar, link-nya udah dikirim. Cek inbox sama folder spam ya.', 'ok');
});
if (sb) sb.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY') { setStatus(''); show('newpass'); } });
$('#form-newpass').addEventListener('submit', async (e) => {
  e.preventDefault();
  const beres = sibuk(e.submitter || e.target.querySelector('.btn'), 'Nyimpen…');
  const { error } = await sb.auth.updateUser({ password: $('#np-pass').value });
  beres();
  if (error) { setStatus(`Gagal: ${error.message}`); return; }
  history.replaceState(null, '', location.pathname);
  setStatus('');
  toast('Password baru tersimpan');
  await loadMine();
});
$('#btn-create').href = waLink('Halo! Aku udah punya akun Love Quest tapi game-nya belum ada 🥺');

$('#form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  setStatus('');
  const beres = sibuk(e.submitter || e.target.querySelector('.btn'), 'Masuk…');
  try {
    const { error } = await sb.auth.signInWithPassword({ email: $('#in-email').value.trim(), password: $('#in-pass').value });
    if (error) { setStatus(error.message.includes('Invalid login') ? 'Email atau password salah. Coba dicek lagi ya.' : /fetch|network/i.test(error.message) ? 'Nggak bisa nyambung. Cek internet kamu ya.' : `Gagal: ${error.message}`); return; }
    await loadMine();
  } finally { beres(); }
});

$('#btn-logout').addEventListener('click', async () => {
  if (dirty && !confirm('Ada perubahan belum disimpan. Tetap keluar?')) return;
  await sb.auth.signOut();
  couple = content = null;
  markDirty(false);
  show('login');
});

async function loadMine() {
  setStatus('');
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { show('login'); return; }
  const { data, error } = await sb.from('couples').select('*').eq('owner', session.user.id).maybeSingle();
  if (error) { setStatus(`Gagal memuat: ${error.message}`); return; }
  if (!data) { show('create'); return; }
  couple = data;
  content = withDefaults(data.content || {}); await siapPin();
  show('editor');
  renderEditor();
  markDirty(false);
  checkUpgradeReturn();
}

// Paket baru udah aktif: kasih tau apa aja yang kebuka
async function paketAktif(p) {
  const [{ isiPaketList }, { confetti }] = await Promise.all([import('./offer.js'), import('./confetti.js')]);
  const el = document.createElement('div'); el.className = 'tour';
  el.innerHTML = `<div class="tour-card naik-kartu"><span class="tour-ic">${ikon('crown', '')}</span><h3>Paket ${ISI[p].nama} udah aktif!</h3><p>Yang sekarang bisa kamu pakai:</p>${isiPaketList(p)}<button type="button" class="btn">Mulai ngisi</button></div>`;
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('.btn')) el.remove(); });
  document.body.appendChild(el); confetti(120);
}
// Balik dari Midtrans setelah bayar upgrade: tunggu sampai paketnya jadi Premium
let upgradeWatching = false;
async function checkUpgradeReturn() {
  const id = new URLSearchParams(location.search).get('upgrade');
  if (!id || upgradeWatching) return;
  upgradeWatching = true;
  setStatus('Ngecek pembayaran upgrade…');
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    const { data: { session } } = await sb.auth.getSession();
    const data = await fetch(`${url.replace(/\/$/, '')}/functions/v1/${CONFIG.checkout?.fn || 'checkout'}`, {
      method: 'POST', headers: { apikey: anonKey, Authorization: `Bearer ${session?.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'upgrade_check', order_id: id }),
    }).then((r) => r.json()).catch(() => null);
    if (data?.status === 'failed') { setStatus('Pembayaran upgrade dibatalin atau kedaluwarsa. Coba upgrade lagi ya.'); history.replaceState(null, '', location.pathname); upgradeWatching = false; return; }
    if (data?.status === 'paid' && ISI[data.plan]) {
      couple.plan = data.plan; setStatus(''); history.replaceState(null, '', location.pathname);
      renderEditor(); paketAktif(data.plan);
      upgradeWatching = false; return;
    }
  }
  setStatus('Pembayaran upgrade belum masuk. Kalau pakai transfer/VA, selesain dulu bayarnya terus muat ulang halaman ini. Ada kendala? Chat admin ya.');
  upgradeWatching = false;
}

if (PREVIEW) {
  couple = { id: 'contoh', slug: 'contohkode123', owner: 'contoh', active: true, plan: ISI[new URLSearchParams(location.search).get('paket')] ? new URLSearchParams(location.search).get('paket') : 'custom' };
  content = defaultContent(); await siapPin();
  show('editor');
  renderEditor();
  setStatus('Mode contoh: bebas dicoba, nggak ada yang disimpan.');
  $('#btn-logout').hidden = true;
} else if (RECOVERY) {
  show('newpass'); // dibuka dari link reset password di email
} else {
  loadMine();
  // Balik ke halaman ini (misal tombol Back setelah buka game): muat ulang biar nggak pakai tampilan lama
  window.addEventListener('pageshow', (e) => { if (e.persisted && !dirty) loadMine(); });
}
