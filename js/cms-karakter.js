// Karakter di CMS: yang bikin game ini cowok atau cewek, terus hewan & warna baju dua-duanya. Kesimpen di isi CMS: siapa + rupa (js/rupa.js).
import { HEWAN, WARNA, COWOK, CEWEK } from './rupa.js';
import { esc } from './util.js';
import { ikon } from './ikon.js';

const SAH = (r) => Boolean(r && HEWAN[r.h]?.g === 0 && WARNA[r.w]);
export const gambarKarakter = (r) => `/img/cms/${r.h}-${r.w}.webp`;
/** karakter dua-duanya sesuai isi CMS (yang belum dipilih: cowok beruang biru, cewek kelinci ungu) */
export function rupaCms(c) {
  const [dia, aku] = c?.siapa === 'cewek' ? [COWOK, CEWEK] : [CEWEK, COWOK];
  return { pasangan: SAH(c?.rupa?.pasangan) ? c.rupa.pasangan : dia, pengirim: SAH(c?.rupa?.pengirim) ? c.rupa.pengirim : aku };
}
/** ganti cowok/cewek: karakternya ikut ketuker */
export function pilihSiapa(c, siapa) {
  const r = rupaCms(c), tukar = (c.siapa === 'cewek') !== (siapa === 'cewek');
  c.siapa = siapa; c.rupa = { v: Date.now(), pasangan: { ...(tukar ? r.pengirim : r.pasangan) }, pengirim: { ...(tukar ? r.pasangan : r.pengirim) } };
}
const kartuSiapa = (siapa, on) => `<button type="button" class="sp ${siapa}" data-siapa="${siapa}" aria-pressed="${on}"><span class="kar"><img src="${gambarKarakter(siapa === 'cewek' ? CEWEK : COWOK)}" alt=""><i class="senyum"></i></span><b>${siapa === 'cewek' ? 'Aku ceweknya' : 'Aku cowoknya'}</b></button>`;
export const siapaHtml = (c) => `<div class="sp-dua" role="group" aria-label="Kamu yang mana?">${['cowok', 'cewek'].map((s) => kartuSiapa(s, c?.siapa === s)).join('')}</div>`;

/**
 * Editor karakternya di `host`. ctx: { isi(), hewan: ['kelinci', …], nama(role), karakter(role) → html, berubah(), siapa: boleh ganti cowok/cewek di sini }
 */
export function pasangKarakter(host, ctx) {
  let role = 'pengirim';
  const gambar = () => {
    const c = ctx.isi(), R = rupaCms(c), r = R[role], lain = role === 'pasangan' ? 'pengirim' : 'pasangan';
    host.innerHTML = `${ctx.siapa === false ? '' : siapaHtml(c)}
      <div class="ck">
        <div class="ck-tab" role="tablist">${['pengirim', 'pasangan'].map((x) => `<button type="button" role="tab" data-ck-role="${x}" aria-selected="${x === role}"><span class="kar">${ctx.karakter(x)}</span><b>${x === 'pengirim' ? 'Kamu' : esc(ctx.nama(x))}</b></button>`).join('')}</div>
        <div class="ck-isi"><div class="ck-hewan" role="group" aria-label="Hewannya">${ctx.hewan.map((h) => `<button type="button" data-ck-h="${h}" aria-pressed="${h === r.h}"><i style="background-image:url(${gambarKarakter({ h, w: r.w })})"></i>${HEWAN[h].n}</button>`).join('')}</div>
        <div class="ck-warna" role="group" aria-label="Warna bajunya">${Object.entries(WARNA).map(([w, v]) => `<button type="button" data-ck-w="${w}" style="--w:${v.c[0]}" aria-pressed="${w === r.w}" aria-label="${v.n}${w === R[lain].w ? `, dipakai ${esc(ctx.nama(lain))}` : ''}" ${w === R[lain].w ? 'disabled' : ''}>${w === r.w ? ikon('check', '') : ''}</button>`).join('')}</div></div>
      </div>
      <p class="muted small">Karakter lain kayak Rubah, Harimau, sampai Naga dibuka di dalam game.</p>`;
  };
  host.onclick = (e) => {
    const c = ctx.isi(), b = (x) => e.target.closest(`[data-${x}]`), pasang = (v) => { const R = rupaCms(c); c.rupa = { v: Date.now(), pasangan: { ...R.pasangan }, pengirim: { ...R.pengirim }, [role]: { ...R[role], ...v } }; gambar(); ctx.berubah(); };
    if (b('siapa')) { pilihSiapa(c, b('siapa').dataset.siapa); gambar(); ctx.berubah(); }
    else if (b('ck-role')) { role = b('ck-role').dataset.ckRole; gambar(); }
    else if (b('ck-h')) pasang({ h: b('ck-h').dataset.ckH });
    else if (b('ck-w')) pasang({ w: b('ck-w').dataset.ckW });
  };
  gambar(); return gambar;
}
