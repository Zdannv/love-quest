// Layar "Ganti karakter": pilih jenis hewan & warna baju, langsung kelihatan di panggung 3D bareng pasangannya.
// Pilihannya dipakai di semua game & layar, dan ikut kelihatan di HP pasangan (js/rupa.js, disimpan lewat js/pet.js).
import { HEWAN, WARNA, rupaBerdua } from './rupa.js';
import { CHARACTERS } from './themes.js';
import { getNames, getFace, getChars } from './personal.js';
import { esc } from './util.js';
import { ikon } from './ikon.js';
import { GRADE } from './grade.js';
import { harga, terbuka, bisaUang, rupiah, segarkanMilik, sisaBonus } from './etalase.js';
import { bukaBeli, bukaKoin, bukaPaket, pil } from './belanja.js';
import { paketku } from './paket.js';
import { isiDompet } from './pet.js';

/** role = karakter siapa yang diganti. selesai(rupa | null) dipanggil pas ditutup. */
export function bukaKarakter({ role, sfx, toast, selesai, coba, foto = null }) { // foto = buka lembar ganti foto muka (cuma pasangan, di game yang pakai PIN)
  const awal = rupaBerdua(), lain = role === 'pasangan' ? 'pengirim' : 'pasangan', dia = awal[lain], nama = getNames(), face = getFace(role), emo = () => (face ? getChars()[role].emoji : CHARACTERS[HEWAN[r.h].c].emoji);
  let r = { ...awal[role], ...(HEWAN[coba] ? { h: coba } : {}) }, P = null, L = null, mati = false, antre = 0, koin = null;
  const gratisan = paketku() === 'free', punya = (h) => h === awal[role].h || terbuka(`k:${h}`); // yang lagi dipakai selalu boleh
  const el = document.createElement('div'); el.className = 'kr'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Ganti karakter');
  el.innerHTML = `
    <div class="kr-kotak">
      <div class="kr-atas"><div class="kr-view" aria-hidden="true"></div><h2>Ganti karakter</h2><button type="button" class="kr-koin" data-kr-koin hidden></button><div class="kr-nm" aria-live="polite"></div>${foto ? `<button type="button" class="kr-foto" data-kr-foto>${ikon('camera', '')}Ganti foto</button>` : ''}<button type="button" class="kr-x" data-kr-x aria-label="Tutup"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="kr-isi">
        ${GRADE.map((G, g) => `<h3 class="kr-gr" id="kr-g${g}" style="--g:${G.c}"><span>${G.n}</span><small data-kr-hg="${g}"></small></h3><div class="kr-hewan" role="group" aria-labelledby="kr-g${g}">${Object.entries(HEWAN).filter(([, v]) => v.g === g).map(([h, v]) => `<button type="button" data-kr-h="${h}"><span class="kr-pt"><i>${CHARACTERS[v.c].emoji}</i><canvas width="144" height="136"></canvas><u aria-hidden="true">🔒</u></span><b>${v.n}</b></button>`).join('')}</div>`).join('')}
        <h3 id="kr-t2">Warnanya</h3>
        <div class="kr-warna" role="group" aria-labelledby="kr-t2">${Object.entries(WARNA).map(([w, v]) => `<button type="button" data-kr-w="${w}" style="--w:${v.c[0]}" aria-label="${v.n}${w === dia.w ? `, dipakai ${esc(nama[lain])}` : ''}" ${w === dia.w ? 'class="dia"' : ''}><i></i>${w === dia.w ? `<em>${getFace(lain) ? `<img src="${esc(getFace(lain))}" alt="">` : getChars()[lain].emoji}</em>` : ''}</button>`).join('')}</div>
      </div>
      <div class="kr-kaki"></div>
    </div>`;
  // Tombol bawah ngikut yang lagi dicoba: punya → Pakai, belum → harganya
  const kaki = () => {
    const id = `k:${r.h}`, ok = punya(r.h), h = harga(id), v = HEWAN[r.h];
    el.querySelector('.kr-nm').innerHTML = `${pil(v.g)}<b>${v.n}</b>`;
    el.querySelector('.kr-kaki').innerHTML = ok ? '<button type="button" class="btn" data-kr-ok>Pakai</button>' : gratisan ? `<button type="button" class="btn" data-kr-beli>Buka ${v.n}</button>` : `<button type="button" class="btn" data-kr-beli>Buka ${v.n} · ${sisaBonus('k') && v.g === 3 ? 'gratis' : h.koin ? `${h.koin} 🪙` : bisaUang() ? rupiah(h.rp) : 'segera'}</button>`;
    el.querySelectorAll('[data-kr-h]').forEach((b) => { const k = !punya(b.dataset.krH); b.classList.toggle('kunci', k); b.setAttribute('aria-label', `${HEWAN[b.dataset.krH].n}${k ? ', masih dikunci' : ''}`); });
    el.querySelectorAll('[data-kr-hg]').forEach((s) => { const g = +s.dataset.krHg, list = Object.keys(HEWAN).filter((x) => HEWAN[x].g === g), hp = harga(`k:${list[0]}`); s.textContent = !gratisan && list.some((x) => !punya(x)) ? [hp.koin ? `${hp.koin} 🪙` : '', bisaUang() && hp.rp ? rupiah(hp.rp) : ''].filter(Boolean).join(' atau ') : ''; });
    const c = el.querySelector('.kr-koin'); c.hidden = koin === null || gratisan; if (koin !== null) { c.innerHTML = `<i>🪙</i><b>${koin}</b><u aria-hidden="true">+</u>`; c.setAttribute('aria-label', `Koin kalian ${koin}, tap buat tambah`); }
  };
  const dompet = () => isiDompet().then((n) => { koin = n; if (!mati) kaki(); }).catch(() => {});
  const berubah = () => { if (!mati) kaki(); };
  const tandai = () => { kaki();  el.querySelectorAll('[data-kr-h]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.krH === r.h)); el.querySelectorAll('[data-kr-w]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.krW === r.w)); };
  // Foto kecil tiap hewan, digambar satu-satu biar HP-nya nggak kaget
  const gambar = async (jeda) => {
    const ke = ++antre, w = r.w, urut = [...el.querySelectorAll('[data-kr-h]')].sort((a, b) => (b.dataset.krH === r.h) - (a.dataset.krH === r.h));
    await new Promise((ok) => setTimeout(ok, jeda));
    for (const b of urut) { if (mati || ke !== antre || !L) return; try { await L.potret(b.querySelector('canvas'), { rupa: { h: b.dataset.krH, w }, face, emoji: CHARACTERS[HEWAN[b.dataset.krH].c].emoji }); b.classList.add('jadi'); } catch { return; } await new Promise((ok) => setTimeout(ok, 24)); }
  };
  const tutup = (hasil) => { if (mati) return; mati = true; document.removeEventListener('keydown', esc_); document.removeEventListener('lq:milik', berubah); document.removeEventListener('lq-koin', dompet); P?.destroy(); el.classList.remove('on'); setTimeout(() => el.remove(), 260); selesai(hasil); };
  const esc_ = (e) => { if (e.key === 'Escape' && !document.querySelector('.bl')) tutup(null); };
  const ganti = (baru, jenis) => { if (baru.h === r.h && baru.w === r.w) return; r = baru; tandai(); sfx(jenis === 'w' ? 'pop' : 'boing'); P?.ganti(r, emo()); if (jenis === 'w') gambar(260); };
  el.addEventListener('click', (e) => {
    const h = e.target.closest('[data-kr-h]'), w = e.target.closest('[data-kr-w]');
    if (h) ganti({ ...r, h: h.dataset.krH }, 'h');
    else if (w && w.dataset.krW === dia.w) { sfx('bad'); toast(`Warna itu lagi dipakai ${nama[lain]}`); }
    else if (w) ganti({ ...r, w: w.dataset.krW }, 'w');
    else if (e.target.closest('[data-kr-foto]')) { sfx('click'); foto(); }
    else if (e.target.closest('[data-kr-koin]')) { sfx('click'); bukaKoin(); }
    else if (e.target.closest('[data-kr-beli]')) { sfx('click'); if (gratisan) bukaPaket({ fitur: 'karakter' }); else bukaBeli(`k:${r.h}`, { beres: () => { kaki(); P?.sorak?.(); } }); }
    else if (e.target.closest('[data-kr-ok]')) { const beda = r.h !== awal[role].h || r.w !== awal[role].w; sfx(beda ? 'win' : 'click'); tutup(beda ? r : null); }
    else if (e.target.closest('[data-kr-x]') || e.target === el) { sfx('click'); tutup(null); }
  });
  document.addEventListener('keydown', esc_); document.addEventListener('lq:milik', berubah); document.addEventListener('lq-koin', dompet); segarkanMilik(); dompet();
  tandai(); document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
  import('./layar3d.js').then(async (m) => {
    if (mati) return; const p = await m.ruangGanti(el.querySelector('.kr-view'), { role, rupa: r }); if (mati) { p.destroy(); return; }
    P = p; L = m; if (r.h !== awal[role].h || r.w !== awal[role].w) P.ganti(r, emo()); gambar(60);
  }).catch((e) => console.warn('panggung karakter nggak bisa', e));
}
