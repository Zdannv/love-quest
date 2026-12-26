// Streak berdua.
// - Demo: disimulasikan di browser (pengirim "sudah main" 7 hari, pengunjung tinggal nyalain hari ini).
// - Game pasangan: disimpan di Supabase per pasangan, lewat fungsi record_play/get_plays/save_push.
import { kepala } from './kunci.js';
import { CONFIG } from './config.js';
import { boleh } from './paket.js';

// Demo & contoh versi jadi pakai streak simulasi (tanpa database)
const SIM = CONFIG.demo || Boolean(CONFIG.showcase);

const PLAYERS = ['pasangan', 'pengirim'];
const { url = '', anonKey = '', vapidPublicKey = '', pushFunction = '' } = CONFIG.cloud || {};
const base = url.replace(/\/$/, '');

export const streakEnabled = SIM || Boolean(url && anonKey && CONFIG.slug);

const WHO_KEY = SIM ? 'lq-demo-player' : `lq-player-${CONFIG.slug}`;
export function getPlayer() {
  if (SIM) return 'pasangan';
  try {
    const p = localStorage.getItem(WHO_KEY);
    return PLAYERS.includes(p) ? p : null;
  } catch { return null; }
}
export function setPlayer(p) {
  if (!SIM) try { localStorage.setItem(WHO_KEY, p); } catch {}
}
export function clearPlayer() {
  try { localStorage.removeItem(WHO_KEY); } catch {}
}

