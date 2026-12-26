// Isi dapur Masak Bareng: denah, bahan, resep, menu, & petunjuk langkah berikutnya.
// Dipakai aturan gamenya (cook.js), tampilannya (cook3d.js), dan pasangan bot di versi coba (trial-bots.js).
// Alurnya: ambil piring → taruh di meja tengah → isi sama bahan yang udah dipotong / dimasak → lengkap = jadi masakan → antar ke SAJI.

// 1–7 = peti bahan (isinya ikut menu) · B talenan · S kompor · P tumpukan piring · X sampah · W SAJI · # meja
export const MAP = [
  '#23456#',
  '1.....7',
  'B.....S',
  'B.....S',
  'P..#..#',
  '#..#..#',
  '#..#..#',
  'X.....W', // sampah di kiri, SAJI di kanan: jauh-jauhan biar nggak salah buang
  '#.....#',
  '#######',
];
export const COLS = MAP[0].length, ROWS = MAP.length;

// olah: potong (talenan) · masak (kompor) · raw (langsung ke piring)
export const BAHAN = {
  tomat: { nama: 'tomat', olah: 'potong' }, selada: { nama: 'selada', olah: 'potong' }, bawang: { nama: 'bawang', olah: 'potong' },
  cabai: { nama: 'cabai', olah: 'potong' }, lontong: { nama: 'lontong', olah: 'potong' },
  roti: { nama: 'roti', olah: 'raw' },
  daging: { nama: 'daging', olah: 'masak' }, nasi: { nama: 'nasi', olah: 'masak' }, telur: { nama: 'telur', olah: 'masak' },
  ayam: { nama: 'ayam', olah: 'masak' }, mie: { nama: 'mie', olah: 'masak' }, tempe: { nama: 'tempe', olah: 'masak' },
};
const butuh = (...k) => k.map((x) => `${x}:${BAHAN[x].olah}`);
export const RESEP = {
  penyet: { nama: 'Tempe Penyet', need: butuh('tempe', 'cabai') },
  balado: { nama: 'Telur Balado', need: butuh('telur', 'cabai') },
  nasgor: { nama: 'Nasi Goreng', need: butuh('nasi', 'telur', 'bawang') },
  geprek: { nama: 'Ayam Geprek', need: butuh('nasi', 'ayam', 'cabai') },
  miegoreng: { nama: 'Mie Goreng', need: butuh('mie', 'telur', 'bawang') },
  soto: { nama: 'Soto Ayam', need: butuh('ayam', 'mie', 'bawang') },
  sate: { nama: 'Sate Ayam', need: butuh('ayam', 'lontong') },
  lalapan: { nama: 'Ayam Lalapan', need: butuh('ayam', 'selada') },
  rendang: { nama: 'Nasi Rendang', need: butuh('nasi', 'daging', 'cabai') },
  gado: { nama: 'Gado-gado', need: butuh('lontong', 'telur', 'selada') },
  semur: { nama: 'Nasi Semur', need: butuh('nasi', 'daging', 'bawang') },
  burger: { nama: 'Burger', need: butuh('roti', 'daging', 'selada') },
  salad: { nama: 'Salad', need: butuh('selada', 'tomat') },
  steak: { nama: 'Steak', need: butuh('daging', 'tomat') },
};
// Menunya gantian tiap main. bahan = isi peti 1–7: yang dipotong di kiri (deket talenan), yang dimasak di kanan (deket kompor)
export const MENU = [
  { nama: 'Warung Nusantara', bahan: ['bawang', 'cabai', 'tempe', 'telur', 'mie', 'nasi', 'ayam'], resep: ['penyet', 'balado', 'nasgor', 'geprek', 'miegoreng', 'soto'] },
  { nama: 'Sate & Padang', bahan: ['lontong', 'cabai', 'selada', 'roti', 'daging', 'nasi', 'ayam'], resep: ['sate', 'lalapan', 'rendang', 'geprek', 'burger'] },
  { nama: 'Dapur Rumah', bahan: ['lontong', 'bawang', 'selada', 'tomat', 'telur', 'daging', 'nasi'], resep: ['salad', 'steak', 'gado', 'nasgor', 'semur'] },
];
export const petiBahan = (menu, c) => menu.bahan[+c - 1] || null; // huruf di denah → bahannya
export const ikonMasak = (k) => `/img/cook/${k}.webp`;

