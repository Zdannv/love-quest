// Edge function "checkout" (Love Quest): bayar otomatis lewat Midtrans Snap.
//   { action: "create", plan, email, names }   → bikin pesanan + link bayar Midtrans (plan: normal / custom = Premium)
//   { action: "gratis", email, password, names } → langsung bikin akun + game paket Gratis, tanpa bayar
//   { action: "status", order_id, secret }      → cek status pesanan (dipanggil halaman /bayar)
//   { action: "claim",  order_id, secret }      → setelah lunas: kasih login CMS (password baru tiap diambil)
//   { action: "upgrade_check", order_id } + header Authorization → cek & proses pesanan upgrade (cadangan kalau notifikasi telat)
//   { action: "upgrade" } + header Authorization: Bearer <token login CMS> → bayar selisih Rp20.000, paket jadi Premium
//   { action: "toko", slug, item }             → beli karakter / hewan / aksesoris / koin, atau naik paket (item "paket:normal" / "paket:custom") dari dalam game
//   { action: "toko_cek", slug, order_id }     → cek pesanan toko (cadangan kalau notifikasi telat)
//   Notifikasi Midtrans (POST berisi signature_key) → cek tanda tangan, cek ulang ke API Midtrans,
//   kalau lunas: bikin akun CMS + game-nya otomatis (sekali bayar, aktif selamanya).
// Secret yang perlu diisi di Supabase → Edge Functions → Secrets:
//   MIDTRANS_SERVER_KEY   (Server Key dari dashboard Midtrans; sandbox dulu buat tes)
//   MIDTRANS_PRODUCTION   ("true" kalau udah pakai key production, selain itu dianggap sandbox)
//   SITE_URL              (opsional, default https://lovequest.id)
//   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID  (opsional: notif ke HP owner tiap ada penjualan)
//   META_CAPI_TOKEN       (opsional: access token Conversions API dari Meta Events Manager → kirim Purchase dari server)
//   META_PIXEL_ID         (opsional, default dataset Love Quest), META_TEST_EVENT_CODE (opsional, buat tab Test Events)
// Deploy dengan "Verify JWT" DIMATIKAN (Midtrans nggak kirim token Supabase).
import { createClient } from 'jsr:@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const SERVER_KEY = (Deno.env.get('MIDTRANS_SERVER_KEY') || '').trim();
const PROD = (Deno.env.get('MIDTRANS_PRODUCTION') || '').trim() === 'true' || (!SERVER_KEY.startsWith('SB-') && SERVER_KEY.startsWith('Mid-server-'));
const SITE = (Deno.env.get('SITE_URL') || 'https://lovequest.id').trim().replace(/[\r\n\t]/g, '').replace(/\/+$/, '');
const SNAP = PROD ? 'https://app.midtrans.com/snap/v1/transactions' : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
const API = PROD ? 'https://api.midtrans.com/v2' : 'https://api.sandbox.midtrans.com/v2';
// Harga diambil dari pengaturan di halaman /owner (tabel site_settings); yang di bawah cadangan aja
async function prices() {
  const { data } = await db.from('site_settings').select('value').eq('key', 'prices').maybeSingle();
  const v = data?.value || {};
  return { normal: Number(v.normal) || 49000, custom: Number(v.custom) || 99000, upgrade: Number(v.upgrade) || 20000 };
}
async function notify(text: string) {
  const tok = Deno.env.get('TELEGRAM_BOT_TOKEN'), chat = Deno.env.get('TELEGRAM_CHAT_ID');
  if (!tok || !chat) return;
  await fetch(`https://api.telegram.org/bot${tok}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text }) }).catch(() => {});
}
const rp = (n: number) => `Rp${Number(n).toLocaleString('id-ID')}`;
const PLANS: Record<string, string> = { free: 'Love Quest Gratis', basic: 'Love Quest', normal: 'Love Quest Normal', custom: 'Love Quest Premium' };
const TINGKAT: Record<string, number> = { free: 0, basic: 1, normal: 2, custom: 3 };

// Barang yang dijual di dalam game. Harganya dari database (toko_harga), di sini cuma namanya
const BARANG: Record<string, string> = {
  'paket:normal': 'Naik ke paket Normal', 'paket:custom': 'Naik ke paket Premium',
  'k:harimau': 'Karakter Harimau', 'k:singa': 'Karakter Singa', 'k:kitsune': 'Karakter Kitsune', 'k:naga': 'Karakter Naga', 'k:dino': 'Karakter Dino', 'k:unicorn': 'Karakter Unicorn', 'k:phoenix': 'Karakter Phoenix',
  'p:harimau': 'Pet Harimau', 'p:singa': 'Pet Singa', 'p:gajah': 'Pet Gajah', 'p:rusa': 'Pet Rusa', 'p:beruang': 'Pet Beruang Kutub', 'p:naga': 'Pet Naga', 'p:dino': 'Pet Dino', 'p:unicorn': 'Pet Unicorn', 'p:phoenix': 'Pet Phoenix',
  'a:berlian': 'Mahkota Berlian', 'a:galaksi': 'Tata Surya', 'koin:500': '500 koin', 'koin:1400': '1.400 koin', 'koin:3000': '3.000 koin',
};

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
const sha = async (algo: 'SHA-256' | 'SHA-512', text: string) => hex(await crypto.subtle.digest(algo, new TextEncoder().encode(text)));
const rand = (n: number, chars = 'abcdefghijkmnpqrstuvwxyz23456789') =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => chars[b % chars.length]).join('');
const auth = () => 'Basic ' + btoa(`${SERVER_KEY}:`);
const wib = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date()).replaceAll('-', '');

// Lunas → bikin akun + game (aman dipanggil berkali-kali, cuma jalan sekali)
// ---------- Meta Conversions API: kirim "Purchase" dari server (tetap kecatet walau browser pembeli blokir Pixel) ----------
// event_id = kode pesanan, sama dengan event Pixel di halaman /bayar → Meta ngegabungin, nggak dihitung dobel.
const META_TOKEN = (Deno.env.get('META_CAPI_TOKEN') || '').trim();
const META_PIXEL = (Deno.env.get('META_PIXEL_ID') || '1654558549096649').trim();
const META_TEST = (Deno.env.get('META_TEST_EVENT_CODE') || '').trim();
const META_API = (Deno.env.get('META_GRAPH_VERSION') || 'v24.0').trim();
async function metaPurchase(o: { id: string; email: string; amount: number; plan: string; meta?: Record<string, string> | null }) {
  if (!META_TOKEN || !META_PIXEL) return;
  try {
    const m = o.meta || {}, em = await sha('SHA-256', String(o.email || '').trim().toLowerCase());
    const user_data: Record<string, unknown> = { em: [em], external_id: [em] };
    if (m.ip) user_data.client_ip_address = m.ip;
    if (m.ua) user_data.client_user_agent = m.ua;
    if (m.fbp) user_data.fbp = m.fbp;
    if (m.fbc) user_data.fbc = m.fbc;
    const event = {
      event_name: 'Purchase', event_time: Math.floor(Date.now() / 1000), event_id: o.id, action_source: 'website',
      event_source_url: m.url || `${SITE}/bayar`, user_data,
      custom_data: { currency: 'IDR', value: o.amount, content_ids: [o.plan], content_type: 'product', content_name: PLANS[o.plan] || 'Love Quest', order_id: o.id },
    };
    const res = await fetch(`https://graph.facebook.com/${META_API}/${META_PIXEL}/events?access_token=${encodeURIComponent(META_TOKEN)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: [event], ...(META_TEST ? { test_event_code: META_TEST } : {}) }),
    });
    if (!res.ok) console.log('meta capi gagal', res.status, (await res.text()).slice(0, 300));
  } catch (e) { console.log('meta capi error', (e as Error)?.message); }
}

