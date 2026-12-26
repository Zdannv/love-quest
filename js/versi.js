// Nomor versi tampilan. Harus sama di: index.html (data-v), semua css/ (--v-nama) & sw.js (CACHE).
// Naikin semuanya sekaligus: node alat/versi.mjs <nomor>   ·   cek doang: node alat/versi.mjs
export const V = '103';
const CSS = ['style', 'app', 'layar', 'pet', 'game3d', 'landing', 'offer', 'trial'];

// Abis update, HP yang internetnya lambat bisa dapet campuran berkas baru & lama (gambar segede layar, judul nembus).
// Ketauan campur → buang simpanan lama, muat ulang (maks 2x per versi, biar nggak muter terus).
function cocok() {
  const akar = document.documentElement, gaya = getComputedStyle(akar);
  if (akar.dataset.v === V && CSS.every((n) => gaya.getPropertyValue(`--v-${n}`).trim() === V)) { window.__V = V; return true; }
  return !(window.__pulih || pulih)(V);
}
function pulih(v) { // cadangan kalau index.html-nya masih yang lama (belum punya __pulih)
  try { const k = `lq-pulih-${v}`, n = +sessionStorage.getItem(k) || 0; if (n >= 2 || !navigator.onLine) return false; sessionStorage.setItem(k, n + 1); } catch { return false; }
  const ulang = () => location.reload();
  if (!window.caches) { ulang(); return true; }
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('love-quest-v')).map((k) => caches.delete(k)))).then(ulang, ulang);
  return true;
}
if (!cocok()) await new Promise(() => {}); // lagi muat ulang: main.js jangan jalan dulu
