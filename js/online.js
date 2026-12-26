// Main Berdua (online): dua HP nyambung lewat Supabase Realtime (broadcast + presence), tanpa database.
// Tiap pasangan punya satu room sendiri yang kesambung otomatis (nggak ada kode room: mainnya cuma sama pasangan).
// Pilihannya cuma dua: Petualangan (120 level, tiap level ada pesannya) & Main Terus (satu game, skor jalan terus).
// Pasangan belum online? Tetep bisa main: latihan lawan bot (versi sendirian dari game yang sama).
import { CONFIG } from './config.js';
import { getNames, getFace, getChars } from './personal.js';
import { esc } from './util.js';
import { gameColor, GAME_SUB, sampul } from './game-look.js';
import { KATEGORI, kategori } from './gambar-kata.js';
import { petaHtml, pasangPeta, lanjutKe, bintangRumah } from './peta-rumah.js';
import { duniaHtml, duniaPeta, pasangDunia, tapPeta, taruhOrang } from './peta.js';
import { ikon } from './ikon.js';
import { pasang } from './pasang.js';
import { salin } from './salin.js';
import { lastScores } from './series.js';
import { ONLINE_GAMES } from './online-games.js';
import { whoAmI, askProfile, setRole } from './profile.js';
import { DUO_LEVELS, SEMUA_LEVEL, DUNIA_MAIN, DUO_WORLDS, PER_WORLD, DUO_NAMES, DUO_ICONS, DUO_DESC, DUEL_TYPES, getDuoLevel, duoLabel, duoStars, duoUnlocked, mergeDuo } from './duo-levels.js';
import { pickQuestions } from './couple-questions.js';
import { sendInvite, pushState, enablePush } from './streak.js';
import { pilihan, setRupa } from './rupa.js';
import { ISI, isi as isiPaket, paketku, boleh, gameBoleh, paketGame, paketLevel, jumlahSurat } from './paket.js';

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
const coupleRoom = () => (!CONFIG.demo && !CONFIG.showcase && CONFIG.slug ? `c-${CONFIG.slug}${CONFIG.kunci?.ruang ? `-${CONFIG.kunci.ruang}` : ''}` : null); // game yang dikunci: nama ruangnya cuma dikasih tau ke yang udah masukin PIN

const net = { code: null, channel: null, peer: null, status: 'off', listeners: {} };

function emitLocal(type, data) { (net.listeners[type] || []).slice().forEach((fn) => fn(data)); }
export function on(type, fn) {
  (net.listeners[type] ||= []).push(fn);
  return () => { net.listeners[type] = (net.listeners[type] || []).filter((f) => f !== fn); };
}
export function send(type, data = {}) {
  net.channel?.send({ type: 'broadcast', event: 'm', payload: { t: type, from: myId, ...data } });
}

// Karakterku (hewan & warna) dikirim ke HP pasangan pas nyambung & pas ganti
export function kirimRupa() { const r = myRole(), p = r && pilihan(r); if (p && net.peer) send('rupa', { role: r, ...p }); }

// ---------- Siapa aku ----------
export const myRole = () => whoAmI();
export const nameOf = (role) => getNames()[role] || (role === 'pasangan' ? 'Pemain 1' : 'Pemain 2');
const VER = 3; // naik kalau susunan level / alur main berdua berubah: dua HP harus sama
export const me = () => ({ id: myId, role: myRole(), name: nameOf(myRole()), v: VER, d: DEV, at: Date.now(), p: paketku() });
// Paketnya baru dinaikin dari salah satu HP: susunan levelnya beda, jadi HP yang masih paket lama muat ulang sendiri
const bedaPaket = () => Boolean(net.peer?.p && ISI[net.peer.p] && net.peer.p !== paketku());
let samainT = 0;
function samainPaket() {
  clearTimeout(samainT); if (!bedaPaket() || CONFIG.showcase || net.code !== coupleRoom() || ISI[net.peer.p].t < isiPaket().t) return;
  if (ui.sibuk()) samainT = setTimeout(samainPaket, 4000); else ui.paketBaru(net.peer.p);
}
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
  let lain = Object.entries(state || {}).filter(([k]) => k !== aku.id).map(([, v]) => baru(v || []))
    .filter((p) => p && !(p.d && p.d === aku.d && (p.role === aku.role || !p.role)));
  if (lain.some((p) => p.v === VER)) lain = lain.filter((p) => p.v === VER); // sisa aplikasi versi lama di belakang nggak dianggep
  return baru(lain.filter((p) => p.role && p.role !== aku.role)) || baru(lain);
}

