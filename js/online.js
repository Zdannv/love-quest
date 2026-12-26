// Main Berdua (online): dua HP nyambung lewat Supabase Realtime (broadcast + presence), tanpa database.
// Game pasangan otomatis masuk room berdua. Bisa juga pakai kode 4 angka buat main sama temen.
// Pilihannya cuma dua: Petualangan (120 level, tiap level ada pesannya) & Main Terus (satu game, skor jalan terus).
// Pasangan belum online? Tetep bisa main: latihan lawan bot (versi sendirian dari game yang sama).
import { CONFIG } from './config.js';
import { getNames, getFace, getChars } from './personal.js';
import { esc } from './util.js';
import { gameColor, GAME_SUB, sampul } from './game-look.js';
import { KATEGORI, kategori } from './gambar-kata.js';
import { petaHtml, pasangPeta, lanjutKe, bintangRumah } from './peta-rumah.js';
import { lastScores } from './series.js';
import { ONLINE_GAMES } from './online-games.js';
import { whoAmI, askProfile, forget, setRole } from './profile.js';
import { DUO_LEVELS, DUO_WORLDS, PER_WORLD, DUO_NAMES, DUO_ICONS, DUO_DESC, DUEL_TYPES, getDuoLevel, duoLabel, duoStars, duoUnlocked, mergeDuo } from './duo-levels.js';
import { pickQuestions } from './couple-questions.js';
import { sendInvite, pushState, enablePush } from './streak.js';

const $ = (s) => document.querySelector(s);
const ID_KEY = 'lq-online-id';

const myId = (() => {
  try {
    let v = sessionStorage.getItem(ID_KEY); // per tab, biar 2 tab di 1 HP tetap dianggap 2 pemain
    if (!v) { v = Math.random().toString(36).slice(2, 10); sessionStorage.setItem(ID_KEY, v); }
    return v;
  } catch { return Math.random().toString(36).slice(2, 10); }
})();

// Penanda HP ini (tetap sama walau aplikasinya ditutup & dibuka lagi). Dulu sisa koneksi HP sendiri
// kebaca sebagai "pasangan" yang profilnya sama, padahal itu cuma aplikasi yang tadi ditutup.
const DEV = (() => {
  try {
    let v = localStorage.getItem('lq-online-hp');
    if (!v) { v = Math.random().toString(36).slice(2, 12); localStorage.setItem('lq-online-hp', v); }
    return v;
  } catch { return ''; }
})();

// Room pasangan cuma buat game asli (bukan demo / contoh), biar pengunjung demo nggak nyasar ke room yang sama
const coupleRoom = () => (!CONFIG.demo && !CONFIG.showcase && CONFIG.slug ? `c-${CONFIG.slug}` : null);

const net = { code: null, channel: null, peer: null, status: 'off', listeners: {} };

function emitLocal(type, data) { (net.listeners[type] || []).slice().forEach((fn) => fn(data)); }
export function on(type, fn) {
  (net.listeners[type] ||= []).push(fn);
  return () => { net.listeners[type] = (net.listeners[type] || []).filter((f) => f !== fn); };
}
export function send(type, data = {}) {
  net.channel?.send({ type: 'broadcast', event: 'm', payload: { t: type, from: myId, ...data } });
}

// ---------- Siapa aku ----------
export const myRole = () => whoAmI();
export const nameOf = (role) => getNames()[role] || (role === 'pasangan' ? 'Pemain 1' : 'Pemain 2');
const VER = 3; // naik kalau susunan level / alur main berdua berubah: dua HP harus sama
export const me = () => ({ id: myId, role: myRole(), name: nameOf(myRole()), v: VER, d: DEV, at: Date.now() });
const oldPeer = () => Boolean(net.peer && net.peer.v !== VER);
export const peer = () => net.peer;
export function playerLook(role, fallbackName) {
  return { name: fallbackName || nameOf(role), face: getFace(role) || null, emoji: getChars()[role]?.emoji || '💖' };
}

// ---------- Koneksi ----------
let sbPromise = null;
function client() {
  return (sbPromise ||= import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm').then(({ createClient }) =>
    createClient(CONFIG.cloud.url, CONFIG.cloud.anonKey, { auth: { persistSession: false, autoRefreshToken: false } })));
}

