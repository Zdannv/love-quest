// Celetukan lucu selama main ("aww!" pas kena, "hihuu!" pas berhasil ngehindar) + lagu latar khusus tiap game.
// Suaranya rekaman (audio/celetuk-f.mp3, celetuk-m.mp3 & audio/khas/<game>.mp3, potongannya di suara-data.js). Kalau belum kemuat, dipakai mulut sintetis.
import { gameMusic, siapinLagu, setSfxHook, suaraOut, redam } from './audio.js';
import { CLIP, VERSI } from './suara-data.js';
import { CONFIG } from './config.js';

// Bunyi game → celetukan [momen, siapa, peluang]. Momen yang butuh tahu siapa yang kena dipanggil langsung dari gamenya lewat api.celetuk().
const UMUM = { good: ['dapet', 'me', 0.3], gold: ['jago', 'me', 0.8], bad: ['salah', 'me', 0.8], win: ['menang', 'me', 1], lose: ['kalah', 'me', 1] };
const KHUSUS = {
  pillow: { good: 0, bad: 0, lose: ['menang', 'opp', 1] }, sumo: { gold: 0, whoosh: ['lempar', 'me', 0.4], win: 0, lose: 0 }, bomb: { bad: 0, good: ['dapet', 'me', 0.5], click: ['jahil', 'me', 0.15], lose: ['menang', 'opp', 1] },
  fight: { bad: 0, gold: 0, lose: ['menang', 'opp', 1] }, race: { crash: ['kena', 'me', 1], good: ['dapet', 'me', 0.4], pop: ['eits', 'me', 0.8] },
  penalty: { win: 0, bad: 0, cheer: 0 }, fly: { bad: ['jatuh', 'me', 1], good: ['dapet', 'me', 0.25], pop: ['hindar', 'me', 0.16] }, runner: { bad: ['kena', 'me', 1], good: ['dapet', 'me', 0.35] },
  balloon: { crash: ['kena', 'me', 1], thud: ['kena', 'opp', 0.6], coin: ['dapet', 'me', 0.35] }, cook: { bad: 0, good: ['masak', 'me', 0.35], ding: ['jago', 'me', 1], win: 0 },
  coop: { bad: ['kena', 'me', 1], boing: ['jago', 'me', 0.5], good: ['dapet', 'me', 0.5] }, memory: { good: ['dapet', 'me', 0.7] },
  math: { good: ['dapet', 'me', 0.5] }, odd: { good: ['dapet', 'me', 0.6] }, quiz: { good: ['dapet', 'me', 0.8] }, pop: { good: ['dapet', 'me', 0.15], bad: ['kena', 'me', 1] },
  catch: { good: ['dapet', 'me', 0.15], bad: ['kena', 'me', 0.8] }, stack: { bad: ['jatuh', 'me', 1], gold: ['jago', 'me', 0.7] }, throw: { flip: ['lempar', 'me', 0.5], good: ['dapet', 'me', 0.6], pop: ['salah', 'me', 0.5] },
  timing: { good: ['dapet', 'me', 0.4] }, puzzle: { good: ['dapet', 'me', 0.45] }, simon: {}, maze: { pop: 0 },
};
const SAMA = { pictio: 'quiz', flyco: 'fly', memoryco: 'memory', simonco: 'simon', popco: 'pop', catchco: 'catch', stackco: 'stack', throwco: 'throw', tebak: 'quiz', samaan: 'quiz' };
// penting: makin gede makin didahuluin. jeda: detik sebelum momen yang sama boleh bunyi lagi (biar nggak berisik)
const MOMEN = {
  kena: [5, 0.35], jatuh: [5, 0.8], panas: [5, 1.2], hindar: [4, 1.6], eits: [3, 1.8], menang: [6, 5], kalah: [6, 5], mulai: [2, 4], jago: [3, 2.4],
  masak: [3, 1.5], gosong: [4, 2], salah: [2, 1.8], jahil: [2, 5], curang: [2, 5], lempar: [1, 2.6], dapet: [1, 2.2], mikir: [0, 9],
};

let main = null; // game yang lagi jalan
const buf = {}, muat = {}, akhir = {};
const kini = () => performance.now() / 1000;

