// Grade & harga karakter, hewan & aksesoris. Harga uang yang bener-bener dipakai pas bayar ada di server (supabase/migration-15.sql, toko_harga);
// yang di sini cuma buat tampilan kalau harga dari server belum kebaca. Kalau nambah barang, dua-duanya diisi.
export const GRADE = [{ n: 'Normal', c: '#66718f' }, { n: 'Rare', c: '#1a74d6' }, { n: 'Epic', c: '#8a37dc' }, { n: 'Legendary', c: '#b86200' }];
export const GRADE_PET = {
  kucing: 0, anjing: 0, kelinci: 0, ayam: 0,
  babi: 1, landak: 1, monyet: 1, pinguin: 1, koala: 1, panda: 1, rubah: 1,
  harimau: 2, singa: 2, gajah: 2, rusa: 2, beruang: 2,
  naga: 3, dino: 3, unicorn: 3, phoenix: 3,
};
export const GRADE_ACC = { tinggi: 1, halo: 1, mahkota: 1, berlian: 2, galaksi: 3 };
export const KOIN = { 1: 200, 2: 600 }; // harga koin per grade (Legendary nggak bisa pakai koin)
export const RUPIAH = { epic: 10000, legendary: 20000, 'a:berlian': 10000, 'a:galaksi': 10000, 'koin:500': 10000, 'koin:1400': 25000, 'koin:3000': 50000 };
export const PAKET = [{ id: 'koin:500', n: 500 }, { id: 'koin:1400', n: 1400, pas: true }, { id: 'koin:3000', n: 3000 }];