// Siapa pasangannya di antara semua yang nyambung: sisa koneksi HP ini dibuang, yang profilnya beda
// didahuluin, dan kalau dia buka ulang aplikasinya yang dipakai koneksi paling baru.
export function pilihPasangan(state, aku = { id: myId, d: DEV, role: myRole() }) {
  const baru = (arr) => arr.reduce((a, b) => (!a || (b.at || 0) > (a.at || 0) ? b : a), null);
  const lain = Object.entries(state || {}).filter(([k]) => k !== aku.id).map(([, v]) => baru(v || []))
    .filter((p) => p && !(p.d && p.d === aku.d && (p.role === aku.role || !p.role)));
  return baru(lain.filter((p) => p.role && p.role !== aku.role)) || baru(lain);
}

async function leaveRoom() {
  const ch = net.channel;
  Object.assign(net, { channel: null, peer: null, code: null, status: 'off' });
  if (ch) { try { await ch.unsubscribe(); (await client()).removeChannel(ch); } catch {} }
}

async function joinRoom(code) {
  await leaveRoom();
  net.code = code;
  net.status = 'connecting';
  render();
  try {
    const sb = await client();
    const ch = sb.channel(`lq-room-${code}`, { config: { broadcast: { self: false }, presence: { key: myId } } });
    net.channel = ch;
    ch.on('presence', { event: 'sync' }, () => {
      const before = net.peer?.id;
      net.peer = pilihPasangan(ch.presenceState());
      if (before && !net.peer) emitLocal('peer-left');
      // Coba gratis: dua HP sama-sama jadi profil yang sama → yang id-nya lebih besar otomatis pindah
      if (CONFIG.showcase && net.peer && net.peer.role === myRole() && myId > net.peer.id) {
        setRole(myRole() === 'pasangan' ? 'pengirim' : 'pasangan');
        ch.track(me());
      }
      if (net.peer && net.peer.id !== before) send('duo-prog', { stars: duoStars() }); // samain progres level
      render();
    });
    ch.on('broadcast', { event: 'm' }, ({ payload }) => { if (payload?.from !== myId) emitLocal(payload.t, payload); });
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), 12000);
      ch.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') { clearTimeout(timer); await ch.track(me()); resolve(); }
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') { clearTimeout(timer); reject(new Error(status)); }
      });
    });
    net.status = 'on';
  } catch {
    net.status = 'error';
  }
  render();
}

// ---------- Tampilan ----------
let ui = null; // { sfx, toast, modal(html), closeModal(), startGame(game, seed), startLevel(idx, seed), openTalk() }
let pendingInvite = null;

const ready = () => net.status === 'on' && net.peer && myRole() && net.peer.role !== myRole();
const face = (role, name) => { const l = playerLook(role, name); return l.face ? `<img src="${esc(l.face)}" alt="">` : `<i>${l.emoji}</i>`; };

