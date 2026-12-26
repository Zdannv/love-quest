// CMS Love Quest: pembeli login, lalu mengedit isi game miliknya (tabel `couples`).
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { CONFIG, DEFAULT_LETTERS } from './config.js';
import { LEVEL_MAP } from './level-map.js';
import { DUO_LEVELS, DUO_NAMES, DUO_WORLDS, PER_WORLD, letterLevel, letterPath, msgPath, defaultDuoMessages } from './duo-levels.js';
import { TRACKS, createPlayer } from './music.js';
import { THEMES, CHARACTERS, DEFAULT_THEME, DEFAULT_CHARACTERS } from './themes.js';
import { esc } from './util.js';
import { track } from './track.js';
import { loadSite } from './site.js';
import { MSG_IDEAS, QUIZ_IDEAS, pickIdea } from './cms-ideas.js';
await loadSite();

const $ = (s) => document.querySelector(s);
const views = { login: $('#view-login'), create: $('#view-create'), editor: $('#view-editor'), forgot: $('#view-forgot'), newpass: $('#view-newpass') };
const status = $('#status');

function show(name) {
  Object.entries(views).forEach(([k, el]) => (el.hidden = k !== name));
  $('#btn-logout').hidden = ['login', 'forgot', 'newpass'].includes(name);
  $('#save-bar').hidden = name !== 'editor';
}
function setStatus(text) {
  status.hidden = !text;
  status.textContent = text || '';
}
let toastTimer = 0;
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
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
let content = null;  // salinan content yang sedang diedit
let dirty = false;

