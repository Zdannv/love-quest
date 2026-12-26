// "Main Terus": satu game dimainin berkali-kali sama pasangan tanpa ngajak ulang, skornya jalan terus
// sampai salah satu pencet Udahan, terus keluar skor akhir (misal 3 – 2).
// File ini cuma ngurus hitungan skor & tampilannya. Alurnya (siap-siapan dua HP) ada di js/main.js.
import { esc } from './util.js';

// Game bareng (nggak ada lawan): yang dihitung rekornya. low = makin kecil makin bagus
const METRIC = {
  balloon: { val: (r) => r.dist, fmt: (v) => `${v} m` },
  cook: { val: (r) => r.served, fmt: (v) => `${v} pesanan` },
  coop: { val: (r) => r.levels, fmt: (v) => `${v} level` },
  puzzle: { val: (r) => r.secs, fmt: (v) => `${v} detik`, low: true },
  tebak: { val: (r) => r.score, fmt: (v) => `${v} cocok` },
  samaan: { val: (r) => r.score, fmt: (v) => `${v} samaan` },
  simonco: { val: (r) => r.len, fmt: (v) => `${v} nada` },
};
export const isTeam = (game) => Boolean(METRIC[game]);
const other = (role) => (role === 'pasangan' ? 'pengirim' : 'pasangan');

export const newSeries = (game, { bot = false } = {}) => ({ game, bot, log: [], ready: false, peerGo: null, started: 0 });

// Catat 1 match. log: { w: 'pasangan' | 'pengirim' | 'draw' } buat duel, { v: angka | null, ok } buat game bareng
export function addMatch(S, r, me) {
  const M = METRIC[S.game];
  const e = M ? { v: Number.isFinite(M.val(r)) ? M.val(r) : null, ok: Boolean(r.win) } : { w: r.draw ? 'draw' : r.win ? me : other(me) };
  S.log.push(e);
  return e;
}
// Catatan skor dari HP pasangan: ambil yang bentuknya bener doang
export function cleanLog(game, log) {
  if (!Array.isArray(log)) return [];
  return log.slice(0, 500).map((e) => (METRIC[game]
    ? { v: Number.isFinite(e?.v) ? e.v : null, ok: Boolean(e?.ok) }
    : { w: ['pasangan', 'pengirim'].includes(e?.w) ? e.w : 'draw' }));
}
export function tally(S) {
  const t = { pasangan: 0, pengirim: 0, draw: 0, n: S.log.length, best: null };
  const M = METRIC[S.game];
  for (const e of S.log) {
    if (e.w) t[e.w]++;
    else if (e.v != null) t.best = t.best == null ? e.v : M.low ? Math.min(t.best, e.v) : Math.max(t.best, e.v);
  }
  return t;
}
// Tulisan pendek buat judul di layar game: "Match 1", "2 – 1", "Match 3"
export function hudScore(S, me) {
  const t = tally(S);
  return !t.n || isTeam(S.game) ? `Match ${t.n + 1}` : `${t[me]} – ${t[other(me)]}`;
}

// ---------- Skor terakhir per game (di HP ini), ditempel di kartu game ----------
const KEY = (scope) => `lq-series-${scope}`;
const read = (scope) => { try { return JSON.parse(localStorage.getItem(KEY(scope))) || {}; } catch { return {}; } };
export function saveLast(scope, S) {
  if (!S.log.length || S.bot) return;
  const t = tally(S), all = read(scope), old = all[S.game] || {};
  const best = [t.best, old.best].filter((v) => v != null);
  all[S.game] = { p: t.pasangan, q: t.pengirim, n: t.n, at: Date.now(), best: best.length ? (METRIC[S.game]?.low ? Math.min(...best) : Math.max(...best)) : null };
  all._last = S.game;
  try { localStorage.setItem(KEY(scope), JSON.stringify(all)); } catch {}
}
export function lastScores(scope, me) {
  const all = read(scope), out = {};
  for (const [g, x] of Object.entries(all)) {
    if (g === '_last') continue;
    out[g] = isTeam(g) ? (x.best != null ? `Rekor ${METRIC[g].fmt(x.best)}` : '') : `Terakhir ${me === 'pengirim' ? `${x.q}–${x.p}` : `${x.p}–${x.q}`}`;
  }
  return { by: out, last: all._last || '' };
}

