// Tantangan harian berdua: 3 misi kecil tiap hari. Misinya sama buat pasangan (dipilih dari tanggal + kode game),
// progres dihitung di HP masing-masing. Tiap misi selesai: +5 koin 🪙 ke dompet peliharaan bareng; 3-3nya: bonus +15.
// Jumlah misi yang udah beres ikut dicatat di data peliharaan (yang disimpen di server), jadi bisa liat progres pasangan.
import { CONFIG } from './config.js';
import { esc } from './util.js';

const scope = () => CONFIG.slug || (CONFIG.showcase ? `contoh-${CONFIG.showcase}` : 'demo');
const KEY = () => `lq-daily-${scope()}`;
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
const hash = (str) => { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const TASK_COIN = 5, BONUS_COIN = 15;

let opts = { types: [], name: (t) => t, icon: () => '🎮', onDone: null, partner: null, duoOnly: false };
export function initDaily(o) { opts = { ...opts, ...o }; }

// Pilih 3 misi hari ini: 1 berdua · 1 petualangan/rekor (duoOnly: semuanya berdua) · 1 santai (deep talk / peliharaan / game hari ini)
export function todays(d = today()) {
  let seed = hash(`${d}|${scope()}`);
  const rnd = () => { seed = (Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return seed / 4294967296; };
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const types = opts.types.length ? opts.types : ['sumo'];
  const gt = pick(types);
  const A = [
    { id: 'duo', ic: '💞', t: 'Main 1 game berdua', ev: 'duo', need: 1, go: 'duo' },
    { id: 'duo', ic: '💞', t: 'Main 1 game berdua', ev: 'duo', need: 1, go: 'duo' },
    { id: 'duoWin', ic: '🏆', t: 'Menang 1x lawan pasanganmu', ev: 'duoWin', need: 1, go: 'duo' },
  ];
  const B = opts.duoOnly ? [
    { id: 'duoLevel', ic: '🗺️', t: 'Beresin 1 level Petualangan', ev: 'duoLevel', need: 1, go: 'duo' },
    { id: 'stars3', ic: '⭐', t: 'Dapet ⭐⭐⭐ di 1 level berdua', ev: 'stars3', need: 1, go: 'duo' },
    { id: 'duoFree', ic: '🎲', t: 'Main Terus 2 match berdua', ev: 'duoFree', need: 2, go: 'free' },
  ] : [
    { id: 'level', ic: '🗺️', t: 'Selesaiin 1 level Petualangan', ev: 'level', need: 1, go: 'map' },
    { id: 'stars3', ic: '⭐', t: 'Dapet ⭐⭐⭐ di 1 level', ev: 'stars3', need: 1, go: 'map' },
    { id: 'endless', ic: '🏅', t: 'Main mode skor 2x', ev: 'endless', need: 2, go: 'per' },
  ];
  const C = [
    { id: 'talk', ic: '💬', t: 'Tarik 2 kartu Deep Talk', ev: 'talk', need: 2, go: 'talk' },
    { id: 'pet', ic: '🐾', t: 'Rawat pet kalian 3x', ev: 'pet', need: 3, go: 'pet' },
    { id: `g-${gt}`, ic: opts.icon(gt), t: `Main ${opts.name(gt)}`, ev: `type:${gt}`, need: 1, go: `game:${gt}` },
    { id: `g-${gt}`, ic: opts.icon(gt), t: `Main ${opts.name(gt)}`, ev: `type:${gt}`, need: 1, go: `game:${gt}` },
  ];
  return [pick(A), pick(B), pick(C)];
}

function load() {
  const d = today();
  try { const s = JSON.parse(localStorage.getItem(KEY())); if (s && s.d === d) return s; } catch {}
  return { d, prog: {}, done: {}, bonus: false };
}
function save(s) { try { localStorage.setItem(KEY(), JSON.stringify(s)); } catch {} }
export const dailyState = () => { const s = load(); const tasks = todays(s.d); return { ...s, tasks, count: tasks.filter((t) => s.done[t.id]).length }; };

// Catat kejadian (dipanggil dari game / deep talk / peliharaan). Balikin misi yang barusan selesai.
export function track(ev, n = 1) {
  const s = load(), tasks = todays(s.d), fresh = [];
  for (const t of tasks) {
    if (t.ev !== ev || s.done[t.id]) continue;
    s.prog[t.id] = Math.min(t.need, (s.prog[t.id] || 0) + n);
    if (s.prog[t.id] >= t.need) { s.done[t.id] = true; fresh.push(t); }
  }
  if (!fresh.length) { save(s); return []; }
  const all = tasks.every((t) => s.done[t.id]);
  const bonus = all && !s.bonus;
  if (bonus) s.bonus = true;
  save(s);
  const coins = fresh.length * TASK_COIN + (bonus ? BONUS_COIN : 0);
  opts.onDone?.({ tasks: fresh, coins, bonus, count: tasks.filter((t) => s.done[t.id]).length });
  return fresh;
}

// Kartu di beranda: satu misi yang belum beres aja, tinggal dipencet. Titik = progres 3 misi.
export function renderDaily(el) {
  if (!el) return;
  const s = dailyState(), all = s.count === s.tasks.length, t = s.tasks.find((x) => !s.done[x.id]);
  const prog = t ? s.prog[t.id] || 0 : 0;
  el.hidden = false;
  el.classList.toggle('all', all);
  el.innerHTML = `<button type="button" class="dl-row" ${t ? `data-daily-go="${esc(t.go)}"` : 'disabled'}>
      <span class="dl-ic" aria-hidden="true">${all ? '🎉' : t.ic}</span>
      <span class="dl-txt"><small>Misi hari ini</small><b>${all ? 'Beres semua!' : esc(t.t)}${t?.need > 1 ? ` <em>${prog}/${t.need}</em>` : ''}</b></span>
      <span class="dl-side"><span class="dl-dots" role="img" aria-label="${s.count} dari ${s.tasks.length} misi beres">${s.tasks.map((x) => `<i class="${s.done[x.id] ? 'ok' : ''}"></i>`).join('')}</span><small>${all ? `+${s.tasks.length * TASK_COIN + BONUS_COIN}` : `+${TASK_COIN}`} koin</small></span>
    </button><p class="dl-partner" data-daily-partner hidden></p>`;
  // progres pasangan (dari data peliharaan bareng), diisi belakangan biar beranda nggak nunggu internet
  opts.partner?.().then((txt) => { const p = el.querySelector('[data-daily-partner]'); if (p && txt) { p.textContent = txt; p.hidden = false; } }).catch(() => {});
}
