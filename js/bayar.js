// Halaman /bayar: 1 paket (semua fitur) → bayar di Midtrans → balik ke sini → login CMS langsung muncul.
// Kode rahasia pesanan disimpen di HP ini aja, jadi cuma yang bayar yang bisa ambil login-nya.
import { CONFIG } from './config.js';
import { esc } from './util.js';
import { loadSite } from './site.js';
import { track as trackEvent } from './track.js';
import { initPixel, px, pxIds, offerData } from './pixel.js';
import { offerList, offerTotalBox, offerPrice } from './offer.js';

const $ = (s) => document.querySelector(s);
const { url, anonKey } = CONFIG.cloud;
const FN = `${url.replace(/\/$/, '')}/functions/v1/${CONFIG.checkout?.fn || 'checkout'}`;
const KEY = (id) => `lq-order-${id}`;
const rupiah = (n) => `Rp${n.toLocaleString('id-ID')}`;
await loadSite();
initPixel();
const PRICE = { basic: CONFIG.prices?.basic || 29000, custom: offerPrice() }; // yang dijual cuma paket 'custom' (semua fitur)
const wa = (t) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(t)}`;

async function call(body) {
  const res = await fetch(FN, { method: 'POST', headers: { apikey: anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(data.error || `Error ${res.status}`);
  return data;
}
const show = (id) => ['#pay-form', '#pay-wait', '#pay-done', '#pay-fail'].forEach((s) => ($(s).hidden = s !== id));

// ---------- Formulir ----------
const params = new URLSearchParams(location.search);
const plan = 'custom'; // cuma 1 paket sekarang (link lama ?paket=basic ikut jadi paket lengkap)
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
    msg.textContent = r.ok ? `✅ ${r.code}: ${r.message}` : `❌ ${r.message || 'Kode promo nggak berlaku'}`;
    msg.className = `pay-promo-msg ${r.ok ? 'ok' : 'bad'}`;
  } catch { promo = null; msg.hidden = false; msg.textContent = 'Nggak bisa ngecek kode sekarang, coba lagi ya'; msg.className = 'pay-promo-msg bad'; }
  renderAmount();
}
function renderAmount() {
  const full = PRICE[plan];
  $('#pay-amt').innerHTML = promo ? `<s>${rupiah(full)}</s> ${rupiah(promo.final)}` : rupiah(full);
}
function renderPlans() {
  $('#pay-plans').innerHTML = `<div class="pay-offer"><div class="po-head"><b>${esc(CONFIG.offer?.name || 'Love Quest')}</b><span>semua fitur · sekali bayar, selamanya</span></div>${offerList()}${offerTotalBox()}</div>`;
  renderAmount();
}
$('#pay-apply').addEventListener('click', () => checkPromo($('#pay-code').value));
$('#pay-promo-toggle').addEventListener('click', () => { $('#pay-promo').hidden = false; $('#pay-promo-toggle').hidden = true; $('#pay-code').focus(); });
$('#pay-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); checkPromo($('#pay-code').value); } });
document.addEventListener('click', (e) => { if (e.target.closest('a[href*="wa.me"]')) px('Contact'); });
$('#pay-help').href = wa('Halo! Aku mau tanya soal Love Quest 💖'); // WhatsApp cuma buat tanya-tanya, bayarnya otomatis
$('#pf-wa').href = wa('Halo! Aku udah coba bayar Love Quest tapi belum berhasil, bisa dibantu? 🙏');

$('#pay-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('#pay-go'), err = $('#pay-err');
  err.hidden = true; btn.disabled = true; btn.textContent = 'Nyiapin pembayaran…';
  try {
    const r = await call({ action: 'create', plan, promo: promo?.code || undefined, email: $('#pay-email').value, names: { pengirim: $('#pay-pengirim').value, pasangan: $('#pay-pasangan').value }, meta: pxIds() });
    try { localStorage.setItem(KEY(r.order_id), r.secret); localStorage.setItem(`${KEY(r.order_id)}-pay`, JSON.stringify({ url: r.redirect_url, at: Date.now() })); localStorage.setItem('lq-order-last', r.order_id); localStorage.setItem('lq-order-last-at', String(Date.now())); } catch {}
    trackEvent('bayar_submit');
    try { localStorage.setItem(`${KEY(r.order_id)}-amt`, String(r.amount || PRICE[plan] || 0)); } catch {}
    px('AddPaymentInfo', offerData(r.amount || PRICE[plan]), { id: `${r.order_id}-pay` });
    location.href = r.redirect_url;
  } catch (x) {
    err.textContent = x.message; err.hidden = false;
    btn.disabled = false; btn.innerHTML = 'Bayar <span id="pay-amt"></span> ▶'; renderAmount();
  }
});

// ---------- Habis bayar ----------
let run = 0;
async function track(orderId) {
  const me = ++run;
  let secret = null;
  try { secret = localStorage.getItem(KEY(orderId)); } catch {}
  if (!secret) {
    show('#pay-fail');
    $('#pf-title').textContent = 'Pesanan ini dibayar dari HP lain?';
    $('#pf-txt').textContent = 'Login CMS cuma bisa diambil dari HP/browser yang dipakai buat pesan. Kalau udah bayar, chat admin aja ya, nanti dibantu.';
    $('#pf-wa').href = wa(`Halo! Aku udah bayar Love Quest, kode pesanan ${orderId} 🙏`);
    return;
  }
  // Login yang udah pernah diambil di HP ini: tampilin lagi tanpa bikin password baru
  try { const saved = JSON.parse(localStorage.getItem(`${KEY(orderId)}-login`)); if (saved) { done(saved); return; } } catch {}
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
          px('Purchase', { ...offerData(Number(localStorage.getItem(`${KEY(orderId)}-amt`)) || PRICE.custom), order_id: orderId }, { id: orderId });
        }
      } catch {}
      done(login); return;
    }
    if (r.status === 'failed') { forgetLast(orderId); show('#pay-fail'); return; }
    if (r.status === 'need_help') {
      show('#pay-fail'); $('#pf-title').textContent = 'Pembayaran masuk, tapi akunnya perlu dibantu admin';
      $('#pf-txt').textContent = 'Biasanya karena email ini udah pernah dipakai. Tenang, uangmu aman. Chat admin ya, kami beresin.';
      $('#pf-wa').href = wa(`Halo! Pembayaran Love Quest-ku udah masuk (kode ${orderId}), tapi akunnya belum jadi 🙏`);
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
  $('#pay-spin').hidden = unpaid;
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
function done(l) {
  show('#pay-done');
  $('#pd-cms').textContent = l.cms; $('#pd-cms').href = l.cms; $('#pd-open').href = l.cms;
  $('#pd-email').textContent = l.email; $('#pd-pass').textContent = l.password;
  $('#pd-game').textContent = l.game; $('#pd-game').href = l.game;
  $('#pd-copy').onclick = async () => {
    const text = `Love Quest 💖\nCMS: ${l.cms}\nEmail: ${l.email}\nPassword: ${l.password}\nLink game: ${l.game}`;
    try { await navigator.clipboard.writeText(text); $('#pd-copy').textContent = '✅ Disalin'; } catch { $('#pd-copy').textContent = 'Salin manual ya'; }
  };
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
    ? `<b>🎉 Pesananmu udah lunas!</b><span>Tap buat lihat login CMS kamu · ${esc(id)}</span>`
    : st === 'need_help' ? `<b>Pesananmu perlu dibantu admin</b><span>Tap buat lihat detailnya · ${esc(id)}</span>`
    : `<b>Lanjutin pesanan sebelumnya?</b><span>Tap buat lanjut bayar, atau ambil login kalau udah bayar · ${esc(id)}</span>`;
  $('#pay-form').prepend(el);
}

if (params.get('order')) track(params.get('order'));
else {
  renderPlans(); show('#pay-form'); trackEvent('bayar_view', { once: true }); px('InitiateCheckout', { ...offerData(PRICE[plan] || PRICE.custom), num_items: 1 }, { once: 'bayar' });
  if (!params.has('baru')) offerLast();
  if (params.get('promo')) { $('#pay-promo').hidden = false; $('#pay-promo-toggle').hidden = true; $('#pay-code').value = params.get('promo').toUpperCase(); checkPromo(params.get('promo')); }
}