async function fulfill(orderId: string) {
  const { data: kind } = await db.from('orders').select('plan, couple_id, item').eq('id', orderId).maybeSingle();
  if (kind?.plan === 'toko') {
    // Belanja di dalam game: cukup ditandai lunas, game-nya baca sendiri lewat milik_get
    const { data: t } = await db.from('orders').update({ status: 'paid', paid_at: new Date().toISOString() }).eq('id', orderId).in('status', ['pending', 'failed']).select('*');
    if (!t?.length) return;
    if (String(kind.item).startsWith('paket:')) {
      // Naik paket. Kalau paketnya udah segitu / lebih tinggi (dibayar dua kali dari dua HP) → uangnya perlu dibalikin
      const ke = String(kind.item).slice(6), { data: c } = await db.from('couples').select('plan').eq('id', kind.couple_id).single();
      const dobel = (TINGKAT[c!.plan] ?? 9) >= TINGKAT[ke], { error } = dobel ? { error: null } : await db.from('couples').update({ plan: ke }).eq('id', kind.couple_id);
      if (dobel || error) await db.from('orders').update({ status: 'need_help', note: dobel ? `Paketnya udah ${PLANS[c!.plan]}, uangnya perlu dibalikin` : `Naik paket gagal: ${error!.message}` }).eq('id', orderId);
      else await metaPurchase({ ...t[0], plan: ke });
      await notify(`${dobel ? '⚠️ Naik paket kebayar dua kali, perlu refund' : error ? '⚠️ Naik paket perlu dibantu' : '✨ Naik paket!'}
${PLANS[c!.plan]} → ${PLANS[ke]} · ${rp(t[0].amount)}
${t[0].email}
${orderId}`);
      return;
    }
    // Dua-duanya beli barang yang sama barengan → yang kedua nggak ada gunanya, uangnya perlu dibalikin
    const { data: sama } = String(kind.item).startsWith('koin:') ? { data: [] } : await db.from('orders').select('id').eq('couple_id', kind.couple_id).eq('plan', 'toko').eq('item', kind.item).eq('status', 'paid').neq('id', orderId);
    if (sama?.length) await db.from('orders').update({ status: 'need_help', note: `Dobel sama ${sama[0].id}, uangnya perlu dibalikin` }).eq('id', orderId);
    await notify(`${sama?.length ? '⚠️ Barang kebeli dua kali, perlu refund' : '🛍️ Belanja di game'}
${BARANG[t[0].item] || t[0].item} · ${rp(t[0].amount)}
${t[0].email}
${orderId}`);
    return;
  }
  if (kind?.plan === 'upgrade') {
    // Upgrade: game-nya udah ada, tinggal ganti paketnya jadi Premium
    const { data: lk } = await db.from('orders').update({ status: 'creating' }).eq('id', orderId).in('status', ['pending', 'failed']).select('couple_id');
    if (!lk?.length) return;
    const { error } = await db.from('couples').update({ plan: String(kind.item || '').startsWith('paket:') ? String(kind.item).slice(6) : 'custom' }).eq('id', kind.couple_id);
    await db.from('orders').update(error ? { status: 'need_help', note: `Upgrade gagal: ${error.message}` } : { status: 'paid', paid_at: new Date().toISOString() }).eq('id', orderId);
    const { data: u } = await db.from('orders').select('email, amount').eq('id', orderId).single();
    await notify(error ? `⚠️ Upgrade perlu dibantu
${u?.email}
${orderId}
${error.message}` : `✨ Upgrade ${kind.item === 'paket:normal' ? 'Normal' : 'Premium'} lunas!
${u?.email} · ${rp(u?.amount || 0)}
${orderId}`);
    return;
  }
  // Kunci dulu: notifikasi Midtrans & halaman /bayar bisa manggil barengan, akun cuma boleh dibikin sekali
  const { data: lock } = await db.from('orders').update({ status: 'creating' }).eq('id', orderId).in('status', ['pending', 'failed']).is('couple_id', null).select('*');
  const o = lock?.[0];
  if (!o) return;
  const { data: created, error: userErr } = await db.auth.admin.createUser({ email: o.email, password: rand(16), email_confirm: true });
  if (userErr || !created.user) {
    // Email ini udah punya akun: jangan otak-atik akun lama, owner yang beresin manual
    await db.from('orders').update({ status: 'need_help', note: `Akun gagal dibuat: ${userErr?.message || '-'}`, paid_at: new Date().toISOString() }).eq('id', orderId);
    await notify(`⚠️ Pembayaran masuk tapi akun perlu dibantu
${o.email} · ${rp(o.amount)}
${orderId}
${userErr?.message || '-'}
Beresin di lovequest.id/owner`);
    return;
  }
  const userId = created.user.id;
  const { data: couple, error: insErr } = await db.from('couples')
    .insert({ owner: userId, slug: rand(12), content: { names: o.names || {} } }).select('id, slug').single();
  if (insErr || !couple) {
    await db.auth.admin.deleteUser(userId);
    await db.from('orders').update({ status: 'need_help', note: `Game gagal dibuat: ${insErr?.message}` }).eq('id', orderId);
    return;
  }
  await db.from('couples').update({ plan: o.plan, paid_until: null, active: true, owner_email: o.email, note: `Midtrans ${orderId}` }).eq('id', couple.id);
  await db.from('orders').update({ status: 'paid', couple_id: couple.id, slug: couple.slug, paid_at: new Date().toISOString() }).eq('id', orderId);
  if (o.promo_code) await db.rpc('promo_use', { p_code: o.promo_code });
  await metaPurchase(o);
  await notify(`🎉 Penjualan baru!
${PLANS[o.plan] || o.plan} · ${rp(o.amount)}${o.promo_code ? ` (promo ${o.promo_code})` : ''}
${o.email}${o.names?.pengirim ? ` · ${o.names.pengirim} → ${o.names.pasangan || '?'}` : ''}
${orderId}`);
}

