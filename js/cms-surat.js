// Lembar "Gaya surat" di CMS: siap pakai / kertas / amplop / tulisan / stiker / foto / kejutan. Hasilnya langsung keliatan di atasnya.
import { pasangLembar, kepalaLembar, tutupLembar } from './cms-lembar.js';
import { GAYA, KERTAS, AMPLOP, SEGEL, TULISAN, STIKER, BINGKAI, EFEK, gayaSurat, kertasHtml, amplopKecil, muatTulisan } from './surat.js';
import { esc } from './util.js';
import { ikon } from './ikon.js';

const CONTOH_RAHASIA = ['Voucher peluk, berlaku seumur hidup', 'Voucher jajan bebas, klaimnya ke aku', 'Weekend ini kita jalan. Kamu yang milih tempatnya', 'Coba cek tas kamu'];
const NAMA_AMPLOP = { ungu: 'Ungu', biru: 'Biru', hijau: 'Hijau', kuning: 'Kuning', merah: 'Merah', krem: 'Krem', cokelat: 'Cokelat', malam: 'Malam' }, NAMA_SEGEL = { hati: 'Hati', bintang: 'Bintang', mahkota: 'Mahkota', bulan: 'Bulan', tapak: 'Tapak', inisial: 'Inisial' };
const kertasKecil = (k) => `<span class="gy-kertas"><span class="k-${k}"><i class="lt-hias"></i><b>Hai</b><u></u><u></u><u></u></span></span>`;
export const namaGaya = (g) => GAYA.find(([, x]) => Object.entries(x).every(([k, v]) => g[k] === v))?.[0] || KERTAS[g.kertas];
/** kartu kecil di bawah kotak suratnya */
export const gayaRingkas = (wi, semua, nama, dari) => { const g = gayaSurat(wi, semua); return `<button type="button" class="srt-gaya" data-gaya-surat>${kertasKecil(g.kertas)}${amplopKecil(g, nama, dari)}<span><b>Gaya: ${esc(namaGaya(g))}</b><small>${g.rahasia ? 'Ada pesan rahasianya' : 'Kertas, amplop, foto, pesan rahasia'}</small></span><em>Atur</em></button>`; };