async function ambil(g) { // 'f' / 'm' / nama game (celetukan khususnya)
  if (buf[g] || muat[g] || !(CLIP[g] || CLIP.khas?.[g])) return;
  muat[g] = 1;
  try { const o = suaraOut(); const r = await fetch(`/audio/${CLIP[g] ? 'celetuk-' : 'khas/'}${g}.mp3?v=${VERSI}`); if (!r.ok) throw 0; const a = await r.arrayBuffer(); buf[g] = await new Promise((ya, no) => { const p = o.ctx.decodeAudioData(a, ya, no); p?.catch?.(no); }); } catch { muat[g] = 0; }
}

// Dimuat pas level dibuka, biar pas mulai udah siap
export const siapinSuara = (type) => { siapinLagu(type); ambil('f'); ambil('m'); ambil(SAMA[type] || type); };
// type: jenis game, me/opp: 'f' (cewek) / 'm' (cowok)
export function mulaiSuara(type, { me = 'f', opp = 'm' } = {}) {
  const t = SAMA[type] || type; if (CONFIG.siapa === 'cewek') [me, opp] = [me, opp].map((s) => (s === 'f' ? 'm' : 'f')); // 'f' = tempatnya pasangan; kalau yang bikin game-nya cewek, suaranya ketuker
  main = { type: t, sex: { me, opp }, peta: { ...UMUM, ...KHUSUS[t] }, lagi: {}, t: {}, kena: { me: [0, 0], opp: [0, 0] }, h: 0 };
  setSfxHook((nama) => { const p = main?.peta[nama]; if (p && Math.random() < p[2]) celetuk(p[0], p[1]); });
  gameMusic(type); ambil(me); ambil(opp); ambil(t); if (t !== 'simon') celetuk('mulai', 'me', 0.8, 250);
}
export function stopSuara() {
  if (!main) return;
  main = null; setSfxHook(null); gameMusic(null);
}

// momen: lihat MOMEN. siapa: 'me' / 'opp'. tunda: ms (misal ketawa sedetik setelah kena)
export function celetuk(momen, siapa = 'me', peluang = 1, tunda = 0) {
  if (!main || !MOMEN[momen] || (peluang < 1 && Math.random() > peluang)) return;
  if (tunda) { const m = main; setTimeout(() => { if (main === m) celetuk(momen, siapa); }, tunda); return; }
  const o = suaraOut(); if (!o) return;
  const [prio, jeda] = MOMEN[momen], now = kini(), k = momen + siapa, L = main.lagi[siapa], lain = main.lagi[siapa === 'me' ? 'opp' : 'me'];
  if (now < (main.t[k] || 0)) return;
  if (L && now < L.sampai && prio <= L.prio && !(momen === 'kena' && L.momen === 'kena')) return;
  if (lain && now < lain.sampai && prio < 4) return; // jangan rebutan ngomong
  main.t[k] = now + jeda; L?.stop();
  // kena beruntun: suaranya makin melengking
  let nada = 0.97 + Math.random() * 0.07; if (momen === 'kena') { const q = main.kena[siapa]; q[1] = now - q[0] < 2.2 ? Math.min(4, q[1] + 1) : 0; q[0] = now; nada += q[1] * 0.07; if (q[1] === 3) celetuk('curang', siapa, 0.8, 800); }
  const g = main.sex[siapa], vol = siapa === 'me' ? 1 : 0.8, umum = buf[g] && CLIP[g][momen], khas = buf[main.type] && CLIP.khas[main.type]?.[g][momen], list = khas && (!umum || Math.random() < 0.5) ? khas : umum; // separuhnya pakai celetukan khusus game ini
  let dur, stop;
  if (list?.length) {
    const key = g + momen + (list === khas ? main.type : ''); let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === akhir[key]) i = (i + 1) % list.length; akhir[key] = i;
    const [at, d] = list[i], s = o.ctx.createBufferSource(), v = o.ctx.createGain(), t = o.ctx.currentTime; s.buffer = buf[list === khas ? main.type : g]; s.playbackRate.value = nada; v.gain.value = vol; s.connect(v).connect(o.out); s.start(t, at, d);
    dur = d / nada; stop = () => { try { v.gain.setTargetAtTime(0, o.ctx.currentTime, 0.02); s.stop(o.ctx.currentTime + 0.1); } catch {} };
  } else { dur = mulut(o, momen, g, vol * 0.5); stop = () => {}; }
  main.lagi[siapa] = { prio, momen, sampai: now + dur * 0.85, stop }; redam(dur); window.__celetuk?.push([momen, siapa, g, Math.round(now * 10) / 10]);
}