let olTab = 'adv', openWorld = -1;
// Kartu paling atas: siapa yang udah masuk. Yang jarang dipake (link, kode room, ganti profil) masuk "Opsi lain".
function roomHtml(role) {
  const cr = coupleRoom(), p = net.peer, other = role === 'pasangan' ? 'pengirim' : 'pasangan';
  const pick = (r) => `<button type="button" class="ol-pickme" data-ol="profile"><span class="ol-ava">${face(r)}</span><b>${esc(nameOf(r))}</b><small>Ini aku</small></button>`;
  if (!role) return `<p class="ol-step"><b>Kamu yang mana?</b><small>Pilih sekali aja, habis itu HP ini inget kamu</small></p>
    <div class="ol-pick">${pick('pasangan')}<span class="ol-vs">💞</span>${pick('pengirim')}</div>`;
  const friendRoom = Boolean(net.code && net.code !== cr);
  const nm = p?.name || (friendRoom ? 'Temanmu' : nameOf(other)), on = ready();
  let t = `${nm} belum masuk`, sub = friendRoom ? `Kasih kode ${net.code} ke dia` : 'Panggil biar main bareng';
  if (net.status === 'connecting') { t = 'Lagi nyambung…'; sub = 'Bentar ya'; }
  else if (net.status === 'error') { t = 'Gagal nyambung'; sub = 'Cek internet, terus coba lagi'; }
  else if (!net.code) { t = 'Belum ada room'; sub = 'Bikin room atau masukin kode'; }
  else if (p && p.role === role) { t = `Dua HP ini sama-sama ${nameOf(role)}`; sub = 'Pilih dulu kamu yang mana'; }
  else if (on && oldPeer()) { t = `${nm} masih versi lama`; sub = 'Minta dia tutup terus buka lagi game-nya'; }
  else if (on) { t = `${nm} udah di sini`; sub = 'Pilih mainnya, langsung gas'; }
  const canCall = !p && !friendRoom && net.status === 'on';
  return `
    <div class="lb-duo ${on ? (oldPeer() ? 'warn' : 'on') : ''}">
      <span class="lb-avas"><span class="lb-ava on">${face(role)}</span><span class="lb-ava ${p ? 'on' : ''}">${face(p?.role || other, p?.name)}</span></span>
      <span class="lb-txt" role="status"><b>${esc(t)}</b><small>${esc(sub)}</small></span>
      ${samaProfil() ? '<button type="button" class="btn small-btn" data-ol="aku">Pilih</button>' : canCall ? `<button type="button" class="btn small-btn" data-ol="call">Panggil</button>` : net.status === 'error' ? '<button type="button" class="btn small-btn" data-ol="retry">Coba lagi</button>' : ''}
    </div>
    ${myPush === 'ok' ? `<button type="button" class="lb-push" data-ol="push"><span>Nyalain notif biar tau pas ${esc(nameOf(other))} ngajak main</span><b>Nyalain</b></button>` : ''}
    <details class="lb-more" ${friendRoom || !cr ? 'open' : ''}>
      <summary>Opsi lain</summary>
      ${friendRoom ? `<p class="ol-code">Kode room: <b>${esc(net.code)}</b></p>` : ''}
      <div class="lb-opts">
        ${cr ? '<button type="button" class="btn ghost small-btn" data-ol="invite">Kirim link ke dia</button>' : ''}
        <button type="button" class="btn ghost small-btn" data-ol="switch">Ganti profil</button>
        ${cr && friendRoom ? '<button type="button" class="btn ghost small-btn" data-ol="couple">Balik ke room berdua</button>' : ''}
        <button type="button" class="btn ghost small-btn" data-ol="new">Bikin room baru</button>
        <form class="ol-join" data-ol-join><input inputmode="numeric" maxlength="4" pattern="[0-9]{4}" placeholder="Kode" aria-label="Kode room"><button class="btn small-btn" type="submit">Gabung</button></form>
      </div>
      ${myPush === 'ios-install' ? '<p class="lb-tip">Mau dapet notif ajakan main? Tap <b>Share</b>, pilih <b>Add to Home Screen</b>, terus buka dari ikonnya.</p>' : ''}
    </details>`;
}

// ---------- Dua HP kepilih orang yang sama ----------
// Cukup dijawab di salah satu HP: HP satunya otomatis jadi orang yang satunya lagi.
const samaProfil = () => Boolean(net.peer && myRole() && net.peer.role === myRole());
let klaimT = 0;
function tanyaAku() {
  const pick = (r) => `<button type="button" class="ol-pickme" data-ol-act="aku" data-r="${r}"><span class="ol-ava">${face(r)}</span><b>${esc(nameOf(r))}</b><small>Ini aku</small></button>`;
  ui.modal(`<div class="ls"><p class="sr-kick">Dua HP ini sama-sama ${esc(nameOf(myRole()))}</p><h2>Kamu yang mana?</h2>
      <div class="ol-pick">${pick('pasangan')}<span class="ol-vs">💞</span>${pick('pengirim')}</div>
      <p class="sr-detail">Jawab di sini aja, HP satunya langsung ngikut</p></div>`);
}
function jadi(role, kabarin) {
  setRole(role);
  if (net.channel && net.status === 'on') net.channel.track(me());
  if (kabarin) { klaimT = Date.now(); send('aku', { role }); }
  if (net.peer) net.peer = { ...net.peer, role: role === 'pasangan' ? 'pengirim' : 'pasangan' };
  render();
}

const kindOf = (type) => (DUEL_TYPES.includes(type) ? 'Duel' : 'Satu tim');
const badge = (type, cls = '') => `<span class="g-ic ${cls}" style="--g:${gameColor(type)}">${sampul(type, DUO_ICONS[type] || ONLINE_GAMES[type]?.icon)}</span>`;