export const kindAt = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? '#' : MAP[y][x]);
export const walkable = (x, y) => kindAt(x, y) === '.';
export const kunci = (it) => `${it.k}:${it.s}`;
export const siap = (it) => Boolean(it && it.k !== 'plate' && it.s === BAHAN[it.k].olah); // udah diolah, boleh masuk piring
// a (daftar bahan) dikurangin b; null kalau b ada yang nggak ada di a
const kurangi = (a, b) => { const s = [...a]; for (const x of b) { const i = s.indexOf(x); if (i < 0) return null; s.splice(i, 1); } return s; };
export const jadi = (items, menu) => menu.resep.find((r) => RESEP[r].need.length === items.length && kurangi(RESEP[r].need, items)) || null; // piringnya udah jadi masakan apa
export const muat = (items, key, menu) => menu.resep.some((r) => kurangi(RESEP[r].need, [...items, key])); // bahannya cocok ditambahin ke piring ini?

/** Piring mana buat pesanan mana (urut dari yang paling mepet) → [{ o, need, pir: { o, at | by } | null, isi, kurang }] */
export function rencana({ tiles, chefs, orders, menu, duel }, abaikan) { // abaikan = koki yang lagi diam: piring di tangannya nggak dihitung
  const pir = [];
  tiles.forEach((row, y) => row.forEach((t, x) => { if (t.obj?.k === 'plate') pir.push({ o: t.obj, at: [x, y] }); }));
  for (const id of duel ? ['f', 'm'] : ['f']) if (id !== abaikan && chefs[id].hold?.k === 'plate') pir.push({ o: chefs[id].hold, by: id });
  pir.sort((a, b) => b.o.items.length - a.o.items.length);
  const urut = [...orders].sort((a, b) => a.left - b.left || a.id - b.id).map((o) => ({ o, need: RESEP[o.r].need, pir: null }));
  for (const p of pir) {
    const r = jadi(p.o.items, menu), u = urut.find((q) => !q.pir && (r ? q.o.r === r : kurangi(q.need, p.o.items)));
    if (u) u.pir = p;
  }
  return urut.map((u) => ({ ...u, isi: u.pir?.o.items || [], kurang: kurangi(u.need, u.pir?.o.items || []) }));
}

