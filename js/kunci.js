// Kunci HP ini buat buka game pasangan. Dapetnya sekali pas masukin PIN (js/gerbang.js), habis itu ikut di tiap permintaan ke server.
// Sebelum supabase/migration-16.sql dijalankan (atau game lama yang PIN-nya belum dinyalain) kuncinya kosong & semuanya jalan kayak biasa.
import { CONFIG } from './config.js';

const KEY = (slug) => `lq-kunci-${slug}`;
let ingat = ''; // kalau penyimpanan HP-nya ditutup (mode penyamaran), minimal keinget selama halamannya kebuka
export const kunciku = (slug = CONFIG.slug) => { try { return localStorage.getItem(KEY(slug)) || ingat; } catch { return ingat; } };
export function simpanKunci(slug, k) { ingat = k || ''; try { if (k) localStorage.setItem(KEY(slug), k); else localStorage.removeItem(KEY(slug)); } catch {} }
/** header tambahan buat semua fetch ke Supabase */
export const kepala = (slug) => { const k = kunciku(slug); return k ? { 'x-lq-kunci': k } : {}; };

const { url = '', anonKey = '' } = CONFIG.cloud || {}, SRV = url.replace(/\/$/, '');
/** panggil fungsi di server. masuk = token login CMS (pembeli) */
export async function panggil(nama, isi, { slug = CONFIG.slug, masuk = null } = {}) {
  const r = await fetch(`${SRV}/rest/v1/rpc/${nama}`, { method: 'POST', headers: { apikey: anonKey, 'Content-Type': 'application/json', ...kepala(slug), ...(masuk ? { Authorization: `Bearer ${masuk}` } : {}) }, body: JSON.stringify({ p_slug: slug, ...isi }) });
  if (!r.ok) throw Object.assign(new Error(`server ${r.status}`), { kode: r.status });
  return r.json();
}
/** balik ke game habis ditinggal: masih boleh? Kalau nggak (PIN-nya diganti / baru dinyalain) → halaman PIN */
export function jagaKunci() {
  let t = Date.now();
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || Date.now() - t < 20000) return; t = Date.now();
    try { if ((await panggil('game_cek', {})) === false) location.reload(); } catch { /* offline / servernya belum kenal: biarin */ }
  });
}
/** keluar dari HP ini */
export function keluar(slug = CONFIG.slug) { simpanKunci(slug, ''); try { ['lq-content-', 'lq-me-', 'lq-player-'].forEach((k) => localStorage.removeItem(k + slug)); } catch {} location.reload(); }