const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' });
const today = () => fmt.format(new Date());
function shiftDay(day, n) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function rpc(name, body) {
  return fetch(`${base}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: anonKey, 'Content-Type': 'application/json', ...kepala() },
    body: JSON.stringify(body),
  }).then((res) => {
    if (!res.ok) throw new Error(`Supabase ${res.status}`);
    return res.json();
  });
}

// ---------- Hitung streak dari daftar {player, day} ----------
// hari = hari yang diselamatin pakai Penyelamat Streak: streaknya nyambung, tapi harinya nggak ikut dihitung
export function summarize(rows, hari = []) {
  const t = today();
  const byDay = new Map();
  for (const { player, day } of rows) {
    if (!byDay.has(day)) byDay.set(day, new Set());
    byDay.get(day).add(player);
  }
  const both = (d) => PLAYERS.every((p) => byDay.get(d)?.has(p)), sel = new Set(hari), aman = (d) => both(d) || sel.has(d);
  // Kalau hari ini belum lengkap, streak masih hidup dari kemarin
  let count = 0;
  let d = both(t) ? t : shiftDay(t, -1);
  while (aman(d)) { if (both(d)) count++; d = shiftDay(d, -1); }
  // Baru aja putus? (bolongnya maks 3 hari & masih anget) → bisa diselamatin
  const bolong = []; let putus = null;
  while (!aman(d) && bolong.length < 4) { bolong.push(d); d = shiftDay(d, -1); }
  if (bolong.length < 4 && bolong[0] >= shiftDay(t, -3)) { let lama = 0; while (aman(d)) { if (both(d)) lama++; d = shiftDay(d, -1); } if (lama > 1) putus = { hari: bolong, lama, jadi: lama + count }; }
  const week = [];
  for (let i = 6; i >= 0; i--) {
    const day = shiftDay(t, -i);
    week.push({ day, pasangan: !!byDay.get(day)?.has('pasangan'), pengirim: !!byDay.get(day)?.has('pengirim'), beku: sel.has(day) });
  }
  // buat halaman Koleksi: total hari dua-duanya main, streak terpanjang, hari pertama main
  const days = [...byDay.keys()].sort();
  const bothDays = days.filter(both);
  let longest = 0, run = 0, prev = null;
  for (const dd of bothDays) { let x = prev && shiftDay(prev, 1); while (x && x < dd && sel.has(x)) x = shiftDay(x, 1); run = x === dd ? run + 1 : 1; longest = Math.max(longest, run); prev = dd; }
  return {
    bothDays: bothDays.length, longest: Math.max(longest, count), firstDay: days[0] || null,
    count, putus,
    litToday: both(t),
    today: { pasangan: !!byDay.get(t)?.has('pasangan'), pengirim: !!byDay.get(t)?.has('pengirim') },
    week,
  };
}

// ---------- Demo ----------
const DEMO_KEY = 'lq-demo-played';
function demoRows() {
  const t = today();
  const rows = [];
  for (let i = 1; i <= 7; i++) PLAYERS.forEach((player) => rows.push({ player, day: shiftDay(t, -i) }));
  rows.push({ player: 'pengirim', day: t });
  try { if (localStorage.getItem(DEMO_KEY) === t) rows.push({ player: 'pasangan', day: t }); } catch {}
  return rows;
}

// ---------- API yang dipakai main.js ----------
// ---------- Main offline (game pasangan) ----------
// Catatan "sudah main" masuk antrean di HP dulu, lalu dikirim begitu ada internet.
const QUEUE_KEY = () => `lq-pending-${CONFIG.slug}`;
const ROWS_KEY = () => `lq-streak-rows-${CONFIG.slug}`;
function readJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}
export const pendingPlays = () => (SIM ? 0 : readJSON(QUEUE_KEY(), []).length);

// Kirim semua catatan main yang masih nunggu. Balikannya jumlah yang berhasil terkirim.
export async function flushPlays() {
  if (SIM || !streakEnabled) return 0;
  const queue = readJSON(QUEUE_KEY(), []);
  if (!queue.length) return 0;
  const left = [];
  let sent = 0;
  for (let i = 0; i < queue.length; i++) {
    const { player, day } = queue[i];
    try {
      await rpc('record_play', { p_slug: CONFIG.slug, p_player: player, p_day: day });
      sent++;
    } catch (err) {
      const status = Number(String(err.message).match(/\d+/)?.[0]);
      if (!status) { left.push(...queue.slice(i)); break; } // masih offline
      // Server lama (belum jalanin migration-3.sql) belum kenal p_day: kirim tanpa tanggal kalau main-nya hari ini
      if (status === 404 && day === today()) {
        try { await rpc('record_play', { p_slug: CONFIG.slug, p_player: player }); sent++; } catch { left.push(queue[i]); }
      } else if (status >= 500) left.push(queue[i]);
      // status lain (ditolak) → dibuang, jangan dicoba terus
    }
  }
  writeJSON(QUEUE_KEY(), left);
  return sent;
}

export async function recordPlay() {
  const player = getPlayer();
  if (!streakEnabled || !player) return false;
  const t = today();
  const key = SIM ? DEMO_KEY : `lq-played-${CONFIG.slug}-${player}`;
  try { if (localStorage.getItem(key) === t) return false; } catch {}
  try { localStorage.setItem(key, t); } catch {}
  if (!SIM) {
    const queue = readJSON(QUEUE_KEY(), []);
    if (!queue.some((q) => q.player === player && q.day === t)) queue.push({ player, day: t });
    writeJSON(QUEUE_KEY(), queue);
    await flushPlays();
  }
  return true;
}

export async function loadStreak(hari = []) {
  if (SIM) return summarize(demoRows(), hari);
  let rows;
  let offline = false;
  try {
    rows = await rpc('get_plays', { p_slug: CONFIG.slug });
    writeJSON(ROWS_KEY(), rows);
  } catch (err) {
    rows = readJSON(ROWS_KEY(), null);
    if (!rows) throw err; // belum pernah online sama sekali
    offline = true;
  }
  // Main yang belum terkirim tetap dihitung di tampilan
  return { ...summarize([...rows, ...readJSON(QUEUE_KEY(), [])], hari), offline };
}

// Kabari pasangan lewat notifikasi (edge function). Gagal pun nggak apa-apa.
export function notifyPlayed() {
  const player = getPlayer();
  if (SIM || !pushFunction || !player) return Promise.resolve();
  return fetch(`${base}/functions/v1/${pushFunction}`, {
    method: 'POST',
    headers: { apikey: anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'played', slug: CONFIG.slug, player }),
  }).catch(() => {});
}

// "📣 Panggil" pasangan dari menu Berdua. Balikin { ok, sent } (sent 0 = HP-nya belum nyalain notifikasi),
// { wait: true } kalau baru aja manggil (maks 1x / 2 menit), { sim: true } di versi contoh.
export async function sendInvite(game = '') {
  const player = getPlayer();
  if (SIM) return { ok: true, sim: true };
  if (!boleh('notif')) return { ok: true, sent: 0 }; // paket Gratis: tanpa notifikasi
  if (!pushFunction || !player) return { ok: false };
  try {
    const res = await fetch(`${base}/functions/v1/${pushFunction}`, { method: 'POST', headers: { apikey: anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'invite', slug: CONFIG.slug, player, game }) });
    if (res.status === 429) return { ok: false, wait: true };
    const j = await res.json().catch(() => ({}));
    return { ok: res.ok, sent: j.sent ?? 0 };
  } catch { return { ok: false }; }
}

// ---------- Notifikasi (web push) ----------
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// 'ok' | 'on' | 'denied' | 'ios-install' | 'unsupported'
export async function pushState() {
  if (!boleh('notif')) return 'unsupported'; // paket Gratis: tanpa notifikasi
  if (SIM || !vapidPublicKey || !pushFunction || !('serviceWorker' in navigator)) return 'unsupported';
  if (isIOS && !isStandalone()) return 'ios-install';
  if (!('PushManager' in window) || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  return sub && Notification.permission === 'granted' ? 'on' : 'ok';
}

function keyBytes(b64) {
  const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

export async function enablePush() {
  const player = getPlayer();
  if (!player) return 'ok';
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return perm === 'denied' ? 'denied' : 'ok';
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription())
    || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapidPublicKey) }));
  const { endpoint, keys } = sub.toJSON();
  const ok = await rpc('save_push', { p_slug: CONFIG.slug, p_player: player, p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth });
  if (!ok) throw new Error('save_push gagal');
  return 'on';
}

// Angka streak di ikon aplikasi (kalau HP-nya dukung)
export function setBadge(count) {
  if (SIM) return;
  try {
    if (!('setAppBadge' in navigator)) return;
    if (count > 0) navigator.setAppBadge(count).catch(() => {});
    else navigator.clearAppBadge().catch(() => {});
  } catch {}
}
