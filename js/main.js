import './versi.js'; // paling atas: main.js baru jalan kalau berkasnya satu versi semua
import { setPaused } from './pause.js';
import { showHowto, hasHowto, seenHowto } from './howto.js';
import { CONFIG } from './config.js';
import { fxWatch } from './fx.js';
import { setupNav } from './nav.js';
import { maybeWelcome } from './welcome.js';
import { renderKoleksi, renderH2H } from './memories.js';
import { bump, playedType, getStats } from './stats.js';
import { duoParams, DUO_LEVELS, SEMUA_LEVEL, DUNIA_MAIN, duoStars as duoStarsAll } from './duo-levels.js';
import { ISI, boleh, gameBoleh, paketku, paketLevel, jumlahSurat } from './paket.js';
import { track } from './track.js';
import { gameTile, gameHead, gameColor, sampul } from './game-look.js';
import { initPet, grantCoins, partnerDaily, recordMatch, getShared, getSaver, hariSelamat, simpanRupa, isiDompet, beliPakaiKoin, klaimBelanja, namaPet, namaAcc } from './pet.js';
import { rupaBerdua, setRupa } from './rupa.js';
import { bukaKarakter } from './karakter.js';
import { pasangBelanja, mulaiBelanja, bukaPaket, bukaBonus, adaBonus, muatPaketBaru } from './belanja.js';
import { iklanBar, iklanHabisMain, tutupIklan } from './iklan.js';
import { mulaiChat, bukaChat, tutupChat, lencana } from './chat.js';
import { pasang, perluPasang, bisaLangsung, onPasang } from './pasang.js';
import { renderRiwayat, bukaGame } from './riwayat.js';
import { initSaver, barisSaver } from './penyelamat.js';
import { RUMAH } from './peta-rumah.js';
import { initDaily, renderDaily, track as trackDaily } from './daily.js';
import { getNames, setNames, fill, getLook, setLook, getChars, getFace, saveFace, clearFace } from './personal.js';
import { THEMES, CHARACTERS, applyTheme } from './themes.js';
import { SHOWCASES } from './showcase.js';
import { initTalk, kartuHariIni } from './talk.js';
import { initDraw } from './draw.js';
import { bukaHarta, kepingBaru } from './peta.js';
import { pasangSurat, gayaSurat } from './surat.js';
import { mountOnline, enterLobby, refreshLobby, inviteGame, openFree, openAdventure, bukaPeta, pilihKategori, matchExtra, kirimRupa, on as onNet, send as sendNet, me as meNet, peer as peerNet, playerLook } from './online.js';
import { ONLINE_GAMES, LEVEL_GAMES } from './online-games.js';
import { newSeries, addMatch, saveLast, lastScores, hudScore, matchHtml, finalHtml, finalTitle, tally, isTeam, cleanLog } from './series.js';
import { DUO_NAMES, DUO_ICONS, DUO_WORLDS, trackLevel, recordDuo, duoUnlocked, getDuoLevel, nextDuoLevel, duoLabel, duoMsg, duoCleared, openAllDuo, isAction, PER_WORLD, letterLevel, letterOf } from './duo-levels.js';
import { askProfile, forget as forgetProfile, whoAmI } from './profile.js';
import { LEVEL_MAP, PATTERN, EXTRA_SLOTS, TYPE_NAME, typeOf } from './level-map.js';
import { sfx, toggleMute, isMuted, toggleMusic, isMusicOff, holdMusic, lajuMusik } from './audio.js';
import { mulaiSuara, stopSuara, celetuk, siapinSuara } from './suara.js';
import { confetti } from './confetti.js';
import { applySettings, openSettings } from './settings.js';
import { esc, pick, shuffle } from './util.js';
import { offerCard, buyBar, rp, offerPrice, hargaPaket, linkPaket } from './offer.js';
import { initPixel, px, offerData } from './pixel.js';
import { renderHub, mountBuyBar, makeClock, promoHtml, offerSheet, closeSheet, backOffer, lockedOffer, trialGame, lockedGame, markPlayed } from './trial.js';
import { setRole } from './profile.js';
import { jagaKunci } from './kunci.js';
import { bukaProfil, gantiFoto, bisaGantiFoto, profilTeks } from './akun.js';

// Coba gratis (/?lihat=coba): satu halaman utama, game lawan bot 20 detik, ujungnya ngajak beli
const TRIAL = Boolean(CONFIG.trialMode);
let trialRoot = null, trialBack = false;
import { COOP_LEVELS } from './games/coop.js';
import { lazyStart, prefetchGame } from './game-loader.js';
import { streakEnabled, getPlayer, setPlayer, clearPlayer, recordPlay, flushPlays, pendingPlays, loadStreak, notifyPlayed, pushState, enablePush, setBadge } from './streak.js';

// Game yang pakai PIN: PIN-nya diganti pas game lagi kebuka → minta PIN lagi
if (!CONFIG.demo && !CONFIG.showcase && CONFIG.slug) jagaKunci();

// ---------- Dunia & level ----------
// Di demo semua puzzle pakai foto yang diupload pengunjung (atau gambar contoh).
const SAMPLE_PHOTO = '/img/contoh-foto.jpg';
const PUZZLE = (size, time, aspect = '3 / 4') => ({ image: SAMPLE_PHOTO, aspect, caption: '{pasangan} & {pengirim} 💖', size, time });

// Parameter game baru per tingkat (wi = dunia 0–4). Muka & karakter diisi di levelParams().
const G = {
  stack: (wi) => ({ type: 'stack', target: [6, 8, 9, 10, 10][wi], speed: 170 + wi * 25, speedUp: 6, lives: 3 }),
  runner: (wi, obstacles) => ({ type: 'runner', time: [20, 24, 26, 28, 28][wi], speed: 230 + wi * 20, gapMin: 1.05 - wi * 0.07, gapMax: 1.8 - wi * 0.1, lives: 3, obstacles }),
  throw: (wi) => ({ type: 'throw', target: [5, 6, 7, 7, 7][wi], throws: [10, 11, 11, 11, 11][wi], speed: 120 + wi * 25, speedUp: 10, jitter: 0.2 + wi * 0.1 }),
  maze: (wi) => ({ type: 'maze', cols: [5, 6, 7, 7, 8][wi], rows: [7, 8, 9, 10, 11][wi], time: [45, 50, 55, 60, 60][wi] }),
  // Panah Cinta sengaja dibuat santai: zona nggak pernah lebih kecil dari 20% bar
  timing: (wi) => ({ type: 'timing', target: [5, 5, 6, 6, 6][wi], lives: 3, zone: [0.3, 0.29, 0.27, 0.25, 0.24][wi], minZone: 0.2, shrink: 0.01, speed: [1.9, 2, 2.1, 2.2, 2.3][wi], speedUp: 0.05 }),
  simon: (target, speed) => ({ type: 'simon', target, speed, lives: 3 }),
  fly: (target, gap, speed, spacing) => ({ type: 'fly', target, gap, speed, spacing, lives: 3 }),
  odd: (rounds, maxSize, time) => ({ type: 'odd', rounds, maxSize, time }),
  // Game seru yang baru: makin ke dunia belakang makin susah
  race: (wi) => ({ type: 'race', goal: [500, 700, 900, 1100, 1300][wi], lives: 3 }),
  fight: (wi) => ({ type: 'fight', botLevel: wi }),
  penalty: (wi) => ({ type: 'penalty', goal: [4, 5, 5, 5, 5][wi], botLevel: wi }),
  pillow: (wi) => ({ type: 'pillow', botLevel: wi }),
  sumo: (wi) => ({ type: 'sumo', botLevel: wi }),
  balloon: (wi) => ({ type: 'balloon', goal: [150, 250, 350, 450, 550][wi] }),
  math: (wi) => ({ type: 'math', target: [8, 10, 12, 14, 16][wi], time: [70, 70, 65, 65, 60][wi], start: Math.min(4, wi) }),
  cook: (wi) => ({ type: 'cook', goal: [3, 4, 4, 5, 6][wi] }),
  bomb: (wi) => ({ type: 'bomb', bots: [1, 2, 2, 3, 3][wi], botLevel: wi }),
  coop: (n) => ({ type: 'coop', level: n }),
  memory: (pairs, time) => ({ type: 'memory', pairs, time }),
  catch: (d) => ({ type: 'catch', d }),
  pop: (d) => ({ type: 'pop', d }),
};

// Tiap dunia 12 level, semuanya jenis game beda (susunannya di js/level-map.js).
const WORLDS = [
  { name: 'Taman Bunga', icon: '🌸', theme: 'w-flower', player: '🧺',
    memory: ['🌸', '🌷', '🌻', '🌼', '🍓', '🌺', '🦋', '🐞', '🌈', '🍀', '🐰', '🍄'],
    catchGood: ['🌸', '🌷', '💖'],
    slots: { 0: G.memory(3, 33), 1: G.race(0), 2: G.catch(0), 3: G.fight(0), 4: G.penalty(0) },
    a: G.coop(0), b: G.pop(0.5), c: G.cook(0), d: G.fly(6, 225, 140, 240), e: G.bomb(0), f: G.pillow(0),
    bonus: PUZZLE(3, 90) },
  { name: 'Kota Permen', icon: '🍭', theme: 'w-candy', player: '🧺',
    memory: ['🍭', '🍬', '🧁', '🍩', '🍰', '🍪', '🍫', '🍦', '🍡', '🍮', '🎂', '🍒'],
    catchGood: ['🍬', '🍭', '🧁'],
    slots: { 0: G.race(1), 1: G.stack(1), 2: G.fight(1), 3: G.penalty(1), 4: G.cook(1) },
    a: G.coop(2), b: G.odd(8, 6, 50), c: G.throw(1), d: G.bomb(1), e: G.timing(1), f: G.pillow(1),
    bonus: PUZZLE(3, 90) },
  { name: 'Pantai Cinta', icon: '🏖️', theme: 'w-beach', player: '🪣',
    memory: ['🐚', '🦀', '🐠', '🐬', '🌴', '🍉', '🍍', '🥥', '🐳', '⛱️', '🦩', '🐙'],
    catchGood: ['🐚', '🍉', '🐠'],
    slots: { 0: G.penalty(2), 1: G.memory(6, 40), 2: G.bomb(2), 3: G.coop(3), 4: G.pillow(2) },
    a: G.race(2), b: G.simon(6, 560), c: G.fight(2), d: G.cook(2), e: G.runner(2, ['🦀', '🐚', '🪨']), f: G.maze(2),
    bonus: PUZZLE(4, 150) },
  { name: 'Langit Bintang', icon: '🌙', theme: 'w-night', player: '🧺',
    memory: ['🌙', '⭐', '🪐', '☁️', '🦄', '🌠', '🔭', '🚀', '🌈', '💫', '🛸', '🎈'],
    catchGood: ['⭐', '🌙', '💫'],
    slots: { 0: G.cook(3), 1: G.fight(3), 2: G.race(3), 3: G.bomb(3), 4: G.pillow(3) },
    a: { type: 'puzzle', ...PUZZLE(3, 150) }, b: G.coop(5), c: G.penalty(3), d: G.catch(3), e: G.fly(10, 195, 165, 220), f: G.stack(3),
    bonus: PUZZLE(4, 180) },
  { name: 'Rumah Kita', icon: '🏡', theme: 'w-home', player: '🧺',
    memory: ['🦉', '🐱', '🏡', '☕', '🧸', '🎀', '🍪', '🐾', '🕯️', '🌙', '💌', '🧶'],
    catchGood: ['🐾', '🧶', '💌'],
    slots: { 0: G.fight(4), 1: G.cook(4), 2: G.memory(8, 55), 3: G.bomb(4), 4: G.pillow(4) },
    a: G.race(4), b: G.penalty(4), c: G.pop(3.5), d: G.throw(4), e: G.odd(9, 6, 55), f: G.timing(4),
    bonus: PUZZLE(4, 150) },
];
// Pastikan jenis game di sini sama dengan js/level-map.js (dipakai CMS buat label)
WORLDS.forEach((w, wi) => {
  for (const slot of [0, 1, 2, 3, 4, ...EXTRA_SLOTS]) {
    const here = typeof slot === 'number' ? w.slots[slot]?.type : w[slot].type;
    if (here !== typeOf(wi, slot)) console.warn(`level-map.js beda dengan main.js: dunia ${wi + 1} slot ${slot}`);
  }
});
const TYPE_ICON = {
  memory: '🃏', catch: '🧺', pop: '👆', quiz: '💌', puzzle: '🧩', odd: '🔍', simon: '🎵', fly: '🦉',
  stack: '🎂', runner: '🏃', throw: '🎯', maze: '🧭', timing: '💘',
  race: '🏍️', fight: '🥊', penalty: '⚽', pillow: '🛏️', cook: '🧑‍🍳', bomb: '💣', coop: '🏠', sumo: '🤼', math: '🧮', balloon: '🎈',
};
// Game dimuat pas mau dimainin (lihat game-loader.js); Jalan Pulang tetep langsung karena data levelnya dipake di peta
const STARTERS = {
  memory: lazyStart('memory'), catch: lazyStart('catch'), pop: lazyStart('pop'), quiz: lazyStart('quiz'), puzzle: lazyStart('puzzle'), odd: lazyStart('odd'), simon: lazyStart('simon'), fly: lazyStart('fly'), stack: lazyStart('stack'), runner: lazyStart('runner'), throw: lazyStart('throw'), maze: lazyStart('maze'), timing: lazyStart('timing'), race: lazyStart('race'), fight: lazyStart('fight'), penalty: lazyStart('penalty'), pillow: lazyStart('pillow'), sumo: lazyStart('sumo'), math: lazyStart('math'), cook: lazyStart('cook'), bomb: lazyStart('bomb'),
  balloon: lazyStart('balloon'),
  coop: lazyStart('coop'),
};
const NO_COUNTDOWN = ['quiz', 'puzzle'];
// Surat kebuka setelah game tamat sekali (kuis terakhir), habis itu bisa dibuka kapan aja.
const LETTER_LEVEL = CONFIG.demo ? 'w0-5' : 'w4-5';

const catchParams = (w, d) => ({
  time: 30, lives: 3, target: Math.round(14 + d * 4),
  speed: 160 + d * 45, spawn: Math.max(0.36, 0.8 - d * 0.12), badRate: 0.15 + d * 0.05,
  good: w.catchGood, bad: ['💔', '🌶️'], gold: '💎', player: w.player,
});
const popParams = (wi, d) => ({
  time: 30, cols: wi < 3 ? 3 : 4, rows: wi < 2 ? 3 : 4, target: Math.round(14 + d * 4),
  interval: Math.max(420, 900 - d * 130), stay: Math.max(650, 1300 - d * 170),
  badRate: 0.15 + d * 0.04, multi: d * 0.12, good: ['🦉', '🐱'], bad: ['🐝'], gold: '💖', // good diganti karakter di levelParams
});

function originalParams(w, wi, k) {
  const type = PATTERN[k];
  const d = Math.min(wi, 3) + (k >= 3 ? 0.5 : 0); // tingkat kesulitan 0 … 3.5 (dunia 5 setara dunia 4)
  if (type === 'memory') {
    const pairs = [[3, 4], [4, 6], [6, 8], [8, 10], [8, 10]][wi][k >= 3 ? 1 : 0];
    return { pairs, emojis: w.memory, time: Math.round(pairs * (7 - Math.min(wi, 3) * 0.6) + 12) };
  }
  if (type === 'catch') return catchParams(w, d);
  if (type === 'pop') return popParams(wi, d);
  return { questions: CONFIG.quiz[wi] || [] };
}

function extraParams(w, wi, { type, d, ...params }) {
  if (type === 'catch') return catchParams(w, d);
  if (type === 'pop') return popParams(wi, d);
  if (type === 'memory') return { emojis: w.memory, ...params };
  return params;
}

const LEVELS = [];
WORLDS.forEach((w, wi) => {
  LEVEL_MAP[wi].layout.forEach((slot) => {
    if (typeof slot === 'number') {
      const custom = w.slots?.[slot];
      LEVELS.push({ id: `w${wi}-${slot}`, world: wi,
        type: custom ? custom.type : PATTERN[slot],
        params: custom ? extraParams(w, wi, custom) : originalParams(w, wi, slot),
        msg: CONFIG.messages[wi * 6 + slot] });
    } else {
      LEVELS.push({ id: `w${wi}-${slot}`, world: wi, type: w[slot].type, params: extraParams(w, wi, w[slot]),
        msg: CONFIG.stageMessages?.[wi * 6 + EXTRA_SLOTS.indexOf(slot)] });
    }
  });
  LEVELS.push({ id: `w${wi}-bonus`, world: wi, type: 'puzzle', params: w.bonus, bonus: true,
    msg: CONFIG.bonusMessages?.[wi] });
});
let num = 0;
LEVELS.forEach((L, i) => { L.idx = i; if (!L.bonus) L.num = ++num; });
const MAX_STARS = LEVELS.length * 3;
const MAIN = LEVELS.filter((L) => !L.bonus);