// Data buat Meta (nyocokin pembelian ke iklan): cookie _fbp/_fbc dari browser + IP & browser pembeli
function metaDari(req: Request, bm: Record<string, unknown> = {}) {
  const cut = (v: unknown, n: number) => (typeof v === 'string' && v ? v.slice(0, n) : undefined);
  return {
    fbp: cut(bm?.fbp, 120), fbc: cut(bm?.fbc, 300), url: cut(bm?.url, 500), ua: cut(req.headers.get('user-agent'), 400),
    ip: cut(req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim(), 64),
  };
}

async function checkOwner(orderId: string, secret: string) {
  const { data: o } = await db.from('orders').select('*').eq('id', orderId).maybeSingle();
  if (!o || !secret || (await sha('SHA-256', secret)) !== o.token_hash) return null;
  return o;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'POST saja' }, 405);
  if (!SERVER_KEY) return json({ error: 'Pembayaran otomatis belum diaktifkan' }, 503);
  let body: Record<string, any>;
  try { body = await req.json(); } catch { return json({ error: 'Body harus JSON' }, 400); }

  // ---- Notifikasi dari Midtrans ----
  if (body.signature_key) {
    const expect = await sha('SHA-512', `${body.order_id}${body.status_code}${body.gross_amount}${SERVER_KEY}`);
    // Tanda tangan salah / pesanan bukan dari kita (misalnya tombol "Test notification" di dashboard):
    // dijawab OK tapi nggak ngapa-ngapain
    if (expect !== body.signature_key) return json({ ok: true, ignored: 'signature' });
    const { data: o } = await db.from('orders').select('amount').eq('id', String(body.order_id)).maybeSingle();
    if (!o) return json({ ok: true, ignored: 'unknown order' });
    // Jangan percaya isi notifikasi mentah-mentah: tanya ulang status aslinya ke Midtrans
    const st = await fetch(`${API}/${encodeURIComponent(body.order_id)}/status`, { headers: { Authorization: auth(), Accept: 'application/json' } }).then((r) => r.json()).catch(() => null);
    if (!st?.transaction_status) return json({ ok: false }, 502); // Midtrans bakal kirim ulang nanti
    const ts = st.transaction_status, paid = (ts === 'settlement' || (ts === 'capture' && st.fraud_status === 'accept')) && Math.round(Number(st.gross_amount)) === o.amount;
    await db.from('orders').update({ pay_status: ts }).eq('id', st.order_id);
    if (paid) await fulfill(st.order_id);
    else if (['expire', 'cancel', 'deny', 'failure'].includes(ts)) await db.from('orders').update({ status: 'failed' }).eq('id', st.order_id).eq('status', 'pending');
    return json({ ok: true });
  }

  // ---- Upgrade dari CMS (harus login). ke = 'normal' / 'custom' ----
  if (body.action === 'upgrade') {
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: { user } } = token ? await db.auth.getUser(token) : { data: { user: null } };
    if (!user) return json({ error: 'Login CMS dulu ya' }, 401);
    const { data: c } = await db.from('couples').select('id, slug, plan').eq('owner', user.id).maybeSingle();
    if (!c) return json({ error: 'Game-mu nggak ketemu' }, 404);
    if (c.plan === 'custom') return json({ error: 'Game-mu udah Premium 💖' }, 400);
    const id = `LQU-${wib()}-${rand(6)}`, secret = rand(32), ke = body.ke === 'normal' ? 'normal' : 'custom';
    const { data: upPrice } = await db.rpc('harga_naik', { p_dari: c.plan, p_ke: ke });
    if (!upPrice) return json({ error: 'Paket itu nggak bisa dipilih dari paketmu sekarang' }, 400);
    const { error } = await db.from('orders').insert({ id, plan: 'upgrade', item: `paket:${ke}`, amount: upPrice, email: user.email, token_hash: await sha('SHA-256', secret), couple_id: c.id, slug: c.slug });
    if (error) return json({ error: 'Gagal nyimpen pesanan upgrade' }, 500);
    const res = await fetch(SNAP, {
      method: 'POST',
      headers: { Authorization: auth(), 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        transaction_details: { order_id: id, gross_amount: upPrice },
        item_details: [{ id: 'upgrade', price: upPrice, quantity: 1, name: `Upgrade ke ${PLANS[ke]}` }],
        customer_details: { email: user.email },
        callbacks: { finish: `${SITE}/admin?upgrade=${id}` },
        expiry: { unit: 'hours', duration: 24 },
      }),
    });
    const snap = await res.json().catch(() => ({}));
    if (!res.ok || !snap.redirect_url) {
      console.error('Midtrans Snap error (upgrade):', res.status, snap);
      const detail = Array.isArray(snap.error_messages) ? snap.error_messages.join(', ') : (snap.error || snap.message || '');
      return json({ error: detail ? `Midtrans: ${detail}` : 'Midtrans lagi nggak bisa dihubungi, coba sebentar lagi ya' }, 502);
    }
    return json({ ok: true, order_id: id, redirect_url: snap.redirect_url });
  }

  // ---- CMS ngecek pesanan upgrade-nya (nggak cuma nunggu notifikasi Midtrans) ----
  if (body.action === 'upgrade_check') {
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: { user } } = token ? await db.auth.getUser(token) : { data: { user: null } };
    if (!user) return json({ error: 'Login CMS dulu ya' }, 401);
    const { data: c } = await db.from('couples').select('id, plan').eq('owner', user.id).maybeSingle();
    if (!c) return json({ error: 'Game-mu nggak ketemu' }, 404);
    const { data: o } = await db.from('orders').select('id, amount, status').eq('id', String(body.order_id || '')).eq('couple_id', c.id).eq('plan', 'upgrade').maybeSingle();
    if (o && o.status === 'pending') {
      const st = await fetch(`${API}/${encodeURIComponent(o.id)}/status`, { headers: { Authorization: auth(), Accept: 'application/json' } }).then((r) => r.json()).catch(() => null);
      const ts = st?.transaction_status;
      if ((ts === 'settlement' || (ts === 'capture' && st.fraud_status === 'accept')) && Math.round(Number(st.gross_amount)) === o.amount) await fulfill(o.id);
      else if (['expire', 'cancel', 'deny', 'failure'].includes(ts)) await db.from('orders').update({ status: 'failed', pay_status: ts }).eq('id', o.id);
    }
    const { data: now } = await db.from('couples').select('plan').eq('id', c.id).single();
    const { data: ord } = o ? await db.from('orders').select('status').eq('id', o.id).single() : { data: null };
    return json({ ok: true, plan: now.plan, status: ord?.status || null });
  }

  // ---- Belanja di dalam game (nggak perlu login: yang bisa buka game-nya boleh beliin) ----
  if (body.action === 'toko' || body.action === 'toko_cek') {
    const { data: cid } = await db.rpc('active_couple_id', { p_slug: String(body.slug || '') });
    if (!cid) return json({ error: 'Game-nya nggak ketemu' }, 404);

    if (body.action === 'toko_cek') {
      const cari = () => db.from('orders').select('id, amount, status, item').eq('id', String(body.order_id || '')).eq('couple_id', cid).eq('plan', 'toko').maybeSingle();
      let { data: o } = await cari();
      if (!o) return json({ error: 'Pesanan nggak ketemu' }, 404);
      if (o.status === 'pending') {
        const st = await fetch(`${API}/${encodeURIComponent(o.id)}/status`, { headers: { Authorization: auth(), Accept: 'application/json' } }).then((r) => r.json()).catch(() => null);
        const ts = st?.transaction_status;
        if ((ts === 'settlement' || (ts === 'capture' && st.fraud_status === 'accept')) && Math.round(Number(st.gross_amount)) === o.amount) await fulfill(o.id);
        else if (['expire', 'cancel', 'deny', 'failure'].includes(ts)) await db.from('orders').update({ status: 'failed', pay_status: ts }).eq('id', o.id);
        ({ data: o } = await cari());
      }
      return json({ ok: true, status: o!.status === 'need_help' ? 'dobel' : o!.status, item: o!.item });
    }

    const item = String(body.item || ''), nama = BARANG[item];
    const { data: c } = await db.from('couples').select('slug, plan, owner_email').eq('id', cid).single(), paket = item.startsWith('paket:');
    const { data: harga } = !nama ? { data: null } : paket ? await db.rpc('harga_naik', { p_dari: c!.plan, p_ke: item.slice(6) }) : await db.rpc('toko_harga', { p_item: item });
    if (!harga) return json({ error: paket ? 'Paket itu udah kebuka. Tutup terus buka lagi aplikasinya ya' : 'Barang ini belum dijual' }, 400);
    if (c!.plan === 'free' && !paket) return json({ error: 'Buka paket Normal atau Premium dulu ya' }, 400);
    if (c!.plan === 'basic' && item.startsWith('p:')) return json({ error: 'Hewan lain khusus paket Premium' }, 400);
    if (!paket && !item.startsWith('koin:')) {
      const { data: bonus } = await db.from('bonus').select('item').eq('couple_id', cid).eq('item', item);
      if (bonus?.length) return json({ error: 'Ini udah kebuka. Tutup terus buka lagi aplikasinya ya' }, 400);
      const { data: punya } = await db.from('orders').select('id').eq('couple_id', cid).eq('plan', 'toko').eq('item', item).eq('status', 'paid');
      if (punya?.length) return json({ error: 'Ini udah kebuka. Tutup terus buka lagi aplikasinya ya' }, 400);
    }
    const { data: baru } = await db.from('orders').select('id').eq('couple_id', cid).eq('plan', 'toko').eq('status', 'pending').gte('created_at', new Date(Date.now() - 36e5).toISOString());
    if ((baru?.length || 0) >= 15) return json({ error: 'Kebanyakan pesanan yang belum dibayar. Coba lagi sejam lagi ya' }, 429);
    // token_hash dari kode acak yang nggak dikasih ke siapa-siapa: pesanan toko nggak bisa dipakai buat ngambil login CMS
    const id = `LQT-${wib()}-${rand(6)}`;
    const { error } = await db.from('orders').insert({ id, plan: 'toko', item, amount: harga, email: c!.owner_email || '-', token_hash: await sha('SHA-256', rand(32)), couple_id: cid, slug: c!.slug, ...(paket ? { meta: metaDari(req, body.meta) } : {}) });
    if (error) return json({ error: 'Gagal nyimpen pesanan, coba lagi ya' }, 500);
    const res = await fetch(SNAP, {
      method: 'POST',
      headers: { Authorization: auth(), 'Content-Type': 'application/json', Accept: 'application/json' },
      // email pemilik sengaja nggak dikirim: yang bayar bisa jadi pasangannya
      body: JSON.stringify({
        transaction_details: { order_id: id, gross_amount: harga },
        item_details: [{ id: item, price: harga, quantity: 1, name: `Love Quest: ${nama}` }],
        callbacks: { finish: `${SITE}/c/${c!.slug}?beli=${id}` },
        expiry: { unit: 'hours', duration: 24 },
      }),
    });
    const snap = await res.json().catch(() => ({}));
    if (!res.ok || !snap.redirect_url) {
      console.error('Midtrans Snap error (toko):', res.status, snap);
      await db.from('orders').update({ status: 'failed' }).eq('id', id);
      return json({ error: 'Pembayarannya lagi nggak bisa dibuka, coba sebentar lagi ya' }, 502);
    }
    return json({ ok: true, order_id: id, redirect_url: snap.redirect_url });
  }

  // ---- Daftar gratis: akun + game langsung jadi, passwordnya bikin sendiri ----
  if (body.action === 'gratis') {
    const email = String(body.email || '').trim().toLowerCase(), password = String(body.password || '');
    if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 120) return json({ error: 'Email-nya belum bener' }, 400);
    if (password.length < 8 || password.length > 72) return json({ error: 'Password minimal 8 huruf/angka ya' }, 400);
    if (body.web) return json({ error: 'Gagal, coba lagi ya' }, 400); // kolom jebakan: cuma keisi sama robot
    const names = { pasangan: String(body.names?.pasangan || '').trim().slice(0, 40), pengirim: String(body.names?.pengirim || '').trim().slice(0, 40) };
    if (!names.pasangan || !names.pengirim) return json({ error: 'Isi nama kalian berdua dulu ya' }, 400);
    const meta = metaDari(req, body.meta), { data: boleh } = await db.rpc('gratis_boleh', { p_sidik: (await sha('SHA-256', `${meta.ip || '-'}|${SERVER_KEY.slice(-12)}`)).slice(0, 24) });
    if (boleh !== 'ya') return json({ error: boleh === 'tutup' ? 'Daftar gratis lagi ditutup sebentar' : boleh === 'penuh' ? 'Kuota gratis hari ini udah penuh, coba besok ya' : 'Kebanyakan daftar dari jaringan ini, coba sejam lagi ya' }, 429);
    const { data: created, error: userErr } = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (userErr || !created.user) return json({ error: /already|registered|exists/i.test(userErr?.message || '') ? 'Email ini udah punya akun. Masuk aja ya' : 'Gagal bikin akun, coba lagi ya', punya: /already|registered|exists/i.test(userErr?.message || '') }, 400);
    const { data: couple, error: insErr } = await db.from('couples').insert({ owner: created.user.id, slug: rand(12), content: { names } }).select('id, slug').single();
    const { error: upErr } = insErr || !couple ? { error: insErr } : await db.from('couples').update({ plan: 'free', paid_until: null, active: true, owner_email: email, note: 'Daftar gratis' }).eq('id', couple.id);
    if (upErr || !couple) { await db.auth.admin.deleteUser(created.user.id); return json({ error: 'Gagal bikin game, coba lagi ya' }, 500); }
    return json({ ok: true, plan: 'free', email, slug: couple.slug, cms: `${SITE}/admin`, game: `${SITE}/c/${couple.slug}` });
  }

  // ---- Pembeli bikin pesanan ----
  if (body.action === 'create') {
    const plan = body.plan === 'normal' ? 'normal' : 'custom';
    const email = String(body.email || '').trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 120) return json({ error: 'Email-nya belum bener' }, 400);
    // Emailnya udah punya game (misalnya dari paket Gratis): jangan sampai bayar dulu baru ketahuan
    const { data: punya } = await db.from('couples').select('plan').eq('owner_email', email);
    if (punya?.length) return json({ error: 'Email ini udah punya game. Masuk dulu, terus naik paketnya dari sana', punya: true }, 409);
    const names = { pasangan: String(body.names?.pasangan || '').trim().slice(0, 40), pengirim: String(body.names?.pengirim || '').trim().slice(0, 40) };
    const id = `LQ-${wib()}-${rand(6)}`, secret = rand(32);
    // Kode promo dicek ulang di server (harga dari halaman nggak dipercaya)
    let amount = (await prices())[plan as 'normal' | 'custom'], promo: string | null = null, discount = 0;
    if (body.promo) {
      const { data: pc } = await db.rpc('promo_check', { p_code: String(body.promo), p_plan: plan });
      if (!pc?.ok) return json({ error: pc?.message || 'Kode promo nggak berlaku' }, 400);
      promo = pc.code; discount = pc.discount; amount = pc.final;
    }
    const meta = metaDari(req, body.meta);
    const row = { id, plan, amount, email, names, token_hash: await sha('SHA-256', secret), promo_code: promo, discount };
    let { error } = await db.from('orders').insert({ ...row, meta });
    if (error && /meta/i.test(error.message)) ({ error } = await db.from('orders').insert(row)); // kolom meta belum dibikin (migration-14)
    if (error) return json({ error: 'Gagal nyimpen pesanan, coba lagi ya' }, 500);
    const res = await fetch(SNAP, {
      method: 'POST',
      headers: { Authorization: auth(), 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        transaction_details: { order_id: id, gross_amount: amount },
        item_details: [{ id: plan, price: amount, quantity: 1, name: promo ? `${PLANS[plan]} (promo ${promo})` : PLANS[plan] }],
        customer_details: { email, first_name: names.pengirim || undefined },
        callbacks: { finish: `${SITE}/bayar?order=${id}` },
        expiry: { unit: 'hours', duration: 24 },
      }),
    });
    const snap = await res.json().catch(() => ({}));
    if (!res.ok || !snap.redirect_url) {
      console.error('Midtrans Snap error (create):', res.status, snap);
      const detail = Array.isArray(snap.error_messages) ? snap.error_messages.join(', ') : (snap.error || snap.message || '');
      return json({ error: detail ? `Midtrans: ${detail}` : 'Midtrans lagi nggak bisa dihubungi, coba sebentar lagi ya' }, 502);
    }
    return json({ ok: true, order_id: id, secret, redirect_url: snap.redirect_url, amount });
  }

  if (body.action === 'status' || body.action === 'claim') {
    const o = await checkOwner(String(body.order_id || ''), String(body.secret || ''));
    if (!o || o.plan === 'toko') return json({ error: 'Pesanan nggak ketemu' }, 404);
    // Notifikasi Midtrans telat/nggak nyampe? Cek sendiri statusnya
    if (o.status === 'pending') {
      const st = await fetch(`${API}/${encodeURIComponent(o.id)}/status`, { headers: { Authorization: auth(), Accept: 'application/json' } }).then((r) => r.json()).catch(() => null);
      const ts = st?.transaction_status;
      if ((ts === 'settlement' || (ts === 'capture' && st.fraud_status === 'accept')) && Math.round(Number(st.gross_amount)) === o.amount) await fulfill(o.id);
      else if (['expire', 'cancel', 'deny', 'failure'].includes(ts)) await db.from('orders').update({ status: 'failed', pay_status: ts }).eq('id', o.id);
    }
    const { data: cur } = await db.from('orders').select('status, slug, couple_id, email, plan, claimed').eq('id', o.id).single();
    if (body.action === 'status' || cur.status !== 'paid') return json({ ok: true, status: cur.status, plan: cur.plan });
    // claim: password baru tiap diambil (yang lama otomatis nggak berlaku)
    const { data: c } = await db.from('couples').select('owner').eq('id', cur.couple_id).single();
    const password = rand(10);
    const { error } = await db.auth.admin.updateUserById(c.owner, { password });
    if (error) return json({ error: 'Gagal nyiapin password, hubungi admin ya' }, 500);
    await db.from('orders').update({ claimed: (cur.claimed || 0) + 1 }).eq('id', o.id);
    return json({ ok: true, status: 'paid', plan: cur.plan, email: cur.email, password, slug: cur.slug, cms: `${SITE}/admin`, game: `${SITE}/c/${cur.slug}` });
  }

  return json({ error: 'Aksi nggak dikenal' }, 400);
});