async function leaveRoom() {
  const ch = net.channel;
  Object.assign(net, { channel: null, peer: null, code: null, status: 'off' });
  if (ch) { try { await ch.unsubscribe(); (await client()).removeChannel(ch); } catch {} }
}

let sambungan = 0; // cuma sambungan terakhir yang jalan (tombolnya kepencet 2x = dulu kesambung dobel)
async function joinRoom(code) {
  const ke = ++sambungan, basi = () => ke !== sambungan;
  lupain();
  const beres = leaveRoom();
  net.code = code;
  net.status = 'connecting';
  render();
  await beres;
  if (basi()) return;
  try {
    const sb = await client();
    if (basi()) return;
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
      if (net.peer && net.peer.id !== before) { send('duo-prog', { stars: duoStars() }); kirimRupa(); } // samain progres level & karakter
      samainPaket();
      render();
    });
    ch.on('broadcast', { event: 'm' }, ({ payload }) => { if (payload?.from !== myId) emitLocal(payload.t, payload); });
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), 12000);
      ch.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') { clearTimeout(timer); await ch.track(me()); resolve(); if (net.channel === ch && net.status === 'error') { net.status = 'on'; render(); } } // nyambungnya telat: tetep kepakai
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') { clearTimeout(timer); reject(new Error(status)); }
      });
    });
    if (basi()) return;
    net.status = 'on';
  } catch {
    if (basi()) return;
    net.status = 'error';
  }
  render();
}

// ---------- Tampilan ----------
let ui = null; // { sfx, toast, modal(html), closeModal(), startGame(game, seed), startLevel(idx, seed), openTalk() }

const ready = () => net.status === 'on' && net.peer && myRole() && net.peer.role !== myRole();
const face = (role, name) => { const l = playerLook(role, name); return l.face ? `<img src="${esc(l.face)}" alt="">` : `<i>${l.emoji}</i>`; };