function hintFor(L) {
  const EH = { race: 'Tahan & geser jari buat nyetir, salip mobil mepet buat bonus! 3 nyawa.', fight: 'Kalahin lawan sebanyak-banyaknya, tiap ronde lawannya makin jago!', penalty: 'Gantian nendang & jaga gawang! Gol / tepisan = +1, gagal = -1 nyawa.', pillow: 'Lempar bantal ke lawan, hindarin bantalnya, sembunyi di balik kasur!', cook: 'Masak sesuai pesanan sebelum pelanggannya kabur! 5 kabur = selesai.', bomb: 'Taruh bom, kabur, ledakin lawan! Tiap ronde lawannya makin pinter.', sumo: 'Dorong lawan keluar matras! Tiap menang, lawannya makin kuat.', balloon: 'Terbang sejauh-jauhnya, makin jauh makin cepet! 3 nyawa.', math: 'Jawab soal hitungan sampai nyawa habis, makin lama makin susah!', memory: 'Selesaiin papannya, ronde berikutnya kartunya nambah & waktunya makin ketat. Ronde 4 ke atas ada kartu nakal 🔀' };
  if (L.endless && EH[L.type]) return `${EH[L.type]} Rekor kamu: ${L.params.best || 0} ${SCORE_UNIT[L.type]} 🏆`;
  if (L.endless) return `Main terus sampai nyawa habis, makin lama makin susah! Rekor kamu: ${L.params.best || 0} ${SCORE_UNIT[L.type]} 🏆`;
  const p = levelParams(L); // sudah berisi karakter & nama pilihan
  const c = getChars();
  const n = getNames();
  switch (L.type) {
    case 'balloon': return `Terbangin balon sampai ${p.goal} m! Nyalain 🔥 kiri & kanan bareng biar naik lurus, hindari ⛈️ & 🐦.`;
    case 'sumo': return `Dorong ${n.pengirim} keluar matras! Menang ${2} ronde duluan. 💥 Seruduk buat dorong kenceng.`;
    case 'math': return `Jawab ${p.target} soal hitungan bener dalam ${p.time} detik. Salah 3x = gagal!`;
    case 'memory': return `Cari ${p.pairs} pasang kartu kembar dalam ${p.time} detik!${p.swap ? ' Awas kartu nakal: tiap salah, 2 kartu tukeran tempat 🔀' : ''}`;
    case 'catch': return `Geser ${c.pengirim.emoji} buat nangkep ${p.good.join('')}, hindari ${p.bad.join('')}! Target ${p.target}. Ada bonus jatuh? Tangkep! +10`;
    case 'pop': return p.faces?.length
      ? `Tap muka ${p.faces.length > 1 ? `${n.pasangan} & ${n.pengirim}` : 'yang muncul'} secepatnya (${p.gold} = +3), jangan tap ${p.bad[0]}! Target ${p.target}.`
      : `Tap ${p.good.join('')} secepatnya (${p.gold} = +3), jangan tap ${p.bad[0]}! Target ${p.target}.`;
    case 'puzzle': return 'Tap 2 kepingan buat tukar posisi sampai fotonya utuh! Tahan 👀 buat intip.';
    case 'odd': return `Cari 1 emoji yang beda dari yang lain! ${p.rounds} ronde, salah tap -3 detik.`;
    case 'simon': return `Perhatiin urutan ${c.pasangan.emoji}${c.pengirim.emoji}💖⭐ yang nyala, terus ulangi! Target ${p.target} urutan.`;
    case 'fly': return `Tap buat bikin ${n.pasangan} terbang, lewati ${p.target} tiang bunga & ambil 💖!`;
    case 'stack': return `Tap pas lapisan kuenya di atas kue sebelumnya! Susun ${p.target} tingkat. Pas banget = Perfect ✨`;
    case 'runner': return `${n.pengirim} lari! Tap buat lompat (bisa 2x), hindari ${p.obstacles.join('')} selama ${p.time} detik.`;
    case 'throw': return `Lempar 💖 ke ${n.pengirim} yang gerak-gerak! Kena ${p.target} kali, lemparan cuma ${p.throws}.`;
    case 'maze': return `Tarik garis dari ${n.pasangan} lewat jalan labirin sampai ketemu ${n.pengirim}! Waktunya ${p.time} detik.`;
    case 'timing': return `Tap pas jarumnya di zona 💖! Kena ${p.target} kali, zonanya makin kecil.`;
    case 'race': return `Tahan & geser jari buat nyetir, nyampe finish ${p.goal ? p.goal + ' m' : 'sejauh mungkin'} sebelum nyawa habis! Salip mepet = bonus 😎`;
    case 'fight': return `Kalahin ${n.pengirim}! ◀ ▶ jalan, 👊 pukul, 🦶 tendang, 🛡️ tahan buat nangkis, 💖 jurus kalau bar kuning penuh.`;
    case 'penalty': return `5x nendang + 5x jaga gawang lawan ${n.pengirim}. Kumpulin minimal ${p.goal || 5} gol/tepisan! Tarik dari bola, makin jauh makin tinggi.`;
    case 'pillow': return `Lempar bantal ke ${n.pengirim} & hindarin bantalnya! Sembunyi di balik kasur & sofa.`;
    case 'cook': return `Sajiin ${p.goal || 'sebanyak-banyaknya'} pesanan! Ambil bahan → potong / masak → antar satu-satu ke 🛎️ SAJI. Ikutin panah 👇 kalau bingung.`;
    case 'bomb': return `Taruh bom 💣 terus kabur! Kalahin ${p.bots || 'semua'} lawan, ledakin peti buat power-up.`;
    case 'coop': return `${n.pengirim} 🔥 aman di lava, ${n.pasangan} 💧 aman di air. Pencet Ganti buat gantian gerakin, bawa dua-duanya ke pintu!`;
    default: return 'Jawab pertanyaan dari hatiku 💌 (minimal benar 2)';
  }
}
const levelLabel = (L) => (L.bonus ? 'Bonus ⭐' : `Level ${L.num}`);

// ---------- Main Sendiri: Pilih game (tiap jenis game punya level sendiri, makin susah) ----------
const SOLO_TYPES = ['sumo', 'balloon', 'math', 'race', 'fight', 'penalty', 'pillow', 'cook', 'bomb', 'coop', 'fly', 'runner', 'stack', 'catch', 'timing', 'simon', 'memory', 'pop', 'puzzle', 'odd', 'throw', 'maze', 'quiz'];
const trackLen = (t) => (t === 'quiz' ? Math.min(5, CONFIG.quiz.length) : t === 'coop' ? COOP_LEVELS.length : 10);
const worldParams = (wi, type) => [wi, wi - 1, wi + 1, wi - 2, 0].map((x) => LEVELS.find((L) => L.world === x && L.type === type && !L.bonus)?.params).find(Boolean);
// k = level 0..9 → setelan game (dipakai juga buat Main Berdua yang skornya dijumlah). Karakter & muka diisi levelParams().
function trackParams(type, k) {
  const wi = Math.min(4, Math.floor(k / 2));
  const w = WORLDS[wi];
  const d = k * 0.4; // 0 … 3.6
  const odd = k % 2; // level ganjil di dunia yang sama sedikit lebih susah
  switch (type) {
    case 'memory': { const pairs = [3, 4, 4, 5, 6, 6, 8, 8, 10, 10][k]; return { pairs, emojis: w.memory, time: Math.round(pairs * (7 - Math.min(wi, 3) * 0.6) + 12) + (k >= 7 ? 8 : 0), swap: k >= 7 }; } // level 8–10: kartu nakal tukeran tempat
    case 'catch': return catchParams(w, d);
    case 'pop': return popParams(wi, d);
    case 'quiz': return { questions: CONFIG.quiz[k] || CONFIG.quiz[0] };
    case 'puzzle': return PUZZLE(k < 3 ? 3 : k < 7 ? 4 : 5, 90 + k * 15);
    case 'odd': return G.odd(5 + k, k < 4 ? 5 : 6, 38 + k * 3);
    case 'simon': return G.simon(4 + Math.ceil(k / 2), Math.round(700 - k * 25));
    case 'fly': return G.fly(5 + k, Math.round(230 - k * 5), 135 + k * 5, Math.round(245 - k * 3));
    case 'stack': return { type: 'stack', target: 6 + Math.floor(k / 2), speed: 160 + k * 14, speedUp: 6, lives: 3 };
    case 'runner': { // runner cuma ada di sebagian dunia peta; kalau dunia ini nggak punya, bikin setelan sendiri (dulu level 1–4 crash)
      const b = worldParams(wi, 'runner') || G.runner(wi, w.runner || ['🌷', '🍄', '🪨']); return { ...b, time: b.time + odd * 2, speed: b.speed + odd * 12 }; }
    case 'throw': { const b = G.throw(wi); return { ...b, speed: b.speed + odd * 12 }; }
    case 'maze': { const b = G.maze(wi); return { ...b, time: b.time - odd * 5 }; }
    case 'timing': { const b = G.timing(wi); return { ...b, speed: +(b.speed + odd * 0.08).toFixed(2) }; }
    case 'coop': return G.coop(k);
    // Pilih game: level 1–10 pakai setelan dunia yang sesuai (target, jumlah bot, kepintaran bot)
    case 'race': case 'fight': case 'penalty': case 'pillow': case 'cook': case 'bomb': return G[type](wi);
    case 'sumo': return G.sumo(Math.min(8, k));
    case 'balloon': return { type: 'balloon', goal: 120 + k * 55, speed: 1 + k * 0.04 };
    case 'math': return { type: 'math', target: 8 + k, time: 70 - Math.min(15, k * 2), start: Math.min(5, Math.floor(k / 2)) };
    default: return {};
  }
}
function soloTrack(type, k) {
  if (!SOLO_TYPES.includes(type) || k < 0 || k >= trackLen(type)) return null;
  // Puzzle per game: fotonya gantian pakai foto puzzle tiap dunia
  const world = type === 'puzzle' ? k % 5 : Math.min(4, Math.floor(k / 2));
  return { id: `s-${type}-${k}`, track: type, k, num: k + 1, type, world, params: trackParams(type, k) };
}
// Mode skor: game yang bisa dimainin terus → nggak ada level, main sampai nyawa habis, simpan rekor
const ENDLESS = ['sumo', 'balloon', 'math', 'race', 'fight', 'penalty', 'pillow', 'cook', 'bomb', 'fly', 'runner', 'stack', 'catch', 'timing', 'simon', 'memory'];
const BEST_KEY = () => `lq-best-${CONFIG.slug || CONFIG.showcase || 'demo'}`;
const bestScores = () => { try { return JSON.parse(localStorage.getItem(BEST_KEY()) || '{}'); } catch { return {}; } };
function saveBest(type, score) {
  const all = bestScores();
  if (score <= (all[type] || 0)) return false;
  all[type] = score;
  try { localStorage.setItem(BEST_KEY(), JSON.stringify(all)); } catch {}
  return true;
}
const SCORE_UNIT = { race: 'poin', fight: 'menang', penalty: 'poin', pillow: 'menang', cook: 'pesanan', bomb: 'menang', fly: 'tiang', runner: 'detik', stack: 'tingkat', catch: 'poin', timing: 'kena', simon: 'urutan', memory: 'pasang', sumo: 'menang', math: 'soal', balloon: 'meter' };
if (window.__lqTest) window.__startType = (type, k = 2) => startLevel({ id: `t-${type}`, track: type, k, num: k + 1, type, world: 1, params: trackParams(type, k) });
function endlessLevel(type) {
  const inf = Number.POSITIVE_INFINITY;
  const { goal, bots, botLevel, ...base } = trackParams(type, 1); // mode skor: tanpa target, bot mulai dari awal (sama kayak sebelumnya)
  const params = { ...base, endless: true, best: bestScores()[type] || 0, ...(type === 'runner' || type === 'catch' ? { time: inf } : { target: inf }) };
  return { id: `e-${type}`, track: type, endless: true, num: 0, k: 0, type, world: 0, params };
}
const trackOpen = (L) => TEST_MODE || CONFIG.showcase || L.k === 0 || (progress.stars[`s-${L.track}-${L.k - 1}`] || 0) > 0;

// ---------- Progres (disimpan di browser) ----------
const SAVE_KEY = CONFIG.demo ? 'lq-demo-progress' : `lq-progress-${CONFIG.slug}`;
let progress = loadProgress();

function loadProgress() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.stars && typeof s.stars === 'object') return s;
  } catch {}
  return { stars: {} };
}
function saveProgress() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch {}
}
// Mode tes: buka link dengan ?bukasemua supaya semua level & surat terbuka (progress asli nggak berubah)
const TEST_MODE = new URLSearchParams(location.search).has('bukasemua');

const starsOf = (L) => progress.stars[L.id] || 0;
const cleared = (L) => starsOf(L) > 0;
function unlocked(L) {
  if (TEST_MODE || CONFIG.showcase) return true; // contoh versi jadi: semua level kebuka
  if (CONFIG.demo) return L.world === 0; // demo: semua level Dunia 1 langsung kebuka, dunia lain terkunci
  if (cleared(L)) return true;
  if (L.bonus) return MAIN.filter((M) => M.world === L.world).every(cleared);
  return L.num === 1 || cleared(MAIN[L.num - 2]);
}
// Surat rahasia: satu di akhir tiap dunia. Demo: selalu kebuka.
// Surat dunia 5 (dulu satu-satunya) juga kebuka buat yang dulu udah namatin petualangan sendiri.
const letterOpen = (wi = 4) => TEST_MODE || CONFIG.demo || CONFIG.showcase || duoCleared(letterLevel(wi)) || (wi === 4 && cleared(LEVELS.find((L) => L.id === LETTER_LEVEL)));
const LETTER_KEY = `lq-surat-${CONFIG.slug || 'demo'}`; // surat yang udah dibaca di HP ini
const lettersRead = () => { try { return JSON.parse(localStorage.getItem(LETTER_KEY)) || []; } catch { return []; } };
let letterNo = 4; // surat yang lagi dibuka (nomor dunia, mulai dari 0)
let asalSurat = 'map'; // abis baca, balik ke sini
if (TEST_MODE) openAllDuo();
// Love Quest sekarang fokus ke game couple yang dimainin berdua: menu Main sendiri disembunyiin (kodenya tetep ada,
// game sendirian dipakai buat "Latihan lawan bot" pas pasangan belum online). Ganti ke true buat munculin lagi.
const SOLO_ON = false;

// ---------- Layar ----------
const $ = (s) => document.querySelector(s);
const screens = { memo: $('#screen-memo'), chat: $('#screen-chat'), home: $('#screen-home'), map: $('#screen-map'), game: $('#screen-game'), letter: $('#screen-letter'), talk: $('#screen-talk'), online: $('#screen-online'), draw: $('#screen-draw'), pet: $('#screen-pet') };
fxWatch(); // emoji di halaman → ikon 3D
document.documentElement.classList.toggle('tanpa-bagi', !boleh('bagi')); // paket Gratis: semua tombol bagikan nggak ada (css/layar.css)
const talk = initTalk({ sfx, bagi: (o) => bagikan(o) }); // Kartu Deep Talk
let drawOpen = false;
const draw = initDraw({ sfx, toast: (t) => toast(t), onClose: () => { drawOpen = false; }, bagi: (o) => bagikan(o), onDone: (r) => gambarBeres(r) }); // Tebak Gambar
const stageEl = $('#stage');
const modal = $('#modal');
const pet = initPet({ sfx, toast: (t) => toast(t) }); // Peliharaan Kita
// Tantangan harian: tiap misi selesai → koin ke dompet peliharaan bareng + kabar kecil
initDaily({
  types: SOLO_ON ? SOLO_TYPES.filter((t) => t !== 'quiz' && t !== 'coop') : Object.keys(ONLINE_GAMES).filter((t) => !['talk', 'pictio', 'tebak', 'samaan', 'puzzle', 'memory'].includes(t) && gameBoleh(t)),
  duoOnly: !SOLO_ON,
  name: (t) => TYPE_NAME[t] || ONLINE_GAMES[t]?.name || t, icon: (t) => ONLINE_GAMES[t]?.icon || TYPE_ICON[t] || '🎮',
  onDone: ({ tasks, coins, bonus, count }) => {
    if (!boleh('streak')) return; // paket Gratis: tanpa misi harian
    grantCoins(coins, { done: count }).catch(() => {});
    setTimeout(() => {
      toast(bonus ? `🎉 3 misi hari ini beres! +${coins} 🪙 buat peliharaan` : `🎯 Misi beres: ${tasks.map((t) => t.t).join(', ')} · +${coins} 🪙`);
      if (bonus) { confetti(120); sfx('gold'); }
      if (screens.home.classList.contains('active')) renderDaily($('#daily-home'));
    }, current ? 1600 : 200);
  },
  partner: async () => {
    const me = whoAmI(); if (!me) return '';
    const other = me === 'pasangan' ? 'pengirim' : 'pasangan', n = await partnerDaily(other), nm = getNames()[other];
    return n >= 3 ? `${nm} udah beres semua misinya` : n ? `${nm} udah ${n} dari 3` : '';
  },
});
document.addEventListener('click', (e) => {
  const go = e.target.closest('[data-daily-go]')?.dataset.dailyGo; if (!go) return;
  sfx('click');
  if (go === 'duo') { rememberMode('online'); show('online'); openAdventure(); }
  else if (go === 'map' || go === 'per') { soloTab = go === 'map' ? 'adv' : 'per'; soloTrackType = ''; rememberMode('map'); show('map'); }
  else if (go === 'talk') $('#btn-talk').click();
  else if (go === 'pet') $('#btn-pet').click();
  else if (go === 'free' || (go.startsWith('game:') && !SOLO_ON)) { rememberMode('online'); show('online'); openFree(); }
  else if (go.startsWith('game:')) { soloTab = 'per'; soloTrackType = go.slice(5); rememberMode('map'); show('map'); }
});

