// Halaman /bayar: pilih paket. Gratis → akun & game langsung jadi. Normal / Premium → bayar di Midtrans → balik ke sini → login CMS muncul.
// Kode rahasia pesanan disimpen di HP ini aja, jadi cuma yang bayar yang bisa ambil login-nya.
import { CONFIG } from './config.js';
import { esc } from './util.js';
import { loadSite } from './site.js';
import { track as trackEvent } from './track.js';
import { initPixel, px, pxIds, offerData } from './pixel.js';
import { hargaPaket, isiPaketList, offerTotal } from './offer.js';
import { ISI } from './paket.js';
import { ikon } from './ikon.js';
import { salinTombol } from './salin.js';
import { siapaHtml, rupaCms, gambarKarakter } from './cms-karakter.js';

const $ = (s) => document.querySelector(s);
document.querySelectorAll('[data-ikon]').forEach((el) => el.insertAdjacentHTML('afterbegin', ikon(el.dataset.ikon, '')));
const { url, anonKey } = CONFIG.cloud;
const FN = `${url.replace(/\/$/, '')}/functions/v1/${CONFIG.checkout?.fn || 'checkout'}`;
const KEY = (id) => `lq-order-${id}`;
const rupiah = (n) => `Rp${n.toLocaleString('id-ID')}`;
await loadSite();
initPixel();
const PRICE = { free: 0, normal: hargaPaket('normal'), custom: hargaPaket('custom') };
const wa = (t) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(t)}`;

async function call(body) {
  const res = await fetch(FN, { method: 'POST', headers: { apikey: anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw Object.assign(new Error(data.error || `Error ${res.status}`), { punya: data.punya });
  return data;
}
const show = (id) => ['#pay-form', '#pay-wait', '#pay-done', '#pay-fail'].forEach((s) => ($(s).hidden = s !== id));

// ---------- Formulir ----------
const params = new URLSearchParams(location.search);
let plan = { gratis: 'free', normal: 'normal' }[params.get('paket')] || 'custom';
let promo = null; // { code, discount, final } kalau kode promo berlaku

// ---------- Kode promo ----------
async function checkPromo(code, quiet = false) {
  const msg = $('#pay-promo-msg');
  code = String(code || '').trim().toUpperCase();
  if (!code) { promo = null; msg.hidden = true; renderAmount(); return; }
  try {
    const r = await fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/promo_check`, { method: 'POST', headers: { apikey: anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_code: code, p_plan: plan }) }).then((x) => x.json());
    promo = r.ok ? { code: r.code, discount: r.discount, final: r.final } : null;
    msg.hidden = quiet && !r.ok;
    msg.innerHTML = ikon(r.ok ? 'check-circle' : 'x-circle', '') + esc(r.ok ? `${r.code}: ${r.message}` : r.message || 'Kode promo nggak berlaku');
    msg.className = `pay-promo-msg ${r.ok ? 'ok' : 'bad'}`;
  } catch { promo = null; msg.hidden = false; msg.textContent = 'Nggak bisa ngecek kode sekarang, coba lagi ya'; msg.className = 'pay-promo-msg bad'; }
  renderAmount();
}
function renderAmount() {
  const full = PRICE[plan];
  $('#pay-amt').innerHTML = promo ? `<s>${rupiah(full)}</s> ${rupiah(promo.final)}` : rupiah(full);
}
function renderPlans() {
  $('#pay-plans').innerHTML = ['free', 'normal', 'custom'].map((p) => `<label class="pay-plan ${p === plan ? 'on' : ''}"><input type="radio" name="paket" value="${p}" ${p === plan ? 'checked' : ''}>
      <span class="pp-atas"><b>${ISI[p].nama}</b><span>${offerTotal(p) > PRICE[p] ? `<s>${rupiah(offerTotal(p))}</s> ` : ''}<strong>${p === 'free' ? 'Rp0' : rupiah(PRICE[p])}</strong></span></span>${p === plan ? isiPaketList(p) : ''}</label>`).join('');
  const gratis = plan === 'free';
  $('#pay-sandi').hidden = !gratis; $('#pay-pass').required = gratis; $('#pay-pengirim').required = $('#pay-pasangan').required = gratis;
  $('#pay-cara').hidden = gratis; $('#pay-promo-toggle').hidden = gratis || !$('#pay-promo').hidden; $('#pay-promo').classList.toggle('sembunyi', gratis); $('#pay-promo-msg').classList.toggle('sembunyi', gratis);
  tombol();
}
const tombol = () => { $('#pay-go').innerHTML = plan === 'free' ? 'Bikin game gratis' : 'Bayar <span id="pay-amt"></span>'; if (plan !== 'free') renderAmount(); };
$('#pay-plans').addEventListener('change', (e) => {
  plan = e.target.value; renderPlans(); $(`#pay-plans input[value="${plan}"]`).focus({ preventScroll: true });
  if (plan !== 'free') { px('InitiateCheckout', { ...offerData(PRICE[plan], plan), num_items: 1 }, { once: `bayar-${plan}` }); if (promo || $('#pay-code').value.trim()) checkPromo($('#pay-code').value); }
});
$('#pay-apply').addEventListener('click', () => checkPromo($('#pay-code').value));
$('#pay-promo-toggle').addEventListener('click', () => { $('#pay-promo').hidden = false; $('#pay-promo-toggle').hidden = true; $('#pay-code').focus(); });
$('#pay-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); checkPromo($('#pay-code').value); } });
document.addEventListener('click', (e) => { if (e.target.closest('a[href*="wa.me"]')) px('Contact'); });
// Yang bikin game ini cowok / ceweknya: diinget di HP ini, dipakai CMS pas pertama dibuka (js/admin.js mulaiAwal)
let siapa = (() => { try { return localStorage.getItem('lq-siapa'); } catch { return null; } })();
const gambarSiapa = () => { $('#pay-siapa').innerHTML = siapaHtml({ siapa }); const c = siapa === 'cewek'; $('#pay-pengirim').placeholder = `contoh: ${c ? 'Nadia' : 'Raka'}`; $('#pay-pasangan').placeholder = `contoh: ${c ? 'Raka' : 'Nadia'}`; };
$('#pay-siapa').addEventListener('click', (e) => { const b = e.target.closest('[data-siapa]'); if (!b) return; siapa = b.dataset.siapa; try { localStorage.setItem('lq-siapa', siapa); } catch {} gambarSiapa(); }); gambarSiapa();
$('#pay-mata').addEventListener('click', () => { const i = $('#pay-pass'), tampak = i.type === 'password'; i.type = tampak ? 'text' : 'password'; $('#pay-mata').innerHTML = ikon(tampak ? 'eye-slash' : 'eye', ''); $('#pay-mata').setAttribute('aria-label', tampak ? 'Sembunyikan password' : 'Lihat password'); });
$('#pay-help').href = wa('Halo! Aku mau tanya soal Love Quest 💖'); // WhatsApp cuma buat tanya-tanya, bayarnya otomatis
$('#pf-wa').href = wa('Halo! Aku udah coba bayar Love Quest tapi belum berhasil, bisa dibantu? 🙏');

$('#pay-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('#pay-go'), err = $('#pay-err');
  err.hidden = true; btn.disabled = true; btn.textContent = plan === 'free' ? 'Bikin game kalian…' : 'Nyiapin pembayaran…';
  try {
    if (plan === 'free') { await daftarGratis(); return; }
    const r = await call({ action: 'create', plan, promo: promo?.code || undefined, email: $('#pay-email').value, names: { pengirim: $('#pay-pengirim').value, pasangan: $('#pay-pasangan').value }, meta: pxIds() });
    try { localStorage.setItem(KEY(r.order_id), r.secret); localStorage.setItem(`${KEY(r.order_id)}-pay`, JSON.stringify({ url: r.redirect_url, at: Date.now() })); localStorage.setItem('lq-order-last', r.order_id); localStorage.setItem('lq-order-last-at', String(Date.now())); } catch {}
    trackEvent('bayar_submit');
    try { localStorage.setItem(`${KEY(r.order_id)}-amt`, String(r.amount || PRICE[plan] || 0)); localStorage.setItem(`${KEY(r.order_id)}-pk`, plan); localStorage.setItem(`${KEY(r.order_id)}-nama`, JSON.stringify([$('#pay-pasangan').value.trim(), $('#pay-pengirim').value.trim()])); } catch {}
    px('AddPaymentInfo', offerData(r.amount || PRICE[plan], plan), { id: `${r.order_id}-pay` });
    location.href = r.redirect_url;
  } catch (x) {
    err.textContent = `${x.message}. `; if (x.punya) err.insertAdjacentHTML('beforeend', '<a href="/admin">Masuk di sini</a>'); err.hidden = false; err.scrollIntoView({ block: 'center', behavior: 'smooth' });
    btn.disabled = false; tombol();
  }
});
// Paket Gratis: akunnya langsung jadi, terus langsung masuk juga biar nggak login dua kali
async function daftarGratis() {
  const email = $('#pay-email').value.trim(), password = $('#pay-pass').value;
  const r = await call({ action: 'gratis', email, password, web: $('#pay-web').value, names: { pengirim: $('#pay-pengirim').value, pasangan: $('#pay-pasangan').value }, meta: pxIds() });
  trackEvent('gratis_jadi'); px('CompleteRegistration', { content_name: 'Love Quest Gratis', status: true }, { id: `gratis-${r.slug}` });
  await langsungMasuk(email, password);
  done(r, { nama: [$('#pay-pasangan').value.trim(), $('#pay-pengirim').value.trim()], paket: 'free' });
}
// Begitu akunnya jadi, browser ini langsung masuk juga. Gagal pun nggak apa-apa, tinggal login biasa
async function langsungMasuk(email, password) {
  try { const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'); await createClient(url, anonKey).auth.signInWithPassword({ email, password }); } catch {}
}

// ---------- Habis bayar ----------
/** uangnya aman, cuma perlu dibantu: jangan ditawarin pesan ulang */
function butuhAdmin(judul, teks, pesan) {
  show('#pay-fail'); $('#pf-title').textContent = judul; $('#pf-txt').textContent = teks;
  $('#pf-ikon').className = 'pay-lencana kuning'; $('#pf-ikon').innerHTML = ikon('headset', '');
  $('#pf-ulang').hidden = true; $('#pf-wa').href = wa(pesan); $('#pf-wa').className = 'btn'; $('#pf-wa').innerHTML = `${ikon('whatsapp', '')}Chat admin`;
}
let run = 0;
async function track(orderId) {
  const me = ++run;
  let secret = null;
  try { secret = localStorage.getItem(KEY(orderId)); } catch {}
  if (!secret) {
    butuhAdmin('Dibayar dari HP lain?', 'Login-nya cuma bisa diambil dari HP yang dipakai buat pesan. Udah bayar? Chat admin, nanti langsung dibantu.', `Halo! Aku udah bayar Love Quest, kode pesanan ${orderId} 🙏`);
    return;
  }
  // Login yang udah pernah diambil di HP ini: tampilin lagi tanpa bikin password baru
  try { const saved = JSON.parse(localStorage.getItem(`${KEY(orderId)}-login`)); if (saved) { done(saved, nota(orderId)); return; } } catch {}
  show('#pay-wait'); waitView(false);
  // Balik dari Midtrans dengan status sukses → tungguin; selain itu (belum bayar / VA belum ditransfer) langsung kasih pilihan
  const justPaid = ['settlement', 'capture'].includes(params.get('transaction_status'));
  const t0 = Date.now();
  let first = true;
  for (;;) {
    let r;
    try { r = await call({ action: 'status', order_id: orderId, secret }); } catch (x) { r = { status: 'error', msg: x.message }; }
    if (me !== run) return; // udah ada pengecekan yang lebih baru
    if (r.status === 'paid') {
      const login = await call({ action: 'claim', order_id: orderId, secret });
      try { localStorage.setItem(`${KEY(orderId)}-login`, JSON.stringify(login)); } catch {}
      trackEvent('bayar_paid');
      // Pembelian: sekali per pesanan; event_id = kode pesanan (sama dengan yang dikirim server lewat Conversions API)
      try {
        if (!localStorage.getItem(`${KEY(orderId)}-px`)) {
          localStorage.setItem(`${KEY(orderId)}-px`, '1');
          px('Purchase', { ...offerData(Number(localStorage.getItem(`${KEY(orderId)}-amt`)) || PRICE.custom, localStorage.getItem(`${KEY(orderId)}-pk`) || 'custom'), order_id: orderId }, { id: orderId });
        }
      } catch {}
      if (login.password) await langsungMasuk(login.email, login.password);
      done(login, nota(orderId), true); return;
    }
    if (r.status === 'failed') { forgetLast(orderId); show('#pay-fail'); return; }
    if (r.status === 'need_help') {
      butuhAdmin('Pembayaranmu udah masuk', 'Tinggal satu langkah: akunnya perlu dibantu admin, biasanya karena emailnya udah pernah dipakai. Uangmu aman.', `Halo! Pembayaran Love Quest-ku udah masuk (kode ${orderId}), tapi akunnya belum jadi 🙏`);
      return;
    }
    if (r.status === 'error' && first) { waitView(true, orderId, `Nggak bisa ngecek pesanan sekarang (${r.msg}). Coba Cek lagi bentar ya.`); }
    else if (first && !justPaid) waitView(true, orderId); // belum dibayar: jangan muter terus, tetep ngecek diem-diem
    first = false;
    if (Date.now() - t0 > 90000) { waitView(true, orderId); return; }
    await new Promise((res) => setTimeout(res, 3000));
    if (me !== run) return;
  }
}
// Tampilan "belum dibayar": lanjut bayar (link Midtrans yang sama, berlaku ~24 jam), cek lagi, atau pesan baru
function waitView(unpaid, orderId, msg) {
  $('#pay-spin').hidden = unpaid; $('#pay-jam').hidden = !unpaid;
  $('#pay-wait-title').textContent = unpaid ? 'Pesananmu belum dibayar' : 'Ngecek pembayaran…';
  let pay = null;
  try { pay = JSON.parse(localStorage.getItem(`${KEY(orderId)}-pay`)); } catch {}
  const canResume = unpaid && pay?.url && Date.now() - pay.at < 23 * 3600e3;
  $('#pay-wait-txt').textContent = msg || (!unpaid ? 'Biasanya cuma beberapa detik. Jangan tutup halaman ini ya.'
    : canResume ? 'Tap Lanjut bayar buat selesain pembayarannya. Kalau barusan udah transfer/scan QRIS, tunggu sebentar terus tap Cek lagi.'
    : 'Kalau barusan udah transfer/scan QRIS, tunggu sebentar terus tap Cek lagi. Belum bayar? Bikin pesanan baru aja.');
  $('#pay-resume').hidden = !canResume; if (canResume) $('#pay-resume').href = pay.url;
  $('#pay-recheck').hidden = !unpaid; $('#pay-new').hidden = !unpaid;
}
const ingat = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
/** catatan pesanan yang disimpen di HP ini pas mesen */
function nota(id) { let nama = []; try { nama = JSON.parse(ingat(`${KEY(id)}-nama`)) || []; } catch {} return { id, nama, paket: ingat(`${KEY(id)}-pk`), bayar: Number(ingat(`${KEY(id)}-amt`)) || 0 }; }
/** l = login & link dari server; baru = barusan lunas (bukan dibuka ulang) */
function done(l, { id = '', nama = [], paket = '', bayar = 0 } = {}, baru = !l.password) {
  show('#pay-done'); window.scrollTo(0, 0);
  const [dia, aku] = nama;
  const R = rupaCms({ siapa }); for (const r of ['pasangan', 'pengirim']) $(`#pd-n-${r}`).parentElement.querySelector('img').src = gambarKarakter(R[r]);
  $('#pd-n-pasangan').textContent = dia || ''; $('#pd-n-pengirim').textContent = aku || ''; $('#pd-dia').textContent = dia || 'pasanganmu';
  if (!l.password) { // paket Gratis: passwordnya bikinan sendiri
    $('#pd-judul').textContent = 'Game kalian udah jadi!'; $('#pd-sub').textContent = 'Tinggal diisi, terus kirim ke pasanganmu.';
    $('#pd-simpan').textContent = 'Passwordnya yang barusan kamu bikin.';
    document.querySelectorAll('[data-pd-pass]').forEach((e) => { e.hidden = true; });
  }
  $('#pd-cms').textContent = l.cms.replace(/^https?:\/\//, ''); $('#pd-cms').href = l.cms; $('#pd-open').href = l.cms;
  $('#pd-email').textContent = l.email; $('#pd-pass').textContent = l.password || '';
  $('#pd-game').textContent = l.game.replace(/^https?:\/\//, ''); $('#pd-game').href = l.game;
  const isi = { 'pd-cms': l.cms, 'pd-email': l.email, 'pd-pass': l.password, 'pd-game': l.game };
  document.querySelectorAll('[data-salin]').forEach((b) => { b.onclick = () => salinTombol(b, isi[b.dataset.salin], $(`#${b.dataset.salin}`)); });
  const semua = `Love Quest\nHalaman masuk: ${l.cms}\nEmail: ${l.email}${l.password ? `\nPassword: ${l.password}` : ''}\nLink game: ${l.game}`;
  $('#pd-copy').onclick = () => salinTombol($('#pd-copy'), semua);
  $('#pd-bagi').hidden = !navigator.share; $('#pd-bagi').onclick = () => navigator.share({ text: semua }).catch(() => {});
  $('#pd-nota').innerHTML = [['Paket', ISI[paket]?.nama], ['Total', bayar ? rupiah(bayar) : ''], ['Kode pesanan', id]].filter((x) => x[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  $('#pd-wa').href = wa(`Halo! Aku butuh bantuan soal Love Quest-ku${id ? ` (kode pesanan ${id})` : ''}`);
  if (baru) import('./confetti.js').then((m) => m.confetti(130)).catch(() => {});
}
let rechecking = false;
$('#pay-recheck').addEventListener('click', async () => {
  if (rechecking) return; rechecking = true;
  const id = params.get('order'), btn = $('#pay-recheck');
  btn.disabled = true; btn.textContent = 'Ngecek…';
  let st = null;
  try { st = (await call({ action: 'status', order_id: id, secret: localStorage.getItem(KEY(id)) })).status; } catch {}
  btn.disabled = false; btn.textContent = 'Udah bayar? Cek lagi'; rechecking = false;
  if (st && st !== 'pending') { params.set('transaction_status', 'settlement'); track(id); }
  else $('#pay-wait-txt').textContent = 'Belum masuk juga. Kalau pakai VA/QRIS, kadang perlu 1–2 menit, coba cek lagi ya.';
});

// Pesanan terakhir di HP ini (misalnya bayar VA di aplikasi bank terus nggak balik ke sini): tawarin lanjutin
function forgetLast(orderId) { try { if (localStorage.getItem('lq-order-last') === orderId) { localStorage.removeItem('lq-order-last'); localStorage.removeItem('lq-order-last-at'); } } catch {} }
async function offerLast() {
  let id = null, secret = null, login = null;
  try { id = localStorage.getItem('lq-order-last'); secret = id && localStorage.getItem(KEY(id)); login = id && localStorage.getItem(`${KEY(id)}-login`); } catch {}
  if (!id || !secret) return;
  let st = login ? 'paid' : null;
  if (!st) { try { st = (await call({ action: 'status', order_id: id, secret })).status; } catch { return; } }
  if (st === 'failed') { forgetLast(id); return; }
  const el = document.createElement('a');
  el.className = `pay-last ${st === 'paid' ? 'paid' : ''}`;
  el.href = `/bayar?order=${encodeURIComponent(id)}`;
  el.innerHTML = st === 'paid'
    ? `<b>${ikon('check-circle', '')}Pesananmu udah lunas</b><span>Tap buat lihat login CMS kamu · ${esc(id)}</span>`
    : st === 'need_help' ? `<b>Pesananmu perlu dibantu admin</b><span>Tap buat lihat detailnya · ${esc(id)}</span>`
    : `<b>Lanjutin pesanan sebelumnya?</b><span>Tap buat lanjut bayar, atau ambil login kalau udah bayar · ${esc(id)}</span>`;
  $('#pay-form').prepend(el);
}

if (params.get('order')) track(params.get('order'));
else {
  renderPlans(); show('#pay-form'); trackEvent('bayar_view', { once: true }); if (plan !== 'free') px('InitiateCheckout', { ...offerData(PRICE[plan], plan), num_items: 1 }, { once: `bayar-${plan}` });
  if (!params.has('baru')) offerLast();
  if (params.get('promo') && plan !== 'free') { $('#pay-promo').hidden = false; $('#pay-promo-toggle').hidden = true; $('#pay-code').value = params.get('promo').toUpperCase(); checkPromo(params.get('promo')); }
}