function defaultContent() {
  const copy = (v) => JSON.parse(JSON.stringify(v));
  return {
    names: { pasangan: '', pengirim: '' },
    messages: copy(CONFIG.messages),
    stageMessages: copy(CONFIG.stageMessages),
    bonusMessages: copy(CONFIG.bonusMessages),
    quiz: copy(CONFIG.quiz),
    finalLetter: CONFIG.finalLetter,
    letters: copy(CONFIG.letters),
    duoMessages: defaultDuoMessages(),
    music: 'ceria',
    theme: DEFAULT_THEME,
    characters: { ...DEFAULT_CHARACTERS },
    photos: { icon: null, letter: null, bonus: LEVEL_MAP.map(() => null), faces: { pasangan: null, pengirim: null } },
    talkCustom: [],
    profiles: { pasangan: null, pengirim: null },
  };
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
  out.photos = {
    ...d.photos, ...(c.photos || {}),
    bonus: fill(d.photos.bonus, c.photos?.bonus),
    faces: { ...d.photos.faces, ...(c.photos?.faces || {}) },
  };
  out.talkCustom = Array.isArray(c.talkCustom) ? c.talkCustom : [];
  out.profiles = { ...d.profiles, ...(c.profiles || {}) };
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

// ---------- Kelengkapan isi game (kartu atas) ----------
const changed = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
function updateProgress() {
  if (!content || !$('#dash-todo')) return;
  const nm = content.names || {};
  const msgs = [...content.messages, ...content.stageMessages, ...content.duoMessages], defMsgs = [...CONFIG.messages, ...CONFIG.stageMessages, ...defaultDuoMessages()];
  const letterOwn = DEFAULT_LETTERS.filter((d, wi) => changed(getPath(content, letterPath(wi)), d)).length;
  const own = msgs.filter((m, i) => changed(m, defMsgs[i])).length;
  const quizOwn = content.quiz.filter((q, i) => changed(q, CONFIG.quiz[i])).length;
  const STEPS = [
    { sec: 'names', t: 'Nama kalian', ok: !!(nm.pasangan?.trim() && nm.pengirim?.trim()) },
    { sec: 'profile', t: 'Tanggal lahir', ok: !!(content.profiles?.pasangan && content.profiles?.pengirim) },
    { sec: 'photos', t: 'Foto utama', ok: !!content.photos?.letter },
    { sec: 'letter', t: `Surat rahasia (${letterOwn}/${DEFAULT_LETTERS.length})`, ok: letterOwn > 0 },
    { sec: 'messages', t: `Pesan level (${own}/${msgs.length})`, ok: own >= 5 },
    { sec: 'quiz', t: 'Kuis', ok: quizOwn > 0 },
  ];
  const done = STEPS.filter((x) => x.ok).length, pct = Math.round((done / STEPS.length) * 100);
  $('#dash-pct').textContent = `${pct}%`;
  $('#dash-ring').style.setProperty('--p', pct);
  $('#dash-txt').textContent = done === STEPS.length
    ? 'Semua udah diisi! Tinggal kirim link-nya ke pasanganmu 💌'
    : `${done} dari ${STEPS.length} langkah selesai. Tap yang belum buat langsung ngisi.`;
  $('#dash-todo').innerHTML = STEPS.map((x) => `<li><button type="button" class="${x.ok ? 'ok' : ''}" data-go-sec="${x.sec}">${x.ok ? '✓' : '○'} ${esc(x.t)}</button></li>`).join('');
  const pn = nm.pengirim?.trim();
  $('#dash-hi').textContent = pn ? `Hai, ${pn}! 👋` : 'Hai! 👋';
  // tanda kecil di judul tiap bagian
  const state = Object.fromEntries(STEPS.map((x) => [x.sec, x.ok]));
  state.talk = content.talkCustom.length > 0 ? true : null;
  state.music = state.look = null;
  document.querySelectorAll('.sec-state').forEach((el) => {
    const v = state[el.dataset.state];
    el.className = `sec-state ${v === true ? 'ok' : v === false ? 'todo' : 'opt'}`;
    el.textContent = v === true ? 'Udah diisi' : v === false ? 'Belum' : 'Opsional';
  });
}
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
  const planName = couple.plan === 'custom' ? 'Love Quest Premium' : 'Love Quest';
  if (!couple.paid_until) {
    // Sekali bayar, akses selamanya
    const up = `Halo! Aku mau upgrade ke Love Quest Premium 💖\nKode game: ${couple.slug}\nEmail: ${couple.owner_email || '-'}`;
    const wa = CONFIG.whatsapp && couple.plan !== 'custom' ? `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(up)}` : '';
    panel.className = 'panel sub-panel';
    panel.innerHTML = `
      <div><div class="muted small">${esc(planName)}</div><b><span class="dot ok"></span>Aktif selamanya</b></div>
      ${couple.plan !== 'custom' ? (CONFIG.checkout?.enabled ? upgradeBtn() : wa ? `<a class="btn small-btn" href="${esc(wa)}" target="_blank" rel="noopener">Upgrade ke Premium</a>` : '') : ''}`;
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
  renderSubscription();
  // Server lokal nggak kenal /c/<kode> (itu diatur vercel.json), jadi pakai ?c= kalau lagi tes lokal
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const link = local ? `${location.origin}/?c=${couple.slug}` : `${location.origin}/c/${couple.slug}`;
  $('#game-link').textContent = link;
  $('#game-link').href = link;
  $('#btn-open').href = link;
  $('#btn-wa').href = `https://wa.me/?text=${encodeURIComponent(`Ada kado buat kamu 🎁💖 Buka ya: ${link}`)}`;

  // Semua input berlabel data-path langsung terhubung ke `content`
  document.querySelectorAll('#view-editor [data-path]').forEach((el) => { el.value = getPath(content, el.dataset.path) ?? ''; });

  $('#talk-custom').value = content.talkCustom.join('\n');
  renderBirthdays();
  renderMusic();
  renderLook();
  renderPhotos();
  renderLetters();
  renderMessages();
  renderQuiz();
  updateProgress();
  maybeTour();
}

// ---------- Panduan singkat pas pertama kali masuk CMS ----------
const TOUR = [
  ['✍️', 'Isi yang paling penting dulu', 'Nama kalian, tanggal lahir, dan foto. Tap langkah di kartu ungu atas buat langsung ke bagiannya.'],
  ['💌', 'Tulis pesan & surat', 'Pesan muncul tiap kalian beresin level, surat rahasia kebuka tiap satu dunia tamat. Nggak harus semua, yang penting dari hati.'],
  ['👀', 'Cek, lalu kirim', 'Tap "Lihat sebagai pasangan" buat ngecek hasilnya. Kalau udah pas, tap "Kirim via WA". Semua tersimpan otomatis.'],
];
function maybeTour(force = false) {
  const key = `lq-cms-tour-${couple?.slug || 'contoh'}`;
  try { if (!force && localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch { if (!force) return; }
  let i = 0;
  const el = document.createElement('div');
  el.className = 'tour';
  const paint = () => {
    const [ic, t, d] = TOUR[i];
    el.innerHTML = `<div class="tour-card"><span class="tour-ic">${ic}</span><small>Langkah ${i + 1} dari ${TOUR.length}</small><h3>${t}</h3><p>${d}</p>
      <div class="tour-dots">${TOUR.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="tour-act"><button type="button" class="link-btn" data-t="skip">Lewati</button><button type="button" class="btn small-btn" data-t="next">${i === TOUR.length - 1 ? 'Mulai ngisi 💖' : 'Lanjut'}</button></div></div>`;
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

// Pesan & kuis ditampilin per dunia (tab), biar halamannya nggak kepanjangan
const worldOpen = { msg: 0, letter: 0, quiz: 0 };
const worldTabs = (kind) => `<div class="world-tabs" role="tablist" data-tabs="${kind}">
  ${(kind === 'quiz' ? LEVEL_MAP : DUO_WORLDS).map((w, wi) => `<button type="button" role="tab" data-world-tab="${wi}" aria-selected="${wi === worldOpen[kind]}">Dunia ${wi + 1}</button>`).join('')}</div>`;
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

// Pesan muncul tiap level Main Berdua selesai (120 level)
function renderMessages() {
  $('#message-list').innerHTML = `<p class="hint">Muncul tiap kalian beresin level berdua (level 1–${DUO_LEVELS.length}). Yang dikosongin / nggak diubah pakai pesan bawaan.</p>` + worldTabs('msg') + DUO_WORLDS.map((w, wi) => `
    <div class="world-block" data-world="${wi}" ${wi === worldOpen.msg ? '' : 'hidden'}>
      <h3>Dunia ${wi + 1} · ${esc(w.name)}</h3>
      ${DUO_LEVELS.filter((D) => D.world === wi).map((D) => {
        const path = msgPath(D.idx), txt = getPath(content, path) ?? '';
        return `
        <div class="msg-item">
          <div class="msg-top"><label for="msg-${path}"><em>Level ${D.num}</em> · ${esc(DUO_NAMES[D.type])}</label><button type="button" class="idea-btn" data-idea-msg="${path}">💡 Kasih ide</button></div>
          <textarea id="msg-${path}" rows="2" data-path="${path}">${esc(txt)}</textarea>
          <small class="msg-prev" aria-live="polite">${esc(previewText(txt))}</small>
        </div>`;
      }).join('')}
    </div>`).join('');
}
// Surat rahasia: satu di akhir tiap dunia
function renderLetters() {
  $('#letter-list').innerHTML = worldTabs('letter') + DUO_WORLDS.map((w, wi) => `
    <div class="world-block" data-world="${wi}" ${wi === worldOpen.letter ? '' : 'hidden'}>
      <label class="letter-item"><span><b>Surat ${wi + 1} · ${esc(w.name)}</b> Kebuka setelah level ${letterLevel(wi)}</span>
        <textarea data-path="${letterPath(wi)}" rows="12">${esc(getPath(content, letterPath(wi)) ?? '')}</textarea></label>
    </div>`).join('');
}

// Preview pesan: {pasangan} / {pengirim} diganti nama beneran, biar kebayang muncul di game kayak apa
function previewText(t) {
  const n = content?.names || {};
  return `Di game: ${String(t || '(pakai pesan bawaan)')
    .replaceAll('{pasangan}', n.pasangan || CONFIG.defaultNames.pasangan).replaceAll('{pengirim}', n.pengirim || CONFIG.defaultNames.pengirim)
    .replaceAll('{karakter2}', '🐻').replaceAll('{karakter}', '🐰')}`;
}
function refreshPreviews() {
  document.querySelectorAll('.msg-item textarea[data-path]').forEach((ta) => { ta.parentElement.querySelector('.msg-prev').textContent = previewText(ta.value); });
}
// Tombol "💡 Kasih ide": isi pesan / soal kuis dari bank ide, langsung kesimpen
document.addEventListener('click', (e) => {
  const m = e.target.closest('[data-idea-msg]');
  if (m) {
    const ta = m.closest('.msg-item').querySelector('textarea');
    ta.value = pickIdea(MSG_IDEAS, ta.value);
    setPath(content, ta.dataset.path, ta.value);
    ta.parentElement.querySelector('.msg-prev').textContent = previewText(ta.value);
    ta.classList.remove('flash'); void ta.offsetWidth; ta.classList.add('flash');
    markDirty();
    if (ta.value.includes('[')) { ta.focus(); toast('Isi bagian [kurung siku] pakai cerita kalian ya ✍️'); }
    return;
  }
  const q = e.target.closest('[data-idea-quiz]');
  if (q) {
    const [wi, qi] = q.dataset.ideaQuiz.split('.').map(Number);
    const idea = pickIdea(QUIZ_IDEAS, content.quiz[wi][qi]?.q);
    content.quiz[wi][qi] = { ...content.quiz[wi][qi], q: idea.q, options: [...idea.options], answer: idea.answer, yes: idea.yes };
    renderQuiz();
    markDirty();
  }
});

function renderQuiz() {
  $('#quiz-list').innerHTML = worldTabs('quiz') + content.quiz.map((qs, wi) => `
    <div class="world-block" data-world="${wi}" ${wi === worldOpen.quiz ? '' : 'hidden'}>
      <h3>Kuis Dunia ${wi + 1} · ${esc(LEVEL_MAP[wi].name)}</h3>
      ${qs.map((q, qi) => `
        <div class="quiz-item">
          <div class="msg-top"><b class="q-num">Soal ${qi + 1}</b><button type="button" class="idea-btn" data-idea-quiz="${wi}.${qi}">💡 Kasih ide soal</button></div>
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
const isCustom = () => couple.plan === 'custom';
// Tombol upgrade: bayar otomatis (kalau Midtrans aktif), kalau nggak lewat WhatsApp
function upgradeBtn() {
  if (CONFIG.checkout?.enabled) return `<button type="button" class="btn small-btn" data-upgrade>✨ Upgrade Rp${(CONFIG.prices?.upgrade || 20000).toLocaleString('id-ID')}</button>`;
  const url = CONFIG.whatsapp ? `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(`Halo! Aku mau upgrade ke Love Quest Premium 💖\nKode game: ${couple.slug}`)}` : '';
  return url ? `<a class="btn small-btn" href="${esc(url)}" target="_blank" rel="noopener">Upgrade via WhatsApp</a>` : '';
}
function upsellNote(what) {
  return `<div class="locked-note">${ICON.lock}<span>${what} tersedia di paket <b>Premium</b>.</span>
    ${upgradeBtn()}</div>`;
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-upgrade]'); if (!b) return;
  track('upgrade_click');
  if (PREVIEW) { toast('Mode contoh: upgrade nggak bisa dicoba di sini'); return; }
  if (dirty) await save(null);
  b.disabled = true; b.textContent = 'Nyiapin pembayaran…';
  try {
    const { data: { session } } = await sb.auth.getSession();
    const res = await fetch(`${url.replace(/\/$/, '')}/functions/v1/${CONFIG.checkout?.fn || 'checkout'}`, {
      method: 'POST', headers: { apikey: anonKey, Authorization: `Bearer ${session?.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'upgrade' }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.redirect_url) throw new Error(d.error || `Error ${res.status}`);
    location.href = d.redirect_url;
  } catch (x) { toast(x.message); b.disabled = false; b.textContent = `✨ Upgrade Rp${(CONFIG.prices?.upgrade || 20000).toLocaleString('id-ID')}`; }
});

function renderLook() {
  const isCustom = couple.plan === 'custom';
  const opts = (sel) => Object.entries(CHARACTERS).map(([id, ch]) =>
    `<option value="${id}" ${sel === id ? 'selected' : ''}>${ch.emoji} ${esc(ch.name)}</option>`).join('');
  $('#look-editor').innerHTML = `
    ${isCustom ? '' : `
      <div class="locked-note">
        ${ICON.lock}<span>Tema &amp; karakter tersedia di paket <b>Premium</b>.</span>
        ${upgradeBtn()}
      </div>`}
    <fieldset class="look-fields" ${isCustom ? '' : 'disabled'}>
      <div class="field-label">Tema warna</div>
      <div class="theme-chips">
        ${Object.entries(THEMES).map(([id, t]) => `
          <button type="button" class="theme-chip ${content.theme === id ? 'on' : ''}" data-theme-id="${id}" style="--c:${t.swatch}" title="${esc(t.name)}"></button>`).join('')}
        <span class="small muted">${esc(THEMES[content.theme]?.name || '')}</span>
      </div>
      <div class="grid2">
        <label>Karakter pasangan (pemandu & yang terbang)<select data-char="pasangan">${opts(content.characters.pasangan)}</select></label>
        <label>Karakter kamu (yang bawa keranjang)<select data-char="pengirim">${opts(content.characters.pengirim)}</select></label>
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
$('#look-editor').addEventListener('change', (e) => {
  const sel = e.target.closest('[data-char]');
  if (!sel) return;
  content.characters[sel.dataset.char] = sel.value;
  markDirty();
});

// ---------- Foto ----------
const PHOTO_SLOTS = [
  { key: 'icon', label: 'Logo aplikasi', hint: 'Ikon di home screen', icon: true, premium: true },
  { key: 'faces.pasangan', label: 'Muka pasangan', hint: 'Yang terbang & jalan di labirin', face: true, premium: true },
  { key: 'faces.pengirim', label: 'Muka kamu', hint: 'Yang lari & jadi target', face: true, premium: true },
  { key: 'letter', label: 'Foto utama', hint: 'Dipakai di surat' },
  ...LEVEL_MAP.map((w, i) => ({ key: `bonus.${i}`, label: `Puzzle Dunia ${i + 1}`, hint: w.name })),
];

function renderPhotos() {
  const locked = !isCustom();
  $('#photo-list').innerHTML = (locked ? upsellNote('Logo aplikasi & muka kalian jadi karakter game') : '') + PHOTO_SLOTS.map((s) => {
    const src = getPath(content.photos, s.key);
    const shape = s.icon ? 'app-icon' : s.face ? 'round' : ''; // jangan pakai class 'face' (bentrok sama kartu memory di style.css)
    if (s.premium && locked) {
      return `
      <div class="photo-slot locked">
        <div class="thumb ${shape}">${ICON.lock}</div>
        <b>${esc(s.label)}</b>
        <small class="muted">Paket Premium</small>
      </div>`;
    }
    return `
      <div class="photo-slot">
        <div class="thumb ${shape}" style="${src ? `background-image:url('${esc(src)}')` : ''}">${src ? '' : s.face ? ICON.user : ICON.plus}</div>
        <b>${esc(s.label)}</b>
        <small class="muted">${esc(s.hint)}</small>
        <div class="row">
          <label class="btn ghost small-btn file-btn">${src ? 'Ganti' : 'Upload'}<input type="file" accept="image/*" data-photo="${s.key}"></label>
          ${src ? `<button class="link-btn" type="button" data-photo-del="${s.key}">hapus</button>` : ''}
        </div>
      </div>`;
  }).join('');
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

// Logo aplikasi: foto dipotong bulat di tengah, latar warna tema, ada 💖 kecil.
// Semua isi ada di dalam "zona aman" ikon Android (lingkaran 80%), jadi nggak kepotong.
function makeIcon(file, size = 512) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const t = (THEMES[content.theme] || THEMES[DEFAULT_THEME]).vars;
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      const bg = g.createLinearGradient(0, 0, size, size);
      bg.addColorStop(0, t['--pink-soft']);
      bg.addColorStop(1, t['--pink']);
      g.fillStyle = bg;
      g.fillRect(0, 0, size, size);
      const mid = size / 2;
      const r = size * 0.36;
      g.beginPath(); g.arc(mid, mid, r + size * 0.025, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
      g.save();
      g.beginPath(); g.arc(mid, mid, r, 0, Math.PI * 2); g.clip();
      const side = Math.min(img.width, img.height); // potong kotak di tengah
      g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, mid - r, mid - r, r * 2, r * 2);
      g.restore();
      g.font = `${Math.round(size * 0.17)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('💖', size * 0.69, size * 0.7);
      URL.revokeObjectURL(img.src);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('gagal'))), 'image/jpeg', 0.9);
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

$('#photo-list').addEventListener('change', async (e) => {
  const input = e.target.closest('[data-photo]');
  const file = input?.files?.[0];
  if (!file) return;
  if (PREVIEW) { toast('Mode contoh: upload foto butuh login'); input.value = ''; return; }
  const key = input.dataset.photo;
  const slot = PHOTO_SLOTS.find((x) => x.key === key);
  if (slot?.premium && !isCustom()) { input.value = ''; return; }
  toast('Lagi upload foto…');
  try {
    const blob = slot?.icon ? await makeIcon(file) : await resizeImage(file, slot?.face ? 500 : 800);
    const path = `${couple.owner}/${Date.now()}-${randomSlug()}.jpg`;
    const { error } = await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' });
    if (error) throw error;
    const old = storagePath(getPath(content.photos, key));
    setPath(content.photos, key, sb.storage.from('photos').getPublicUrl(path).data.publicUrl);
    if (old) sb.storage.from('photos').remove([old]);
    renderPhotos();
    await save('📸 Foto tersimpan!');
  } catch (err) {
    console.error(err);
    toast('Yahh upload gagal, coba lagi 🥺');
  }
});

$('#photo-list').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-photo-del]');
  if (!b) return;
  const key = b.dataset.photoDel;
  const old = storagePath(getPath(content.photos, key));
  setPath(content.photos, key, null);
  if (old) sb.storage.from('photos').remove([old]);
  renderPhotos();
  await save('Foto dihapus');
});

// ---------- Edit teks ----------
$('#view-editor').addEventListener('input', (e) => {
  const el = e.target.closest('[data-path]');
  if (!el) return;
  setPath(content, el.dataset.path, el.hasAttribute('data-number') ? Number(el.value) : el.value);
  if (el.dataset.path.startsWith('names.')) refreshPreviews();
  else el.parentElement.querySelector('.msg-prev')?.replaceChildren(previewText(el.value));
  markDirty();
});
// Profil berdua: tanggal lahir → kode acak (sha256 dari kode game + tanggal), tanggal aslinya nggak disimpan
async function birthdayHash(date) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${couple.slug}|${date}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function renderBirthdays() {
  for (const r of ['pasangan', 'pengirim']) {
    $(`[data-bd-state="${r}"]`).textContent = content.profiles[r] ? '✓ Udah diisi (isi lagi kalau mau ganti)' : 'Belum diisi';
    $(`[data-bd-state="${r}"]`).classList.toggle('ok', !!content.profiles[r]);
  }
}
document.querySelectorAll('[data-birthday]').forEach((input) => input.addEventListener('change', async () => {
  if (!input.value) return;
  content.profiles[input.dataset.birthday] = await birthdayHash(input.value);
  input.value = '';
  renderBirthdays();
  markDirty();
  toast('Tanggal lahir tersimpan 🎂');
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
async function save(message = 'Tersimpan 💖') {
  if (PREVIEW) { if (message) toast('Mode contoh: perubahan nggak disimpan'); return false; }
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
  const { error } = await sb.from('couples').update({ content }).eq('id', couple.id);
  if (error) {
    console.error(error);
    pill.classList.add('failed');
    $('#save-state').textContent = 'Gagal nyimpen, tap buat coba lagi';
    toast('Gagal nyimpen, cek internet terus coba lagi 🥺');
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

$('#btn-copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('#game-link').textContent);
    toast('Link disalin! Kirim ke pasanganmu 💌');
  } catch {
    toast('Nggak bisa nyalin otomatis, salin manual yaa');
  }
});

// ---------- Akun ----------
const waLink = (text) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
$('#login-help').innerHTML = `Belum punya akun? <a href="/bayar">Pesan di sini</a> · <a href="#" id="go-forgot">Lupa password?</a>`;

// ---------- Lupa password: link reset lewat email (Supabase Auth) ----------
$('#go-forgot').addEventListener('click', (e) => { e.preventDefault(); setStatus(''); $('#fg-email').value = $('#in-email').value; show('forgot'); });
$('#fg-back').addEventListener('click', (e) => { e.preventDefault(); setStatus(''); show('login'); });
$('#form-forgot').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('#fg-go'); btn.disabled = true;
  const { error } = await sb.auth.resetPasswordForEmail($('#fg-email').value.trim(), { redirectTo: `${location.origin}/admin` });
  btn.disabled = false;
  // Sengaja nggak bilang emailnya terdaftar atau nggak (biar nggak bisa dipakai nebak email orang)
  if (error && !/not found|user/i.test(error.message)) { setStatus(`Gagal ngirim: ${error.message}. Coba lagi bentar lagi, atau chat admin.`); return; }
  setStatus('Kalau email itu terdaftar, link buat bikin password baru udah dikirim. Cek inbox & folder spam ya 📧');
});
if (sb) sb.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY') { setStatus(''); show('newpass'); } });
$('#form-newpass').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { error } = await sb.auth.updateUser({ password: $('#np-pass').value });
  if (error) { setStatus(`Gagal: ${error.message}`); return; }
  history.replaceState(null, '', location.pathname);
  setStatus('');
  toast('Password baru tersimpan 🔐');
  await loadMine();
});
$('#btn-create').href = waLink('Halo! Aku udah punya akun Love Quest tapi game-nya belum ada 🥺');

$('#form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  setStatus('');
  const { error } = await sb.auth.signInWithPassword({ email: $('#in-email').value.trim(), password: $('#in-pass').value });
  if (error) {
    setStatus(error.message.includes('Invalid login') ? 'Email atau password salah.' : `Gagal: ${error.message}`);
    return;
  }
  await loadMine();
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
  content = withDefaults(data.content || {});
  show('editor');
  renderEditor();
  markDirty(false);
  checkUpgradeReturn();
}

// Balik dari Midtrans setelah bayar upgrade: tunggu sampai paketnya jadi Premium
let upgradeWatching = false;
async function checkUpgradeReturn() {
  const id = new URLSearchParams(location.search).get('upgrade');
  if (!id || upgradeWatching || couple.plan === 'custom') {
    if (id && couple.plan === 'custom') { history.replaceState(null, '', location.pathname); toast('Premium udah aktif ✨ Tema, karakter, lagu & muka kebuka!'); }
    return;
  }
  upgradeWatching = true;
  setStatus('Ngecek pembayaran upgrade… 💳');
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    const { data: { session } } = await sb.auth.getSession();
    const data = await fetch(`${url.replace(/\/$/, '')}/functions/v1/${CONFIG.checkout?.fn || 'checkout'}`, {
      method: 'POST', headers: { apikey: anonKey, Authorization: `Bearer ${session?.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'upgrade_check', order_id: id }),
    }).then((r) => r.json()).catch(() => null);
    if (data?.status === 'failed') { setStatus('Pembayaran upgrade dibatalin atau kedaluwarsa. Coba upgrade lagi ya.'); history.replaceState(null, '', location.pathname); upgradeWatching = false; return; }
    if (data?.plan === 'custom') {
      couple.plan = 'custom'; setStatus(''); history.replaceState(null, '', location.pathname);
      renderEditor(); toast('Premium udah aktif ✨ Tema, karakter, lagu & muka kebuka!');
      upgradeWatching = false; return;
    }
  }
  setStatus('Pembayaran upgrade belum masuk. Kalau pakai transfer/VA, selesain dulu bayarnya terus muat ulang halaman ini. Ada kendala? Chat admin ya.');
  upgradeWatching = false;
}

if (PREVIEW) {
  couple = { id: 'contoh', slug: 'contohkode123', owner: 'contoh' };
  content = defaultContent();
  show('editor');
  renderEditor();
  setStatus('Mode contoh: kamu bisa lihat & coba editornya, tapi nggak ada yang disimpan.');
  $('#btn-logout').hidden = true;
} else if (RECOVERY) {
  show('newpass'); // dibuka dari link reset password di email
} else {
  loadMine();
  // Balik ke halaman ini (misal tombol Back setelah buka game): muat ulang biar nggak pakai tampilan lama
  window.addEventListener('pageshow', (e) => { if (e.persisted && !dirty) loadMine(); });
}

// Tombol mata: lihat / sembunyikan password
document.querySelectorAll('.pass-eye').forEach((b) => { b.innerHTML = ICON.eye; });
document.querySelectorAll('.pass-eye').forEach((b) => b.addEventListener('click', () => {
  const input = b.previousElementSibling;
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  b.innerHTML = show ? ICON.eyeOff : ICON.eye;
  b.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Lihat password');
}));