// Surat rahasia: kartu di atas peta (surat baru yang belum dibaca, atau yang berikutnya kebuka)
function letterCard(list, stars) {
  const from = esc(nameOf('pengirim')), baru = list.find((s) => s.open && !s.read), next = list.find((s) => !s.open);
  if (baru) return `<button type="button" class="adv-letter open" data-go="letter" data-letter="${baru.wi}">
      <span class="al-ic">💌</span><span class="al-txt"><b>Ada surat rahasia dari ${from}</b><small>Surat ${baru.wi + 1} dari ${list.length}, tap buat baca</small></span></button>`;
  if (!next) return `<div class="adv-letter"><span class="al-ic">💌</span><span class="al-txt"><b>${list.length} surat udah kebuka semua</b><small>Bisa dibaca lagi di tiap dunia</small></span></div>`;
  const n = DUO_LEVELS.filter((L) => L.world === next.wi && stars[L.id]).length;
  return `<div class="adv-letter"><span class="al-ic">💌</span><span class="al-txt"><b>Surat rahasia ${next.wi + 1} dari ${list.length}</b><small>Kebuka di level ${next.level}</small></span>
      <span class="al-prog"><i style="width:${(n / PER_WORLD) * 100}%"></i></span><span class="al-n">${n}/${PER_WORLD}</span></div>`;
}
// Petualangan: level berikutnya paling gede, dunianya dibuka satu-satu
function adventureHtml() {
  const stars = duoStars(), next = DUO_LEVELS.find((L) => !stars[L.id] && duoUnlocked(L, stars));
  const done = DUO_LEVELS.filter((L) => stars[L.id]).length, letters = ui.letters?.() || [];
  const shown = openWorld >= 0 ? openWorld : openWorld === -2 ? -1 : next ? next.world : 0;
  const from = esc(nameOf('pengirim'));
  return `
    ${next ? `<button type="button" class="adv-next" data-duo-go="${next.id}">
      ${badge(next.type, 'big')}
      <span class="adv-txt"><small>Level ${next.num} · ${kindOf(next.type)}</small><b>${esc(DUO_NAMES[next.type])}</b><em>Ada pesan dari ${from} di level ini</em></span>
      <span class="adv-go">Main</span>
    </button>` : `<div class="adv-next done"><span class="adv-txt"><small>120 dari 120 level</small><b>Semua level tamat!</b><em>Ulang level mana aja buat baca pesannya lagi</em></span></div>`}
    ${letters.length ? letterCard(letters, stars) : ''}
    <div class="wds">${DUO_WORLDS.map((w, wi) => {
      const levels = DUO_LEVELS.filter((L) => L.world === wi), open = duoUnlocked(levels[0], stars), n = levels.filter((L) => stars[L.id]).length, show = shown === wi && open;
      return `<section class="wd ${open ? '' : 'locked'} ${show ? 'show' : ''} ${n === levels.length ? 'full' : ''}">
        <button type="button" class="wd-head" data-ol-world="${wi}" aria-expanded="${show}" ${open ? '' : 'disabled'}>
          <span class="wd-ic">${open ? w.icon : '🔒'}</span><span class="wd-txt"><b>${esc(w.name)}</b><small>Level ${wi * PER_WORLD + 1}–${(wi + 1) * PER_WORLD}</small></span>
          <span class="wd-n">${n}/${levels.length}</span>
        </button>
        ${show ? `<div class="wd-levels">${levels.map((L) => lvlBtn(L, stars, next)).join('')}</div>${letters[wi] ? letterRow(letters[wi]) : ''}` : ''}
      </section>`;
    }).join('')}</div>`;
}
// Surat di ujung tiap dunia
const letterRow = (s) => `<button type="button" class="wd-letter ${s.open ? 'open' : ''}" ${s.open ? `data-go="letter" data-letter="${s.wi}"` : 'disabled'}>
    <span class="al-ic">${s.open ? '💌' : '🔒'}</span><span class="al-txt"><b>Surat rahasia dari ${esc(nameOf('pengirim'))}</b><small>${s.open ? (s.read ? 'Baca lagi' : 'Udah kebuka, tap buat baca') : `Kebuka kalau level ${s.level} beres`}</small></span></button>`;
function lvlBtn(L, stars, next) {
  const s = stars[L.id] || 0, un = duoUnlocked(L, stars);
  return `<button type="button" class="lv ${un ? '' : 'locked'} ${s ? 'done' : ''} ${next?.id === L.id ? 'now' : ''}" data-duo="${L.id}" ${un ? '' : 'disabled'} aria-label="Level ${L.num}, ${esc(DUO_NAMES[L.type])}${s ? `, ${s} bintang` : ''}">
    ${un ? badge(L.type) : '<span class="g-ic off">🔒</span>'}<b>${L.num}</b><span class="lv-st" aria-hidden="true">${s ? '★'.repeat(s) + `<i>${'★'.repeat(3 - s)}</i>` : ''}</span></button>`;
}
// Lembar level: main apa, dapet bintang berapa, sama pesannya
function levelSheet(L) {
  const s = duoStars()[L.id] || 0, from = esc(nameOf('pengirim')), world = DUO_WORLDS[L.world];
  ui.modal(`<div class="ls">
      ${badge(L.type, 'big')}
      <p class="sr-kick">Level ${L.num} · ${esc(world.name)}</p>
      <h2>${esc(DUO_NAMES[L.type])}</h2>
      <p class="sr-detail">${esc(DUO_DESC[L.type])}</p>
      <div class="ls-st" aria-label="${s} dari 3 bintang">${[0, 1, 2].map((k) => `<span class="${k < s ? 'on' : ''}">★</span>`).join('')}</div>
      <div class="ls-note ${s ? 'open' : ''}"><small>Pesan dari ${from}</small><p>${s ? esc(ui.note(L)) : 'Beresin levelnya dulu buat buka pesannya'}</p></div>
      <div class="sr-act"><button type="button" class="btn" data-ol-act="play" data-lv="${L.id}">${s ? 'Main lagi' : 'Main'}</button><button type="button" class="btn ghost" data-ol-act="close">Tutup</button></div>
    </div>`);
}