// ---------- Tampilan ----------
// look = { me: {name, face, emoji}, peer: {…} }
const ava = (l, crown) => `<span class="sr-ava ${crown ? 'king' : ''}">${l.face ? `<img src="${esc(l.face)}" alt="">` : `<i>${l.emoji}</i>`}${crown ? '<u aria-hidden="true">👑</u>' : ''}</span>`;
function dots(S, me) {
  const show = S.log.slice(-10);
  return `<div class="sr-dots" aria-hidden="true">${S.log.length > 10 ? '<em>…</em>' : ''}${show.map((e) => `<i class="${e.w ? (e.w === 'draw' ? 'draw' : e.w === me ? 'me' : 'opp') : e.ok ? 'me' : 'draw'}"></i>`).join('')}</div>`;
}
function board(S, look, me, final) {
  const t = tally(S), a = t[me], b = t[other(me)];
  if (isTeam(S.game)) {
    return `<div class="sr-team">${ava(look.me)}${ava(look.peer)}</div>
      <div class="sr-best"><b>${t.best != null ? METRIC[S.game].fmt(t.best) : `${S.log.filter((e) => e.ok).length} dari ${t.n}`}</b><small>${t.best != null ? (final ? `terbaik dari ${t.n} match` : 'terbaik sejauh ini') : 'match berhasil'}</small></div>${dots(S, me)}`;
  }
  return `<div class="sr-board">
      <div class="sr-p">${ava(look.me, final && a > b)}<b>${esc(look.me.name)}</b></div>
      <div class="sr-num" aria-label="Skor ${a} lawan ${b}"><span class="${a >= b ? 'up' : ''}">${a}</span><i>–</i><span class="${b >= a ? 'up' : ''}">${b}</span></div>
      <div class="sr-p">${ava(look.peer, final && b > a)}<b>${esc(look.peer.name)}</b></div>
    </div>${dots(S, me)}`;
}

// Setelah tiap match
export function matchHtml(S, r, look, me, gameName) {
  const n = S.log.length;
  return `<div class="sr">
      <p class="sr-kick">${esc(gameName)} · Match ${n}</p>
      <h2>${esc(r.title || (r.draw ? 'Seri!' : r.win ? 'Kamu menang!' : `${look.peer.name} menang!`))}</h2>
      ${board(S, look, me, false)}
      <p class="sr-detail">${esc(r.detail || '')}</p>
      <div class="sr-act">
        <button class="btn" data-sr="again">Lagi!</button>
        <button class="btn ghost" data-sr="end">Udahan</button>
      </div>
      <p class="sr-wait" data-sr-wait aria-live="polite"></p>
    </div>`;
}

export function finalTitle(S, look, me) {
  const t = tally(S);
  if (isTeam(S.game)) return 'Tim paling kompak!';
  const a = t[me], b = t[other(me)];
  return a === b ? 'Seri, sama jagonya!' : `${a > b ? look.me.name : look.peer.name} juaranya!`;
}
// Skor akhir
export function finalHtml(S, look, me, gameName, { note = '', share = '' } = {}) {
  const t = tally(S);
  return `<div class="sr final">
      <p class="sr-kick">${esc(gameName)} · ${t.n} match</p>
      <h2>${esc(finalTitle(S, look, me))}</h2>
      ${board(S, look, me, true)}
      ${t.draw ? `<p class="sr-detail">${t.draw} kali seri</p>` : ''}
      ${note ? `<p class="sr-detail">${esc(note)}</p>` : ''}
      <div data-h2h></div>
      ${share}
      <div class="sr-act">
        <button class="btn" data-sr="rematch">Tanding ulang</button>
        <button class="btn ghost" data-sr="pick">Ganti game</button>
      </div>
    </div>`;
}