// ---------- Kalian berdua di beranda (3D, js/layar3d.js) ----------
// Dimuat belakangan pas HP-nya udah santai; sebelum itu (atau kalau nggak bisa 3D) yang tampil foto kalian di atas bukit.
let rumah = null, rumahKunci = '', rumahTunggu = 0;
const SAPA = { f: ['hihi, geli!', 'peluk dong', 'main yuk!', 'kangen yaa?', 'sini duduk'], m: ['eh, apa?', 'gas main!', 'laper nih', 'cieee', 'sini sini'], p: ['main sama aku dong', 'laper…', 'elus lagi!'] };
function jamLangit() { const j = window.__jam ?? new Date().getHours(); return j >= 5 && j < 10 ? 'pagi' : j >= 10 && j < 15 ? 'siang' : j >= 15 && j < 18 ? 'sore' : 'malam'; }
function nyalainBeranda() {
  if (CONFIG.demo || TRIAL || gantiBuka) return;
  $('#hm-ganti').hidden = false; const hero = $('#hm-hero'), view = $('#hm-view'), pet = getStats().pet?.kind || null, k = [getFace('pasangan'), getFace('pengirim'), getChars().pasangan.emoji, getChars().pengirim.emoji, pet, jamLangit(), getLook().theme, JSON.stringify(rupaBerdua())].join('|');
  hero.dataset.langit = jamLangit(); if (rumah && rumahKunci === k) return; if (rumah) matiinBeranda(); if (rumahTunggu || navigator.connection?.saveData) return;
  const nanti = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 1800 }) : (f) => setTimeout(f, 500);
  rumahTunggu = 1; nanti(async () => {
    const aktif = () => $('#screen-home').classList.contains('active');
    try { const L = await import('./layar3d.js'); if (!aktif()) return; const b = await L.beranda(view, { pet, ruang: () => { const a = hero.getBoundingClientRect(), b = $('#btn-play').getBoundingClientRect(); return [$('.hm-top').offsetHeight + 4, b.left < a.right ? Math.max(0, a.bottom - b.top) : a.height * 0.12]; } }); if (!aktif()) { b?.destroy(); return; } rumah = b; rumahKunci = k; } catch (e) { console.warn('beranda 3D nggak jalan', e); } finally { rumahTunggu = 0; }
  });
}
// Ganti karakter (hewan & warna): js/karakter.js. Panggungnya gantian sama beranda (satu mesin gambar)
let gantiBuka = false;
async function gantiKarakter(coba) {
  if (gantiBuka) return; gantiBuka = true; sfx('click');
  const role = whoAmI() || (await askProfile({ sfx })); if (!role) { gantiBuka = false; return; }
  matiinBeranda();
  bukaKarakter({ role, sfx, toast, foto: bisaGantiFoto() ? () => gantiFoto({ sfx, toast }) : null, coba: typeof coba === 'string' ? coba : null, selesai: (r) => {
    gantiBuka = false; if (r) { setRupa({ [role]: r }); kirimRupa(); toast('Karaktermu udah ganti! Kepakai di semua game'); confetti(60); simpanRupa(role).catch(() => toast('Belum kesimpen, nanti dicoba lagi pas ada internet')); }
    updateHero();
  } });
}
$('#hm-ganti')?.addEventListener('click', gantiKarakter);
document.addEventListener('lq:rupa', () => { if (!gantiBuka && $('#screen-home').classList.contains('active')) updateHero(); });
function matiinBeranda() { rumah?.destroy(); rumah = null; $('#hm-say').className = 'hm-say'; }
$('#hm-view')?.addEventListener('click', (e) => {
  if (!rumah) return; const b = e.currentTarget.getBoundingClientRect(), k = rumah.tap(e.clientX - b.left), [x, y] = rumah.kepala(k), s = $('#hm-say');
  sfx('boing'); s.textContent = pick(SAPA[k]); s.style.left = `${Math.min(b.width - 74, Math.max(74, x))}px`; s.style.top = `${Math.max(64, y)}px`; s.className = 'hm-say'; void s.offsetWidth; s.className = 'hm-say on';
});
$('#talk-home')?.addEventListener('click', () => { sfx('click'); show('talk'); talk.hariIni(); });

// Kartu besar di beranda: nunjukin level berikutnya & progres bintang
function misiHarian() { if (!CONFIG.demo && boleh('streak')) renderDaily($('#daily-home')); kartuPaket(); }
// Paket Gratis & Normal: ajakan naik paket di beranda
function kartuPaket() {
  const el = $('#hm-paket'); if (!el || CONFIG.demo || CONFIG.showcase) return;
  const p = paketku(), t = { free: ['Paket Gratis', 'Buka 20+ game, pet & surat rahasia'], normal: ['Paket Normal', 'Buka 20+ game, chat & 2 Legendary'] }[p];
  const b = p === 'custom' ? adaBonus() : [];
  if (b.length) { el.hidden = false; el.innerHTML = `<span class="hp-ic" aria-hidden="true">👑</span><span class="hp-tx"><small>Bonus Premium</small><b>Pilih ${b.map((j) => (j === 'k' ? '1 karakter' : '1 pet')).join(' & ')} Legendary gratis</b></span><span class="hp-go">Pilih</span>`; return; }
  el.hidden = !t; if (t) el.innerHTML = `<span class="hp-ic" aria-hidden="true">${p === 'free' ? '🔓' : '👑'}</span><span class="hp-tx"><small>${t[0]}</small><b>${t[1]}</b></span><span class="hp-go">Naik</span>`;
}
$('#hm-chat')?.addEventListener('click', () => { sfx('click'); if (boleh('chat')) show('chat'); else bukaPaket({ fitur: 'chat' }); });
$('#hm-paket')?.addEventListener('click', () => { sfx('click'); if (paketku() === 'custom') bukaBonus(); else bukaPaket(); });
document.addEventListener('lq:milik', kartuPaket);
function updateHero() {
  const el = $('#hero-title'); if (!el) return;
  if (!SOLO_ON) {
    const ds = duoStarsAll(), doneN = DUO_LEVELS.filter((L) => ds[L.id]).length, next = DUO_LEVELS.find((L) => !ds[L.id]), lanjut = next ? null : SEMUA_LEVEL[DUO_LEVELS.length]; // lanjut = level berikutnya ada di paket atasnya
    el.textContent = next || lanjut ? `Level ${(next || lanjut).num}` : 'Tamat semua!';
    $('#hero-sub').textContent = next ? DUO_NAMES[next.type] : lanjut ? `Kebuka di paket ${ISI[paketLevel(lanjut.num)].nama}` : '120 level beres berdua';
    $('#hero-ic').innerHTML = next ? sampul(next.type, DUO_ICONS[next.type], true) : lanjut ? '🔒' : '👑';
    // jejak dunia ini: 12 langkah, ujungnya surat
    const wi = next ? next.world : DUNIA_MAIN - 1, langkah = SEMUA_LEVEL.filter((L) => L.world === wi), sisa = langkah.filter((L) => !ds[L.id]).length;
    $('#hero-bar').innerHTML = `<span class="hp-dots">${langkah.map((L) => `<i class="${ds[L.id] ? 'ok' : L === next ? 'now' : ''}"></i>`).join('')}</span><span class="hp-surat" aria-hidden="true"><img src="/img/peta/${wi}h.webp" alt="" width="34" height="34"></span><small>${!jumlahSurat() ? `Surat dari ${esc(getNames().pengirim)} ada di paket Normal` : sisa ? `${sisa === 1 ? 'Sekali lagi' : `${sisa} level lagi`} kebuka surat dari ${esc(getNames().pengirim)}` : 'Semua surat udah kebuka'}</small>`;
    const n = getNames(), c = getChars(), last = lastScores(seriesScope(), whoAmI()), g = last.last;
    const ava = (r) => { const f = getFace(r); return `<i>${f ? `<img src="${esc(f)}" alt="">` : c[r].emoji}</i>`; };
    $('#hm-avas').innerHTML = ava('pasangan') + ava('pengirim');
    const th = $('#talk-home'), q = kartuHariIni(); if (th) { th.hidden = !q; $('#talk-home-q').textContent = q ? fill(q.q) : ''; }
    if ($('#screen-home').classList.contains('active')) nyalainBeranda();
    $('#hm-names').textContent = `${n.pasangan} & ${n.pengirim}`;
    $('#free-sub').textContent = g && last.by[g] ? `${gameNameOf(g)} · ${last.by[g].toLowerCase()}` : 'Pilih 1 game, skornya jalan terus';
    $('#free-ic').innerHTML = [...new Set([g, 'pillow', 'fight', 'sumo', 'bomb', 'balloon', 'race'].filter((x) => ONLINE_GAMES[x] && gameBoleh(x)))].slice(0, 3).map((x) => `<i style="--g:${gameColor(x)}">${sampul(x, ONLINE_GAMES[x].icon, true)}</i>`).join('');
    return;
  }
  const total = LEVELS.reduce((a, L) => a + starsOf(L), 0);
  const main = LEVELS.filter((L) => !L.bonus), doneN = main.filter(cleared).length;
  const next = main.find((L) => unlocked(L) && !cleared(L));
  $('#hero-kicker').textContent = doneN ? 'Lanjut petualangan' : 'Mulai petualangan';
  el.textContent = next ? `Level ${next.num} · ${TYPE_NAME[next.type]}` : 'Semua level tamat! 🎉';
  $('#hero-sub').textContent = `⭐ ${total}/${MAX_STARS} bintang · ${doneN}/${main.length} level`;
  $('#hero-bar').innerHTML = `<small>${doneN}/${main.length} level</small>`;
}
// ---------- Koleksi: pesan, surat, lencana & skor kalian (js/memories.js) ----------
async function openMemories() {
  const root = $('#memo-root'), orang = { names: getNames(), faces: { pasangan: getFace('pasangan'), pengirim: getFace('pengirim') } };
  const ctx = () => {
    const main = LEVELS.filter((L) => !L.bonus);
    const n = getNames(), c = getChars(), ds = duoStarsAll(), read = lettersRead();
    return {
      worlds: WORLDS.map((w, wi) => { const lv = main.filter((L) => L.world === wi); return { name: w.name, icon: w.icon, done: lv.filter(cleared).length, total: lv.length }; }),
      stars: LEVELS.reduce((a, L) => a + starsOf(L), 0), maxStars: MAX_STARS,
      levelsDone: main.filter(cleared).length, levelsTotal: main.length,
      streak: { longest: streakData?.longest || streakData?.count || 0, bothDays: streakData?.bothDays || 0, firstDay: streakData?.firstDay || null },
      duoDone: DUO_LEVELS.filter((L) => (ds[L.id] || 0) > 0).length, duoTotal: DUO_LEVELS.length,
      ...(SOLO_ON ? {} : { // fokus berdua: petualangan = petualangan berdua
        duoOnly: true, letterAt: letterLevel(0),
        worlds: DUO_WORLDS.slice(0, DUNIA_MAIN).map((w, wi) => { const lv = DUO_LEVELS.filter((L) => L.world === wi); return { name: w.name, icon: w.icon, done: lv.filter((L) => ds[L.id]).length, total: lv.length }; }),
        stars: DUO_LEVELS.reduce((a, L) => a + (ds[L.id] || 0), 0), maxStars: DUO_LEVELS.length * 3,
        levelsDone: DUO_LEVELS.filter((L) => ds[L.id]).length, levelsTotal: DUO_LEVELS.length,
      }),
      contoh: Boolean(TRIAL || CONFIG.demo || CONFIG.showcase),
      pesan: DUO_LEVELS.map((L) => { const ok = Boolean(ds[L.id]) || ((TRIAL || CONFIG.demo || CONFIG.showcase) && L.num <= 6); return { num: L.num, world: L.world, game: DUO_NAMES[L.type], ok, teks: ok ? fill(duoMsg(L)) : '' }; }), // versi coba: 6 pesan pertama jadi contoh
      surat: DUO_WORLDS.slice(0, jumlahSurat()).map((w, wi) => ({ wi, world: w.name, level: letterLevel(wi), open: letterOpen(wi), read: read.includes(wi) })),
      bests: bestScores(),
      names: { pasangan: n.pasangan, pengirim: n.pengirim, pasanganEmoji: c.pasangan.emoji, pengirimEmoji: c.pengirim.emoji },
      faces: orang.faces,
    };
  };
  const alat = { sfx, bagikan, main: () => $('#btn-play').click() };
  renderKoleksi(root, ctx(), alat);
  const isiSkor = () => getShared().then((s) => {
    const riw = s.riw || [], a = { ...orang, emoji: { pasangan: getChars().pasangan.emoji, pengirim: getChars().pengirim.emoji }, bagikan, sfx, icon: (k) => ONLINE_GAMES[k]?.icon || DUO_ICONS[k] || TYPE_ICON[k] || '🎮', gameName: (k) => ONLINE_GAMES[k]?.name || DUO_NAMES[k] || TYPE_NAME[k] || k, mainLagi };
    renderH2H($('#mem-h2h'), s.h2h || {}, { ...a, bukaGame: (k, g) => bukaGame(k, g, riw, a) }); renderRiwayat($('#mem-riw'), riw, a);
  }).catch(() => { const el = $('#mem-h2h'); if (el) el.innerHTML = '<p class="kl-kosong">Skornya belum bisa dimuat. Cek internet, terus buka lagi ya.</p>'; });
  alat.isiSkor = isiSkor; isiSkor();
  if (streakEnabled && getPlayer() && !streakData) { try { streakData = await loadStreak(hariSelamat()); renderKoleksi(root, ctx(), alat); isiSkor(); } catch {} }
}
$('#btn-memo')?.addEventListener('click', () => { sfx('click'); if (boleh('koleksi')) show('memo'); else bukaPaket({ fitur: 'koleksi' }); });
// "Main lagi" dari riwayat skor
function mainLagi(game, level) {
  show('online'); if (TRIAL) return;
  if (level) inviteGame('level', level); else { openFree(); if (game === 'coop') bukaPeta(); else if (game === 'pictio') pilihKategori(); else if (ONLINE_GAMES[game]) inviteGame(game); }
}

function show(name) {
  if (name === 'map' && !SOLO_ON) name = 'online';
  if (TRIAL && (name === 'online' || name === 'map')) name = 'home'; // coba gratis: nggak ada lobby / peta, semua di halaman utama
  Object.entries(screens).forEach(([k, el]) => el.classList.toggle('active', k === name));
  document.body.classList.toggle('playing', name === 'game');
  iklanBar(name);
  if (name !== 'home') matiinBeranda();
  unzoom();
  if (name === 'map') renderMap();
  if (name === 'home' || name === 'map') refreshStreak();
  if (name === 'home') { updateHero(); misiHarian(); lencana(); }
  if (name === 'letter') renderLetter();
  if (name === 'talk') talk.reset();
  else { talk.setSync(false); talk.tutup(); }
  if (name === 'online') enterLobby();
  if (name !== 'draw' && drawOpen) draw.close();
  if (name === 'chat') bukaChat(); else tutupChat();
  if (name === 'pet') pet.open(); else pet.close();
  if (name === 'memo') openMemories();
  if (TRIAL && name === 'home') trialHome();
  if (TRIAL && name !== 'home') closeSheet();
  window.scrollTo(0, 0);
}

// ---------- Kartu Deep Talk ----------
$('#btn-talk').addEventListener('click', () => { sfx('click'); show('talk'); });
$('#btn-pet').addEventListener('click', () => { sfx('click'); show('pet'); });

document.addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]');
  if (!go) return;
  sfx('click');
  if (go.dataset.letter) {
    letterNo = +go.dataset.letter; asalSurat = $('#screen-memo').classList.contains('active') ? 'memo' : 'map';
    if (!CONFIG.demo && !CONFIG.showcase && !lettersRead().includes(letterNo)) { closeModal(); stopGame(); if (screens.game.classList.contains('active')) show('map'); bukaHarta(letterNo, { sfx, baca: () => show('letter') }); return; } // surat baru: ditemuin dulu
  }
  closeModal(); stopGame(); show(go.dataset.go);
});

// ---------- Home ----------
function applyLook() { applyTheme(getLook().theme); }

function applyNames() {
  applyLook();
  const { pasangan } = getNames();
  document.querySelectorAll('.nm').forEach((el) => (el.textContent = pasangan));
  document.title = CONFIG.demo ? 'Love Quest 💖 Game couple buat pasanganmu' : CONFIG.trialMode ? 'Coba gratis · Love Quest 💖' : `${pasangan}'s Love Quest 💖`;
}
applyNames();
if (!CONFIG.demo) document.querySelectorAll('[data-demo-only]').forEach((el) => (el.hidden = true));
document.body.classList.toggle('is-demo', Boolean(CONFIG.demo)); // tata letak desktop halaman depan
document.body.classList.toggle('is-trial', Boolean(CONFIG.trialMode)); // coba gratis (js/trial.js)
document.body.classList.remove('booting'); // nama & tema udah kepasang, tampilan boleh muncul

// ---------- Contoh versi jadi ----------
// Galeri di halaman depan demo
if (CONFIG.demo) {
  if ($('#showcase-list')) $('#showcase-list').innerHTML = Object.entries(SHOWCASES).map(([id, s]) => {
    const v = THEMES[s.theme].vars;
    return `
      <a class="showcase-card" href="/?lihat=${id}" style="--c1:${v['--bg1']};--c2:${v['--bg3']};--ink:${v['--ink']};--accent:${v['--pink-deep']}">
        <span class="sc-faces">
          <img src="/img/contoh/${s.faces.pasangan}" alt=""><img src="/img/contoh/${s.faces.pengirim}" alt="">
        </span>
        <span class="sc-text">
          <b>${esc(s.names.pasangan)} & ${esc(s.names.pengirim)}</b>
          <small>${esc(s.tagline)}</small>
        </span>
        <span class="sc-go">Main ▶</span>
      </a>`;
  }).join('');
}
// Bar di atas pas lagi lihat contoh
if (CONFIG.showcase) {
  const bar = document.createElement('div');
  bar.className = 'showcase-bar';
  bar.innerHTML = CONFIG.trialMode ? `
    <a href="/" class="sb-back" aria-label="Balik ke halaman depan">←</a>
    <span class="sb-txt"><b>Mode coba gratis</b></span>
    <a class="btn small" href="${linkPaket('free')}" data-gratis>Bikin game gratis</a>` : `
    <a href="/" class="sb-back" aria-label="Balik ke halaman depan">←</a>
    <span class="sb-txt">Contoh: <b>${esc(CONFIG.names.pasangan)} & ${esc(CONFIG.names.pengirim)}</b></span>
    <button class="btn small" data-paket>💌 Bikin versi kalian</button>`;
  document.body.prepend(bar);
  document.body.classList.add('has-showcase-bar');
}

// ---------- Video tutorial: lagu latar diem dulu selama videonya diputar ----------
document.querySelectorAll('.tutorial video').forEach((v) => {
  v.addEventListener('play', () => holdMusic(true));
  v.addEventListener('pause', () => holdMusic(false));
  v.addEventListener('ended', () => holdMusic(false));
});

