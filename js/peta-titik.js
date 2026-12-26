// Jalur di peta Petualangan: letak 12 level, benda tempat suratnya, dan 3 tempat ngumpetnya potongan surat.
// Dipakai peta di game (js/peta.js) & tukang gambarnya (lovequest-iklan/tools/peta.mjs), jadi tombol level pasti pas di jalannya.
// Semua angka = bagian dari lebar (u) & tinggi (v) gambar, 0–1. Dunia genap ngadep kiri, ganjil dicerminin.
export const RASIO = 2.2; // tinggi gambar = lebar × RASIO
const DASAR = [[0.23, 0.115], [0.52, 0.098], [0.785, 0.158], [0.8, 0.262], [0.5, 0.328], [0.215, 0.388], [0.19, 0.495], [0.48, 0.56], [0.78, 0.615], [0.81, 0.722], [0.52, 0.788], [0.275, 0.822], [0.22, 0.878], [0.42, 0.935]];
const acak = (i) => { const h = Math.sin(i * 91.7 + 17.3) * 43758.5453; return h - Math.floor(h); };
const cermin = (wi, u) => (wi % 2 ? 1 - u : u);
const simpan = {};
/** { jalan: [[u,v]…] garis halusnya, level: 12 titik, harta: titik suratnya, umpet: 3 tempat } */
export function jalur(wi) {
  if (simpan[wi]) return simpan[wi];
  const P = DASAR.map(([u, v], i) => (i && i < DASAR.length - 1 ? [u + (acak(wi * 13 + i) - 0.5) * 0.05, v + (acak(wi * 29 + i) - 0.5) * 0.014] : [u, v])), q = (i) => P[Math.max(0, Math.min(P.length - 1, i))], G = [];
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 24; k++) { // Catmull-Rom
    const t = k / 24, [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
    G.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
  }
  G.push(P[P.length - 1]);
  const L = [0]; for (let i = 1; i < G.length; i++) L.push(L[i - 1] + Math.hypot(G[i][0] - G[i - 1][0], (G[i][1] - G[i - 1][1]) * RASIO)); // jarak beneran
  const di = (s) => { let i = L.findIndex((x) => x >= s); if (i < 1) return s <= 0 ? G[0] : G[G.length - 1]; const f = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return [0, 1].map((j) => G[i - 1][j] + (G[i][j] - G[i - 1][j]) * f); };
  const total = L[L.length - 1], habis = total - 0.27, m = ([u, v]) => [cermin(wi, u), v]; // level terakhir berhenti sebelum tempat suratnya
  const level = Array.from({ length: 12 }, (_, i) => di((habis * i) / 11));
  return (simpan[wi] = {
    jalan: G.map(m), level: level.map(m), harta: m(P[P.length - 1]), umpet: [[0.52, 0.215], [0.47, 0.452], [0.52, 0.682]].map(m),
    /** titik di jalan, k = level ke berapa (boleh pecahan) */
    di: (k) => m(di((habis * k) / 11)),
  });
}