// Main Terus: pilih satu game, main sampai bosen
const GROUPS = [
  ['Duel', 'Siapa yang menang?', ['pillow', 'sumo', 'bomb', 'fight', 'race', 'penalty', 'math', 'fly', 'memory', 'popco', 'catchco', 'stackco', 'throwco', 'odd']],
  ['Satu tim', 'Kejar rekor bareng', ['balloon', 'cook', 'coop', 'puzzle', 'tebak', 'samaan', 'simonco']],
  ['Santai', 'Tanpa skor', ['pictio', 'talk']],
];
function freeHtml() {
  const last = lastScores(ui.scope?.() || 'lokal', myRole()), rumah = bintangRumah().filter(Boolean).length;
  if (rumah) last.by.coop = `${rumah} dari 10 rumah`;
  return GROUPS.map(([t, sub, ids]) => `<div class="pt-head"><b>${t}</b><small>${sub}</small></div>
    <div class="pt-grid">${ids.map((id) => `<button type="button" class="pt" data-game="${id}" style="--g:${gameColor(id)}">
      <span class="pt-ic">${sampul(id, ONLINE_GAMES[id].icon)}</span><b>${esc(ONLINE_GAMES[id].name)}</b><small class="${last.by[id] ? 'sc' : ''}">${esc(last.by[id] || GAME_SUB[id] || '')}</small></button>`).join('')}</div>`).join('');
}

function render() {
  if (!ui) return;
  const role = myRole();
  $('#ol-room').innerHTML = roomHtml(role);
  const mode = (id, t, sub) => `<button type="button" role="tab" data-ol-tab="${id}" aria-selected="${olTab === id}"><b>${t}</b><small>${sub}</small></button>`;
  $('#ol-map').innerHTML = `<div class="lb-modes" role="tablist" aria-label="Pilih cara main">
      ${mode('adv', 'Petualangan', `${DUO_LEVELS.length} level, ada pesannya`)}${mode('free', 'Main Terus', `${Object.keys(ONLINE_GAMES).length} game, adu skor`)}
    </div>${olTab === 'adv' ? adventureHtml() : freeHtml()}`;
  $('#ol-map').classList.toggle('waiting', !role);
}

let myPush = 'unsupported'; // status notifikasi HP ini (buat ajakan "nyalain notif")
if (window.__lqTest) window.__olTest = { net: () => net, render: () => render(), setPush: (v) => { myPush = v; } };
export function refreshPushState() { pushState().then((v) => { myPush = v; render(); }).catch(() => {}); }
// Belum bisa main bareng → coba gratis: langsung lawan bot; versi pasangan: tawarin lawan bot / panggil pasangan
function needPartner(game, level, bekal = null) {
  if (ready() && oldPeer()) { ui.toast(`Game di HP ${net.peer.name} masih versi lama. Minta dia tutup terus buka lagi ya`); return true; }
  if (ready()) return false;
  if (net.peer && myRole() && net.peer.role === myRole()) { tanyaAku(); return true; }
  const L = getDuoLevel(level), kind = L ? L.type : game;
  if (kind === 'talk') { ui.openTalkSolo(); return true; }
  if (!ui.canBot(kind)) { ui.toast(`${ONLINE_GAMES[kind]?.name || 'Game ini'} cuma bisa dimainin berdua 💞 ajak pasanganmu dulu`); return true; }
  if (bekal?.level != null) level = `t-coop-${bekal.level}`; // rumah yang dipilih di peta
  if (CONFIG.showcase || !myRole()) { ui.sfx('click'); ui.bot(level, level ? null : game); return true; }
  const other = nameOf(myRole() === 'pasangan' ? 'pengirim' : 'pasangan');
  ui.sfx('click');
  ui.modal(`
    <div class="modal-sampul">${sampul(L ? L.type : game, L ? DUO_ICONS[L.type] : ONLINE_GAMES[game].icon)}</div>
    <h2>${esc(other)} belum online</h2>
    <p class="detail">${L ? 'Bintang & pesannya kebuka kalau main berdua. Sambil nunggu, latihan dulu lawan bot.' : 'Panggil dia, atau main lawan bot dulu sambil nunggu.'}</p>
    <div class="modal-actions">
      <button class="btn ghost" data-ol-act="bot" data-lv="${esc(level || '')}" data-g="${esc(level ? '' : game)}">Lawan bot</button>
      <button class="btn" data-ol-act="call">Panggil ${esc(other)}</button>
    </div>`);
  return true;
}

