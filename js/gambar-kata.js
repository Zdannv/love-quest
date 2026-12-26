// Kategori & kata Tebak Gambar. Pilih "Buah" → pilihan katanya buah semua. 6 ronde x 3 pilihan = tiap kategori minimal 18 kata.
const K = (s) => s.split(',').map((w) => w.trim()).filter(Boolean);
export const KATEGORI = {
  campur: { nama: 'Campur', ikon: '🎲', w: '#8f6bf0' },
  buah: { nama: 'Buah', ikon: '🍓', w: '#ff5f7e', kata: K('apel, pisang, jeruk, mangga, semangka, stroberi, anggur, nanas, pepaya, durian, alpukat, ceri, kelapa, lemon, melon, pir, rambutan, manggis, salak, buah naga, belimbing, nangka, jambu air, kiwi') },
  transport: { nama: 'Transportasi', ikon: '🚗', w: '#3f9bff', kata: K('mobil, motor, sepeda, bus, kereta, pesawat, kapal, helikopter, becak, truk, perahu, balon udara, roket, ambulans, taksi, delman, kapal selam, skuter, traktor, bajaj, mobil polisi, mobil balap, kereta gantung, mobil pemadam') },
  hewan: { nama: 'Hewan', ikon: '🐱', w: '#ff9d2e', kata: K('kucing, anjing, gajah, jerapah, singa, ular, kelinci, burung, ikan, kupu-kupu, monyet, pinguin, panda, bebek, ayam, sapi, kura-kura, lebah, kepiting, gurita, buaya, siput, katak, tikus, kuda, paus, hiu, unta') },
  makanan: { nama: 'Makanan', ikon: '🍕', w: '#ff7a45', kata: K('pizza, donat, es krim, kue ulang tahun, roti, mie, burger, kentang goreng, sate, telur, nasi goreng, permen, kopi, es teh, coklat, ayam goreng, sosis, keju, popcorn, sushi, bakso, kerupuk, martabak, cilok') },
  barang: { nama: 'Barang', ikon: '📷', w: '#22b8a7', kata: K('payung, kacamata, jam, gitar, bola, kamera, lilin, buku, pensil, televisi, kasur, bantal, gelas, sendok, tenda, kunci, lampu, kursi, kipas angin, sisir, sapu, gunting, sikat gigi, ember, piano, kulkas') },
  alam: { nama: 'Alam & tempat', ikon: '🏝️', w: '#37b86b', kata: K('matahari, bulan, bintang, pelangi, awan, gunung, pantai, pohon, bunga, hujan, petir, api unggun, air terjun, pulau, rumah, rumah sakit, jembatan, kastil, sekolah, kaktus, jamur, kolam renang, taman, bioskop, masjid, sawah') },
  dipakai: { nama: 'Baju & aksesoris', ikon: '👑', w: '#e8589b', kata: K('topi, sepatu, kaos, celana, gaun, jaket, sandal, kacamata, dasi, cincin, kalung, anting, tas, ransel, kaos kaki, sarung tangan, syal, mahkota, jam tangan, ikat pinggang, sepatu hak, jas hujan, pita rambut, piyama') },
  pacaran: { nama: 'Pacaran', ikon: '💞', w: '#ff4f8b', kata: K('hati, bunga mawar, cincin, kado, surat cinta, boneka, coklat, pelukan, foto berdua, makan malam, nonton bioskop, gandengan tangan, piknik, video call, naik motor berdua, balon hati, pesta nikah, buket bunga, kue ulang tahun, payung berdua, kirim chat, cium pipi, dansa, kangen') },
};
KATEGORI.campur.kata = [...new Set(Object.values(KATEGORI).flatMap((k) => k.kata || []))];
export const kategori = (id) => KATEGORI[id] || KATEGORI.campur;

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
// 'pas' = bener, 'dikit' = salah ketik dikit / kurang satu kata, '' = salah
export function cekTebakan(tebak, jawab) {
  const a = norm(tebak), b = norm(jawab); if (!a) return ''; if (a === b) return 'pas';
  let d = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const e = [i]; for (let j = 1; j <= b.length; j++) e[j] = Math.min(e[j - 1] + 1, d[j] + 1, d[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); d = e; }
  return d[b.length] <= (b.length > 6 ? 2 : 1) || (a.length > 3 && b.includes(a)) ? 'dikit' : '';
}