// ---------- Landing: 3 kartu paket + bar yang nempel di bawah ----------
if (CONFIG.demo && $('#lp-prices')) $('#lp-prices').innerHTML = offerCard();
if (CONFIG.demo && $('#buy-bar')) $('#buy-bar').innerHTML = buyBar();
document.querySelectorAll('[data-harga]').forEach((el) => { el.textContent = rp(hargaPaket(el.dataset.harga)); });
// Cuplikan game di landing (hemat kuota, tapi nggak kosong pas digeser):
// - poster (webp kecil) baru dimuat pas bagian cuplikan udah deket
// - video kartu yang kelihatan + 1 kartu di kanan/kirinya diunduh duluan
// - yang diputer cuma kartu yang beneran kelihatan
const clipRow = document.querySelector('.lq-clips');
if (CONFIG.demo && clipRow && 'IntersectionObserver' in window) {
  const vids = [...clipRow.querySelectorAll('video[data-clip]')];
  let armed = false, raf = 0;
  const load = (v) => { if (!v.getAttribute('src')) { v.preload = 'auto'; v.src = v.dataset.clip; } };
  const prep = () => {
    const r = clipRow.getBoundingClientRect(), pad = r.width * 0.6;
    vids.forEach((v) => { const b = v.getBoundingClientRect(); if (b.right > r.left - pad && b.left < r.right + pad) load(v); });
  };
  new IntersectionObserver((es, o) => {
    if (!es.some((e) => e.isIntersecting)) return;
    o.disconnect(); armed = true;
    vids.forEach((v) => { v.poster = v.dataset.poster; });
    prep();
  }, { rootMargin: '700px 0px' }).observe(clipRow);
  clipRow.addEventListener('scroll', () => { if (armed && !raf) raf = requestAnimationFrame(() => { raf = 0; prep(); }); }, { passive: true });
  const seen = new IntersectionObserver((es) => es.forEach((en) => {
    const v = en.target;
    if (en.isIntersecting) { load(v); v.play().catch(() => {}); } else v.pause();
  }), { threshold: 0.6 });
  vids.forEach((v) => seen.observe(v));
}
// Panah kiri/kanan cuplikan (laptop; di HP tinggal geser)
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-clips]'); if (!b) return;
  const row = b.parentElement.querySelector('.lq-clips');
  row?.scrollBy({ left: Number(b.dataset.clips) * row.clientWidth * 0.8, behavior: 'smooth' });
});
// Pengumuman dari halaman owner (di landing, di game, atau dua-duanya)
if (CONFIG.announcement) {
  const a = CONFIG.announcement, here = CONFIG.demo && !CONFIG.showcase ? 'landing' : 'game';
  if (a.where === 'both' || a.where === here) {
    const el = document.createElement('div');
    el.className = 'site-ann'; el.innerHTML = `<span>📢</span><p>${esc(a.text)}</p><button type="button" aria-label="Tutup">✕</button>`;
    el.querySelector('button').onclick = () => el.remove();
    (here === 'landing' ? $('.lp') : $('#screen-home .home-wrap'))?.prepend(el);
  }
}
// Testimoni dari halaman owner (bagian ini cuma muncul kalau udah ada isinya)
if (CONFIG.demo && !CONFIG.showcase && CONFIG.testimonials?.length && $('#lp-testi')) {
  $('#lp-testi').hidden = false;
  $('#lp-testi-list').innerHTML = CONFIG.testimonials.map((t) => `
    <figure class="lp-quote">${t.photo ? `<img src="${esc(t.photo)}" alt="" loading="lazy">` : ''}<blockquote>“${esc(t.text)}”</blockquote>
      <figcaption><b>${esc(t.name || 'Pembeli Love Quest')}</b>${t.note ? `<small>${esc(t.note)}</small>` : ''}</figcaption></figure>`).join('');
}
// Pita promo di halaman depan (kalau owner lagi bikin promo yang ada teks banner-nya)
if (CONFIG.demo && !CONFIG.showcase && $('.lp')) {
  fetch(`${CONFIG.cloud.url.replace(/\/$/, '')}/rest/v1/rpc/promo_banner`, { method: 'POST', headers: { apikey: CONFIG.cloud.anonKey, 'Content-Type': 'application/json' }, body: '{}' })
    .then((r) => r.json()).then((rows) => {
      const p = Array.isArray(rows) && rows[0]; if (!p) return;
      const end = new Date(p.ends_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
      const a = document.createElement('a');
      a.className = 'promo-strip'; a.href = `/bayar?promo=${encodeURIComponent(p.code)}`;
      a.innerHTML = `<span>🎉 ${esc(p.banner)}</span><b>Kode ${esc(p.code)}</b><small>s/d ${esc(end)} WIB →</small>`;
      $('.lp').prepend(a);
      // tombol pesan di kartu harga ikut bawa kode promonya
      document.querySelectorAll('a[data-buy]').forEach((x) => { x.href += `${x.href.includes('?') ? '&' : '?'}promo=${encodeURIComponent(p.code)}`; });
    }).catch(() => {});
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-try]')) { track('try_click'); px('KlikCoba'); $('#btn-play').click(); return; }
  if (e.target.closest('[data-try-link]')) { track('try_click'); px('KlikCoba'); } // link ke halaman coba gratis
  const beli = e.target.closest('a[data-buy]'), p = beli?.dataset.buy === 'normal' ? 'normal' : 'custom';
  if (beli) { track('paket_open'); px('AddToCart', { ...offerData(hargaPaket(p), p), dari: CONFIG.showcase ? 'coba' : 'landing' }); sfx('click'); }
  if (e.target.closest('a[data-gratis]')) { track('paket_open'); px('Lead', { content_name: 'Love Quest Gratis', dari: CONFIG.showcase ? 'coba' : 'landing' }); sfx('click'); }
});
// Bar beli di bawah landing: muncul setelah lewat tombol di hero, ngumpet pas kartu harga kelihatan (biar nggak dobel)
if (CONFIG.demo && !CONFIG.showcase && $('#buy-bar') && 'IntersectionObserver' in window) {
  const bar = $('#buy-bar'), seen = { hero: true, price: false };
  const sync = () => { const on = !seen.hero && !seen.price; bar.classList.toggle('show', on); bar.setAttribute('aria-hidden', String(!on)); bar.querySelectorAll('a').forEach((a) => { a.tabIndex = on ? 0 : -1; }); };
  const io = new IntersectionObserver((es) => { es.forEach((en) => { seen[en.target.matches('#lp-prices') ? 'price' : 'hero'] = en.isIntersecting; }); sync(); });
  [$('.lp-cta-hero'), $('#lp-prices')].filter(Boolean).forEach((el) => io.observe(el));
} else $('#buy-bar')?.classList.add('show');
// Landing: chat POV muncul satu-satu, filter game duel / co-op, grid game diringkas di HP
if (CONFIG.demo && !CONFIG.showcase && $('.lp')) {
  const chat = $('.lq-chat');
  if (chat && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    chat.classList.add('anim');
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { chat.classList.add('play'); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(chat);
  }
  const list = $('.lq-games'), more = $('[data-gmore]');
  if (list) {
    const items = [...list.children], SHORT = 8;
    let kind = 'all', open = false;
    const apply = () => {
      const fits = items.filter((li) => kind === 'all' || li.dataset.k === kind);
      const cut = !open && kind === 'all' && innerWidth < 600 && fits.length > SHORT;
      items.forEach((li) => { li.hidden = !fits.includes(li) || (cut && fits.indexOf(li) >= SHORT); });
      if (more) { more.hidden = !cut; more.textContent = `Lihat ${fits.length - SHORT} game lainnya ↓`; }
    };
    document.querySelectorAll('[data-gf]').forEach((b) => b.addEventListener('click', () => {
      kind = b.dataset.gf;
      document.querySelectorAll('[data-gf]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', String(x === b)); });
      apply();
    }));
    more?.addEventListener('click', () => { open = true; apply(); });
    apply();
  }
}
// Meta Pixel cuma di halaman jualan (landing & coba gratis), bukan di game/CMS pembeli
if ((CONFIG.demo && !CONFIG.slug) || CONFIG.trialMode) {
  initPixel();
  if (CONFIG.showcase) px('StartTrial', { value: 0, currency: 'IDR' }, { once: 'coba' });
  else px('ViewContent', offerData(offerPrice()), { once: 'landing' });
}
if (CONFIG.demo && !CONFIG.showcase) track('landing_view', { once: true });
if (CONFIG.slug) track('game_open', { once: true });