// ---------- Mulut sintetis (cadangan sebelum rekamannya kemuat) ----------
// tiap suku: [huruf hidup, detik, nada awal, nada akhir, didahului "h"?]
const V = { a: [850, 1300, 2800], o: [480, 850, 2600], u: [330, 780, 2400], i: [300, 2400, 3100], e: [520, 1900, 2700], m: [260, 1000, 2200] };
const UCAP = {
  kena: [['a', 0.13, 1.25, 1.5], ['o', 0.2, 1.4, 0.8]], hindar: [['i', 0.13, 1.2, 1.4, 1], ['u', 0.4, 1.5, 1.9, 1]], eits: [['e', 0.1, 1.2, 1.5], ['i', 0.08, 1.5, 1.4]], dapet: [['i', 0.07, 1.1, 1.3], ['e', 0.24, 1.4, 1.7]],
  jago: [['u', 0.1, 1, 1.2, 1], ['u', 0.3, 1.3, 2, 1]], salah: [['i', 0.06, 1.1, 1.1], ['a', 0.36, 1.1, 0.65, 1]], jatuh: [['a', 0.75, 2, 0.6]], panas: [['u', 0.12, 1.4, 1.5, 1], ['a', 0.14, 1.5, 1.3, 1], ['u', 0.12, 1.4, 1.5, 1], ['a', 0.16, 1.5, 1.2, 1]],
  menang: [['i', 0.08, 1.2, 1.4], ['e', 0.3, 1.5, 2], ['a', 0.2, 1.9, 1.6]], kalah: [['u', 0.2, 1.2, 1.1], ['a', 0.18, 1.1, 1], ['u', 0.1, 1, 0.95], ['a', 0.5, 0.95, 0.6]], mulai: [['u', 0.12, 1.1, 1.2], ['u', 0.26, 1.6, 1.5, 1]],
  lempar: [['i', 0.07, 1.2, 1.3, 1], ['a', 0.2, 1.5, 1.2]], masak: [['m', 0.14, 1, 1.2], ['a', 0.18, 1.3, 1.1]], gosong: [['o', 0.12, 1.2, 1.1], ['o', 0.3, 1.1, 0.7]], mikir: [['m', 0.5, 0.9, 1.15]], jahil: [['i', 0.09, 1.5, 1.4, 1], ['i', 0.09, 1.6, 1.4, 1], ['i', 0.12, 1.7, 1.4, 1]], curang: [['i', 0.35, 1.3, 1.6]],
};
function mulut({ ctx: c, out }, momen, g, vol) {
  const f0 = g === 'f' ? 330 : 215; let t = c.currentTime + 0.005; const t0 = t;
  for (const [v, d, a, b, h] of UCAP[momen] || UCAP.dapet) {
    const env = c.createGain(), o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(); env.connect(out);
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(vol, t + (h ? 0.05 : 0.018)); env.gain.setValueAtTime(vol, t + d * 0.65); env.gain.linearRampToValueAtTime(0, t + d);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * a, t); o.frequency.exponentialRampToValueAtTime(f0 * b, t + d); l.frequency.value = 7; lg.gain.value = 28; l.connect(lg).connect(o.detune);
    V[v].forEach((f, i) => { const q = c.createBiquadFilter(), k = c.createGain(); q.type = 'bandpass'; q.frequency.value = f * (g === 'f' ? 1.14 : 1); q.Q.value = [6, 9, 11][i]; k.gain.value = [1.5, 0.9, 0.4][i]; o.connect(q).connect(k).connect(env); });
    o.start(t); l.start(t); o.stop(t + d + 0.02); l.stop(t + d + 0.02); t += d * 0.96;
  }
  return t - t0;
}
