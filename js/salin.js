// Nyalin teks: satu cara buat semua tombol "Salin" (game, CMS, halaman bayar, owner).
import { ikon } from './ikon.js';

/** true = kesalin. Cara lama dipakai kalau browsernya (Instagram, TikTok, dll) nggak ngasih izin clipboard */
export async function salin(teks) {
  try { await navigator.clipboard.writeText(teks); return true; } catch { /* coba cara lama */ }
  const t = document.createElement('textarea'); t.value = teks; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'; document.body.appendChild(t); t.select(); t.setSelectionRange(0, teks.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch { /* ya udah */ } t.remove(); return ok;
}

/** salin sambil tombolnya berubah jadi "Disalin" sebentar. sumber = elemen yang teksnya disorot kalau nyalinnya gagal */
export async function salinTombol(btn, teks, sumber = null) {
  const ok = await salin(teks);
  btn.dataset.asli ??= btn.innerHTML; clearTimeout(btn._salin); btn.classList.toggle('kesalin', ok);
  btn.innerHTML = ok ? `${ikon('check', '')}Disalin` : 'Tahan teksnya';
  if (!ok && sumber) { const r = document.createRange(); r.selectNodeContents(sumber); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  btn._salin = setTimeout(() => { btn.innerHTML = btn.dataset.asli; btn.classList.remove('kesalin'); }, 2200);
  return ok;
}
