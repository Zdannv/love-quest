// Naikin nomor versi di semua tempat: node alat/versi.mjs 103   ·   tanpa angka = cek udah seragam belum
import { readFileSync, writeFileSync } from 'node:fs';
const akar = new URL('../', import.meta.url), v = process.argv[2], css = ['style', 'app', 'layar', 'pet', 'game3d', 'landing', 'offer', 'trial'];
const T = [['index.html', /(<html lang="id" data-v=")(\d+)/], ['js/versi.js', /(export const V = ')(\d+)/], ['sw.js', /(const CACHE = 'love-quest-v)(\d+)/], ...css.map((n) => [`css/${n}.css`, new RegExp(`(:root \\{ --v-${n}: )(\\d+)`)])];
let salah = 0; const lihat = new Set();
for (const [f, re] of T) { const u = new URL(f, akar); let s = readFileSync(u, 'utf8'); const m = re.exec(s); if (!m) { console.log('NGGAK ADA nomor versi di', f); salah++; continue; } if (v) { s = s.replace(re, `$1${v}`); writeFileSync(u, s); } lihat.add(v || m[2]); }
if (lihat.size > 1) salah++; console.log(salah ? `BEDA-BEDA: ${[...lihat]}` : `seragam: v${[...lihat][0]} (${T.length} berkas)`); process.exit(salah ? 1 : 0);