let olTab = 'adv', openWorld = -1; // openWorld -1 = ikut level yang lagi dimainin
// Panggung di atas tab Main: karakter kalian berdua. Yang belum masuk masih bayangan, tombol di tengah hati buat manggil dia.
function roomHtml(role) {
  const p = net.peer, other = role === 'pasangan' ? 'pengirim' : 'pasangan';
  const pick = (r) => `<button type="button" class="ol-pickme" data-ol="profile"><span class="ol-ava">${face(r)}</span><b>${esc(nameOf(r))}</b><small>Ini aku</small></button>`;
  if (!role) return `<div class="lb-siapa"><p class="ol-step"><b>Kamu yang mana?</b><small>Pilih sekali aja, habis itu HP ini inget kamu</small></p>
    <div class="ol-pick">${pick('pasangan')}<span class="ol-vs">💞</span>${pick('pengirim')}</div></div>`;
  const nm = p?.name || nameOf(other), on = ready(), notif = boleh('notif'), tengah = (act, ik, teks, cls = '') => `<button type="button" class="lbs-aksi ${cls}" data-ol="${act}">${ikon(ik, '')}<b>${teks}</b></button>`;
  let t = `${nm} belum masuk`, sub = notif ? 'Panggil biar main bareng' : 'Kirim link biar main bareng', aksi = notif ? tengah('call', 'bell-ringing', 'Panggil') : tengah('invite', 'chat-circle-dots', 'Ajak'), cls = 'sepi';
  if (p && p.role === role) { t = `Dua HP ini sama-sama ${nameOf(role)}`; sub = 'Pilih dulu kamu yang mana'; aksi = tengah('aku', 'user', 'Pilih'); }
  else if (on && oldPeer()) { t = `${nm} masih versi lama`; sub = 'Minta dia tutup terus buka lagi game-nya'; aksi = ''; cls = 'ada warn'; }
  else if (on) { t = `${nm} udah di sini`; sub = 'Pilih mainnya, langsung gas'; aksi = `<span class="lbs-hati">${ikon('heart', '')}</span>`; cls = 'ada'; }
  else if (net.status === 'error') { t = 'Gagal nyambung'; sub = 'Cek internet, terus coba lagi'; aksi = tengah('retry', 'arrows-clockwise', 'Ulangi'); cls = 'sepi warn'; }
  else if (net.status !== 'on') { t = 'Lagi nyambung…'; sub = 'Bentar ya'; aksi = '<span class="lbs-tunggu"><i></i><i></i><i></i></span>'; }
  const orang = (r) => { const hadir = r === role || on; return `<button type="button" class="lbs-orang ${r} ${hadir ? 'hadir' : ''}" data-lb-orang="${r}" aria-label="${esc(nameOf(r))}"><span data-panggung="${r}"><i>${face(r)}</i></span><b>${r === role ? 'Kamu' : esc(nameOf(r))}</b></button>`; };
  return `
    <div class="lbs ${cls}">
      <div class="lbs-latar"><img src="/img/lobi.webp" alt="" width="960" height="540" decoding="async" fetchpriority="high">${orang('pasangan')}${orang('pengirim')}<div class="lbs-tengah">${aksi}</div></div>
      <div class="lbs-info"><i class="lbs-titik" aria-hidden="true"></i><span class="lb-txt" role="status"><b>${esc(t)}</b><small>${esc(sub)}</small></span>${cls === 'sepi' && notif && net.status === 'on' && !p ? '<button type="button" class="lbs-link" data-ol="invite">Kirim link</button>' : ''}</div>
    </div>
    ${myPush === 'ok' ? `<button type="button" class="lb-push" data-ol="push">${ikon('bell-ringing', '')}<span>Biar tau pas ${esc(nameOf(other))} ngajak main</span><b>Nyalain notif</b></button>` : myPush === 'ios-install' && notif ? `<button type="button" class="lb-push" data-ol="pasang">${ikon('device-mobile', '')}<span>Pasang di HP dulu biar dapet notif ajakan</span><b>Caranya</b></button>` : ''}`;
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

// Surat yang udah kebuka tapi belum dibaca: dikasih tau di atas peta (yang lain dicari di petanya, js/peta.js)
const suratBaru = (list) => { const s = list.find((x) => x.open && !x.read); return s ? `<button type="button" class="adv-letter open" data-go="letter" data-letter="${s.wi}">
      <img src="/img/peta/${s.wi}h.webp" alt="" width="52" height="52"><span class="al-txt"><b>Ada surat rahasia dari ${esc(nameOf('pengirim'))}</b><small>Di ${esc(s.world)}, tap buat buka</small></span></button>` : ''; };
// Petualangan: level berikutnya di atas, terus pilihan dunia & petanya
let duniaKini = 0;
function adventureHtml() {
  const stars = duoStars(), next = DUO_LEVELS.find((L) => !stars[L.id] && duoUnlocked(L, stars)), letters = ui.letters?.() || [], lanjut = SEMUA_LEVEL[DUO_LEVELS.length];
  duniaKini = openWorld >= 0 ? openWorld : next ? next.world : Math.max(0, DUNIA_MAIN - 1);
  const surat = letters[duniaKini];
  return `
    ${next ? `<button type="button" class="adv-next" data-duo-go="${next.id}">
      ${badge(next.type, 'big')}<span class="adv-txt"><small>Level ${next.num} · ${kindOf(next.type)}</small><b>${esc(DUO_NAMES[next.type])}</b></span><span class="adv-go">Main</span>
    </button>` : lanjut ? `<button type="button" class="adv-next" data-ol-paket="level" data-lv="${lanjut.num}">
      ${badge(lanjut.type, 'big')}<span class="adv-txt"><small>${DUO_LEVELS.length} level udah tamat</small><b>Lanjut level ${lanjut.num}</b></span><span class="adv-go">Buka</span>
    </button>` : `<div class="adv-next done"><span class="adv-txt"><small>120 dari 120 level</small><b>Semua level tamat!</b></span></div>`}
    ${suratBaru(letters)}
    ${duniaHtml(duniaKini, stars)}
    ${duniaPeta(duniaKini, next, surat && !surat.paket ? surat : null, stars)}`;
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
      ${!s && L.num % 3 === 0 && L.world < jumlahSurat() ? `<p class="ls-hadiah">${L.num % PER_WORLD ? 'Abis level ini ada potongan surat ngumpet di peta' : 'Abis level ini surat rahasianya kebuka'}</p>` : ''}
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
  const ubin = (id) => { const k = !gameBoleh(id); return `<button type="button" class="pt ${k ? 'kunci' : ''}" ${k ? `data-ol-paket="game" data-g="${id}"` : `data-game="${id}"`} style="--g:${gameColor(id)}">
      <span class="pt-ic">${sampul(id, ONLINE_GAMES[id].icon)}${k ? '<u aria-hidden="true">🔒</u>' : ''}</span><b>${esc(ONLINE_GAMES[id].name)}</b><small class="${last.by[id] ? 'sc' : ''}">${esc(last.by[id] || GAME_SUB[id] || '')}</small></button>`; };
  const semua = GROUPS.flatMap(([, , ids]) => ids), terkunci = (p) => semua.filter((id) => !gameBoleh(id) && paketGame(id) === p);
  const grup = isiPaket().game ? [['Punya kalian', 'Main sepuasnya', semua.filter(gameBoleh)], ...['normal', 'custom'].map((p) => [`Buka di ${ISI[p].nama}`, `${terkunci(p).length} game`, terkunci(p)])].filter(([, , ids]) => ids.length) : GROUPS;
  return grup.map(([t, sub, ids]) => `<div class="pt-head"><b>${t}</b><small>${sub}</small></div>
    <div class="pt-grid">${ids.map(ubin).join('')}</div>`).join('');
}

let petaLama = '', kamarLama = '', dipasang = false;
function render() {
  if (!ui) return;
  const role = myRole(), kamar = $('#ol-room'), html = roomHtml(role);
  if (html !== kamarLama || !kamar.firstElementChild) { // karakternya dipindah ke yang baru, jadi nggak kedip tiap statusnya ganti
    const lama = Object.fromEntries([...kamar.querySelectorAll('[data-panggung].jadi')].map((x) => [x.dataset.panggung, x])); kamar.innerHTML = html; kamarLama = html;
    for (const x of kamar.querySelectorAll('[data-panggung]')) if (lama[x.dataset.panggung]) x.replaceWith(lama[x.dataset.panggung]);
  }
  if (kamar.offsetParent) for (const x of kamar.querySelectorAll('[data-panggung]')) taruhOrang(x, x.dataset.panggung);
  const mode = (id, t, sub) => `<button type="button" role="tab" data-ol-tab="${id}" aria-selected="${olTab === id}"><span class="lm-g" aria-hidden="true">${id === 'adv' ? '<img src="/img/peta/m.webp" alt="" width="560" height="238" decoding="async">' : (isiPaket().game ? isiPaket().game.slice(0, 3) : ['pillow', 'sumo', 'cook']).map((g) => sampul(g)).join('')}</span><b>${t}</b><small>${sub}</small></button>`;
  const isi = `<div class="lb-modes" role="tablist" aria-label="Pilih cara main">
      ${mode('adv', 'Petualangan', `${Math.min(isiPaket().level, SEMUA_LEVEL.length)} level, ada pesannya`)}${mode('free', 'Main Terus', `${isiPaket().game?.length || Object.keys(ONLINE_GAMES).length} game, adu skor`)}
    </div>${olTab === 'adv' ? adventureHtml() : freeHtml()}`;
  const peta = $('#ol-map'), nampak = Boolean(peta.offsetParent);
  if (isi !== petaLama || !peta.firstElementChild) { peta.innerHTML = isi; petaLama = isi; dipasang = false; }
  if (olTab === 'adv' && nampak && !dipasang) { dipasang = true; pasangDunia(peta, { wi: duniaKini, next: DUO_LEVELS.find((L) => !duoStars()[L.id] && duoUnlocked(L)), sfx: ui.sfx, toast: ui.toast }); }
  peta.classList.toggle('waiting', !role);
}

let myPush = 'unsupported'; // status notifikasi HP ini (buat ajakan "nyalain notif")
if (window.__lqTest) window.__olTest = { net: () => net, render: () => render(), setPush: (v) => { myPush = v; } };
export function refreshPushState() { pushState().then((v) => { myPush = v; render(); }).catch(() => {}); }
// Belum bisa main bareng → coba gratis: langsung lawan bot; versi pasangan: tawarin lawan bot / panggil pasangan
function needPartner(game, level, bekal = null) {
  if (ready() && bedaPaket()) { ui.toast(`Paket kalian baru berubah. Minta ${net.peer.name} tutup terus buka lagi ya`); samainPaket(); return true; }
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
  if (terkunciPaket('coop')) return;
  ui.sfx('click'); ui.modal(petaHtml(orangPeta()));
  const root = $('#modal'); pasangPeta(root);
  root.querySelector('.peta').addEventListener('click', (e) => { const b = e.target.closest('[data-rumah]'); if (b && !b.disabled) { ui.closeModal(); inviteGame('coop', null, { level: +b.dataset.rumah }); } });
}
// Tebak Gambar: pilih kategorinya dulu, kata yang keluar cuma dari situ
let katAkhir = 'campur';
export function pilihKategori() {
  if (terkunciPaket('pictio')) return;
  if (!ready()) { needPartner('pictio', null); return; }
  ui.sfx('click');
  ui.modal(`<div class="kt"><h2>Mau gambar apa?</h2><div class="kt-grid">${Object.entries(KATEGORI).map(([id, k]) => `<button type="button" data-kat="${id}" style="--g:${k.w}" class="${id === katAkhir ? 'on' : ''}"><span>${k.ikon}</span><b>${esc(k.nama)}</b></button>`).join('')}</div><button class="btn ghost" data-ol-act="close">Batal</button></div>`);
  $('#modal .kt').addEventListener('click', (e) => { const b = e.target.closest('[data-kat]'); if (!b) return; katAkhir = b.dataset.kat; ui.closeModal(); inviteGame('pictio', null, { kat: katAkhir }); });
}
const judulBebas = (game, extra) => game === 'pictio' ? `Tebak Gambar · ${kategori(extra?.kat).nama}` : `${ONLINE_GAMES[game].name}${game === 'coop' && extra?.level != null ? ` · Level ${extra.level + 1}` : ''}`;

// ---------- Ajakan main ----------
// Tiap ajakan punya nomor sendiri (seed). Jawaban cuma dihitung kalau nomornya cocok, jadi jawaban telat, tab lama,
// atau HP lain nggak bikin notif "lagi nggak bisa" yang nyasar. Selama nunggu, ajakannya diulang tiap 2 detik ('ajak'):
// pesan yang ilang keganti, dan pasangan yang baru buka aplikasinya langsung lihat.
let keluar = null; // ajakanku yang lagi nunggu jawaban
let masuk = null; // ajakan dia yang belum kujawab
let lepas = null; // ajakanku yang ngalah karena barengan
let barusan = null; // ajakan yang barusan kuterima
const jawab = new Map(); // nomor ajakan → 'ya' | 'nggak' | 'batal'
const SABAR = 20; // detik: ajakan yang nggak diulang lagi dianggep udah lewat
let detak = 0;
const sama = (a, b) => a.game === b.game && (a.level ?? null) === (b.level ?? null);
const tampil = (seed) => document.querySelector(`#modal:not(.hidden) [data-ajak="${seed}"]`);
const tutup = (seed) => { if (tampil(seed)) ui.closeModal(); };
const paket = (a) => ({ game: a.game, seed: a.seed, level: a.level ?? null, extra: a.extra || {} });
const kirimAjakan = (jenis) => send(jenis, { ...paket(keluar), name: me().name, v: VER, ping: 1, ...(keluar.gantiin ? { gantiin: keluar.gantiin } : {}) });
function jaga() { if (keluar || masuk) detak ||= setInterval(tik, 1000); else { clearInterval(detak); detak = 0; } }
function lupain() { if (keluar) tutup(keluar.seed); if (masuk) tutup(masuk.seed); keluar = masuk = lepas = barusan = null; jaga(); }
function batalin() { const a = keluar; keluar = null; jawab.set(a.seed, 'batal'); send('cancel', { seed: a.seed }); tutup(a.seed); jaga(); }
function tik() {
  if (keluar) {
    const a = keluar;
    if (!tampil(a.seed)) batalin(); // jendelanya udah ketutup yang lain: jangan nunggu diem-diem
    else if (net.peer) { a.hilang = 0; if (++a.n % 2 === 0) kirimAjakan('ajak'); }
    else if (++a.hilang > 6) { batalin(); ui.toast('Koneksinya putus, coba ajak lagi ya'); }
  }
  if (masuk) {
    const m = masuk;
    m.hilang = net.peer ? 0 : m.hilang + 1;
    if ((m.ping && --m.sisa <= 0) || m.hilang > 6) { masuk = null; tutup(m.seed); }
    else if (document.querySelector('#modal').classList.contains('hidden') && !ui.sibuk()) tampilin(m); // tadi ketutup jendela lain
  }
  jaga();
}
// Game / level yang nggak ada di paketnya: buka lembar naik paket
function terkunciPaket(game, level = null) {
  if (level != null) { const L = SEMUA_LEVEL.find((x) => x.id === level); if (!L || L.num <= DUO_LEVELS.length) return false; ui.sfx('click'); ui.naik({ level: L.num }); return true; }
  if (gameBoleh(game)) return false; ui.sfx('click'); ui.naik({ game, judul: ONLINE_GAMES[game]?.name }); return true;
}
export function inviteGame(game, level = null, bekal = null) {
  if (terkunciPaket(game, level)) return;
  if (needPartner(game, level, bekal)) return;
  if (keluar && tampil(keluar.seed) && sama(keluar, { game, level })) return; // kepencet 2x
  if (masuk && sama(masuk, { game, level })) { ui.sfx('click'); terima(masuk); return; } // dia udah ngajak yang sama: langsung mulai
  const seed = Math.floor(Math.random() * 1e9);
  const L = getDuoLevel(level);
  const kind = L ? L.type : game;
  const extra = { ...matchExtra(kind, 0, L), ...bekal };
  if (keluar) jawab.set(keluar.seed, 'batal');
  keluar = { game, seed, level, extra, n: 0, hilang: 0, gantiin: masuk?.seed };
  if (masuk) { jawab.set(masuk.seed, 'nggak'); masuk = null; }
  kirimAjakan('invite');
  ui.sfx('click');
  const title = L ? `${duoLabel(L)}${L.track ? '' : ' · ' + DUO_NAMES[L.type]}` : judulBebas(game, extra);
  const icon = sampul(kind, L ? DUO_ICONS[L.type] : ONLINE_GAMES[game].icon);
  ui.modal(`
    <div class="modal-sampul" data-ajak="${seed}">${icon}</div>
    <h2>Ngajak ${esc(net.peer?.name || '')}…</h2>
    <p class="detail"><b>${esc(title)}</b><br>Nunggu dia pencet "Gas"</p>
    <div class="modal-actions"><button class="btn ghost" data-ol-act="cancel">Batal</button></div>`);
  jaga();
}
function tampilin(d) {
  const L = getDuoLevel(d.level), g = L ? null : ONLINE_GAMES[d.game];
  ui.sfx('pop');
  navigator.vibrate?.(40);
  ui.modal(`
    <div class="modal-sampul" data-ajak="${Number(d.seed)}">${sampul(L ? L.type : d.game, L ? DUO_ICONS[L.type] : g.icon)}</div>
    <h2>${esc(d.name)} ngajak main!</h2>
    <p class="detail"><b>${esc(L ? `${duoLabel(L)}${L.track ? '' : ' · ' + DUO_NAMES[L.type]}` : judulBebas(d.game, d.extra))}</b><br>${esc(L ? DUO_DESC[L.type] : g.desc)}</p>
    <div class="modal-actions">
      <button class="btn ghost" data-ol-act="no">Nanti</button>
      <button class="btn" data-ol-act="yes">Gas!</button>
    </div>`);
}
function terima(m) {
  const inv = paket(m);
  jawab.set(inv.seed, 'ya'); barusan = { ...inv, from: m.from, t: Date.now() };
  send('accept', inv); start(inv);
}
// Pesan dari tab / sisa koneksi HP ini sendiri
const punyaku = (id) => { const p = (net.channel?.presenceState?.()[id] || []).at(-1); return Boolean(p && p.d && p.d === DEV && p.role === myRole()); };
function adaAjakan(d) {
  if (punyaku(d.from)) return;
  if (!getDuoLevel(d.level) && !ONLINE_GAMES[d.game]) return;
  if (d.v !== VER) { // yang ngajak udah dikabarin HP-nya sendiri; tab lama nggak usah ikut nolak
    if (d.from === net.peer?.id) ui.toast(`Game di HP ${d.name} masih versi lama. Minta dia tutup terus buka lagi ya`);
    return;
  }
  const j = jawab.get(d.seed);
  if (j === 'ya') { if (barusan?.seed === d.seed && ui.masihMain(barusan)) send('accept', paket(barusan)); else send('decline', { seed: d.seed }); return; } // jawabanku tadi nggak nyampe
  if (j) { if (j === 'nggak') send('decline', { seed: d.seed }); return; }
  if (masuk?.seed === d.seed) { masuk.sisa = SABAR; masuk.from = d.from; return; }
  if (keluar && !tampil(keluar.seed)) batalin();
  if (keluar && d.gantiin !== keluar.seed) {
    // Dua-duanya ngajak barengan: ajakan HP "pasangan" yang dipakai
    if (myRole() === 'pasangan') {
      if (sama(keluar, d)) { const a = keluar; clearTimeout(a.ulang); a.ulang = setTimeout(() => { if (keluar === a) kirimAjakan('invite'); }, 700); }
      return;
    }
    lepas = keluar;
    if (sama(keluar, d)) { terima(d); return; }
  }
  keluar = null;
  masuk = { ...paket(d), name: d.name, from: d.from, ping: Boolean(d.ping), sisa: SABAR, hilang: 0 };
  tampilin(masuk);
  jaga();
}

// Bekal tiap match: soal (Tebak Pasangan / Samaan) & tingkat (puzzle & kartu nambah tiap match). n = match ke berapa (dari 0)
export function matchExtra(kind, n = 0, L = null) {
  const extra = kind === 'tebak' || kind === 'samaan' ? { qs: pickQuestions(kind, L?.params.rounds || 8) } : {};
  if (!L) extra.tier = Math.min(9, n);
  if (!L && kind === 'coop') extra.level = lanjutKe();
  return extra;
}
function start(inv) {
  keluar = masuk = lepas = null;
  jaga();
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
    if (act === 'profile') {
      ui.sfx('click');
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
      else if (await salin(text)) ui.toast('Link disalin, tinggal kirim ke dia'); else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
      return;
    }
    if (act === 'retry') { ui.sfx('click'); if (coupleRoom()) joinRoom(coupleRoom()); return; }
    if (act === 'pasang') { ui.sfx('click'); pasang({ sfx: ui.sfx, toast: ui.toast }); return; }
    const og = e.target.closest('[data-lb-orang]');
    if (og) { ui.sfx('boing'); og.classList.remove('loncat'); void og.offsetWidth; og.classList.add('loncat'); return; }
    const tab = e.target.closest('[data-ol-tab]');
    if (tab) { ui.sfx('click'); setTab(tab.dataset.olTab); render(); return; }
    const wd = e.target.closest('[data-ol-world]');
    if (wd) { ui.sfx('click'); openWorld = +wd.dataset.olWorld; render(); return; }
    if (tapPeta(e, { sfx: ui.sfx, toast: ui.toast, modal: ui.modal, ulang: render })) return;
    const pk = e.target.closest('[data-ol-paket]');
    if (pk) { ui.sfx('click'); const j = pk.dataset.olPaket; ui.naik(j === 'level' ? { level: +pk.dataset.lv } : j === 'game' ? { game: pk.dataset.g, judul: ONLINE_GAMES[pk.dataset.g].name } : { fitur: j }); return; }
    const go = e.target.closest('[data-duo-go]');
    if (go) { inviteGame('level', go.dataset.duoGo); return; }
    const lvl = e.target.closest('[data-duo]');
    if (lvl && !lvl.disabled) { ui.sfx('click'); levelSheet(getDuoLevel(lvl.dataset.duo)); return; }
    const g = e.target.closest('[data-game]');
    if (g?.dataset.game === 'coop') bukaPeta(); else if (g?.dataset.game === 'pictio') pilihKategori(); else if (g) inviteGame(g.dataset.game);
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
    if (act === 'cancel') { if (keluar) batalin(); else ui.closeModal(); }
    if (act === 'bot') { ui.closeModal(); ui.bot(btn.dataset.lv || null, btn.dataset.g || null); }
    if (act === 'call') {
      ui.closeModal();
      const c = document.querySelector('#screen-online :is([data-ol="call"], [data-ol="invite"])');
      if (c) c.click(); else ui.toast('Kirim link game-nya ke dia, terus minta buka menu Main');
    }
    if (act === 'no') { if (masuk) { jawab.set(masuk.seed, 'nggak'); send('decline', { seed: masuk.seed }); masuk = null; jaga(); } ui.closeModal(); }
    if (act === 'yes') { if (masuk) terima(masuk); else ui.closeModal(); }
  });

  on('invite', adaAjakan);
  on('ajak', adaAjakan);
  on('aku', (d) => {
    if (!['pasangan', 'pengirim'].includes(d.role)) return;
    const sama = d.role === myRole();
    if (sama && Date.now() - klaimT < 4000 && myId < d.from) { send('aku', { role: myRole() }); return; } // dua-duanya jawab barengan: satu aja yang ngalah
    if (sama) { jadi(d.role === 'pasangan' ? 'pengirim' : 'pasangan', false); ui.toast(`HP ini sekarang punya ${nameOf(myRole())}`); }
    if (document.querySelector('#modal [data-ol-act="aku"]')) ui.closeModal();
  });
  on('accept', (d) => {
    if (punyaku(d.from)) return;
    if (keluar?.seed === d.seed) start(paket(keluar));
    else if (lepas?.seed === d.seed) start(paket(lepas));
    else if (masuk?.seed === d.seed) { masuk = null; tutup(d.seed); jaga(); } // udah diterima di HP dia yang satunya
    else if (jawab.get(d.seed) === 'batal') send('cancel', { seed: d.seed }); // telat: ajakannya udah kubatalin
  });
  on('decline', (d) => {
    if (punyaku(d.from)) return;
    if (d.seed != null && masuk?.seed === d.seed) { masuk = null; tutup(d.seed); jaga(); return; }
    // Versi lama nolak tanpa nomor: cuma dihitung kalau dari HP pasangan yang lagi dipakai
    if (!keluar || (d.seed != null ? d.seed !== keluar.seed : d.from !== net.peer?.id)) return;
    if (!tampil(keluar.seed)) { batalin(); return; } // udah kututup duluan
    const a = keluar; keluar = null; tutup(a.seed); jaga();
    ui.toast(`${net.peer?.name || 'Dia'} lagi nggak bisa, nanti yaa 🥺`);
  });
  on('cancel', (d) => {
    if (punyaku(d.from)) return;
    if (masuk && (d.seed != null ? d.seed === masuk.seed : d.from === masuk.from)) { const m = masuk; masuk = null; jawab.set(m.seed, 'batal'); tutup(m.seed); jaga(); return; }
    // Dia batalin pas banget aku pencet Gas: jangan ditinggal nunggu sendirian
    const b = barusan;
    if (b && (d.seed != null ? d.seed === b.seed : d.from === b.from && Date.now() - b.t < 3000)) { barusan = null; if (ui.masihMain(b)) ui.batalMain(`${net.peer?.name || 'Dia'} batal ngajak`); }
  });
  on('rupa', (d) => { if (d.role && d.role !== myRole() && !punyaku(d.from)) setRupa({ [d.role]: { h: d.h, w: d.w } }); });
  on('duo-prog', (d) => { if (mergeDuo(d.stars)) render(); });
  document.addEventListener('lq:rupa', () => { petaLama = ''; render(); }); // ganti karakter: panggung & petanya ikut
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
/** nyambung diem-diem dari layar lain (chat) */
export function sambung() { if (!net.code && coupleRoom() && myRole()) joinRoom(coupleRoom()); }
export const refreshLobby = () => render();
export const isOnline = () => net.status === 'on' && !!net.peer;