// Ajak main: game bebas (game) atau level (level = id level, Petualangan atau Per game)
// Jalan Pulang Berdua: pilih rumahnya dulu di peta
const orangPeta = () => ['pasangan', 'pengirim'].map((r) => playerLook(r));
export function bukaPeta() {
  ui.sfx('click'); ui.modal(petaHtml(orangPeta()));
  const root = $('#modal'); pasangPeta(root);
  root.querySelector('.peta').addEventListener('click', (e) => { const b = e.target.closest('[data-rumah]'); if (b && !b.disabled) { ui.closeModal(); inviteGame('coop', null, { level: +b.dataset.rumah }); } });
}
// Tebak Gambar: pilih kategorinya dulu, kata yang keluar cuma dari situ
let katAkhir = 'campur';
export function pilihKategori() {
  if (!ready()) { needPartner('pictio', null); return; }
  ui.sfx('click');
  ui.modal(`<div class="kt"><h2>Mau gambar apa?</h2><div class="kt-grid">${Object.entries(KATEGORI).map(([id, k]) => `<button type="button" data-kat="${id}" style="--g:${k.w}" class="${id === katAkhir ? 'on' : ''}"><span>${k.ikon}</span><b>${esc(k.nama)}</b></button>`).join('')}</div><button class="btn ghost" data-ol-act="close">Batal</button></div>`);
  $('#modal .kt').addEventListener('click', (e) => { const b = e.target.closest('[data-kat]'); if (!b) return; katAkhir = b.dataset.kat; ui.closeModal(); inviteGame('pictio', null, { kat: katAkhir }); });
}
const judulBebas = (game, extra) => game === 'pictio' ? `Tebak Gambar · ${kategori(extra?.kat).nama}` : `${ONLINE_GAMES[game].name}${game === 'coop' && extra?.level != null ? ` · Level ${extra.level + 1}` : ''}`;
export function inviteGame(game, level = null, bekal = null) {
  if (needPartner(game, level, bekal)) return;
  const seed = Math.floor(Math.random() * 1e9);
  const L = getDuoLevel(level);
  const kind = L ? L.type : game;
  const extra = { ...matchExtra(kind, 0, L), ...bekal };
  pendingInvite = { game, seed, level, extra };
  send('invite', { game, seed, level, extra, name: me().name, v: VER });
  ui.sfx('click');
  const title = L ? `${duoLabel(L)}${L.track ? '' : ' · ' + DUO_NAMES[L.type]}` : judulBebas(game, extra);
  const icon = sampul(kind, L ? DUO_ICONS[L.type] : ONLINE_GAMES[game].icon);
  ui.modal(`
    <div class="modal-sampul">${icon}</div>
    <h2>Ngajak ${esc(net.peer?.name || '')}…</h2>
    <p class="detail"><b>${esc(title)}</b><br>Nunggu dia pencet "Gas"</p>
    <div class="modal-actions"><button class="btn ghost" data-ol-act="cancel">Batal</button></div>`);
}

// Bekal tiap match: soal (Tebak Pasangan / Samaan) & tingkat (puzzle & kartu nambah tiap match). n = match ke berapa (dari 0)
export function matchExtra(kind, n = 0, L = null) {
  const extra = kind === 'tebak' || kind === 'samaan' ? { qs: pickQuestions(kind, L?.params.rounds || 8) } : {};
  if (!L) extra.tier = Math.min(9, n);
  if (!L && kind === 'coop') extra.level = lanjutKe();
  return extra;
}
function start(inv) {
  pendingInvite = null;
  ui.closeModal();
  if (inv.level != null) ui.startLevel(inv.level, inv.seed, inv.extra || {});
  else if (inv.game === 'talk') ui.openTalk();
  else if (inv.game === 'pictio') ui.openDraw(inv.seed, inv.extra || {});
  else ui.startGame(inv.game, inv.seed, inv.extra || {});
}

