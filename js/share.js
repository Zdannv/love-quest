// Bagiin ke medsos: pesan, surat, skor, lencana, papan skor, dan kartu Deep Talk dijadiin gambar siap story (1080×1920) atau feed (1080×1350),
// lengkap sama kalian berdua versi 3D (js/layar3d.js → foto). Dibuka di lembar pratinjau: bisa ganti warna, ukuran, dan nutupin isi pesannya.
// PENTING: link game pribadi (?c=…) nggak pernah ikut di gambar maupun teksnya, cuma lovequest.id.
import { esc } from './util.js';
import { fxSrc } from './fx.js';
import { salin } from './salin.js';
import { TULISAN, muatTulisan } from './surat.js';

const W = 1080, SITUS = 'lovequest.id', { sin, cos, min, max, PI } = Math;
const load = (src, cors) => new Promise((ok) => { if (!src) { ok(null); return; } const i = new Image(); if (cors && /^https?:/.test(src) && !src.startsWith(location.origin)) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const F = (n, w = 700) => `${w} ${n}px Fredoka, sans-serif`;
// warna kertas surat di gambar: [kertas, tulisan, aksen, garis]
const KERTAS_SURAT = { klasik: ['#fffaf0', '#43305f', '#6b3fe0', '#eadfc6'], buku: ['#ffffff', '#2b3a67', '#c33a4f', '#cfe0f6'], kebun: ['#f7fbf0', '#2f4a36', '#2f7d54', '#d5e8d3'], malam: ['#2a1d5e', '#f4eeff', '#ffd77a', '#4d3c8c'], pos: ['#fffefb', '#27395f', '#c9354a', '#d9dfec'], piknik: ['#fffaf3', '#5a2a33', '#cf3b50', '#f7cfd5'], laut: ['#eaf7ff', '#17405f', '#0f6ea8', '#c4e3f5'], jadul: ['#ecd9b6', '#48301c', '#8a3d22', '#d3ba90'], kotak: ['#fdfbff', '#3a2b63', '#6b3fe0', '#e4dbfa'], titik: ['#f3edff', '#40306b', '#6b3fe0', '#ddcffc'] };
const kotak = (x, a, b, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); };
const hati = (x, a, b, s) => { x.beginPath(); x.moveTo(a, b + s * 0.62); x.bezierCurveTo(a - s * 1.1, b - s * 0.1, a - s * 0.62, b - s * 0.95, a, b - s * 0.38); x.bezierCurveTo(a + s * 0.62, b - s * 0.95, a + s * 1.1, b - s * 0.1, a, b + s * 0.62); x.closePath(); };
function baris(x, teks, lebar) { // potong per baris; enter dari tulisannya tetap dihormati, kata kepanjangan dipatahin
  const out = []; for (const p of String(teks).split('\n')) { let l = ''; for (let w of p.split(' ')) { while (x.measureText(w).width > lebar) { let n = w.length; while (n > 1 && x.measureText(w.slice(0, n)).width > lebar) n--; if (l) { out.push(l); l = ''; } out.push(w.slice(0, n)); w = w.slice(n); } const t = l ? `${l} ${w}` : w; if (x.measureText(t).width > lebar && l) { out.push(l); l = w; } else l = t; } out.push(l); } return out;
}
function muat(x, teks, lebar, tinggi, besar, kecil, spasi = 1.28, w = 600) { let n = besar; for (; n > kecil; n -= 2) { x.font = F(n, w); if (baris(x, teks, lebar).length * n * spasi <= tinggi) break; } x.font = F(n, w); return { n, l: baris(x, teks, lebar), h: n * spasi }; }

// ---------- Warna ----------
export const WARNA = {
  ungu: { nama: 'Ungu', a: '#a77bf0', b: '#6a37c4', pola: '#ffffff', teks: '#ffffff', aksen: '#7541c8', muda: '#efe5ff' },
  malam: { nama: 'Malam', a: '#1d1850', b: '#6146b4', pola: '#ffffff', teks: '#ffffff', aksen: '#5b43b5', muda: '#ebe6ff' },
  pink: { nama: 'Pink', a: '#ffb3cd', b: '#ff7ca8', pola: '#ffffff', teks: '#5e1733', aksen: '#d23a72', muda: '#ffe6ef' },
  kuning: { nama: 'Kuning', a: '#ffe08a', b: '#ffb938', pola: '#ffffff', teks: '#4a2a00', aksen: '#b36a00', muda: '#fff2cf' },
  biru: { nama: 'Biru', a: '#a9dcff', b: '#5aaef5', pola: '#ffffff', teks: '#0f3358', aksen: '#2273bd', muda: '#e0f2ff' },
};
const DASAR = { pesan: 'ungu', surat: 'pink', skor: 'kuning', papan: 'biru', lencana: 'ungu', talk: 'malam', galeri: 'ungu' };

// ---------- Latar ----------
function latar(x, H, C, gaya) {
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, C.a); g.addColorStop(1, C.b); x.fillStyle = g; x.fillRect(0, 0, W, H); x.save();
  if (gaya === 'sinar') { x.translate(W / 2, H * 0.56); x.fillStyle = C.pola; x.globalAlpha = 0.17; for (let i = 0; i < 16; i++) { x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, H, (i / 16) * PI * 2, ((i + 0.5) / 16) * PI * 2); x.fill(); } }
  else if (gaya === 'malam') {
    x.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { const r = (n) => { const h = sin(i * 127.1 + n * 311.7) * 43758.5; return h - Math.floor(h); }; x.globalAlpha = 0.25 + r(3) * 0.65; x.beginPath(); x.arc(r(1) * W, r(2) * H * 0.72, 1.6 + r(4) * 3.2, 0, 7); x.fill(); }
    x.globalAlpha = 1; for (const [c, y0, k, n] of [['#3f3390', 0.7, 1, 9], ['#2f2675', 0.78, 1.35, 7]]) { x.fillStyle = c; for (let i = 0; i <= n; i++) { const px = (i / n) * W + ((i * 53) % 60) - 30, h = (190 + ((i * 97) % 130)) * k, by = H * y0 + 90; for (let q = 0; q < 3; q++) { const w = h * (0.34 - q * 0.075), ty = by - h * (0.28 * q); x.beginPath(); x.moveTo(px - w, ty); x.lineTo(px, ty - h * 0.5); x.lineTo(px + w, ty); x.fill(); } } x.fillRect(0, H * y0 + 60, W, H); }
  } else { x.fillStyle = C.pola; for (let r = 0; r < 12; r++) for (let i = 0; i < 6; i++) { x.globalAlpha = (r + i) % 3 ? 0.1 : 0.17; hati(x, i * 216 + (r % 2 ? 108 : 0), r * 178 + 60, (r + i) % 3 ? 30 : 44); x.fill(); } }
  x.restore();
}
const tanda = (x, H, C) => { x.textAlign = 'center'; x.textBaseline = 'middle'; const y = H > 1500 ? H - 176 : H - 68; x.font = F(46, 700); x.fillStyle = C.teks; x.fillText(SITUS, W / 2, y); }; // di atas batas tombol story
function kertas(x, a, b, w, h, r = 56, c = '#ffffff') { x.save(); x.shadowColor = 'rgba(30,10,70,.28)'; x.shadowBlur = 50; x.shadowOffsetY = 22; x.fillStyle = c; kotak(x, a, b, w, h, r); x.fill(); x.restore(); }
function pil(x, teks, cx, cy, bg, fg, n = 36) { x.font = F(n, 700); const w = x.measureText(teks).width + n * 1.6, h = n * 1.95; x.fillStyle = bg; kotak(x, cx - w / 2, cy - h / 2, w, h, h / 2); x.fill(); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(teks, cx, cy + n * 0.05); }
const tempel = (x, c, cx, bawah, lebar) => { if (!c) return 0; const h = (c.height * lebar) / c.width; x.drawImage(c, cx - lebar / 2, bawah - h, lebar, h); return h; };
/** coretan penutup buat pesan yang disembunyiin */
function coret(x, a, y, lebar, n, warna) { x.save(); x.strokeStyle = warna; x.lineCap = x.lineJoin = 'round'; x.lineWidth = 24; for (let i = 0; i < n; i++) { const w = lebar * [0.96, 0.82, 0.92, 0.58][i % 4], x0 = a + (lebar - w) / 2, cy = y + i * 84; x.beginPath(); x.moveTo(x0, cy); for (let k = 1; k <= 26; k++) x.lineTo(x0 + (w * k) / 26, cy + (k % 2 ? -15 : 15)); x.stroke(); } x.restore(); }
function bintang(x, cx, y, n, kosong) { for (let i = 0; i < 3; i++) { const R = i === 1 ? 84 : 68, px = cx + (i - 1) * 168, py = y + (i === 1 ? -20 : 0); x.save(); x.translate(px, py); x.rotate((i - 1) * 0.14); x.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? R * 0.52 : R, a = (k * PI) / 5 - PI / 2; x[k ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } x.closePath(); x.lineJoin = 'round'; x.lineWidth = 22; x.strokeStyle = x.fillStyle = i < n ? '#ffc22e' : kosong; x.stroke(); x.fill(); x.restore(); } }