// ---------- Paket ----------
function showPackages() {
  modal.querySelector('.modal-card').innerHTML = `
    <div class="pk-head"><h2>Bikin versi kalian 💖</h2><p class="detail">Mulai gratis, naik paket kapan aja. Isinya kamu yang atur.</p></div>
    ${offerCard()}
    <div class="modal-actions"><button class="btn ghost" data-act="close">Nanti dulu</button></div>`;
  modal.classList.remove('hidden');
}
// Tombol WhatsApp (cuma buat kontak / tanya admin, bukan buat pesan)
const waLink = (t) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(t)}`;
const fillWa = (root = document) => root.querySelectorAll('[data-wa]').forEach((a) => { a.href = waLink(a.dataset.wa); });
fillWa();
document.addEventListener('click', (e) => { const a = e.target.closest('[data-wa]'); if (!a) return; a.href = waLink(a.dataset.wa); track('wa_click'); px('Contact'); });
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-paket]')) return;
  track('paket_open');
  sfx('click');
  stopGame();
  showPackages();
});
// Demo: nyobanya langsung di mode coba gratis (lawan bot)
if (CONFIG.demo) $('#btn-play').textContent = '🎮 Coba dulu Love Quest';
// Main yuk → pilih mode: sendiri (peta level) atau berdua (online)
$('#btn-play').addEventListener('click', () => {
  sfx('click');
  if (CONFIG.demo) { location.href = '/?lihat=coba'; return; }
  if (!SOLO_ON) { show('online'); openAdventure(); return; }
  show(lastMode() === 'online' ? 'online' : 'map');
});
$('#btn-free')?.addEventListener('click', () => { sfx('click'); show('online'); openFree(); });
// Layar Main ingat terakhir dibuka di tab mana (Petualangan / Pilih game / Berdua)
const MODE_KEY = 'lq-last-mode';
function lastMode() { try { return localStorage.getItem(MODE_KEY) || 'map'; } catch { return 'map'; } }
function rememberMode(m) { try { localStorage.setItem(MODE_KEY, m); } catch {} }
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-play-tab]'); if (!b) return;
  sfx('click');
  if (b.dataset.playTab === 'duo') return;
  soloTab = b.dataset.playTab; soloTrackType = ''; rememberMode('map'); show('map');
});
function legacyModePick() {
  modal.querySelector('.modal-card').innerHTML = `
    <h2>Mau main gimana?</h2>
    <div class="mode-pick">
      <button class="mode-card" type="button" data-mode="solo"><span>🎮</span><b>Main Sendiri</b><small>${MAIN.length} level + bonus puzzle foto</small></button>
      <button class="mode-card duo" type="button" data-mode="duo"><span>💞</span><b>Main Berdua</b><small>Online bareng pasangan / temen dari HP masing-masing</small></button>
    </div>
    <button class="link-btn" type="button" data-act="close">batal</button>`;
  modal.classList.remove('hidden');
}
modal.addEventListener('click', (e) => {
  const mode = e.target.closest('[data-mode]')?.dataset.mode;
  if (!mode) return;
  sfx('click');
  closeModal();
  show(mode === 'solo' ? 'map' : 'online');
});
applySettings();
// Pengaturan: dari beranda & dari menu jeda
function settings() {
  const me = whoAmI();
  openSettings({
    toast,
    resetTutorial: () => { try { Object.keys(localStorage).filter((k) => k.startsWith('lq-howto-')).forEach((k) => localStorage.removeItem(k)); } catch {} },
    profil: CONFIG.kunci && me ? () => bukaProfil({ sfx, toast }) : null, profilTeks: profilTeks(),
    switchProfile: CONFIG.demo ? null : async () => { forgetProfile(); const role = await askProfile({ sfx }); if (role) toast(`Halo ${getNames()[role]}! 👋`); },
    profileName: me ? getNames()[me] : '',
    karakter: CONFIG.demo || TRIAL || CONFIG.showcase || current ? null : gantiKarakter,
    pasang: CONFIG.demo || TRIAL || CONFIG.showcase || !perluPasang() ? null : () => pasang({ sfx, toast }),
    resetProgress: () => { progress = { stars: {} }; saveProgress(); sfx('click'); toast('Progres di HP ini udah direset 🔄'); if (screens.home.classList.contains('active')) updateHero(); },
  });
}
document.addEventListener('click', (e) => { if (!e.target.closest('[data-settings]')) return; sfx('click'); settings(); });

const soundBtn = $('#btn-sound');
const syncSound = () => (soundBtn.textContent = isMuted() ? '🔇' : '🔊');
syncSound();
soundBtn.addEventListener('click', () => { toggleMute(); syncSound(); sfx('click'); });

const musicBtn = $('#btn-music');
const syncMusicBtn = () => musicBtn.classList.toggle('off', isMusicOff());
syncMusicBtn();
musicBtn.addEventListener('click', () => { toggleMusic(); syncMusicBtn(); sfx('click'); });

// ---------- Peta ----------
function letterText() {
  if (CONFIG.demo || CONFIG.showcase) return 'Di versi kalian, tiap satu dunia tamat kebuka satu surat. Di sini boleh langsung dibaca 🥰';
  return letterOpen() ? 'Udah kebuka, baca lagi kapan aja 🥰' : `🔒 Kebuka setelah kalian namatin level ${letterLevel(4)} berdua`;
}

const worldsEl = $('#worlds');

let soloTab = 'adv', soloTrackType = '';
// Menu atas layar Main: "Main sendiri" (Petualangan / Pilih game) + kartu "Main Berdua" yang beda gaya biar gampang ketemu.
// attr = atribut yang dibaca handler di layar itu (peta: data-solo-tab, layar berdua: data-play-tab)
function playNav(active, attr) {
  if (!SOLO_ON) return ''; // cuma ada Main Berdua, nggak perlu menu pilih mode
  const done = LEVELS.filter((L) => cleared(L)).length, c = getChars();
  const ava = (r) => { const f = getFace(r); return `<i>${f ? `<img src="${esc(f)}" alt="">` : c[r].emoji}</i>`; };
  const peerOn = Boolean(peerNet());
  const seg = (id, ic, t, sub) => `<button type="button" role="tab" ${attr}="${id}" aria-selected="${active === id}"><span class="pn-ic">${ic}</span><b>${t}</b><small>${sub}</small></button>`;
  return `<div class="pn-solo"><small class="pn-lb">🎮 Main sendiri</small><div class="pn-seg" role="tablist">
      ${seg('adv', '🗺️', 'Petualangan', `${done}/${LEVELS.length} level`)}${seg('per', '🎯', 'Pilih game', `${SOLO_TYPES.length} game · rekor`)}
    </div></div>
    <button type="button" class="pn-duo ${active === 'duo' ? 'on' : ''}" ${attr}="duo" aria-pressed="${active === 'duo'}">
      <span class="pn-avas">${ava('pasangan')}${ava('pengirim')}</span>
      <span class="pn-txt"><b>Main Berdua 💞</b><small>${peerOn ? `<em>●</em> ${esc(peerNet().name)} lagi online` : 'Bareng dari HP masing-masing'}</small></span>
      <span class="pn-go">${active === 'duo' ? '✓' : '›'}</span>
    </button>`;
}
function renderMap() {
  $('#solo-tabs').innerHTML = playNav(soloTab, 'data-solo-tab');
  if (soloTab === 'per') return renderTracks();
  const total = LEVELS.reduce((a, L) => a + starsOf(L), 0);
  $('#star-count').textContent = TEST_MODE ? '🔓 Mode tes' : `${total}/${MAX_STARS}`;
  const next = LEVELS.find((L) => unlocked(L) && !cleared(L));

  const letterBtn = `
    <button class="letter-btn ${letterOpen() ? '' : 'locked'}" id="btn-letter" ${letterOpen() ? '' : 'disabled'}>
      <span>💌</span>
      <div><b>Surat untuk ${esc(getNames().pasangan)}</b><small>${letterText()}</small></div>
    </button>`;

  worldsEl.innerHTML = WORLDS.map((w, wi) => {
    const lv = LEVELS.filter((L) => L.world === wi);
    const open = unlocked(lv[0]);
    const got = lv.reduce((a, L) => a + starsOf(L), 0);
    const html = `
      <section class="world ${w.theme} ${open ? '' : 'locked'}">
        <header class="world-head">
          <span class="world-icon">${w.icon}</span>
          <div><small>Dunia ${wi + 1}</small><h2>${w.name}</h2></div>
          <span class="world-stars">⭐ ${got}/${lv.length * 3}</span>
        </header>
        <div class="levels">
          ${lv.map((L) => {
            const s = starsOf(L);
            const ok = unlocked(L);
            const cls = [!ok ? 'locked' : L === next ? 'current' : cleared(L) ? 'done' : '', L.bonus ? 'bonus' : ''].join(' ');
            return `<button class="lvl ${cls}" data-i="${L.idx}" style="--g:${gameColor(L.type)}" ${ok ? '' : 'disabled'} aria-label="${levelLabel(L)}">
              <span class="lvl-type">${ok ? (L.type === 'fly' ? getChars().pasangan.emoji : TYPE_ICON[L.type]) : '🔒'}</span>
              <span class="lvl-num">${L.bonus ? 'Bonus' : L.num}</span>
              <span class="lvl-stars">${'★'.repeat(s)}<i>${'★'.repeat(3 - s)}</i></span>
            </button>`;
          }).join('')}
        </div>
      </section>`;
    const lockNote = CONFIG.demo && !TEST_MODE && wi === 1 ? `
      <div class="demo-lock">
        <b>🔒 Dunia 2–5 kebuka di versi kalian</b>
        <span>48 level lagi, puzzle foto kalian, kuis tentang kalian berdua, sampai muka kalian jadi karakter game (paket Premium)</span>
        <button class="btn" data-paket>💌 Lihat paket</button>
      </div>` : '';
    return lockNote + html;
  }).join('') + letterBtn;

  const cur = worldsEl.querySelector('.lvl.current');
  if (cur) requestAnimationFrame(() => cur.scrollIntoView({ block: 'center', behavior: 'smooth' }));
}

function renderTracks() {
  const st = (id) => progress.stars[id] || 0;
  if (soloTrackType) {
    const t = soloTrackType;
    const levels = [...Array(trackLen(t))].map((_, k) => soloTrack(t, k));
    const got = levels.reduce((a, L) => a + st(L.id), 0);
    const cur = levels.find((L) => trackOpen(L) && !st(L.id));
    worldsEl.innerHTML = `
      <button type="button" class="link-btn ol-back" data-solo-track="">← semua game</button>
      <section class="world w-flower track-card">
        <header class="world-head">
          <span class="world-icon">${TYPE_ICON[t]}</span>
          <div><small>Makin tinggi levelnya, makin susah</small><h2>${TYPE_NAME[t]}</h2></div>
          <span class="world-stars">⭐ ${got}/${levels.length * 3}</span>
        </header>
        <div class="levels">${levels.map((L) => {
          const s = st(L.id), ok = trackOpen(L);
          return `<button class="lvl ${!ok ? 'locked' : L === cur ? 'current' : s ? 'done' : ''}" data-track-lvl="${L.k}" style="--g:${gameColor(t)}" ${ok ? '' : 'disabled'}>
            <span class="lvl-type">${ok ? TYPE_ICON[t] : '🔒'}</span><span class="lvl-num">${L.num}</span>
            <span class="lvl-stars">${'★'.repeat(s)}<i>${'★'.repeat(3 - s)}</i></span></button>`;
        }).join('')}</div>
      </section>`;
    $('#star-count').textContent = `${got}/${levels.length * 3}`;
    return;
  }
  let all = 0;
  const card = (t) => {
    if (ENDLESS.includes(t)) return gameTile({ id: t, attr: `data-endless="${t}"`, icon: TYPE_ICON[t], name: TYPE_NAME[t], tag: `🏆 ${bestScores()[t] || 0}` });
    const n = trackLen(t);
    const got = [...Array(n)].reduce((a, _, k) => a + st(`s-${t}-${k}`), 0);
    all += got;
    return gameTile({ id: t, attr: `data-solo-track="${t}"`, icon: TYPE_ICON[t], name: TYPE_NAME[t], tag: `⭐ ${got}/${n * 3}` });
  };
  worldsEl.innerHTML = gameHead('🏆 Mode skor', 'Main terus, kejar rekor tertinggi') + `<div class="gt-grid">${SOLO_TYPES.filter((t) => ENDLESS.includes(t)).map(card).join('')}</div>`
    + gameHead('⭐ Pakai level', 'Tiap game punya level sendiri, makin tinggi makin susah') + `<div class="gt-grid">${SOLO_TYPES.filter((t) => !ENDLESS.includes(t)).map(card).join('')}</div>`;
  $('#star-count').textContent = `${all}`;
}
$('#solo-tabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-solo-tab]');
  if (!b) return;
  sfx('click');
  if (b.dataset.soloTab === 'duo') { rememberMode('online'); show('online'); return; }
  soloTab = b.dataset.soloTab;
  soloTrackType = '';
  rememberMode('map');
  renderMap();
});

worldsEl.addEventListener('click', (e) => {
  const en = e.target.closest('[data-endless]');
  if (en) { sfx('click'); startLevel(endlessLevel(en.dataset.endless)); return; }
  const tr = e.target.closest('[data-solo-track]');
  if (tr) { sfx('click'); soloTrackType = tr.dataset.soloTrack; renderMap(); window.scrollTo(0, 0); return; }
  const tl = e.target.closest('[data-track-lvl]');
  if (tl && !tl.disabled) { sfx('click'); startLevel(soloTrack(soloTrackType, +tl.dataset.trackLvl)); return; }
  const b = e.target.closest('.lvl');
  if (b && !b.disabled) { sfx('click'); startLevel(+b.dataset.i); return; }
  if (e.target.closest('#btn-letter:not([disabled])')) { sfx('click'); show('letter'); }
});

// ---------- Owl pemandu ----------
let hintText = '';
let sayTimer = 0;

const OWL_START = ['{suara}! Semangat {pasangan}! 💪', '{suara}! {pasangan} pasti bisa!', '{karakter} dukung dari sini yaa', 'Siap-siap {pasangan}! {suara}!'];
const OWL_WIN = ['{suara}! {pasangan} hebat banget! 🥳', '{karakter} bangga sama {pasangan}! 💖', '{suara}! Keren parah sih ini!'];
const OWL_LOSE = ['{suara}… nggak papa, coba lagi yuk 🥺', '{karakter} yakin next pasti bisa! 💪', '{suara}… hampir banget tadi!'];

// Layar nge-zoom sendiri di HP (tap dua kali / kecubit): iPhone nggak peduli user-scalable=no.
// Pas main, cubit-zoom dicegah; kalau sempat ke-zoom, dibalikin normal lagi otomatis.
function unzoom() {
  const vv = window.visualViewport, m = document.querySelector('meta[name="viewport"]');
  if (!vv || !m || vv.scale <= 1.01) return;
  const c = m.content;
  m.content = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no';
  setTimeout(() => { m.content = c; }, 400);
}
document.addEventListener('gesturestart', (e) => { if (document.body.classList.contains('playing')) e.preventDefault(); }, { passive: false });
let zoomT = 0;
window.visualViewport?.addEventListener('resize', () => { clearTimeout(zoomT); zoomT = setTimeout(() => { if (document.body.classList.contains('playing')) unzoom(); }, 500); });

// Pesan singkat selama main: label kecil di atas area game yang hilang sendiri (gantiin maskot burung hantu
// yang dulu makan tempat). Petunjuk lengkap ada di kartu Cara Main (tombol ?).
let sayEl = null;
function owlSay(text, mood = 'happy', ms = 2400) {
  clearTimeout(sayTimer);
  if (!sayEl || !screens.game.contains(sayEl)) { sayEl = document.createElement('div'); sayEl.className = 'say-pill'; sayEl.setAttribute('aria-live', 'polite'); screens.game.appendChild(sayEl); }
  sayEl.innerHTML = `<span>${esc(fill(text))}</span>`;
  sayEl.className = `say-pill ${mood}`;
  void sayEl.offsetWidth;
  sayEl.classList.add('show');
  sayTimer = setTimeout(() => owlHint(), Math.max(1800, Math.min(4200, ms || 3200)));
}
function owlHint() {
  clearTimeout(sayTimer);
  sayEl?.classList.remove('show');
}

function showCombo(n) {
  const el = document.createElement('div');
  el.className = `combo-pop ${n % 5 === 0 ? 'big' : ''}`;
  el.textContent = n % 5 === 0 ? `Combo x${n}! 🔥` : `Combo x${n}!`;
  stageEl.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

// ---------- Main game ----------
let current = null; // { i, token, game }

function startLevel(i) {
  stopGame();
  closeModal();
  const L = typeof i === 'object' ? i : LEVELS[i]; // angka = level peta, objek = level per game / mode skor
  prefetchGame(L.type)?.catch(() => {});
  show('game');
  siapinSuara(L.type);
  screens.game.dataset.theme = L.theme || WORLDS[L.world].theme;
  screens.game.dataset.game = L.type.replace(/co$/, ''); // latar sesuai game
  stageEl.innerHTML = '';
  $('#hud-title').textContent = L.trial ? `Coba · ${L.trial.name}` : L.bot ? (L.bot.free ? `${gameNameOf(L.bot.free)} · ${series ? hudScore(series, myRoleNow()) : 'Bot'}` : `Latihan · ${duoLabel(L.bot)}`) : L.endless ? `${TYPE_NAME[L.type]} · Mode skor 🏆` : L.track ? `${TYPE_NAME[L.type]} · Level ${L.num}` : `${levelLabel(L)} · ${TYPE_NAME[L.type]}`;
  hintText = hintFor(L);
  $('#hud-stats').textContent = '';

  const token = {};
  let combo = 0;
  current = { i, L, token, game: null };
  if (L.trial) current.clock = trialClock(L.trial, token);
  const live = () => current?.token === token;
  const api = {
    setStats: (s) => { if (live()) $('#hud-stats').textContent = s; },
    sfx, celetuk, laju: lajuMusik,
    say: (text, mood) => { if (live()) owlSay(fill(text), mood); },
    streak: (ok) => {
      if (!live()) return 0;
      if (!ok) { combo = 0; return 0; }
      combo++;
      if (combo >= 3) {
        showCombo(combo);
        if (combo % 5 === 0) {
          sfx('gold');
          owlSay(`{suara}!! Combo x${combo}! 🔥`, 'happy', 1600);
        }
      }
      return combo;
    },
    finish: (r) => onFinish(token, r),
  };
  const begin = () => {
    if (!live()) return;
    owlHint();
    mulaiSuara(L.type, L.type === 'runner' || L.type === 'throw' ? { me: 'm', opp: 'f' } : {});
    current.game = STARTERS[L.type](stageEl, { ...levelParams(L), ...(L.extraParams || {}) }, api);
    current.clock?.start();
  };
  const go = () => {
    if (!live()) return;
    if (NO_COUNTDOWN.includes(L.type)) { owlHint(); begin(); }
    else { owlSay(pick(OWL_START), 'happy', 0); countdown(token, begin); }
  };
  if (hasHowto(L.type) && !seenHowto(L.type)) {
    owlSay('Baca cara mainnya dulu yaa, gampang kok 👇', 'happy', 0);
    showHowto(stageEl, L.type, howtoOpts(L.type, hintText)).then(go);
  } else go();
}
const howtoOpts = (type, mission, extra = {}) => ({ name: TYPE_NAME[type.replace(/co$/, '')] || TYPE_NAME[type] || '', icon: TYPE_ICON[type.replace(/co$/, '')] || TYPE_ICON[type] || '🎮', color: gameColor(type.replace(/co$/, '')), mission, ...extra });
// Tombol ❓ di atas: buka lagi cara main (sendirian: game-nya dijeda dulu)
$('#btn-help')?.addEventListener('click', () => {
  if (!current || stageEl.querySelector('.howto')) return;
  const type = current.online ? (current.L?.type || current.online) : current.L?.type;
  if (!type || !hasHowto(type)) { sfx('bad'); owlHint(); return; }
  sfx('click');
  if (!current.online) setPaused(true);
  showHowto(stageEl, type, howtoOpts(type, hintText, { duo: !!(current.online || current.net), adu: current.adu ?? !current.L?.params, cta: current.online ? 'Tutup' : 'Lanjut main ▶' })).then(() => { if (!current?.online) setPaused(false); });
});

// Foto untuk puzzle/bonus: demo pakai foto upload lokal, game pasangan pakai foto dari CMS
// Foto yang beneran diupload (bukan foto contoh)
function userPhotos() {
  if (CONFIG.demo) return [];
  const p = CONFIG.photos || {};
  return [p.letter, ...(p.bonus || [])];
}

function photoFor(L) {
  if (CONFIG.demo) return SAMPLE_PHOTO;
  const p = CONFIG.photos || {};
  return (L && (L.bonus || L.track === 'puzzle') && p.bonus?.[L.world]) || p.letter || SAMPLE_PHOTO;
}

function levelParams(L) {
  if (L.type === 'quiz') {
    return {
      questions: L.params.questions.map((q) => ({
        ...q, q: fill(q.q), options: q.options.map(fill), yes: fill(q.yes || ''), no: q.no && fill(q.no),
      })),
    };
  }
  if (L.type === 'puzzle') return { ...L.params, image: photoFor(L), caption: fill(L.params.caption) };
  const c = getChars();
  const n = getNames();
  // Yang main (pasangan) = terbang & jalan di labirin; yang ngasih (pengirim) = lari & jadi target lempar
  const faceA = getFace('pasangan');
  const faceB = getFace('pengirim');
  if (L.type === 'catch') return { ...L.params, bonusImage: faceB || null, carrier: c.pengirim.emoji };
  if (L.type === 'pop') {
    // Kalau ada foto muka (Premium), yang muncul dari lubang muka kalian
    const faces = [faceA, faceB].filter(Boolean);
    return { ...L.params, good: [c.pasangan.emoji, c.pengirim.emoji], faces };
  }
  if (L.type === 'memory') {
    // Sebagian kartu pakai foto kalian (muka, foto utama, foto puzzle), sisanya emoji
    const photos = [...new Set([faceA, faceB, ...userPhotos()].filter(Boolean))];
    const n = Math.min(photos.length, Math.ceil(L.params.pairs / 2));
    return { ...L.params, photos: shuffle(photos).slice(0, n) };
  }
  if (L.type === 'fly') return { ...L.params, flyer: c.pasangan.emoji, face: faceA };
  if (L.type === 'simon') return { ...L.params, pads: [c.pasangan.emoji, c.pengirim.emoji, '💖', '⭐'] };
  if (L.type === 'runner') return { ...L.params, face: faceB, emoji: c.pengirim.emoji, toon: 'm' };
  if (L.type === 'timing') return { ...L.params, face: faceA, emoji: c.pasangan.emoji, toon: 'f' };
  if (L.type === 'throw') return { ...L.params, face: faceB, emoji: c.pengirim.emoji };
  // Game seru yang baru: yang main = pasangan, lawan / partnernya = pengirim
  const duo = { face: faceA, emoji: c.pasangan.emoji, name: n.pasangan, oppFace: faceB, oppEmoji: c.pengirim.emoji, oppName: n.pengirim, toon: 'f', oppToon: 'm' };
  if (L.type === 'race') return { ...L.params, face: faceA, rider: c.pasangan.emoji, signFace: faceB, signName: n.pengirim };
  if (['fight', 'penalty', 'pillow', 'cook', 'bomb', 'sumo', 'balloon'].includes(L.type)) return { ...L.params, ...duo };
  if (L.type === 'coop') return { ...L.params, waterFace: faceA, waterEmoji: c.pasangan.emoji, waterName: n.pasangan, waterToon: 'f', fireFace: faceB, fireEmoji: c.pengirim.emoji, fireName: n.pengirim, fireToon: 'm', start: 'water' };
  if (L.type === 'maze') {
    return { ...L.params, startFace: faceA, startEmoji: c.pasangan.emoji, startName: n.pasangan,
      endFace: faceB, endEmoji: c.pengirim.emoji, endName: n.pengirim };
  }
  return L.params;
}

function countdown(token, cb) {
  const el = document.createElement('div');
  el.className = 'countdown';
  stageEl.appendChild(el);
  let n = 3;
  const step = () => {
    if (current?.token !== token) { el.remove(); return; }
    el.classList.remove('tick');
    void el.offsetWidth;
    el.classList.add('tick');
    if (n > 0) {
      el.textContent = n--;
      sfx('tick');
      setTimeout(step, 650);
    } else {
      el.textContent = 'Mulai! 💖';
      sfx('go');
      setTimeout(() => { el.remove(); cb(); }, 550);
    }
  };
  step();
}

// ---------- Jeda ----------
const pauseEl = $('#pause');
function openPause() {
  if (!current || !pauseEl.hidden) return;
  const online = !!current.online;
  if (!online) setPaused(true);
  $('#pause-sub').textContent = online ? 'Main bareng nggak bisa dijeda, pasanganmu tetap jalan ya 😆' : 'Santai, game-nya berhenti sampai kamu lanjut';
  $('#btn-restart').hidden = online || Boolean(current.trial || current.L?.trial);
  pauseEl.hidden = false;
  sfx('click');
}
function closePause() { pauseEl.hidden = true; setPaused(false); }
$('#btn-pause').addEventListener('click', openPause);
$('#btn-resume').addEventListener('click', () => { sfx('click'); closePause(); });
$('#btn-restart').addEventListener('click', () => {
  sfx('click');
  const L = current?.L, i = current?.i;
  closePause();
  if (!L) return;
  startLevel(L.endless ? endlessLevel(L.type) : i);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && current && !current.online && screens.game.classList.contains('active')) openPause(); });

function stopGame() {
  closePause();
  if (!current) return;
  current.clock?.stop();
  current.net?.destroy();
  current.game?.destroy();
  stopSuara();
  current = null;
  clearTimeout(sayTimer);
}

$('#btn-quit').addEventListener('click', () => {
  sfx('click');
  closePause();
  const wasOnline = current?.online;
  stopGame();
  closeModal();
  if (wasOnline) sendNet('quit');
  if (series?.log.length) { seriesFinal(); return; } // Main Terus: keluar di tengah jalan tetep dapet skor akhir
  series = null;
  show(wasOnline || !SOLO_ON ? 'online' : 'map');
});

// ---------- Main Bareng (online) ----------
mountOnline({
  sfx, toast, closeModal,
  modal: (html) => { tutupIklan(); modal.querySelector('.modal-card').innerHTML = html; modal.classList.remove('hidden'); },
  startGame: (game, seed, extra) => { series = newSeries(game); series.peerName = peerNet()?.name; startOnline(game, seed, null, extra); },
  startLevel: (id, seed, extra) => { series = null; startOnline('level', seed, id, extra); },
  note: (L) => fill(duoMsg(L)), scope: seriesScope,
  openTalk: () => { show('talk'); talk.setSync(true); },
  // Ajakan: lagi main apa, dan masih di game yang barusan diterima atau nggak
  sibuk: () => Boolean(current || drawOpen),
  masihMain: (a) => (current?.online ? current.seed === a.seed : a.game === 'pictio' ? drawOpen : a.game === 'talk' && screens.talk.classList.contains('active')),
  batalMain: (teks) => { series = null; stopGame(); closeModal(); show('online'); toast(teks); },
  openDraw: (seed, extra) => { show('draw'); drawOpen = true; draw.open(true, seed ?? null, extra); },
  bot: (levelId, game) => startBot(levelId, game), canBot: (t) => canBot(t),
  openTalkSolo: () => show('talk'),
  naik: bukaPaket, paketBaru: muatPaketBaru,
  letters: () => { const read = lettersRead(); if (!jumlahSurat()) return [{ wi: 0, paket: 'normal', open: false }]; return DUO_WORLDS.slice(0, jumlahSurat()).map((w, wi) => ({ wi, level: letterLevel(wi), world: w.name, open: letterOpen(wi), read: read.includes(wi) })); },
});

function onlineParams(game, L, tier = 0) {
  // Game "skor dijumlah": pakai setelan game sendirian di level yang sama (lengkap sama karakter & muka)
  const SUM_BASE = { popco: 'pop', catchco: 'catch', stackco: 'stack', throwco: 'throw' };
  if (SUM_BASE[game]) {
    const k = L?.params.k ?? Math.min(9, 2 + tier); // Main Terus: makin lama makin susah
    return levelParams({ type: SUM_BASE[game], world: Math.min(4, Math.floor(k / 2)), params: trackParams(SUM_BASE[game], k) });
  }
  if (game === 'flyco') game = 'fly';
  if (game === 'memoryco') game = 'memory';
  if (game === 'fly') return { ...LEVELS.find((L) => L.type === 'fly').params };
  // Puzzle gantian pakai foto berdua & foto kenangan (urutannya sama di dua HP)
  if (game === 'puzzle') { const f = userPhotos().filter(Boolean); return { image: f.length ? f[(L ? L.idx ?? L.k ?? 0 : tier) % f.length] : photoFor(null), aspect: '3 / 4' }; }
  if (game === 'memory') {
    const photos = [...new Set([getFace('pasangan'), getFace('pengirim'), ...userPhotos()].filter(Boolean))];
    return { emojis: WORLDS[0].memory, photos };
  }
  return {};
}

function startOnline(game, seed, levelId = null, extra = {}) {
  stopGame(); tutupIklan();
  closeModal();
  const L = getDuoLevel(levelId);
  const G = L ? LEVEL_GAMES[L.type] : ONLINE_GAMES[game];
  prefetchGame((L ? L.type : game).replace(/co$/, ''))?.catch(() => {});
  const m = meNet(), p = peerNet();
  if (!G || !p) { show('online'); return; }
  show('game');
  siapinSuara(L ? L.type : game);
  screens.game.dataset.theme = L ? DUO_WORLDS[L.world]?.game || WORLDS[0].theme : WORLDS[0].theme;
  screens.game.dataset.game = (L ? L.type : game).replace(/co$/, '');
  stageEl.innerHTML = '';
  $('#hud-title').textContent = L ? `${duoLabel(L)}${L.track ? '' : ' · ' + DUO_NAMES[L.type]}` : `${G.name} · ${series ? hudScore(series, m.role) : 'Berdua'}`;
  $('#hud-stats').textContent = '';
  hintText = L ? `Level ${L.num}: ${DUO_NAMES[L.type]} bareng ${p.name} 💞${duoGoal(L)}` : G.desc;
  const token = {};
  current = { i: -1, token, game: null, online: game, seed };
  const live = () => current?.token === token;
  const ctx = {
    seed, send: sendNet, on: onNet, params: onlineParams(L ? L.type : game, L, extra?.tier || 0), level: L, extra, game: L ? L.type : game, lv: L ? L.params : duoParams(game, (extra?.tier || 0) * 0.5),
    me: { ...playerLook(m.role, m.name), role: m.role },
    peer: { ...playerLook(p.role, p.name), role: p.role },
  };
  const api = {
    setStats: (s) => { if (live()) $('#hud-stats').textContent = s; },
    sfx, celetuk, laju: lajuMusik,
    say: (text, mood) => { if (live()) owlSay(fill(text), mood); },
    streak: () => 0,
    maju: (k, bintang) => { catat('coop', null, { title: `Level ${k + 1} beres!`, detail: RUMAH[k], bintang }, `${seed}-${k}`); catatHari(); }, // satu rumah di Jalan Pulang beres, gamenya masih lanjut
    finish: (r) => onlineFinish(token, game, r, L),
  };
  const begin = () => { if (!live()) return; owlHint(); mulaiSuara(L ? L.type : game, m.role === 'pasangan' ? {} : { me: 'm', opp: 'f' }); current.game = G.start(stageEl, api, ctx); };
  const type = L ? L.type : game;
  const go = () => { if (!live()) return; owlSay('Siap-siap! 💞', 'happy', 0); countdown(token, begin); };
  if (G.countdown && hasHowto(type)) {
    // Jabat tangan "siap": kirim ulang tiap 1,2 detik sampai pasangan bales; maks nunggu 15 detik (kalau HP-nya versi lama)
    let meReady = false, peerReady = false, done = false, resend = 0, giveUp = 0;
    const offReady = onNet('hwready', (d) => {
      if (d.g !== type) return;
      peerReady = true;
      if (meReady && !d.ack) sendNet('hwready', { g: type, ack: 1 });
      finishWait();
    });
    let release = null;
    const finishWait = () => { if (done || !meReady || !peerReady) return; done = true; clearInterval(resend); clearTimeout(giveUp); offReady(); release?.(); };
    const waitPeer = () => new Promise((res) => {
      release = res; meReady = true;
      sendNet('hwready', { g: type });
      resend = setInterval(() => { if (!live()) { clearInterval(resend); offReady(); return; } sendNet('hwready', { g: type }); }, 1200);
      giveUp = setTimeout(() => { peerReady = true; finishWait(); }, 15000);
      finishWait();
    });
    if (seenHowto(type)) {
      owlSay(`Nunggu ${p.name} siap… ⏳`, 'happy', 0);
      waitPeer().then(go);
    } else {
      owlSay('Baca cara mainnya dulu, terus pencet Siap 💞', 'happy', 0);
      showHowto(stageEl, type, howtoOpts(type, hintText, { duo: true, adu: !L, waitPeer, peerName: p.name })).then(go);
    }
  } else if (G.countdown) go();
  else begin();
}

// Game berdua yang ada menang-kalahnya (masuk papan skor berdua)
const COMPETE = ['sumo', 'math', 'bomb', 'penalty', 'pillow', 'race', 'fight', 'fly', 'memory', 'tebak', 'popco', 'catchco', 'stackco', 'throwco', 'odd'];
// Catat hasilnya ke data bareng (papan skor, riwayat, koin). Balikannya HTML buat kartu hasil: papan skor sepanjang masa + koin yang didapet.
function catat(game, L, r, id) {
  const me = whoAmI(); if (!me || (L && !r.win)) return Promise.resolve('');
  const type = L ? L.type : game, other = me === 'pasangan' ? 'pengirim' : 'pasangan', n = getNames(), duel = L ? Boolean(r.asli) : COMPETE.includes(game), papan = duel && !L;
  const hasil = r.asli || (r.draw ? 'draw' : r.win ? 'win' : 'lose'), menang = !duel ? null : hasil === 'draw' ? 'draw' : hasil === 'win' ? me : other, iWrite = menang === me || (menang !== other && me === 'pasangan');
  const job = iWrite ? recordMatch({ id, game: type, menang, judul: r.title, detail: r.skor || r.detail, level: L?.id, nomor: L?.num, bintang: L ? r.stars : r.bintang, papan }) : new Promise((ok) => setTimeout(ok, 1500)).then(getShared);
  return job.then((s) => {
    const g = { pasangan: 0, pengirim: 0, draw: 0, ...(s.h2h?.[game] || {}) }, e = (s.riw || []).find((x) => x.i === String(id)), koin = e?.c && paketku() !== 'free' ? `<p class="koin-dapet">+${e.c} 🪙 <small>buat kalian berdua</small></p>` : '';
    if (!papan) return koin;
    if (!iWrite && g.last !== id) { if (hasil === 'draw') g.draw++; else g[other]++; } // kemenangan lawan belum kesimpen: tampilin dulu
    const a = g[me], b = g[other], lead = a > b ? `${n[me]} unggul 👑` : b > a ? `${n[other]} unggul 👑` : 'Imbang! 🤝';
    return `<div class="h2h-line"><small>Papan skor ${esc(TYPE_NAME[game] || ONLINE_GAMES[game]?.name || game)} sepanjang masa</small><b>${esc(n[me])} <em>${a}</em> – <em>${b}</em> ${esc(n[other])}</b><span>${lead}${g.draw ? ` · seri ${g.draw}x` : ''}</span></div>${koin}`;
  }).catch(() => '');
}
const h2hLine = (game, r, seed) => catat(game, null, r, seed);
if (window.__lqTest) window.__h2hLine = h2hLine;
// Target level game seru (buat petunjuk)
function duoGoal(L) {
  if (!L || !isAction(L.type)) return '';
  if (L.type === 'balloon') return ` · Target ${L.params.goal} m`;
  if (L.type === 'cook') return ` · Target ${L.params.goal} pesanan`;
  if (L.type === 'coop') return ' · Sampai pintu rumah bareng';
  return ' · Menang kalah, levelnya tetep beres';
}
// Hasil level berdua (dipakai main bareng & latihan lawan bot di coba gratis)
function duoResultHtml(L, r, { again, next, home = 'online', extraNote = '' }) {
  const msg = L && !L.track && r.win ? fill(duoMsg(L)) : '';
  const letterNow = L && !L.track && r.win && !CONFIG.showcase && L.num % PER_WORLD === 0 && L.world < jumlahSurat(); // akhir dunia = ada suratnya
  const stars = L && r.win ? `<div class="stars">${[0, 1, 2].map((k) => `<span class="star ${k < r.stars ? 'on' : ''}" style="animation-delay:${0.25 + k * 0.25}s">★</span>`).join('')}</div>` : '';
  return `
      <div class="modal-emoji bounce">${r.icon || (r.win ? '🎉' : '💧')}</div>
      ${L ? `<p class="detail">${esc(duoLabel(L))}${L.track ? '' : ' · ' + DUO_NAMES[L.type]}</p>` : ''}
      <h2>${esc(r.title || (r.win ? 'Level beres!' : 'Yahh, belum berhasil'))}</h2>
      ${stars}
      <p class="detail">${esc(r.detail || '')}</p>
      ${msg ? `<div class="love-note"><span class="from">💌 dari ${esc(getNames().pengirim)}</span>${esc(msg)}</div>` : ''}
      ${extraNote}
      ${r.win && !letterNow && kepingBaru(L) ? '<button type="button" class="rs-keping" data-go="online"><i aria-hidden="true">💌</i>Ada potongan surat muncul di peta</button>' : ''}
      <div data-h2h></div>
      ${r.win || r.draw ? shareBtn({ tab: 'Hasilnya', jenis: 'skor', label: L ? DUO_NAMES[L.type] : r.game || 'Main berdua', judul: L ? `${duoLabel(L)} beres!` : r.title || 'Beres!', bintang: L && r.win ? r.stars : null, ket: L ? '' : r.detail, pose: 'sorak' }, msg && isiPesan(L)) : ''}
      <div class="modal-actions">
        <button class="btn ghost" data-go="${home}">${L ? 'Peta' : 'Lobby'}</button>
        ${again}
        ${letterNow ? `<button class="btn" data-go="letter" data-letter="${L.world}">Buka surat</button>` : next}
      </div>`;
}
// Tebak Gambar kelar 6 ronde: dihitung main bareng juga (streak & misi harian)
function gambarBeres(r) { catat('pictio', null, { title: `${r.ok} dari ${r.n} ketebak!`, detail: `Kategori ${r.nama}`, bintang: r.stars }, r.id); bump('duoGames'); playedType('pictio'); trackDaily('duo'); trackDaily('duoFree'); trackDaily('type:pictio'); catatHari(); }
// Hari ini udah main (buat streak) + kabarin pasangan kalau ini yang pertama hari ini
function catatHari() { recordPlay().then((isNew) => { if (isNew) { refreshStreak(true); if (!pendingPlays() && boleh('streak')) notifyPlayed(); } }).catch(() => {}); }
function onlineFinish(token, game, r, L) {
  if (current?.token !== token) return;
  const h2h = !L && game === 'coop' ? Promise.resolve('') : catat(game, L, r, current.seed); // Jalan Pulang: tiap rumahnya udah dicatat sendiri (maju)
  if (r.win) { sfx('win'); confetti(); } else sfx('lose');
  bump('duoGames'); if (r.win) bump('duoWins');
  playedType((L ? L.type : game).replace(/co$/, ''));
  trackDaily('duo'); if (r.win && !r.draw && !L) trackDaily('duoWin'); for (const t of new Set([L ? L.type : game, (L ? L.type : game).replace(/co$/, '')])) trackDaily(`type:${t}`);
  if (L && r.win) trackDaily('duoLevel');
  if (!L) trackDaily('duoFree');
  if (L && r.win && r.stars >= 3) trackDaily('stars3');
  if (L && r.stars) recordDuo(L.id, r.stars);
  catatHari();
  if (!L && series) { series.h2h = h2h; seriesMatch(r); }
  setTimeout(() => {
    if (current?.token !== token) return;
    stopGame(); iklanHabisMain();
    if (!L && series) { seriesSheet(r); return; }
    const next = L && r.win ? nextDuoLevel(L) : null;
    modal.querySelector('.modal-card').innerHTML = duoResultHtml(L, { ...r, game: ONLINE_GAMES[game]?.name }, {
      again: L ? `<button class="btn ${r.win && L.num < SEMUA_LEVEL.length ? 'ghost' : ''}" data-ol-level="${L.id}">Ulangi</button>` : `<button class="btn" data-ol-again="${game}">Main lagi</button>`,
      next: next && duoUnlocked(next) ? `<button class="btn" data-ol-level="${next.id}">Lanjut level ${next.num}</button>` : L && r.win && L.num === DUO_LEVELS.length && L.num < SEMUA_LEVEL.length ? `<button class="btn" data-naik-level="${L.num + 1}">Buka level ${L.num + 1}</button>` : '',
    });
    modal.classList.remove('hidden');
    h2h.then((html) => { const el = modal.querySelector('[data-h2h]'); if (el && html) el.innerHTML = html; });
    refreshLobby();
  }, 700);
}

// ---------- Main Terus: match demi match di game yang sama, skornya jalan terus (js/series.js) ----------
// HP "pasangan" jadi patokan: seed match berikutnya & catatan skor ngikut HP itu, jadi dua HP selalu sama.
let series = null;
function seriesScope() { return CONFIG.slug || 'lokal'; }
const myRoleNow = () => whoAmI() || 'pasangan';
const seriesHost = () => myRoleNow() === 'pasangan';
const gameNameOf = (g) => ONLINE_GAMES[g]?.name || TYPE_NAME[g] || g;
function seriesLook(S) {
  const role = myRoleNow(), opp = role === 'pasangan' ? 'pengirim' : 'pasangan';
  return { me: playerLook(role), peer: S.bot ? { name: 'Bot', face: null, emoji: '🤖' } : playerLook(opp, S.peerName) };
}
function adoptLog(S, log) { if (log && !seriesHost()) S.hostLog = cleanLog(S.game, log); if (S.hostLog?.length === S.log.length) S.log = S.hostLog; }
function seriesMatch(r) {
  const S = series;
  addMatch(S, r, myRoleNow());
  adoptLog(S);
  saveLast(seriesScope(), S);
  if (!S.bot && seriesHost()) sendNet('ser-log', { game: S.game, log: S.log });
}
function seriesSheet(r) {
  const S = series; if (!S) return;
  if (S.ended != null) { seriesFinal(S.ended); return; }
  S.result = r; S.ready = false;
  modal.querySelector('.modal-card').innerHTML = matchHtml(S, r, seriesLook(S), myRoleNow(), gameNameOf(S.game));
  modal.classList.remove('hidden');
  seriesWait();
}
// Tulisan kecil di bawah tombol: siapa yang udah siap
function seriesWait(text) {
  const S = series, el = modal.querySelector('[data-sr-wait]'); if (!S || !el) return;
  const nm = S.peerName || 'Dia', peerReady = S.peerGo?.n === S.log.length;
  el.textContent = text || (S.ready ? `Nunggu ${nm}…` : peerReady ? `${nm} udah siap, gas!` : '');
  const b = modal.querySelector('[data-sr="again"]');
  if (b) { b.disabled = S.ready; b.textContent = S.ready ? 'Siap' : 'Lagi!'; b.classList.toggle('pulse', peerReady && !S.ready); }
}
function seriesAgain() {
  const S = series; if (!S || S.ready) return;
  if (S.bot) { closeModal(); startBot(null, S.game); return; }
  S.ready = true;
  S.cfg = { seed: Math.floor(Math.random() * 1e9), extra: matchExtra(S.game, S.log.length) };
  S.ping = (ack) => sendNet('ser-go', { game: S.game, n: S.log.length, ...S.cfg, log: S.log, ack: ack ? 1 : 0 });
  S.ping();
  S.tick = setInterval(() => { if (series === S && S.ready) S.ping(); else clearInterval(S.tick); }, 1200);
  seriesWait();
  seriesStart();
}
function seriesStart() {
  const S = series;
  if (!S?.ready || S.peerGo?.n !== S.log.length || !peerNet()) return;
  clearInterval(S.tick);
  const c = seriesHost() ? S.cfg : S.peerGo;
  adoptLog(S, S.peerGo.log);
  S.ready = false; S.peerGo = null; S.started = S.log.length;
  closeModal();
  startOnline(S.game, c.seed, null, c.extra || {});
}
function seriesFinal(note = '') {
  const S = series; if (!S) return;
  clearInterval(S.tick); clearTimeout(S.gone);
  series = null;
  stopGame();
  show('online'); openFree();
  if (!S.log.length) { closeModal(); if (note) toast(note); return; }
  const me = myRoleNow(), look = seriesLook(S), t = tally(S);
  const nm = getNames(), unggul = t.pasangan > t.pengirim ? 'pasangan' : t.pengirim > t.pasangan ? 'pengirim' : null, share = S.bot ? '' : shareBtn(isTeam(S.game) ? { jenis: 'skor', label: gameNameOf(S.game), judul: finalTitle(S, look, me), ket: `${t.n} kali main bareng${lastScores(seriesScope(), me).by[S.game] ? `, ${lastScores(seriesScope(), me).by[S.game].toLowerCase()}` : ''}`, pose: 'sorak' } : { jenis: 'skor', label: gameNameOf(S.game), judul: unggul ? `${nm[unggul]} menang!` : 'Seri!', skor: [t.pasangan, t.pengirim], ket: `${nm.pasangan} lawan ${nm.pengirim}`, pose: unggul ? (unggul === 'pasangan' ? 'menang-f' : 'menang-m') : 'peluk' });
  modal.querySelector('.modal-card').innerHTML = finalHtml(S, look, me, gameNameOf(S.game), { note, share });
  modal.querySelector('.sr').dataset.game = S.game;
  if (S.bot) modal.querySelector('.sr').dataset.bot = '1';
  modal.classList.remove('hidden');
  if (!isTeam(S.game) && t[me] > t.n - t.draw - t[me]) { sfx('gold'); confetti(120); }
  if (S.h2h && t.n) S.h2h.then((html) => { const el = modal.querySelector('.sr.final [data-h2h]'); if (el && html) el.innerHTML = html; });
}
modal.addEventListener('click', (e) => {
  const b = e.target.closest('[data-sr]'); if (!b) return;
  sfx('click');
  const act = b.dataset.sr, box = b.closest('.sr');
  if (act === 'again') seriesAgain();
  else if (act === 'end') { if (series && !series.bot) sendNet('ser-end', { game: series.game, log: series.log }); seriesFinal(); }
  else if (act === 'pick') { closeModal(); show('online'); openFree(); }
  else if (act === 'rematch') { closeModal(); if (box.dataset.bot) startBot(null, box.dataset.game); else inviteGame(box.dataset.game); }
});
onNet('ser-go', (d) => {
  const S = series; if (!S || S.bot || d.game !== S.game) return;
  if (current?.online && d.n === S.started) { if (!d.ack) S.ping?.(true); return; } // dia belum nerima "siap" dariku
  if (d.n < S.log.length) return;
  S.peerGo = { n: d.n, seed: d.seed, extra: d.extra, log: d.log };
  seriesWait();
  seriesStart();
});
onNet('ser-log', (d) => {
  const S = series; if (!S || S.bot || d.game !== S.game || seriesHost()) return;
  const before = JSON.stringify(S.log);
  adoptLog(S, d.log);
  if (JSON.stringify(S.log) !== before) { saveLast(seriesScope(), S); if (!current && !S.ready && modal.querySelector('[data-sr-wait]')) seriesSheet(S.result); }
});
onNet('ser-end', (d) => {
  const S = series; if (!S || S.bot || d.game !== S.game) return;
  const note = `${S.peerName || 'Dia'} udahan dulu`;
  adoptLog(S, d.log);
  if (!current) { seriesFinal(note); return; }
  // match-nya baru kelar di HP dia, di HP ini masih nampilin akhirannya: tunggu bentar
  S.ended = note;
  setTimeout(() => { if (series !== S) return; const log = cleanLog(S.game, d.log); if (log.length > S.log.length) S.log = log; seriesFinal(note); }, 3000);
});

// ---------- Latihan lawan bot: pasangan belum online → main versi sendirian dari game yang sama ----------
// Coba gratis: bintangnya masuk ke peta berdua. Versi pasangan: latihan doang, bintang cuma dari main bareng.
const BOT_SOLO = { flyco: 'fly', tebak: 'quiz', samaan: 'quiz', memoryco: 'memory', simonco: 'simon', popco: 'pop', catchco: 'catch', stackco: 'stack', throwco: 'throw' };
const botType = (t) => BOT_SOLO[t] || t;
const canBot = (t) => Boolean(STARTERS[botType(t)]);
function startBot(levelId, game) {
  const D = getDuoLevel(levelId);
  const type = botType(D ? D.type : game);
  if (!STARTERS[type]) { toast('Game ini cuma bisa dimainin berdua 💞'); return; }
  if (D || CONFIG.showcase) series = null;
  else if (!series?.bot || series.game !== game) series = newSeries(game, { bot: true });
  const k = D ? (D.track ? D.k : Math.min(9, D.world)) : Math.min(9, 2 + (series?.log.length || 0));
  const kk = type === 'quiz' ? k % Math.max(1, CONFIG.quiz.length) : type === 'coop' && D?.params.level != null ? D.params.level : k;
  startLevel({
    id: `b-${D ? D.id : game}`, bot: D || { free: game }, track: type, k: kk, num: D?.num || 1, type,
    world: D ? D.world % 5 : 0, theme: D ? DUO_WORLDS[D.world]?.game : null, params: trackParams(type, kk),
  });
}
function botFinish(token, L, r) {
  const D = L.bot.free ? null : L.bot, trial = Boolean(CONFIG.showcase);
  trackDaily(`type:${(D ? D.type : L.bot.free).replace(/co$/, '')}`);
  catatHari();
  if (r.win) { sfx('win'); confetti(); owlSay(pick(OWL_WIN), 'happy', 0); } else { sfx('lose'); owlSay(pick(OWL_LOSE), 'sad', 0); }
  if (trial && D && r.win) recordDuo(D.id, r.stars);
  if (!D && series?.bot) seriesMatch(r);
  setTimeout(() => {
    if (current?.token !== token) return;
    stopGame(); iklanHabisMain();
    if (!D && series?.bot) { seriesSheet({ ...r, title: r.draw ? 'Seri!' : r.win ? 'Kamu menang!' : isTeam(series.game) ? 'Yahh, belum berhasil' : 'Bot-nya menang!' }); return; }
    resultL = L;
    const other = getNames()[whoAmI() === 'pengirim' ? 'pasangan' : 'pengirim'];
    const next = D && r.win && trial ? nextDuoLevel(D) : null;
    const tip = trial
      ? '<p class="bot-tip">Barusan lawan bot. <b>Lebih seru lawan pasanganmu beneran!</b> Kirim link game-nya ke dia, terus main bareng</p>'
      : `<p class="bot-tip">Ini baru latihan. Bintang & pesannya kebuka kalau main bareng ${esc(other)} yaa</p>`;
    const res = { ...r, title: r.win ? (D ? `${duoLabel(D)} beres!` : 'Menang lawan bot!') : 'Yahh, belum berhasil', icon: r.win ? '🎉' : '💧' };
    modal.querySelector('.modal-card').innerHTML = duoResultHtml(trial || !D ? D : null, trial ? res : { ...res, win: r.win && !D ? r.win : false, stars: 0, title: r.win ? 'Latihan beres! 💪' : res.title }, {
      again: `<button class="btn ${next ? 'ghost' : ''}" data-act="retry">Ulangi</button>`,
      next: next ? `<button class="btn" data-bot-level="${next.id}">Lanjut</button>` : !trial ? `<button class="btn" data-go="online">Ajak ${esc(other)}</button>` : '',
      extraNote: tip,
    });
    modal.classList.remove('hidden');
  }, 700);
}
if (window.__lqTest) Object.assign(window, { __seed: () => current?.seed, __bot: startBot, __startDuo: (id, seed) => startOnline('level', seed, id), __startFree: (g, seed, extra) => startOnline(g, seed, null, extra) });
// ---------- Coba gratis: tiap game lawan bot "pasanganmu", maksimal 20 detik ----------
// how 'solo' = game sendirian yang udah ada lawan botnya; selain itu versi berdua + HP palsu (js/trial-bots.js)
const TRIAL_NET = {
  fly: { level: 'flyco', brain: 'fly' },
  stackco: { level: 'stackco', k: 1, brain: 'sum', unit: 'tingkat' },
  popco: { level: 'popco', brain: 'sum', unit: 'poin' },
  memory: { game: 'memory', brain: 'memory' },
  race: { game: 'race', brain: 'race' },
  balloon: { game: 'balloon', brain: 'balloon' },
  cook: { game: 'cook', brain: 'cook' },
  puzzle: { game: 'puzzle', brain: 'puzzle' },
};
function startTrial(id) {
  const g = trialGame(id);
  if (!g) { px('KlikGameTerkunci', { game: lockedGame(id)?.name || id }); lockedOffer(id); return; }
  px('CobaGame', { game: g.name });
  markPlayed(id);
  closeSheet();
  if (!TRIAL_NET[id]) {
    const k = 1;
    startLevel({ id: `tr-${id}`, trial: g, track: id, k, num: 1, type: id, world: 0, params: trackParams(id, k), extraParams: id === 'bomb' ? { bots: 1, botPartner: true } : null });
    return;
  }
  startTrialDuo(g, TRIAL_NET[id]);
}
async function startTrialDuo(g, T) {
  stopGame();
  closeModal();
  const L = T.level ? trackLevel(T.level, T.k || 0) : null;
  const G = L ? LEVEL_GAMES[L.type] : ONLINE_GAMES[T.game];
  const type = L ? L.type : T.game;
  prefetchGame(type.replace(/co$/, ''))?.catch(() => {});
  show('game');
  siapinSuara(type);
  screens.game.dataset.theme = L ? DUO_WORLDS[L.world]?.game || WORLDS[0].theme : WORLDS[0].theme;
  screens.game.dataset.game = type.replace(/co$/, '');
  stageEl.innerHTML = '';
  $('#hud-title').textContent = `Coba · ${g.name}`;
  $('#hud-stats').textContent = '';
  const n = getNames();
  hintText = `${g.name} bareng ${n.pengirim} 💞 (di mode coba, ${n.pengirim} = bot)`;
  const token = {};
  current = { i: -1, token, game: null, trial: g, L: { type }, adu: !L };
  current.clock = trialClock(g, token);
  const live = () => current?.token === token;
  const { makeBotNet } = await import('./trial-bots.js');
  if (!live()) return;
  const net = makeBotNet(T.brain, { stage: stageEl, unit: T.unit, status: (t) => { if (live()) current.clock?.status(t); } });
  current.net = net;
  const ctx = {
    seed: Math.floor(Math.random() * 1e9), send: net.send, on: net.on, params: onlineParams(type, L), level: L, extra: {}, game: type, lv: L ? L.params : duoParams(type, 0),
    me: { ...playerLook('pasangan', n.pasangan), role: 'pasangan' },
    peer: { ...playerLook('pengirim', n.pengirim), role: 'pengirim' },
  };
  const api = {
    setStats: (s) => { if (live()) $('#hud-stats').textContent = s; },
    sfx, celetuk, laju: lajuMusik,
    say: (text, mood) => { if (live()) owlSay(fill(text), mood); },
    streak: () => 0,
    finish: (r) => trialFinish(token, g, r),
  };
  const begin = () => { if (!live()) return; owlHint(); mulaiSuara(type); current.game = G.start(stageEl, api, ctx); net.start(); current.clock?.start(); };
  const go = () => { if (!live()) return; owlSay('Siap-siap! 💞', 'happy', 0); countdown(token, begin); };
  if (hasHowto(type) && !seenHowto(type)) {
    owlSay('Baca cara mainnya dulu yaa, gampang kok 👇', 'happy', 0);
    showHowto(stageEl, type, howtoOpts(type, hintText, { duo: true, adu: !L })).then(go);
  } else go();
}
function trialClock(g, token) {
  const peerText = { duel: 'jadi lawan kamu', 'co-op': 'main bareng kamu', gantian: 'gantian sama kamu' }[g.tag];
  return makeClock({ screen: screens.game, stage: stageEl, seconds: CONFIG.trial.seconds, sfx, peerText, onEnd: () => trialTimeUp(token, g) });
}
function trialTimeUp(token, g) {
  if (current?.token !== token) return;
  sfx('ding');
  stopGame();
  trialPromo(g, 'time');
}
function trialFinish(token, g, r = {}) {
  if (current?.token !== token) return;
  if (r.win) { sfx('win'); confetti(); } else sfx('lose');
  current.clock?.stop();
  setTimeout(() => {
    if (current?.token !== token) return;
    stopGame();
    trialPromo(g, 'done', { icon: r.icon || (r.win ? '🎉' : '😆'), title: r.title || (r.win ? 'Kamu menang lawan bot!' : 'Yahh, kalah sama bot') });
  }, 800);
}
function trialPromo(g, reason, result = null) {
  px('PromoCoba', { game: g?.name, alasan: reason === 'time' ? 'waktu habis' : 'game selesai' });
  closeSheet();
  modal.querySelector('.modal-card').innerHTML = promoHtml({ game: g, reason, result });
  modal.classList.remove('hidden');
  trialBack = true;
}
// Halaman utama coba gratis (ditaruh di layar beranda, isi beranda biasa disembunyiin lewat CSS)
function trialHome() {
  if (!trialRoot) { trialRoot = document.createElement('div'); trialRoot.id = 'trial-root'; screens.home.appendChild(trialRoot); }
  renderHub(trialRoot);
  if (trialBack) { trialBack = false; setTimeout(() => { if (screens.home.classList.contains('active') && modal.classList.contains('hidden')) backOffer(); }, 450); }
}
if (TRIAL) document.addEventListener('click', (e) => {
  const p = e.target.closest('[data-trial-play]');
  if (p) { sfx('click'); startTrial(p.dataset.trialPlay); return; }
  const l = e.target.closest('[data-trial-lock]');
  if (l) { sfx('click'); px('KlikGameTerkunci', { game: lockedGame(l.dataset.trialLock)?.name || l.dataset.trialLock }); lockedOffer(l.dataset.trialLock); return; }
  const f = e.target.closest('[data-trial-feat]');
  if (f) { px('CobaFitur', { fitur: f.dataset.trialFeat }); sfx('click'); show(f.dataset.trialFeat); return; }
  if (e.target.closest('[data-trial-home]')) { sfx('click'); closeModal(); stopGame(); show('home'); }
});
if (window.__lqTest) window.__trial = startTrial;

modal.addEventListener('click', (e) => {
  const b = e.target.closest('[data-bot-level]'); if (!b) return;
  sfx('click'); closeModal(); startBot(b.dataset.botLevel);
});
modal.addEventListener('click', (e) => {
  const again = e.target.closest('[data-ol-again]');
  const lvl = e.target.closest('[data-ol-level]');
  if (!again && !lvl) return;
  sfx('click');
  closeModal();
  show('online');
  if (lvl) inviteGame('level', lvl.dataset.olLevel);
  else inviteGame(again.dataset.olAgain);
});
const peerGone = (text) => {
  if (series && !series.bot && series.log.length) { seriesFinal(text); return; }
  if (!current?.online) return;
  series = null;
  stopGame();
  closeModal();
  show('online');
  toast(text);
};
onNet('quit', () => peerGone(`${peerNet()?.name || 'Dia'} keluar dari game`));
onNet('peer-left', () => {
  const S = series;
  if (S && !S.bot && S.log.length && !current) { // lagi di papan skor: siapa tau cuma putus sebentar
    seriesWait('Koneksinya putus, nunggu sebentar…');
    clearTimeout(S.gone);
    S.gone = setTimeout(() => { if (series !== S) return; if (peerNet()) seriesWait(); else seriesFinal('Koneksinya putus'); }, 8000);
    return;
  }
  peerGone('Yahh, koneksinya putus');
});

const LOSE_LINES = [
  'Hampir! Coba sekali lagi ya sayang 🥺',
  'Nggak apa-apa, {pengirim} tetep bangga sama {pasangan} 💪',
  'Sedikit lagi! {pengirim} percaya {pasangan} bisa 💕',
  'Kalah di game boleh, tapi di hati {pengirim} kamu selalu juara 🏆',
];

function onFinish(token, r) {
  if (current?.token !== token) return;
  const L = current.L;
  playedType(L.type);
  if (L.trial) return trialFinish(token, L.trial, r);
  if (L.bot) return botFinish(token, L, r);
  trackDaily(`type:${L.type}`);
  if (L.endless) { trackDaily('endless'); return endlessFinish(token, L, r); }
  if (r.win && !L.track && !L.bonus) trackDaily('level');
  if (r.win && r.stars >= 3) trackDaily('stars3');
  recordPlay()
    .then((isNew) => { if (isNew) { refreshStreak(true); if (!pendingPlays() && boleh('streak')) notifyPlayed(); } })
    .catch(() => {});
  if (r.win) {
    progress.stars[L.id] = Math.max(starsOf(L), r.stars);
    saveProgress();
    sfx('win');
    confetti();
    owlSay(pick(OWL_WIN), 'happy', 0);
  } else {
    sfx('lose');
    owlSay(pick(OWL_LOSE), 'sad', 0);
  }
  setTimeout(() => {
    if (current?.token !== token) return;
    stopGame();
    showResult(L, r);
  }, 700);
}

function endlessFinish(token, L, r) {
  catatHari();
  const old = bestScores()[L.type] || 0;
  const record = saveBest(L.type, r.score || 0);
  if (record) { sfx('win'); confetti(); owlSay(fill('{suara}!! Rekor baru! 🏆'), 'happy', 0); } else { sfx('lose'); owlSay(fill(pick(OWL_LOSE)), 'sad', 0); }
  setTimeout(() => {
    if (current?.token !== token) return;
    stopGame();
    resultL = L;
    const unit = SCORE_UNIT[L.type];
    modal.querySelector('.modal-card').innerHTML = `
      <div class="owl-react ${record ? 'happy' : 'sad'}"><span class="owl">${getChars().pasangan.emoji}</span><span class="owl-extra">${record ? '🏆' : '💪'}</span></div>
      <p class="detail">${TYPE_NAME[L.type]} · Mode skor</p>
      <div class="score-big">${r.score || 0}<small>${unit}</small></div>
      <h2>${record ? 'Rekor baru! 🎉' : `Rekor kamu ${old} ${unit}`}</h2>
      <p class="detail">${esc(r.detail || '')}${record && old ? ` · rekor lama ${old}` : ''}</p>
      ${(r.score || 0) > 0 ? shareBtn({ jenis: 'skor', label: TYPE_NAME[L.type], judul: record ? `Rekor baru: ${r.score} ${unit}!` : `${r.score} ${unit}`, ket: r.detail || '', pose: 'sorak' }) : ''}
      <div class="modal-actions">
        <button class="btn ghost" data-go="map">🎯 Pilih game</button>
        <button class="btn" data-act="retry">Main lagi 🔁</button>
      </div>`;
    modal.classList.remove('hidden');
  }, 700);
}

let resultL = null;
// Tombol "Bagikan" di layar hasil: isinya disiapin pas layarnya muncul, gambarnya baru dibikin pas tombolnya dipencet (js/share.js)
const PANAH = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7.5 8 12 3.6 16.5 8M5 12.5V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5.5"/></svg>';
function bagikan(isi) {
  if (!boleh('bagi')) { bukaPaket({ fitur: 'bagi' }); return Promise.resolve(); }
  const n = getNames(), c = getChars();
  return import('./share.js').then((m) => m.lembarBagi(isi, { names: { pasangan: n.pasangan, pengirim: n.pengirim }, faces: { pasangan: getFace('pasangan'), pengirim: getFace('pengirim') }, emoji: { pasangan: c.pasangan.emoji, pengirim: c.pengirim.emoji } }, { toast, sfx })).catch(() => toast('Lagi nggak bisa dibuka, cek internet yaa'));
}
const isiPesan = (L) => ({ tab: 'Pesannya', jenis: 'pesan', teks: fill(duoMsg(L)), label: `Pesan level ${L.num}`, dari: getNames().pengirim });
let pendingShare = null;
function shareBtn(...isi) { if (!boleh('bagi')) return ''; pendingShare = isi.filter(Boolean); return `<button class="share-btn" type="button" data-share>${PANAH}Bagikan</button>`; } // paket Gratis: tombolnya nggak ada
document.addEventListener('click', (e) => { const b = e.target.closest('[data-naik-level]'); if (!b) return; sfx('click'); bukaPaket({ level: +b.dataset.naikLevel }); });
document.addEventListener('click', (e) => { if (!e.target.closest('[data-share]') || !pendingShare) return; sfx('click'); bagikan(pendingShare); });
function showTrackResult(L, r) {
  const next = r.win ? soloTrack(L.track, L.k + 1) : null;
  const stars = [0, 1, 2].map((k) => `<span class="star ${k < r.stars ? 'on' : ''}" style="animation-delay:${0.25 + k * 0.25}s">★</span>`).join('');
  modal.querySelector('.modal-card').innerHTML = `
    <div class="owl-react ${r.win ? 'happy' : 'sad'}"><span class="owl">${getChars().pasangan.emoji}</span><span class="owl-extra">${r.win ? (next ? '🎉' : '👑') : '💧'}</span></div>
    <p class="owl-line">${esc(fill(pick(r.win ? OWL_WIN : OWL_LOSE)))}</p>
    <h2>${r.win ? `${TYPE_NAME[L.type]} level ${L.num} beres!` : 'Yahh, belum berhasil'}</h2>
    ${r.win ? `<div class="stars">${stars}</div>` : ''}
    <p class="detail">${esc(r.detail)}${r.win && !next ? ' · Semua level game ini udah tamat! 🏆' : ''}</p>
    ${r.win ? shareBtn({ jenis: 'skor', label: TYPE_NAME[L.type], judul: `Level ${L.num} beres!`, bintang: r.stars, ket: r.detail, pose: 'sorak' }) : ''}
    <div class="modal-actions">
      <button class="btn ghost" data-go="map">🎯 Pilih game</button>
      <button class="btn ${next ? 'ghost' : ''}" data-act="retry">🔁 Ulangi</button>
      ${next ? '<button class="btn" data-act="next">Lanjut ▶</button>' : ''}
    </div>`;
  modal.classList.remove('hidden');
}

function showResult(L, r) {
  resultL = L;
  if (L.track) return showTrackResult(L, r);
  const i = L.idx;
  const isLast = i === LEVELS.length - 1;
  const opensLetter = L.id === LETTER_LEVEL;
  const msg = fill(L.msg);
  const stars = [0, 1, 2].map((k) =>
    `<span class="star ${k < r.stars ? 'on' : ''}" style="animation-delay:${0.25 + k * 0.25}s">★</span>`).join('');

  const hasNext = LEVELS.slice(i + 1).some(unlocked);
  const nextBtn = CONFIG.demo && !hasNext
    ? `<button class="btn" data-paket>💌 Buka semua</button>`
    : isLast
    ? `<button class="btn" data-go="map">Selesai 🏆</button>`
    : opensLetter
      ? `<button class="btn" data-act="letter">Buka surat</button>`
      : `<button class="btn" data-act="next">Lanjut ▶</button>`;

  modal.querySelector('.modal-card').innerHTML = r.win ? `
      <div class="owl-react happy"><span class="owl">${getChars().pasangan.emoji}</span><span class="owl-extra">${isLast ? '👑' : '🎉'}</span></div>
      <p class="owl-line">${esc(fill(pick(OWL_WIN)))}</p>
      <h2>${levelLabel(L)} selesai!</h2>
      <div class="stars">${stars}</div>
      <p class="detail">${esc(r.detail)}</p>
      ${msg ? `<div class="love-note"><span class="from">💌 dari ${esc(getNames().pengirim)}</span>${esc(msg)}</div>` : ''}
      ${shareBtn({ tab: 'Hasilnya', jenis: 'skor', label: TYPE_NAME[L.type], judul: isLast ? 'Semua level tamat!' : `${levelLabel(L)} beres!`, bintang: r.stars, ket: r.detail, pose: 'sorak' }, msg && { tab: 'Pesannya', jenis: 'pesan', teks: msg, label: `Pesan ${levelLabel(L)}`, dari: getNames().pengirim })}
      <div class="modal-actions">
        <button class="btn ghost" data-go="map">🗺️ Peta</button>
        <button class="btn ghost" data-act="retry">🔁 Ulangi</button>
        ${nextBtn}
      </div>` : `
      <div class="owl-react sad"><span class="owl">${getChars().pasangan.emoji}</span><span class="owl-extra">💧</span></div>
      <p class="owl-line">${esc(fill(pick(OWL_LOSE)))}</p>
      <h2>Yahh, belum berhasil</h2>
      <p class="detail">${esc(r.detail)}</p>
      <div class="love-note">${esc(fill(pick(LOSE_LINES)))}</div>
      <div class="modal-actions">
        <button class="btn ghost" data-go="map">🗺️ Peta</button>
        <button class="btn" data-act="retry">Coba lagi 🔁</button>
      </div>`;

  modal.classList.remove('hidden');
  modal.dataset.level = i;
}

modal.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (!act) return;
  sfx('click');
  const i = +modal.dataset.level;
  closeModal();
  if (resultL?.endless && act === 'retry') { startLevel(endlessLevel(resultL.type)); return; }
  if (resultL?.bot && act === 'retry') { startLevel(resultL); return; }
  if (resultL?.track && (act === 'retry' || act === 'next')) {
    const L = act === 'retry' ? resultL : soloTrack(resultL.track, resultL.k + 1);
    if (L) startLevel(L); else show('map');
    return;
  }
  if (act === 'retry') startLevel(i);
  else if (act === 'next') {
    const next = LEVELS.slice(i + 1).find(unlocked);
    if (next) startLevel(next.idx);
    else show('map');
  }
  else if (act === 'letter') show('letter');
  // act 'close' cukup menutup modal
});

function closeModal() { modal.classList.add('hidden'); }

// ---------- Surat ----------
$('#letter-share')?.addEventListener('click', () => { sfx('click'); bagikan({ jenis: 'surat', gaya: gayaSurat(letterNo), teks: fill(letterOf(letterNo)), buat: getNames().pasangan, dari: getNames().pengirim, label: CONFIG.showcase || CONFIG.demo ? 'Surat rahasia' : `Surat ${letterNo + 1} dari ${jumlahSurat()}` }); });
const GOSOK_KEY = () => `lq-gosok-${CONFIG.slug || 'contoh'}`; // pesan rahasia yang udah digosok (nomor surat)
const gosokan = () => { try { return JSON.parse(localStorage.getItem(GOSOK_KEY())) || []; } catch { return []; } };
function renderLetter() {
  const wi = letterNo, asli = !CONFIG.demo && !CONFIG.showcase, pernah = asli && lettersRead().includes(wi), n = getNames(), tombol = $('.letter-actions');
  if (asli && !pernah) { try { localStorage.setItem(LETTER_KEY, JSON.stringify([...lettersRead(), wi])); } catch {} }
  const balik = $('#letter-back'); if (balik) { balik.dataset.go = asalSurat; balik.textContent = asalSurat === 'memo' ? 'Ke koleksi' : 'Ke peta'; }
  tombol.classList.add('nanti');
  pasangSurat($('#surat'), {
    isi: fill(letterOf(wi)), nama: n.pasangan, dari: n.pengirim, gaya: gayaSurat(wi), sfx, langsung: pernah,
    foto: CONFIG.photos?.letter || (asli ? null : photoFor(null)), // foto contoh jangan nongol di surat punya pembeli
    no: asli ? `Surat ${wi + 1} dari ${jumlahSurat() || DUO_WORLDS.length} · ${DUO_WORLDS[wi].name}` : '',
    gosok: gosokan().includes(wi), digosok: () => { try { localStorage.setItem(GOSOK_KEY(), JSON.stringify([...new Set([...gosokan(), wi])])); } catch {} confetti(110); },
    kebuka: () => { tombol.classList.remove('nanti'); if (!pernah) confetti(90); },
  });
}

// ---------- Streak couple ----------
// 'pasangan' = yang main, 'pengirim' = yang ngasih game
const NAME = {
  get pasangan() { return getNames().pasangan; },
  get pengirim() { return getNames().pengirim; },
};
// Halaman depan demo nggak pakai contoh streak (udah ada di peta & contoh versi jadi)
const streakSlots = [CONFIG.demo ? null : $('#streak-home')].filter(Boolean);
let streakData = null;
let streakError = false;

function streakMessage(me, d) {
  const other = me === 'pasangan' ? 'pengirim' : 'pasangan';
  if (d.litToday) return `Hari ini udah nyala. Besok main lagi yaa`;
  if (d.today[me]) return `Kamu udah main, tinggal nunggu ${NAME[other]}`;
  if (d.today[other]) return `${NAME[other]} udah main, sekarang giliran kamu`;
  if (d.count) return `Main hari ini yaa, biar nggak putus`;
  return 'Main berdua tiap hari buat nyalain streak';
}

function streakCard() {
  const me = getPlayer();
  if (!me) {
    return `<div class="streak-card">
      <p class="streak-msg">Masuk ke profilmu biar streak berdua kalian kecatet 🔥</p>
      <div class="who-pick"><button class="btn ghost" data-profile>Masuk ke profil</button></div>
    </div>`;
  }
  if (!streakData) {
    return `<div class="streak-card">
      <p class="streak-msg">${streakError ? 'Streak lagi nggak bisa dimuat, cek internet yaa 🥺' : 'Lagi ngecek streak…'}</p></div>`;
  }
  const d = streakData;
  const dayName = (day) => new Date(`${day}T12:00:00Z`).toLocaleDateString('id-ID', { weekday: 'short', timeZone: 'UTC' });
  return `<div class="streak-card st ${d.litToday ? 'lit' : ''}">
    <div class="st-top"><span class="st-fire" aria-hidden="true">🔥</span><b>${d.count}</b><span class="st-lb">hari streak</span>
      <span class="st-who">${['pasangan', 'pengirim'].map((p) => `<i class="${d.today[p] ? 'ok' : ''}">${esc(NAME[p])}${d.today[p] ? ' ✓' : ''}</i>`).join('')}</span></div>
    <div class="st-week">${d.week.map((w, i) => `<span class="${w.pasangan && w.pengirim ? 'both' : w.beku ? 'beku' : w.pasangan || w.pengirim ? 'one' : ''} ${i === 6 ? 'now' : ''}"><i></i><small>${i === 6 ? 'Ini' : dayName(w.day)}</small></span>`).join('')}</div>
    <p class="streak-msg">${streakMessage(me, d)}</p>
    ${barisSaver(saver, null)}
    ${!CONFIG.demo && (d.offline || pendingPlays()) ? '<p class="push-note">Lagi offline. Main hari ini udah kecatat, nanti kekirim sendiri pas online</p>' : ''}
    ${pushRow()}
  </div>`;
}

function renderStreak() {
  for (const slot of streakSlots) {
    slot.hidden = !streakEnabled || !boleh('streak');
    if (slot.hidden) continue;
    slot.innerHTML = streakCard();
  }
  const darurat = $('#hm-selamat'), putus = getPlayer() && saver && streakData?.putus; // streak baru putus: tawarin nyelamatin di paling atas
  if (darurat) { darurat.hidden = !putus; darurat.innerHTML = putus ? barisSaver(saver, putus) : ''; }
  const days = $('#hm-days'), first = streakData?.firstDay;
  if (days && first) { const n = Math.floor((Date.now() - new Date(`${first}T00:00:00+07:00`)) / 864e5) + 1; if (n > 0) days.textContent = `Hari ke-${n} main bareng`; }
  // di peta cukup pil kecil (kartu lengkapnya ada di beranda)
  const pill = $('#streak-pill');
  if (pill) {
    pill.hidden = !streakEnabled || !boleh('streak') || !getPlayer();
    if (!pill.hidden) { pill.textContent = `🔥 ${streakData?.count ?? '…'}`; pill.classList.toggle('lit', !!streakData?.litToday); pill.title = streakData ? streakMessage(getPlayer(), streakData) : ''; }
  }
}
document.addEventListener('click', (e) => { if (e.target.closest('#streak-pill')) { sfx('click'); show('home'); } });

let toastTimer = 0;
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}

// Belanja karakter, hewan & koin (js/belanja.js). Habis bayar balik ke sini → dicek & langsung dibuka
pasangBelanja({ sfx, toast, confetti, sibuk: () => Boolean(current || drawOpen || document.querySelector('#modal:not(.hidden)')), koin: isiDompet, beliKoin: beliPakaiKoin, klaim: klaimBelanja, namaPet, namaAcc, pakai: (id) => { if (id.startsWith('k:')) gantiKarakter(id.slice(2)); else { show('pet'); pet.tunjukin(id); } } });
if (!CONFIG.demo && !CONFIG.showcase) mulaiBelanja();
let saver = null; // Penyelamat Streak: { gratis, cadangan, hari, koin }
initSaver({ sfx, toast, confetti, modal: (html) => { modal.querySelector('.modal-card').innerHTML = html; modal.classList.remove('hidden'); }, tutup: () => closeModal(), putus: () => streakData?.putus || null, segarkan: () => refreshStreak() });
async function refreshStreak(justPlayed = false) {
  if (!streakEnabled || !boleh('streak')) return;
  renderStreak();
  if (!getPlayer()) return;
  const before = streakData;
  try {
    saver = await getSaver().catch(() => saver);
    streakData = await loadStreak(saver?.hari || hariSelamat());
    streakError = false;
  } catch {
    streakError = true;
  }
  renderStreak();
  if (streakData) setBadge(streakData.count);
  if (justPlayed && streakData) {
    if (streakData.litToday && !before?.litToday) {
      toast(`🔥 Streak nyala! ${streakData.count} hari berturut-turut 💖`);
      confetti(120);
    } else if (!streakData.litToday) {
      const other = getPlayer() === 'pasangan' ? 'pengirim' : 'pasangan';
      toast(`✓ Hari ini udah kecatat! Tinggal nunggu ${NAME[other]} 🥺`);
    }
  }
}

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-profile]')) {
    sfx('click');
    askProfile({ sfx }).then((role) => { if (role) { streakData = null; refreshStreak(); } });
    return;
  }
  if (e.target.closest('[data-who-reset]')) {
    sfx('click');
    clearPlayer();
    forgetProfile();
    renderStreak();
  }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshStreak(); });
// Balik online: kirim catatan main yang tertunda, kabari pasangan, lalu segarkan streak
window.addEventListener('online', async () => {
  const sent = await flushPlays();
  if (sent) {
    notifyPlayed();
    toast('📶 Online lagi! Main tadi udah kecatat di streak 💖');
  }
  refreshStreak();
});

// ---------- Notifikasi & pasang ke home screen ----------
let push = 'unsupported';

function pushRow() {
  switch (push) {
    case 'ok': return `<button class="btn ghost push-btn" data-push-on>Ingetin aku jam 7 malem</button>`;
    case 'on': return `<p class="push-note">🔔 Pengingat jam 7 malem aktif</p>`;
    case 'denied': return `<p class="push-note">🔕 Notif diblokir. Nyalain lagi di pengaturan HP buat game ini yaa</p>`;
    case 'ios-install': return `<p class="push-note">📲 Mau diingetin jam 7 malem? Pasang game ini dulu: tap <b>Share</b> → <b>Add to Home Screen</b>, terus buka dari ikonnya</p>`;
    default: return '';
  }
}

async function refreshPush() {
  try { push = await pushState(); } catch { push = 'unsupported'; }
  renderStreak();
}

document.addEventListener('click', async (e) => {
  if (!e.target.closest('[data-push-on]')) return;
  sfx('click');
  try {
    push = await enablePush();
    if (push === 'on') toast('🔔 Sip! Nanti diingetin jam 7 malem kalau belum main');
  } catch {
    toast('Yahh notif gagal diaktifin, coba lagi nanti 🥺');
  }
  renderStreak();
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').then(refreshPush).catch(() => {});
}

// Pasang di HP: tombol di beranda (HP Android / kalau Chrome nawarin) & di Pengaturan (js/pasang.js)
const installBtn = $('#btn-install');
const cekPasang = () => { installBtn.hidden = !perluPasang() || !(bisaLangsung() || /Android/i.test(navigator.userAgent)); };
if (CONFIG.demo) installBtn.remove(); // halaman demo bukan game pembeli
else { cekPasang(); onPasang(cekPasang); }
installBtn.addEventListener('click', () => { sfx('click'); pasang({ sfx, toast }); });

refreshStreak();

updateHero();
misiHarian();
setupNav();
iklanBar(Object.keys(screens).find((k) => screens[k]?.classList.contains('active')));
maybeWelcome({ sfx, onStart: () => { if (SOLO_ON) { if (!Object.keys(progress.stars).length) startLevel(0); } else show('online'); } });
// Dibuka dari notifikasi "ngajak main" (?duo=1) → langsung ke menu Berdua
function openFromInvite() { rememberMode('online'); show('online'); }
if (new URLSearchParams(location.search).get('duo') === '1') {
  history.replaceState(null, '', location.pathname + location.search.replace(/[?&]duo=1/, '').replace(/^&/, '?'));
  setTimeout(openFromInvite, 300);
}
// Dibuka dari notifikasi chat (?chat=1)
mulaiChat({ sfx, toast, buka: (l) => show(l) });
if (new URLSearchParams(location.search).get('chat') === '1') {
  history.replaceState(null, '', location.pathname + location.search.replace(/[?&]chat=1/, '').replace(/^&/, '?'));
  if (boleh('chat')) setTimeout(() => show('chat'), 300);
}
navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data?.type === 'open-duo') openFromInvite(); if (e.data?.type === 'open-chat' && boleh('chat') && !current) show('chat'); });
// Coba gratis dari halaman depan: ?main=<game> → langsung main game itu (lawan bot), selain itu halaman utama coba
if (TRIAL) {
  setRole('pasangan'); // yang nyoba = "Kamu"
  mountBuyBar();
  trialHome();
  const want = new URLSearchParams(location.search).get('main');
  if (want) history.replaceState(null, '', location.pathname + location.search.replace(/[?&]main=[^&]*/, '').replace(/^&/, '?'));
  setTimeout(() => {
    show('home');
    if (want && trialGame(want)) startTrial(want);
    else if (want && lockedGame(want)) lockedOffer(want);
  }, 250);
} else if (CONFIG.showcase) {
  const want = new URLSearchParams(location.search).get('main');
  if (want) {
    history.replaceState(null, '', location.pathname + location.search.replace(/[?&]main=[^&]*/, '').replace(/^&/, '?'));
    setTimeout(() => {
      show('online');
      if (want !== 'duo' && canBot(want)) startBot(null, want);
      else toast('🎮 Coba gratis: semua 120 level kebuka! Tap level mana aja');
    }, 250);
  }
}
// Aplikasi siap: tutup layar pembuka
document.body.classList.add('app-ready');
setTimeout(() => document.getElementById('splash')?.remove(), 700);
