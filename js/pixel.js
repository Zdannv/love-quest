// Meta Pixel (iklan Facebook/Instagram): cuma dipasang di halaman jualan (landing, coba gratis, /bayar),
// nggak di game & CMS punya pembeli. Pembelian juga dikirim dari server (Conversions API di edge function
// "checkout") dengan event_id = kode pesanan, jadi Meta ngegabungin dua-duanya (nggak dobel).
// Tes di lokal: ?pixeltest (kirim beneran, cek di Test Events di Events Manager) atau ?pixeltest=dry
// (nggak ngirim apa-apa, event cuma dicatat di window.__pxlog buat dicek di console).
import { CONFIG } from './config.js';

const ID = CONFIG.metaPixel;
const STANDARD = new Set(['PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout', 'AddPaymentInfo', 'Purchase', 'Contact', 'StartTrial', 'Lead', 'CompleteRegistration']);
let on = false;

export function initPixel() {
  if (on || !ID || window.__lqTest) return;
  const host = location.hostname;
  if (!(host === 'lovequest.id' || host.endsWith('.lovequest.id') || new URLSearchParams(location.search).has('pixeltest'))) return;
  on = true;
  if (new URLSearchParams(location.search).get('pixeltest') === 'dry') { window.__pxlog = []; window.fbq = (...a) => window.__pxlog.push(a); }
  /* eslint-disable */
  else !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */
  window.fbq('init', ID);
  window.fbq('track', 'PageView');
}

// px('AddToCart', { value: 99000, currency: 'IDR' }, { id: 'LQ-...' }) — id dipakai buat nyocokin event browser & server
export function px(name, data = {}, { id, once } = {}) {
  if (!on || !window.fbq) return;
  try {
    if (once) { const k = `lq-px-${once}`; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); }
    window.fbq(STANDARD.has(name) ? 'track' : 'trackCustom', name, data, id ? { eventID: id } : undefined);
  } catch {}
}

// Data paket buat event jualan (nilai pakai harga yang lagi tampil)
export const offerData = (value, paket = 'custom') => ({ value, currency: 'IDR', content_ids: [paket], content_type: 'product', content_name: paket === 'normal' ? 'Love Quest Normal' : 'Love Quest Premium' });

// Cookie Meta (_fbp/_fbc) dikirim ke server pas bikin pesanan, biar pembelian dari server nyambung ke iklannya
export function pxIds() {
  const c = {};
  document.cookie.split('; ').forEach((s) => { const i = s.indexOf('='); if (i > 0) c[s.slice(0, i)] = s.slice(i + 1); });
  const clid = new URLSearchParams(location.search).get('fbclid');
  return { fbp: c._fbp || undefined, fbc: c._fbc || (clid ? `fb.1.${Date.now()}.${clid}` : undefined), url: location.href.split('#')[0].slice(0, 500) };
}