// ---------- Isi tiap jenis. Balikin daftar kanvas (surat panjang bisa lebih dari satu) ----------
// o: { jenis, names:{pasangan,pengirim}, faces, … } + { warna, H, tutup }
async function gambar(o) {
  try { await Promise.all([document.fonts?.load('700 80px Fredoka'), document.fonts?.load('600 60px Fredoka')]); } catch {}
  const H = o.H, C = WARNA[o.warna] || WARNA.ungu, tinggi = H > 1500, atas = tinggi ? 250 : 70, bawah = tinggi ? H - 250 : H - 128, L = await import('./layar3d.js').catch(() => null), foto = (p, w, h) => L?.foto(p, w, h) ?? null;
  const baru = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
  const muka = async (x, cx, cy, r, siapa) => { const i = await load(o.faces?.[siapa], true); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, r + 10, 0, 7); x.fill(); x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); if (i) { const s = min(i.naturalWidth, i.naturalHeight); x.drawImage(i, (i.naturalWidth - s) / 2, (i.naturalHeight - s) / 2, s, s, cx - r, cy - r, r * 2, r * 2); } else { x.fillStyle = '#ffe9f2'; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.font = `${r * 1.2}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#333'; x.fillText(o.emoji?.[siapa] || '💜', cx, cy + r * 0.1); } x.restore(); };
  // foto 3D gagal (HP jadul): muka bulat berdua gantinya
  const berdua = async (x, pose, cx, garis, lebar, duduk) => { const f = await foto(pose, 1100, 900); if (f) { const k = lebar / f.width, kaki = duduk ? (f.height - f.alas) * k : 0; tempel(x, f, cx, garis + kaki, lebar); return f.height * k - kaki; } await muka(x, cx - 125, garis - 130, 112, 'pasangan'); await muka(x, cx + 125, garis - 130, 112, 'pengirim'); return 260; };

  if (o.jenis === 'pesan') {
    const [c, x] = baru(); latar(x, H, C, 'hati'); const lw = 920, lx = 80, pendek = o.teks.length < 90, lebarOrang = tinggi ? (pendek ? 800 : 660) : pendek ? 580 : 500, tOrang = lebarOrang * 0.72, ruang = bawah - atas - tOrang;
    const m = muat(x, o.teks, lw - 140, min(ruang - 260, 720), 84, 34), isi = o.tutup ? 4 * 84 : m.l.length * m.h, hk = max(420, isi + 300), y = atas + tOrang + max(0, (ruang - hk) / 2);
    kertas(x, lx, y, lw, hk); await berdua(x, 'duduk', W / 2, y, lebarOrang, true);
    const y1 = y + 132; pil(x, o.label || 'Pesan buat kamu', W / 2, y1 - 16, C.muda, C.aksen, 34); x.textAlign = 'center'; x.textBaseline = 'middle';
    if (o.tutup) { coret(x, lx + 70, y1 + 104, lw - 140, 3, C.muda); x.font = F(44, 700); x.fillStyle = C.aksen; x.fillText('Isinya rahasia, kepo yaa', W / 2, y1 + 104 + 3 * 84); }
    else { x.font = F(m.n, 600); x.fillStyle = '#2f1f55'; const y2 = y1 + 40, ruangTeks = y + hk - 104 - y2; m.l.forEach((t, i) => x.fillText(t, W / 2, y2 + (ruangTeks - isi) / 2 + m.h / 2 + i * m.h)); }
    x.font = F(42, 600); x.fillStyle = C.aksen; x.fillText(`dari ${o.dari}`, W / 2, y + hk - 66); tanda(x, H, C); return [c];
  }

  if (o.jenis === 'surat') {
    const K = KERTAS_SURAT[o.gaya?.kertas] || KERTAS_SURAT.klasik, T = TULISAN[o.gaya?.tulisan] || TULISAN.tangan, skala = T.z / 20.5, S = (n) => `${T.font === 'Caveat' ? 500 : 400} ${n * skala}px '${T.font}', Caveat, cursive`, SB = (n) => `700 ${n * skala}px '${T.font}', Caveat, cursive`;
    muatTulisan(o.gaya?.tulisan); try { await Promise.race([new Promise((ok) => setTimeout(ok, 2500)), (async () => { for (let i = 0; i < 12; i++) { const f = await document.fonts.load(S(40)); if (f.length) return; await new Promise((ok) => setTimeout(ok, 200)); } })()]); } catch {}
    const awal = o.teks.trim().split('\n')[0]; if (awal.length <= 40 && awal.toLowerCase().includes(String(o.buat).toLowerCase())) o = { ...o, teks: o.teks.trim().slice(awal.length) }; // sapaannya udah ada di judul kertas
    // tulisannya ditata dulu, baru dibagi per halaman
    const [, u] = baru(), lw = 920, lx = 80, lebar = lw - 150, tOrang = tinggi ? 330 : 270, tinggiKertas = bawah - atas - tOrang, tata = (k) => { u.font = S(k); const semua = baris(u, o.tutup ? '' : o.teks.trim(), lebar); return semua.filter((t, i) => t.trim() || (i && semua[i - 1].trim())); };
    let n = tinggi ? 44 : 42, rapi = tata(n); while (n > 34 && rapi.length * n * 1.42 > tinggiKertas - 366) { n -= 2; rapi = tata(n); } // sebisa mungkin muat satu gambar
    if (rapi.length * n * 1.42 > tinggiKertas - 366) { n = 42; rapi = tata(n); }
    const h = n * 1.42, hal = []; let sisa = [...rapi], pertama = true;
    do { const kap = Math.floor((tinggiKertas - (pertama ? 236 : 120) - 130) / h); hal.push(sisa.splice(0, max(4, kap))); while (sisa.length && !sisa[0].trim()) sisa.shift(); pertama = false; } while (sisa.length && hal.length < 9);
    const out = []; for (let p = 0; p < hal.length; p++) {
      const [c, x] = baru(); latar(x, H, C, 'hati'); const kepala = p === 0 ? 236 : 120, isi = o.tutup ? 5 * 84 : hal[p].length * h, hk = hal.length > 1 ? tinggiKertas : max(520, isi + kepala + 150), y = atas + tOrang + (tinggiKertas - hk) / 2;
      kertas(x, lx, y, lw, hk, 44, K[0]); x.save(); kotak(x, lx, y, lw, hk, 44); x.clip(); x.strokeStyle = K[3]; x.lineWidth = 3; for (let q = y + kepala + h - 8; q < y + hk - 96; q += h) { x.beginPath(); x.moveTo(lx + 60, q); x.lineTo(lx + lw - 60, q); x.stroke(); } x.restore(); await berdua(x, 'duduk', W / 2, y, tinggi ? 380 : 310, true);
      x.textAlign = 'left'; x.textBaseline = 'middle'; if (p === 0) { x.font = SB(66); x.fillStyle = K[2]; x.fillText(`Buat ${o.buat},`, lx + 75, y + 104, lw - 150); x.font = F(32, 600); x.fillStyle = K[1]; x.globalAlpha = .7; x.fillText(o.label || '', lx + 75, y + 174, lw - 150); x.globalAlpha = 1; }
      if (o.tutup) { coret(x, lx + 75, y + kepala + 50, lebar, 4, C.muda); x.textAlign = 'center'; x.font = F(44, 700); x.fillStyle = C.aksen; x.fillText('Isinya cuma buat kita berdua', W / 2, y + kepala + 50 + 4 * 84); x.textAlign = 'left'; }
      else { x.font = S(n); x.fillStyle = K[1]; hal[p].forEach((t, i) => x.fillText(t, lx + 75, y + kepala + h / 2 + i * h)); }
      x.font = SB(42); x.fillStyle = K[2]; if (p === hal.length - 1) { x.textAlign = 'right'; x.fillText(`dari ${o.dari}`, lx + lw - 75, y + hk - 56, 620); } if (hal.length > 1) { x.textAlign = 'left'; x.font = F(32, 700); x.fillStyle = K[1]; x.fillText(`${p + 1}/${hal.length}`, lx + 75, y + hk - 56); }
      tanda(x, H, C); out.push(c);
    } return out;
  }

  if (o.jenis === 'galeri') { // hasil Tebak Gambar: gambar-gambar kalian jadi foto polaroid
    const [c, x] = baru(); latar(x, H, C, 'hati'); let y = atas + (tinggi ? 50 : 30); x.textAlign = 'center'; x.textBaseline = 'middle'; pil(x, o.label, W / 2, y, 'rgba(255,255,255,.92)', C.aksen, 38); y += tinggi ? 122 : 104;
    x.font = F(tinggi ? 92 : 78, 700); x.fillStyle = C.teks; x.fillText(o.judul, W / 2, y, 960); y += tinggi ? 92 : 72; const n = o.gambar.length, kol = 3, brs = Math.ceil(n / kol), lh = (bawah - y - 20) / brs, pw = min(308, (lh - 46) / 1.42), ph = pw * 1.42;
    o.gambar.forEach((g, i) => { const cx = W / 2 + ((i % kol) - 1) * (pw + 34), cy = y + lh * (Math.floor(i / kol) + 0.5); x.save(); x.translate(cx, cy); x.rotate([-0.05, 0.03, 0.055, 0.045, -0.035, -0.05][i % 6]); kertas(x, -pw / 2, -ph / 2, pw, ph, 18); const gw = pw - 28, gh = ph - 28 - pw * 0.2; x.save(); kotak(x, -gw / 2, -ph / 2 + 14, gw, gh, 10); x.clip(); x.fillStyle = '#fffdf8'; x.fillRect(-gw / 2, -ph / 2 + 14, gw, gh); const k = max(gw / g.c.width, gh / g.c.height); x.drawImage(g.c, (-g.c.width * k) / 2, -ph / 2 + 14 + (gh - g.c.height * k) / 2, g.c.width * k, g.c.height * k); x.restore(); x.font = F(pw * 0.115, 700); x.fillStyle = C.aksen; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(g.w, 0, ph / 2 - pw * 0.115, gw); x.fillStyle = g.ok ? '#35b86f' : '#b7aecb'; x.beginPath(); x.arc(pw / 2 - 12, -ph / 2 + 12, pw * 0.1, 0, 7); x.fill(); x.font = F(pw * 0.12, 700); x.fillStyle = '#fff'; x.fillText(g.ok ? '✓' : '✕', pw / 2 - 12, -ph / 2 + 15); x.restore(); });
    tanda(x, H, C); return [c];
  }
  if (o.jenis === 'skor' || o.jenis === 'lencana') {
    const [c, x] = baru(); latar(x, H, C, 'sinar'); const lantai = bawah - (tinggi ? 40 : 10); let y = atas + 60; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (o.label) { pil(x, o.label, W / 2, y, 'rgba(255,255,255,.92)', C.aksen, 40); y += 118; }
    if (o.jenis === 'lencana') { const r = tinggi ? 170 : 130, cy = y + r - 26; x.save(); x.fillStyle = '#ff7f9f'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(W / 2 + s * 30, cy + r * 0.6); x.lineTo(W / 2 + s * (r * 0.95), cy + r * 1.75); x.lineTo(W / 2 + s * r * 0.5, cy + r * 1.55); x.lineTo(W / 2 + s * r * 0.2, cy + r * 1.8); x.fill(); } x.restore(); x.fillStyle = '#ffc22e'; x.beginPath(); for (let i = 0; i < 48; i++) { const a = (i / 48) * PI * 2, q = r * (i % 2 ? 1.08 : 1); x[i ? 'lineTo' : 'moveTo'](W / 2 + cos(a) * q, cy + sin(a) * q); } x.fill(); x.fillStyle = '#fff6da'; x.beginPath(); x.arc(W / 2, cy, r * 0.8, 0, 7); x.fill(); const i = await load(fxSrc(o.icon)); if (i) x.drawImage(i, W / 2 - r * 0.52, cy - r * 0.52, r * 1.04, r * 1.04); else { x.font = `${r}px sans-serif`; x.fillStyle = '#333'; x.fillText(o.icon, W / 2, cy + 8); } y = cy + r * 1.8 + 74; }
    const m = muat(x, o.judul, 940, tinggi ? 280 : 200, tinggi ? 124 : 100, 56, 1.06, 700); x.fillStyle = C.teks; m.l.forEach((t, i) => x.fillText(t, W / 2, y + m.h / 2 + i * m.h)); y += m.l.length * m.h + 26;
    if (o.bintang != null) { bintang(x, W / 2, y + 96, o.bintang, C.muda); y += 204; }
    if (o.skor) { const b = tinggi ? 150 : 116, tw = 640; kertas(x, W / 2 - tw / 2, y, tw, b + 50, 56); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = F(b, 700); x.fillStyle = C.aksen; x.fillText(`${o.skor[0]} – ${o.skor[1]}`, W / 2, y + (b + 50) / 2 + 6, tw - 60); y += b + 78; }
    if (o.ket) { const k = muat(x, o.ket, 880, 130, 44, 30, 1.25, 600); x.fillStyle = C.teks; k.l.slice(0, 3).forEach((t, i) => x.fillText(t, W / 2, y + k.h / 2 + i * k.h)); y += min(3, k.l.length) * k.h; }
    x.save(); x.globalAlpha = 0.32; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(W / 2, lantai - 6, 450, 56, 0, 0, 7); x.fill(); x.restore();
    const sisa = lantai - y - 30, f = await foto(o.pose || 'sorak', 1100, 900); if (f) tempel(x, f, W / 2, lantai + 14, min(800, (sisa * f.width) / f.height)); else await berdua(x, 'sorak', W / 2, lantai - 20, 500); tanda(x, H, C); return [c];
  }

  if (o.jenis === 'papan') {
    const [c, x] = baru(); latar(x, H, C, 'sinar'); x.textAlign = 'center'; x.textBaseline = 'middle'; let y = atas + 50; x.font = F(tinggi ? 96 : 80, 700); x.fillStyle = C.teks; x.fillText(o.judul, W / 2, y, 960); y += tinggi ? 100 : 78;
    const game = o.game.slice(0, tinggi ? 5 : 3), hk = 330 + game.length * 92 + 30, sisa = bawah - y - hk - 20, f = await foto(o.pose || 'peluk', 1100, 900), lb = f ? min(700, (sisa * f.width) / f.height) : 0, hf = f ? (f.height * lb) / f.width : 0; if (f && sisa > 150) { y += max(0, (sisa - hf) / 2); tempel(x, f, W / 2, y + hf + 8, lb); y += hf; } else y += max(20, sisa / 2);
    kertas(x, 80, y, 920, hk); x.fillStyle = C.aksen; x.font = F(150, 700); x.fillText(o.skor[0], 290, y + 128, 330); x.fillText(o.skor[1], 790, y + 128, 330); x.font = F(44, 700); x.fillStyle = '#2f1f55'; x.fillText(o.names.pasangan, 290, y + 242, 380); x.fillText(o.names.pengirim, 790, y + 242, 380); x.font = F(56, 700); x.fillStyle = '#b9a8d8'; x.fillText('–', W / 2, y + 128); y += 312;
    for (const g of game) { x.fillStyle = C.muda; kotak(x, 130, y, 820, 78, 39); x.fill(); const tot = max(1, g.a + g.b); x.textAlign = 'center'; x.font = F(38, 600); x.fillStyle = '#2f1f55'; x.fillText(g.nama, W / 2, y + 41, 480); x.font = F(44, 700); x.fillStyle = g.a >= g.b ? C.aksen : '#a08fc0'; x.textAlign = 'left'; x.fillText(g.a, 172, y + 41); x.textAlign = 'right'; x.fillStyle = g.b >= g.a ? C.aksen : '#a08fc0'; x.fillText(g.b, 908, y + 41); y += 92; } tanda(x, H, C); return [c];
  }

  // Deep Talk: pertanyaannya di kertas, kalian duduk di api unggun
  const [c, x] = baru(); latar(x, H, C, o.warna === 'malam' ? 'malam' : 'hati'); const f = await foto('api', 1200, 800), lb = tinggi ? 860 : 700, hf = f ? (f.height * lb) / f.width : 0, lantai = bawah - (tinggi ? 10 : 0); if (f) { x.save(); x.globalAlpha = 0.55; x.fillStyle = o.warna === 'malam' ? '#4c4096' : C.muda; x.beginPath(); x.ellipse(W / 2, lantai - 40, 480, 74, 0, 0, 7); x.fill(); x.restore(); tempel(x, f, W / 2, lantai, lb); } else await berdua(x, 'api', W / 2, lantai, 500);
  const ruang = lantai - (hf || 280) - atas - 40, m = muat(x, o.teks, 740, min(ruang - 190, 760), 74, 38), hk = max(360, m.l.length * m.h + 230), y = atas + max(0, (ruang - hk) / 2); kertas(x, 90, y, 900, hk); pil(x, o.topik || 'Deep Talk', W / 2, y + 86, C.muda, C.aksen, 36); x.fillStyle = '#2f1f55'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = F(m.n, 600); m.l.forEach((t, i) => x.fillText(t, W / 2, y + 152 + (hk - 152 - 60 - m.l.length * m.h) / 2 + m.h / 2 + i * m.h)); tanda(x, H, C); return [c];
}

// ---------- Teks buat WA / X / disalin ----------
function teks(o) {
  const ekor = `\n\n${SITUS}`; if (o.jenis === 'pesan') return o.tutup ? `Dapet pesan rahasia dari ${o.dari} 🤫${ekor}` : `“${o.teks}”\n— ${o.dari}${ekor}`; if (o.jenis === 'surat') return o.tutup ? `Dapet surat rahasia dari ${o.dari} 💌${ekor}` : `${o.teks.trim()}\n\n— ${o.dari}${ekor}`;
  if (o.jenis === 'talk') return `Kalian jawab apa?\n\n“${o.teks}”${ekor}`; if (o.jenis === 'papan') return `${o.judul} ${o.names.pasangan} ${o.skor[0]} – ${o.skor[1]} ${o.names.pengirim}${ekor}`;
  return `${o.judul}${o.skor ? ` ${o.skor[0]} – ${o.skor[1]}` : ''}${o.label ? ` (${o.label})` : ''}${ekor}`;
}

const IK = { kirim: '<path d="M12 15V4M7.5 8 12 3.6 16.5 8M5 12.5V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5.5"/>', simpan: '<path d="M12 4v11M7.5 11 12 15.4 16.5 11M5 19.5h14"/>', salin: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V7A2.5 2.5 0 0 0 13 4.5H7A2.5 2.5 0 0 0 4.5 7v6A2.5 2.5 0 0 0 7 15.5h1.5"/>', wa: '<path d="M4 20l1.2-4.1A8 8 0 1 1 8.4 19z"/><path d="M9 9.2c0 3 2.8 5.8 5.8 5.8l1-1.7-2-1.1-.9.9a5 5 0 0 1-2-2l.9-.9-1.1-2z" fill="currentColor" stroke="none"/>', x: '<path d="M5 5l14 14M19 5 5 19"/>', tw: '<path d="M17.6 3.5h3.1l-6.8 7.7 8 10.3h-6.3l-4.9-6.3-5.6 6.3H2l7.2-8.2L1.6 3.5H8l4.4 5.8zM16.5 19.7h1.7L7 5.2H5.200z" fill="currentColor" stroke="none"/>' };
const svg = (k) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IK[k]}</svg>`;

/**
 * Buka lembar berbagi. isi: satu objek atau beberapa pilihan [{ tab:'Skor', jenis:'skor', … }, { tab:'Pesan', jenis:'pesan', … }].
 * dasar: { names:{pasangan,pengirim}, faces:{…}, emoji:{…} }
 */
export async function lembarBagi(isi, dasar, { toast, sfx } = {}) {
  document.querySelector('.sh-ov')?.remove();
  const daftar = [].concat(isi), S = { i: 0, H: 1920, warna: null, tutup: false, hal: 0 }, el = document.createElement('div'); let hasil = [], giliran = 0; el.className = 'sh-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Bagikan');
  const kini = () => { const o = daftar[S.i]; return { ...dasar, ...o, H: S.H, warna: S.warna || DASAR[o.jenis], tutup: S.tutup && ['pesan', 'surat'].includes(o.jenis) }; };
  el.innerHTML = `<div class="sh-box">
    <div class="sh-atas"><b>Bagikan</b><button type="button" class="sh-x" data-sh="x" aria-label="Tutup">${svg('x')}</button></div>
    ${daftar.length > 1 ? `<div class="sh-tab" role="tablist">${daftar.map((d, i) => `<button type="button" role="tab" data-sh-tab="${i}">${esc(d.tab)}</button>`).join('')}</div>` : ''}
    <div class="sh-lihat"><img alt="Pratinjau gambar"><span class="sh-tunggu">Lagi motret kalian…</span><div class="sh-hal" hidden></div></div>
    <div class="sh-atur"><div class="sh-warna" role="group" aria-label="Warna">${Object.entries(WARNA).map(([k, v]) => `<button type="button" data-sh-warna="${k}" aria-label="${v.nama}" style="--a:${v.a};--b:${v.b}"></button>`).join('')}</div>
      <div class="sh-ukur" role="group" aria-label="Ukuran"><button type="button" data-sh-h="1920">Story</button><button type="button" data-sh-h="1350">Feed</button></div></div>
    <label class="sh-tutup"><span>Tutupin isinya</span><input type="checkbox" data-sh-tutup><i aria-hidden="true"></i></label>
    <div class="sh-aksi"></div></div>`;
  document.body.appendChild(el); document.body.classList.add('sh-buka'); setTimeout(() => el.classList.add('show'), 20); // bukan rAF: pas game dijeda, rAF ditahan
  const $ = (s) => el.querySelector(s), bersih = () => hasil.forEach((h) => URL.revokeObjectURL(h.url)), tutup = () => { giliran++; el.classList.remove('show'); document.body.classList.remove('sh-buka'); document.removeEventListener('keydown', esk); setTimeout(() => { el.remove(); bersih(); }, 260); }, esk = (e) => { if (e.key === 'Escape') tutup(); }; document.addEventListener('keydown', esk);
  const files = () => hasil.map((h) => h.file), bisa = () => { try { return Boolean(hasil.length && navigator.canShare?.({ files: files() })); } catch { return false; } };
  function tampil() {
    const h = hasil[S.hal]; if (h) $('.sh-lihat img').src = h.url; $('.sh-hal').hidden = hasil.length < 2; $('.sh-hal').innerHTML = hasil.map((_, i) => `<button type="button" data-sh-hal="${i}" class="${i === S.hal ? 'on' : ''}" aria-label="Halaman ${i + 1}"></button>`).join('');
    const b = bisa(), o = kini(); $('.sh-aksi').innerHTML = `${b ? `<button type="button" class="btn sh-utama" data-sh="kirim">${svg('kirim')}Bagikan${hasil.length > 1 ? ` ${hasil.length} gambar` : ''}</button>` : `<button type="button" class="btn sh-utama" data-sh="simpan">${svg('simpan')}Simpan gambar</button>`}
      <div class="sh-lain">${b ? `<button type="button" data-sh="simpan">${svg('simpan')}Simpan</button>` : ''}<a target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(teks(o))}" data-sh="wa">${svg('wa')}WhatsApp</a><a target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(teks(o).slice(0, 270))}" data-sh="tw">${svg('tw')}Post</a><button type="button" data-sh="salin">${svg('salin')}Salin teks</button></div>`;
  }
  async function buat() {
    const g = ++giliran, o = kini(); el.querySelectorAll('[data-sh-tab]').forEach((b) => { const on = +b.dataset.shTab === S.i; b.setAttribute('aria-selected', on); }); el.querySelectorAll('[data-sh-warna]').forEach((b) => b.classList.toggle('on', b.dataset.shWarna === o.warna)); el.querySelectorAll('[data-sh-h]').forEach((b) => b.classList.toggle('on', +b.dataset.shH === S.H)); $('.sh-tutup').hidden = !['pesan', 'surat'].includes(daftar[S.i].jenis); $('.sh-lihat').classList.add('muat'); $('.sh-lihat').style.setProperty('--r', 1080 / S.H); if (!hasil.length) $('.sh-aksi').innerHTML = '';
    let cs = null; try { cs = await gambar(o); } catch (e) { console.warn('gambar gagal', e); } if (g !== giliran) return;
    const bl = cs ? await Promise.all(cs.map((c) => new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.93)))) : []; if (g !== giliran) return; if (!bl.length || bl.some((b) => !b)) { $('.sh-tunggu').textContent = 'Gambarnya gagal dibikin, coba lagi ya'; return; }
    bersih(); const id = Date.now(); hasil = bl.map((b, i) => ({ url: URL.createObjectURL(b), file: new File([b], `lovequest-${o.jenis}-${id}${bl.length > 1 ? `-${i + 1}` : ''}.jpg`, { type: 'image/jpeg' }) })); S.hal = 0; $('.sh-lihat').classList.remove('muat'); tampil();
  }
  el.addEventListener('click', async (e) => {
    if (e.target === el) { tutup(); return; } const t = e.target.closest('[data-sh],[data-sh-tab],[data-sh-warna],[data-sh-h],[data-sh-hal]'); if (!t) return; const d = t.dataset; if (d.sh !== 'kirim') sfx?.('click');
    if (d.shTab != null) { S.i = +d.shTab; S.warna = null; buat(); } else if (d.shWarna) { S.warna = d.shWarna; buat(); } else if (d.shH) { S.H = +d.shH; buat(); } else if (d.shHal != null) { S.hal = +d.shHal; tampil(); }
    else if (d.sh === 'x') tutup(); else if (d.sh === 'kirim') { try { await navigator.share({ files: files() }); toast?.('Asik, udah dibagiin!'); } catch (err) { if (err?.name !== 'AbortError') toast?.('Nggak bisa dibagiin dari sini, simpen dulu gambarnya ya'); } }
    else if (d.sh === 'simpan') { hasil.forEach((h, i) => setTimeout(() => { const a = document.createElement('a'); a.href = h.url; a.download = h.file.name; document.body.appendChild(a); a.click(); a.remove(); }, i * 350)); toast?.(hasil.length > 1 ? `${hasil.length} gambar disimpen` : 'Gambarnya disimpen'); }
    else if (d.sh === 'salin') toast?.((await salin(teks(kini()))) ? 'Teksnya udah disalin' : 'Nggak bisa nyalin di browser ini');
  });
  $('[data-sh-tutup]').addEventListener('change', (e) => { S.tutup = e.target.checked; sfx?.('click'); buat(); });
  await buat(); return { tutup };
}
export const _gambar = gambar; // dipakai tes
