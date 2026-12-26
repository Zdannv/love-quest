// Yang punya siapa & berapa harganya: karakter ("k:naga"), hewan ("p:naga"), aksesoris ("a:berlian"), paket koin ("koin:500").
// Dibeli pakai koin → dicatat di data bareng (s.mk, js/pet.js). Dibeli pakai uang → dicatat di server (tabel orders), dibaca lewat milik_get.
// Kebukanya buat berdua. Tampilannya di js/belanja.js.
import { kepala } from './kunci.js';
import { CONFIG } from './config.js';
import { HEWAN } from './rupa.js';
import { GRADE_PET, GRADE_ACC, KOIN, RUPIAH, PAKET } from './grade.js';
import { isi as isiPaket, paketku, KOIN_NORMAL, hargaNaikDari } from './paket.js';

const { url = '', anonKey = '' } = CONFIG.cloud || {}, SRV = url.replace(/\/$/, '');
const SIM = CONFIG.demo || Boolean(CONFIG.showcase) || !SRV || !CONFIG.slug;
const KEY = `lq-milik-${CONFIG.slug || CONFIG.showcase || 'demo'}`, PESAN = `lq-pesan-${CONFIG.slug || 'demo'}`;
// mk = dibuka pakai koin, beli = dibuka pakai uang, koin = paket koin yang lunas, lama = pasangan yang beli sebelum ada toko ini, siap = servernya udah dipasang,
// naik = harga naik paket, bonus = Legendary gratis dari paket Premium yang udah dipilih ({ k, p }; null = bukan Premium)
let m = { mk: [], beli: [], koin: [], lama: false, siap: false, harga: {}, naik: {}, bonus: null };
try { m = { ...m, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
function isi(baru) {
  const v = { ...m, ...baru }; if (JSON.stringify(v) === JSON.stringify(m)) return;
  m = v; try { localStorage.setItem(KEY, JSON.stringify(m)); } catch {}
  document.dispatchEvent(new CustomEvent('lq:milik'));
}

const pisah = (id) => { const i = id.indexOf(':'); return [id.slice(0, i), id.slice(i + 1)]; };
export function gradeOf(id) { const [j, x] = pisah(id); return (j === 'k' ? HEWAN[x]?.g : j === 'p' ? GRADE_PET[x] : GRADE_ACC[x]) || 0; }
/** { koin, rp }: yang kosong berarti nggak dijual pakai itu */
export function harga(id) {
  const [j] = pisah(id), g = gradeOf(id), rp = (k) => m.harga[k] || RUPIAH[k];
  if (j === 'koin') return { rp: rp(id) };
  if (j === 'a') return { koin: g === 2 ? KOIN[2] : 0, rp: g >= 2 ? rp(id) : 0 };
  return { koin: g ? KOIN[g] || 0 : KOIN_NORMAL, rp: g === 2 ? rp('epic') : g === 3 ? rp('legendary') : 0 };
}
export const rupiah = (n) => `Rp${Number(n).toLocaleString('id-ID')}`;
export function terbuka(id) {
  const g = gradeOf(id); if (m.mk.includes(id) || m.beli.includes(id)) return true;
  if (!g) { const daftar = id.startsWith('k:') ? isiPaket().karakter : id.startsWith('p:') ? isiPaket().hewan : null; return !daftar || daftar.includes(id.slice(2)); } // grade Normal: ngikut paketnya
  // 16 hewan yang dulu udah kebuka semua tetap punya pembeli lama (dan semua orang, selama servernya belum dipasang)
  return id.startsWith('p:') && g < 3 && !SIM && (m.lama || !m.siap);
}
/** bisa bayar pakai uang? (bukan di demo / coba gratis, dan servernya udah siap) */
export const bisaUang = () => !SIM && m.siap;
export const milik = () => m;
export const dariKoin = (mk) => isi({ mk: Array.isArray(mk) ? mk : [] });
let jalan = null;
export function segarkanMilik() {
  if (SIM) return Promise.resolve(m);
  return (jalan ||= (async () => {
    try {
      const r = await fetch(`${SRV}/rest/v1/rpc/milik_get`, { method: 'POST', headers: { apikey: anonKey, 'Content-Type': 'application/json', ...kepala() }, body: JSON.stringify({ p_slug: CONFIG.slug }) });
      const v = r.ok ? await r.json() : null;
      if (v) isi({ siap: v.buka !== false, lama: Boolean(v.lama), beli: v.beli || [], koin: v.koin || [], harga: v.harga || {}, naik: v.naik || {}, bonus: v.bonus ?? null, plan: v.plan || null });
      else if (r.status === 404) isi({ siap: false });
    } catch { /* offline: pakai yang terakhir diinget */ }
    return m;
  })().finally(() => { jalan = null; }));
}

/** harga naik ke paket itu dari paket sekarang (server yang nentuin; sebelum kebaca pakai harga jual) */
export const hargaNaik = (ke) => m.naik?.[ke] || hargaNaikDari(paketku(), ke);
/** masih ada jatah Legendary gratis? j = 'k' (karakter) / 'p' (pet) */
export const sisaBonus = (j) => Boolean(!SIM && m.siap && m.bonus && !m.bonus[j]);
export async function klaimBonus(id) {
  const r = await fetch(`${SRV}/rest/v1/rpc/bonus_klaim`, { method: 'POST', headers: { apikey: anonKey, 'Content-Type': 'application/json', ...kepala() }, body: JSON.stringify({ p_slug: CONFIG.slug, p_item: id }) });
  const ok = r.ok && (await r.json()) === true; await segarkanMilik(); return ok || terbuka(id);
}

async function fungsi(body) {
  const r = await fetch(`${SRV}/functions/v1/${CONFIG.checkout?.fn || 'checkout'}`, { method: 'POST', headers: { apikey: anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: CONFIG.slug, ...body }) });
  const v = await r.json().catch(() => ({})); if (!r.ok || !v.ok) throw new Error(v.error || 'Pembayarannya lagi nggak bisa dibuka, coba sebentar lagi ya'); return v;
}
/** bikin pesanan terus pindah ke halaman bayar */
export async function bayar(id) {
  const v = await fungsi({ action: 'toko', item: id });
  try { localStorage.setItem(PESAN, JSON.stringify({ id: v.order_id, item: id, t: Date.now() })); } catch {}
  location.href = v.redirect_url;
}
/** pesanan yang belum ketahuan hasilnya: { id, item, t } (maks sehari, sesuai batas bayarnya) */
export function pesanan() { try { const p = JSON.parse(localStorage.getItem(PESAN)); return p && Date.now() - p.t < 26 * 36e5 ? p : null; } catch { return null; } }
export const lupakanPesanan = () => { try { localStorage.removeItem(PESAN); } catch {} };
export const cekPesanan = async (id) => (await fungsi({ action: 'toko_cek', order_id: id })); // { status, item }
export { PAKET };