/** Langkah berikutnya buat koki id: { text, tile, chop?, kata } (kata = versi pendek buat status bot) */
export function langkah(st, id) {
  // pasangan diam beberapa detik (HP ditaruh, bingung, dll) → anggap masak sendiri: satu pesanan dikerjain sampai jadi
  const { tiles, chefs, orders, menu, tugas, duel } = st, me = chefs[id], idL = id === 'f' ? 'm' : 'f', diam = duel && st.diam?.(idL), lain = duel && !diam ? chefs[idL] : null, h = me.hold;
  const jarak = (c, [x, y]) => Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y);
  const dekat = (pred) => {
    let best = null, bd = 1e9;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (MAP[y][x] === '.' || !pred(MAP[y][x], tiles[y][x].obj, x)) continue;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => walkable(x + dx, y + dy))) continue; // mejanya harus bisa dicapai
      const d = jarak(me, [x, y]); if (d < bd) { bd = d; best = [x, y]; }
    }
    return best;
  };
  const isi = (t) => tiles[t[1]][t[0]].obj, nm = (k) => BAHAN[k.split(':')[0]].nama, resep = (r) => RESEP[r].nama;
  const mejaKosong = () => dekat((k, o, x) => k === '#' && !o && x === 3) || dekat((k, o) => k === '#' && !o); // meja tengah dulu
  // berdua: kerjaan yang sama-sama keliatan diambil yang paling deket, biar nggak rebutan
  const bagianku = (t) => !lain || Boolean(lain.hold) || jarak(me, t) <= jarak(lain, t) + (id === 'f' ? 0.02 : -0.02);
  const R = rencana(st, diam ? idL : null), perlu = (key) => R.some((u) => u.kurang.includes(key));

  if (h?.k === 'plate') {
    const r = jadi(h.items, menu);
    if (r) return orders.some((o) => o.r === r) ? { text: `${resep(r)} jadi! Antar ke SAJI`, tile: dekat((k) => k === 'W'), kata: `nganter ${resep(r)}` } : { text: `Belum ada yang pesen ${resep(r)}, taruh di meja dulu`, tile: mejaKosong(), kata: 'naruh piring' };
    const u = R.find((q) => q.pir?.by === id), t = u && dekat((k, o) => siap(o) && u.kurang.includes(kunci(o)));
    if (t) return { text: `Ambil ${nm(isi(t).k)} pakai piringnya`, tile: t, kata: `ambil ${nm(isi(t).k)}` };
    return { text: 'Taruh piringnya di meja tengah', tile: mejaKosong(), kata: 'naruh piring' };
  }
  if (h && !siap(h)) {
    const p = BAHAN[h.k].olah === 'potong', n = nm(h.k), t = dekat((k, o) => k === (p ? 'B' : 'S') && !o);
    if (t) return p ? { text: `Taruh ${n} di talenan, terus tahan Potong`, tile: t, kata: `naruh ${n} di talenan` } : { text: `Taruh ${n} di kompor`, tile: t, kata: `masak ${n}` };
    return { text: `${p ? 'Talenannya' : 'Kompornya'} penuh, taruh di meja dulu`, tile: mejaKosong(), kata: `naruh ${n}` };
  }
  if (h) {
    const key = kunci(h), n = nm(h.k), u = R.find((q) => q.pir?.at && q.kurang.includes(key));
    if (u) return { text: `Taruh ${n} di piring ${resep(u.o.r)}`, tile: u.pir.at, kata: `naruh ${n} di piring` };
    if (R.some((q) => !q.pir && q.kurang.includes(key))) return { text: `Bawa ${n} ke tumpukan piring`, tile: dekat((k) => k === 'P'), kata: 'ambil piring' };
    return { text: perlu(key) ? `Taruh ${n} di meja dulu` : `Belum ada yang butuh ${n}, taruh di meja`, tile: mejaKosong(), kata: `naruh ${n}` };
  }

  // ---- tangan kosong ----
  const beres = R.find((u) => u.pir?.at && !u.kurang.length && bagianku(u.pir.at));
  if (beres) return { text: `${resep(beres.o.r)} jadi! Ambil terus antar ke SAJI`, tile: beres.pir.at, kata: `ambil ${resep(beres.o.r)}` };
  const potong = dekat((k, o) => k === 'B' && o && !siap(o));
  if (potong && bagianku(potong)) return { text: 'Tahan tombol Potong sampai selesai', tile: potong, chop: true, kata: `motong ${nm(isi(potong).k)}` };
  const matang = dekat((k, o) => siap(o) && perlu(kunci(o)));
  if (matang && bagianku(matang)) { const n = nm(isi(matang).k); return { text: kindAt(...matang) === 'S' ? `${n[0].toUpperCase() + n.slice(1)} udah matang, ambil!` : `Ambil ${n}, taruh di piring`, tile: matang, kata: `ambil ${n}` }; }
  const kosong = (c) => dekat((k, o) => k === c && !o), mentah = dekat((k, o) => k === '#' && o && o.k !== 'plate' && !siap(o) && kosong(BAHAN[o.k].olah === 'potong' ? 'B' : 'S'));
  if (mentah && bagianku(mentah)) { const o = isi(mentah); return { text: `Ambil ${nm(o.k)}, ${BAHAN[o.k].olah === 'potong' ? 'potong di talenan' : 'masak di kompor'}`, tile: mentah, kata: `ambil ${nm(o.k)}` }; }
  if (!orders.length) return { text: 'Tunggu pesanan dateng ya', tile: null, kata: '' };
  // yang masih kurang & belum ada di dapur (lagi dipotong / dimasak / dibawa pasangan dihitung ada)
  const ada = []; tiles.forEach((row) => row.forEach((t) => { if (t.obj && t.obj.k !== 'plate') ada.push(t.obj.k); })); if (lain?.hold && lain.hold.k !== 'plate') ada.push(lain.hold.k);
  const cari = R.map((u) => ({ u, k: u.kurang.map((n) => n.split(':')[0]).filter((k) => { const i = ada.indexOf(k); if (i < 0) return true; ada.splice(i, 1); return false; }) }));
  const tugasku = (k) => !lain || (BAHAN[k].olah === 'masak' ? 'masak' : 'potong') === tugas[id];
  const ambil = (u, k) => ({ text: `${resep(u.o.r)}: ambil ${BAHAN[k].nama} dari peti`, tile: dekat((c) => petiBahan(menu, c) === k), kata: `ambil ${BAHAN[k].nama}` });
  const piring = (u) => ({ text: `Ambil piring buat ${resep(u.o.r)}`, tile: dekat((c) => c === 'P'), kata: 'ambil piring' });
  const butuhPiring = (u) => !u.pir && R.filter((q) => q.pir).length < 3 && !(lain?.hold?.k === 'plate' && !lain.hold.items.length);
  for (const { u, k } of cari) { if (butuhPiring(u) && (!lain || tugas[id] === 'potong')) return piring(u); const m = k.find(tugasku); if (m) return ambil(u, m); }
  for (const { u, k } of [...cari].reverse()) if (k.length) return ambil(u, k[0]); // bagianku abis → bantuin dari pesanan paling belakang
  const u = R.find(butuhPiring); if (u) return piring(u);
  const mubazir = !kosong('S') && dekat((k, o) => k === 'S' && siap(o)); if (mubazir) return { text: `Angkat ${nm(isi(mubazir).k)} biar kompornya kosong`, tile: mubazir, kata: 'beresin kompor' };
  return { text: 'Tunggu sebentar, lagi dimasak', tile: null, kata: '' };
}