/** ctx: { wi, isi, nama, dari, foto, semua() → suratGaya, simpan(bagian), unggah(file) → Promise<url>, coba(mundur) } */
export function aturGaya(ctx, buka = 'Siap pakai') {
  const { wi, nama, dari } = ctx, TAB = ['Siap pakai', 'Kertas', 'Amplop', 'Tulisan', 'Stiker', 'Foto', 'Kejutan']; let tab = buka, sibuk = false;
  const g = () => gayaSurat(wi, ctx.semua()), tekan = (on) => `aria-pressed="${on}"`;
  const OPSI = {
    'Siap pakai': (x) => `<div class="gy-kotak">${GAYA.map(([n, v], i) => `<button type="button" data-gy-siap="${i}" ${tekan(Object.entries(v).every(([k, y]) => x[k] === y))}><span class="gy-dua">${kertasKecil(v.kertas)}${amplopKecil(v, nama, dari)}</span>${n}</button>`).join('')}</div>`,
    Kertas: (x) => `<div class="gy-kotak tiga">${Object.entries(KERTAS).map(([k, n]) => `<button type="button" data-gy="kertas:${k}" ${tekan(x.kertas === k)}>${kertasKecil(k)}${n}</button>`).join('')}</div>`,
    Amplop: (x) => `<h4>Warnanya</h4><div class="gy-warna">${Object.entries(AMPLOP).map(([k, [a, b]]) => `<button type="button" data-gy="amplop:${k}" ${tekan(x.amplop === k)} aria-label="${NAMA_AMPLOP[k]}" style="background:linear-gradient(${b} 48%,${a} 48%)">${x.amplop === k ? ikon('check', '') : ''}</button>`).join('')}</div><h4>Segelnya</h4><div class="gy-kotak tiga">${Object.keys(SEGEL).map((k) => `<button type="button" data-gy="segel:${k}" ${tekan(x.segel === k)}>${amplopKecil({ ...x, segel: k }, nama, dari)}${NAMA_SEGEL[k]}</button>`).join('')}</div>`,
    Tulisan: (x) => `<div class="gy-tulisan">${Object.entries(TULISAN).map(([k, t]) => `<button type="button" data-gy="tulisan:${k}" ${tekan(x.tulisan === k)}><span style="font-family:'${t.font}',cursive;font-size:${t.z * 1.15}px">Hai ${esc(nama)}, kangen nggak?</span><small>${t.nama}</small></button>`).join('')}</div>`,
    Stiker: (x) => `<div class="gy-kotak tiga"><button type="button" data-gy="stiker:" ${tekan(!x.stiker)}><span class="gy-kosong">${ikon('prohibit', '')}</span>Tanpa stiker</button>${Object.entries(STIKER).map(([k, n]) => `<button type="button" data-gy="stiker:${k}" ${tekan(x.stiker === k)}><img src="/img/stiker/${k}.webp" alt="" loading="lazy">${n}</button>`).join('')}</div>`,
    Foto: (x) => `<div class="gy-foto"><i style="${x.foto || ctx.foto() ? `background-image:url('${esc(x.foto || ctx.foto())}')` : ''}">${x.foto || ctx.foto() ? '' : ikon('image', '')}</i><div><b>${x.foto ? 'Foto khusus surat ini' : ctx.foto() ? 'Pakai foto berdua kalian' : 'Belum ada fotonya'}</b><small>${x.foto ? 'Cuma muncul di surat ini' : 'Bisa dikasih foto lain, khusus surat ini'}</small><div class="row"><label class="btn small-btn file-btn ${x.foto ? 'ghost' : ''}">${ikon('camera', '')}${sibuk ? 'Lagi upload…' : x.foto ? 'Ganti' : 'Pilih foto'}<input type="file" accept="image/*" data-gy-foto ${sibuk ? 'disabled' : ''}></label>${x.foto ? '<button type="button" class="link-btn" data-gy-hapus>Hapus</button>' : ''}</div></div></div>
      <h4>Bingkainya</h4><div class="gy-pil">${Object.entries(BINGKAI).map(([k, n]) => `<button type="button" data-gy="bingkai:${k}" ${tekan(x.bingkai === k)}>${n}</button>`).join('')}</div>`,
    Kejutan: (x) => `<h4>Pesan rahasia</h4><p class="muted small">Ada di bawah surat, ketutup. ${esc(nama)} harus gosok dulu buat baca.</p><textarea rows="2" maxlength="160" data-gy-rahasia placeholder="contoh: ${CONTOH_RAHASIA[0]}">${esc(ctx.semua()?.[wi]?.rahasia || '')}</textarea><div class="gy-pil">${CONTOH_RAHASIA.map((t) => `<button type="button" data-gy-isi="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <h4>Yang jatuh pas dibuka</h4><div class="gy-pil">${Object.entries(EFEK).map(([k, n]) => `<button type="button" data-gy="efek:${k}" ${tekan(x.efek === k)}>${n}</button>`).join('')}</div>`,
  };
  const d = () => document.querySelector('#lembar');
  const lihat = () => {
    const x = g(), el = d().querySelector('.gy-lihat'), bawah = tab === 'Stiker' || tab === 'Kejutan';
    el.classList.toggle('amplop', tab === 'Amplop');
    el.innerHTML = tab === 'Amplop' ? amplopKecil(x, nama, dari) : `<div class="gy-skala">${kertasHtml({ isi: ctx.isi(), nama, dari, foto: ctx.foto(), gaya: x, no: `Surat ${wi + 1}`, tandai: ctx.tandai })}</div>`;
    el.scrollTop = bawah ? el.scrollHeight : tab === 'Tulisan' ? 210 : 0; el.querySelectorAll('img').forEach((i) => i.addEventListener('load', () => { if (bawah) el.scrollTop = el.scrollHeight; }, { once: true }));
  };
  const opsi = (atas) => { const el = d().querySelector('.gy-opsi'), y = el.scrollTop; el.innerHTML = OPSI[tab](g()); el.scrollTop = atas ? 0 : y; };
  const pasang = (v) => { ctx.simpan(v); opsi(); lihat(); };
  pasangLembar(`<div class="lbr-isi gaya" tabindex="-1" autofocus>${kepalaLembar(`Gaya surat ${wi + 1}`)}<div class="gy-lihat" aria-hidden="true"></div>
    <div class="lbr-kat" role="tablist">${TAB.map((t) => `<button type="button" role="tab" data-gy-tab="${t}" aria-selected="${t === tab}">${t}</button>`).join('')}</div><div class="gy-opsi"></div>
    <footer class="lbr-bawah dua"><button type="button" class="btn ghost" data-gy-coba>${ikon('eye', '')}Coba buka</button><button type="button" class="btn" data-x>Selesai</button></footer></div>`, (e) => {
    const b = (x) => e.target.closest(`[data-gy${x}]`);
    if (b('-tab')) { tab = b('-tab').dataset.gyTab; if (tab === 'Tulisan') muatTulisan(...Object.keys(TULISAN)); d().querySelectorAll('[data-gy-tab]').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.gyTab === tab))); b('-tab').scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); opsi(true); lihat(); }
    else if (b('-siap')) pasang({ ...GAYA[+b('-siap').dataset.gySiap][1] });
    else if (b('-hapus')) pasang({ foto: null });
    else if (b('-isi')) pasang({ rahasia: b('-isi').dataset.gyIsi });
    else if (b('-coba')) ctx.coba(() => aturGaya(ctx, tab));
    else if (b('')) { const [k, v] = b('').dataset.gy.split(':'); pasang({ [k]: v }); }
  });
  const el = d();
  el.oninput = (e) => { if (e.target.matches('[data-gy-rahasia]')) { ctx.simpan({ rahasia: e.target.value }); clearTimeout(el._t); el._t = setTimeout(() => el.open && d().querySelector('.gy-lihat') && lihat(), 350); } };
  el.onchange = async (e) => {
    const f = e.target.matches('[data-gy-foto]') && e.target.files[0]; if (!f) return;
    sibuk = true; opsi(); const url = await ctx.unggah(f).catch(() => null); sibuk = false; if (!el.querySelector('.gy-opsi')) { if (url) ctx.simpan({ foto: url }); return; }
    if (url) pasang({ foto: url, ...(g().bingkai === 'tanpa' ? { bingkai: 'polaroid' } : {}) }); else opsi();
  };
  if (tab === 'Tulisan') muatTulisan(...Object.keys(TULISAN)); opsi(true); lihat();
}
export { tutupLembar };