export function mountOnline(opts) {
  ui = opts;
  $('#screen-online').addEventListener('click', async (e) => {
    const act = e.target.closest('[data-ol]')?.dataset.ol;
    if (act === 'profile' || act === 'switch') {
      ui.sfx('click');
      if (act === 'switch') forget();
      const role = await askProfile({ sfx: ui.sfx });
      if (role) {
        if (net.channel && net.status === 'on') net.channel.track(me());
        else if (coupleRoom()) joinRoom(coupleRoom());
      }
      render();
      return;
    }
    if (act === 'aku') { ui.sfx('click'); tanyaAku(); return; }
    if (act === 'call') {
      ui.sfx('click');
      const b = e.target.closest('[data-ol]'); b.disabled = true;
      const r = await sendInvite();
      b.disabled = false;
      const nm = nameOf(myRole() === 'pasangan' ? 'pengirim' : 'pasangan');
      if (r.sim) ui.toast(`Di game kalian, ${nm} langsung dapet notifikasi "ngajak main" 📣`);
      else if (r.wait) ui.toast(`Baru aja dipanggil, tunggu bentar ya 😆`);
      else if (r.ok && r.sent) { ui.sfx('gold'); ui.toast(`📣 ${nm} udah dipanggil! Tunggu dia buka game-nya ya`); }
      else if (r.ok) ui.toast(`${nm} belum nyalain notifikasi 🥲 Pakai "Kirim link" aja ya`);
      else ui.toast('Gagal manggil, cek internet terus coba lagi 🥺');
      return;
    }
    if (act === 'push') {
      ui.sfx('click');
      try { myPush = await enablePush(); } catch { myPush = 'ok'; }
      if (myPush === 'on') ui.toast('🔔 Sip! Nanti dikabarin kalau pasanganmu ngajak main');
      render();
      return;
    }
    if (act === 'invite') {
      ui.sfx('click');
      const text = `Yuk main sekarang 💞 Buka menu Main di game kita ya: ${location.origin}${location.pathname}`;
      if (navigator.share) { navigator.share({ text }).catch(() => {}); }
      else { try { await navigator.clipboard.writeText(text); ui.toast('Link-nya udah dicopy, kirim ke dia yaa 💌'); } catch { window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank'); } }
      return;
    }
    if (act === 'retry') { ui.sfx('click'); joinRoom(net.code || coupleRoom()); return; }
    if (act === 'new') { ui.sfx('click'); joinRoom(String(Math.floor(1000 + Math.random() * 9000))); }
    if (act === 'couple') { ui.sfx('click'); joinRoom(coupleRoom()); }
    const tab = e.target.closest('[data-ol-tab]');
    if (tab) { ui.sfx('click'); setTab(tab.dataset.olTab); render(); return; }
    const wd = e.target.closest('[data-ol-world]');
    if (wd) { ui.sfx('click'); openWorld = wd.getAttribute('aria-expanded') === 'true' ? -2 : +wd.dataset.olWorld; render(); return; }
    const go = e.target.closest('[data-duo-go]');
    if (go) { inviteGame('level', go.dataset.duoGo); return; }
    const lvl = e.target.closest('[data-duo]');
    if (lvl && !lvl.disabled) { ui.sfx('click'); levelSheet(getDuoLevel(lvl.dataset.duo)); return; }
    const g = e.target.closest('[data-game]');
    if (g?.dataset.game === 'coop') bukaPeta(); else if (g?.dataset.game === 'pictio') pilihKategori(); else if (g) inviteGame(g.dataset.game);
  });
  $('#screen-online').addEventListener('submit', (e) => {
    if (!e.target.matches('[data-ol-join]')) return;
    e.preventDefault();
    const code = e.target.querySelector('input').value.trim();
    if (!/^\d{4}$/.test(code)) { ui.toast('Kodenya 4 angka yaa'); return; }
    ui.sfx('click');
    joinRoom(code);
  });
  // Tombol di modal (ajakan main)
  $('#modal').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ol-act]');
    if (!btn) return;
    ui.sfx('click');
    const act = btn.dataset.olAct;
    if (act === 'close') ui.closeModal();
    if (act === 'aku') { ui.closeModal(); jadi(btn.dataset.r, true); ui.toast(`Sip, HP ini punya ${nameOf(btn.dataset.r)}`); }
    if (act === 'play') { ui.closeModal(); inviteGame('level', btn.dataset.lv); }
    if (act === 'cancel') { send('cancel'); pendingInvite = null; ui.closeModal(); }
    if (act === 'bot') { ui.closeModal(); ui.bot(btn.dataset.lv || null, btn.dataset.g || null); }
    if (act === 'call') {
      ui.closeModal();
      const c = document.querySelector('#screen-online [data-ol="call"]');
      if (c) c.click(); else ui.toast('Kirim link game-nya ke dia, terus minta buka menu Main');
    }
    if (act === 'no') { send('decline'); ui.closeModal(); }
    if (act === 'yes') {
      const inv = JSON.parse(btn.dataset.inv || 'null');
      if (inv) { send('accept', inv); start(inv); }
    }
  });

  on('invite', (d) => {
    const L = getDuoLevel(d.level);
    const isLevel = !!L;
    const g = isLevel ? null : ONLINE_GAMES[d.game];
    if (!isLevel && !g) return;
    if (d.v !== VER) { send('decline'); ui.toast(`Game di HP ${d.name} masih versi lama. Minta dia tutup terus buka lagi ya`); return; }
    // Dua-duanya ngajak hal yang sama barengan (misal sama-sama pencet Lanjut): langsung mulai, HP "pasangan" yang jadi patokan
    if (pendingInvite && pendingInvite.game === d.game && (pendingInvite.level ?? null) === (d.level ?? null)) {
      if (myRole() !== 'pasangan') { const inv = { game: d.game, seed: d.seed, level: d.level ?? null, extra: d.extra || {} }; send('accept', inv); start(inv); }
      return;
    }
    ui.sfx('pop');
    navigator.vibrate?.(40);
    ui.modal(`
      <div class="modal-sampul">${sampul(isLevel ? L.type : d.game, isLevel ? DUO_ICONS[L.type] : g.icon)}</div>
      <h2>${esc(d.name)} ngajak main!</h2>
      <p class="detail"><b>${esc(isLevel ? `${duoLabel(L)}${L.track ? '' : ' · ' + DUO_NAMES[L.type]}` : judulBebas(d.game, d.extra))}</b><br>${esc(isLevel ? DUO_DESC[L.type] : g.desc)}</p>
      <div class="modal-actions">
        <button class="btn ghost" data-ol-act="no">Nanti</button>
        <button class="btn" data-ol-act="yes" data-inv='${esc(JSON.stringify({ game: d.game, seed: d.seed, level: d.level ?? null, extra: d.extra || {} }))}'>Gas!</button>
      </div>`);
  });
  on('aku', (d) => {
    if (!['pasangan', 'pengirim'].includes(d.role)) return;
    const sama = d.role === myRole();
    if (sama && Date.now() - klaimT < 4000 && myId < d.from) { send('aku', { role: myRole() }); return; } // dua-duanya jawab barengan: satu aja yang ngalah
    if (sama) { jadi(d.role === 'pasangan' ? 'pengirim' : 'pasangan', false); ui.toast(`HP ini sekarang punya ${nameOf(myRole())}`); }
    if (document.querySelector('#modal [data-ol-act="aku"]')) ui.closeModal();
  });
  on('accept', (d) => { if (pendingInvite && d.game === pendingInvite.game && d.seed === pendingInvite.seed) start(d); });
  on('decline', () => { if (pendingInvite) { pendingInvite = null; ui.closeModal(); ui.toast(`${net.peer?.name || 'Dia'} lagi nggak bisa, nanti yaa 🥺`); } });
  on('cancel', () => ui.closeModal());
  on('peer-left', () => { if (pendingInvite) { pendingInvite = null; ui.closeModal(); } });
  on('duo-prog', (d) => { if (mergeDuo(d.stars)) render(); });
}

// Dipanggil tiap buka layar Main Berdua
const TAB_KEY = 'lq-duo-tab';
function setTab(t) { olTab = t === 'free' ? 'free' : 'adv'; try { localStorage.setItem(TAB_KEY, olTab); } catch {} }
try { olTab = localStorage.getItem(TAB_KEY) === 'free' ? 'free' : 'adv'; } catch {}
export function openAdventure() { setTab('adv'); openWorld = -1; render(); }
export function openFree() { setTab('free'); render(); }
export async function enterLobby() {
  render();
  refreshPushState();
  if (!myRole() && CONFIG.showcase) setRole('pasangan'); // coba gratis: tanpa milih profil / tanggal lahir
  if (!myRole()) {
    const role = await askProfile({ sfx: ui?.sfx });
    if (!role) { render(); return; }
  }
  if (!net.code && coupleRoom()) joinRoom(coupleRoom());
  render();
}
export const refreshLobby = () => render();
export const isOnline = () => net.status === 'on' && !!net.peer;
