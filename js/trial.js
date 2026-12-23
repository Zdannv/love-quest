// Coba gratis (/?lihat=coba): kenalin produknya, ujungnya ngajak beli.
// - Satu halaman utama: 11 game unggulan (lawan bot "pasanganmu"), sisanya kekunci, fitur lain diringkas.
// - Tiap game cuma 20 detik. Habis waktunya → popup promo (bisa ditutup) → balik ke halaman utama → tawaran lagi.
// - Nggak ada menu bawah, kode room, atau pilihan mode: tombol yang nempel cuma "Beli".
import { CONFIG } from './config.js';
import { esc } from './util.js';
import { offerList, offerTotalBox, offerCard, buyBar, rp, offerPrice, offerTotal, BUY_URL } from './offer.js';

const T = () => CONFIG.trial;
export const TRIAL_GAMES = () => T().games;
export const trialGame = (id) => T().games.find((g) => g.id === id) || null;
export const lockedGame = (id) => T().locked.find((g) => g.id === id) || null;
const IMG = (g) => `/img/lp/g/${g.img}.webp`;
const TAG = { duel: '⚔️ duel', 'co-op': '🤝 co-op', gantian: '🃏 gantian', kenalan: '💞 kenalan', 'adu cepet': '⚡ adu cepet' };
const FACE_ME = '/img/contoh/kirana.jpg', FACE_BOT = '/img/contoh/arga.jpg';
const PLAYED_KEY = 'lq-trial-played';
const played = () => { try { return JSON.parse(sessionStorage.getItem(PLAYED_KEY)) || []; } catch { return []; } };
export function markPlayed(id) { try { const p = played(); if (!p.includes(id)) sessionStorage.setItem(PLAYED_KEY, JSON.stringify([...p, id])); } catch {} }

// ---------- Halaman utama coba gratis ----------
export function renderHub(root) {
  const done = played();
  const games = T().games, locked = T().locked;
  root.innerHTML = `
    <div class="tr-wrap">
      <header class="tr-hero">
        <div class="tr-duo" aria-hidden="true">
          <figure><img src="${FACE_ME}" alt=""><figcaption>Kamu</figcaption></figure>
          <span class="tr-heart">💞</span>
          <figure class="bot"><img src="${FACE_BOT}" alt=""><figcaption>Pasanganmu <small>🤖 bot</small></figcaption></figure>
        </div>
        <h1>Coba main berdua 🎮</h1>
        <p>Di sini kamu main lawan <b>bot</b> yang jadi "pasanganmu". Kalau udah beli, lawannya <b>pasanganmu beneran</b>, main bareng dari HP masing-masing.</p>
        <ul class="tr-rules"><li>⏱️ Tiap game <b>${T().seconds} detik</b></li><li>🎁 Gratis, tanpa daftar</li><li>💞 Main berdua, bukan sendirian</li></ul>
      </header>

      <section class="tr-sec">
        <h2>🔥 Pilih game buat dicoba</h2>
        <ul class="tr-games">${games.map((g) => `
          <li><button type="button" data-trial-play="${g.id}" class="${done.includes(g.id) ? 'done' : ''}">
            <img src="${IMG(g)}" alt="" loading="lazy" decoding="async" width="320" height="400">
            <b>${esc(g.name)}</b><em>${TAG[g.tag] || esc(g.tag)}</em>
            <i class="tr-go">${done.includes(g.id) ? '✓ udah dicoba' : `▶ ${T().seconds} dtk`}</i>
          </button></li>`).join('')}
        </ul>
      </section>

      <section class="tr-sec">
        <h2>🔒 Kebuka setelah beli <small>dan masih banyak lagi</small></h2>
        <ul class="tr-games tr-locked">${locked.map((g) => `
          <li><button type="button" data-trial-lock="${g.id}">
            <img src="${IMG(g)}" alt="" loading="lazy" decoding="async" width="320" height="400">
            <b>${esc(g.name)}</b><em>${TAG[g.tag] || esc(g.tag)}</em><span class="tr-lock" aria-label="Terkunci">🔒</span>
          </button></li>`).join('')}
        </ul>
      </section>

      <section class="tr-sec">
        <h2>💌 Selain game, kalian juga dapet</h2>
        <div class="tr-feats">
          <button type="button" data-trial-feat="talk"><span>💬</span><b>Deep Talk</b><small>100+ kartu obrolan berdua</small></button>
          <button type="button" data-trial-feat="pet"><span>🐾</span><b>Peliharaan</b><small>Pet 3D yang dirawat bareng</small></button>
          <button type="button" data-trial-feat="letter"><span>✉️</span><b>Surat rahasia</b><small>Kebuka setelah namatin level</small></button>
          <button type="button" data-trial-feat="memo"><span>🏆</span><b>Kenangan</b><small>Skor, rekor & streak berdua</small></button>
        </div>
        <p class="tr-note">Fitur di atas cuma contoh. Di versi kalian, nama, muka, pesan & foto diganti punya kalian.</p>
      </section>

      <section class="tr-sec tr-offer">${offerCard()}</section>
    </div>`;
}

// ---------- Bar beli nempel di bawah ----------
export function mountBuyBar() {
  let bar = document.querySelector('#trial-buy');
  if (!bar) { bar = document.createElement('div'); bar.id = 'trial-buy'; bar.className = 'buy-bar trial-buy'; document.body.appendChild(bar); }
  bar.innerHTML = buyBar({ note: 'sekali bayar, semua fitur' });
  return bar;
}

// ---------- Jam 20 detik + chip "pasanganmu (bot)" di layar game ----------
// tick pakai setInterval (ikut berhenti pas dijeda); nunggu dulu selama cara main / buku resep kebuka
export function makeClock({ screen, stage, seconds, onEnd, sfx, peerText = 'ikut main bareng kamu' }) {
  const el = document.createElement('div');
  el.className = 'tr-hud';
  el.innerHTML = `<span class="tr-time" role="timer" aria-live="off"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5"/><circle class="p" cx="18" cy="18" r="15.5"/></svg><b>${seconds}</b></span>
    <span class="tr-peer"><img src="${FACE_BOT}" alt=""><span><b>Pasanganmu</b> <small>🤖 bot</small><i data-peer-status>${esc(peerText)}</i></span></span>`;
  screen.querySelector('.hud')?.after(el);
  const num = el.querySelector('b'), ring = el.querySelector('.p'), stat = el.querySelector('[data-peer-status]');
  let left = seconds, running = false, iv = 0, ended = false;
  const blocked = () => document.hidden || stage.querySelector('.howto, .ck-bookview.show, .countdown') || !screen.classList.contains('active');
  function paint() {
    const s = Math.ceil(left);
    num.textContent = s;
    ring.style.strokeDashoffset = String(97.4 * (1 - left / seconds));
    el.classList.toggle('low', left <= 5);
  }
  paint();
  return {
    start() {
      if (running || ended) return;
      running = true;
      iv = setInterval(() => {
        if (blocked()) return;
        const before = Math.ceil(left);
        left = Math.max(0, left - 0.25);
        if (Math.ceil(left) !== before && left <= 5 && left > 0) sfx?.('tick');
        paint();
        if (left <= 0 && !ended) { ended = true; clearInterval(iv); onEnd(); }
      }, 250);
    },
    status(t) { stat.textContent = t; },
    get left() { return left; },
    stop() { ended = true; clearInterval(iv); el.remove(); },
  };
}

// ---------- Popup promo di dalam game (waktu habis / game selesai) ----------
export function promoHtml({ game, reason = 'time', result = null }) {
  const name = esc(game?.name || 'game ini');
  const head = reason === 'time'
    ? `<span class="pm-kick">⏰ ${T().seconds} detik coba habis!</span><h2>Seru kan? Lanjutin bareng dia 💞</h2>`
    : `<span class="pm-kick">${esc(result?.icon || '🎉')} ${esc(result?.title || 'Selesai!')}</span><h2>Bayangin kalau lawannya dia beneran 💞</h2>`;
  return `
    <div class="pm">
      ${head}
      <div class="pm-duo" aria-hidden="true"><img src="${FACE_ME}" alt=""><span>🎮</span><img src="${FACE_BOT}" alt=""></div>
      <p>Barusan kamu main <b>${name}</b> lawan bot. Di versi lengkap, kamu mainnya sama <b>pasanganmu</b> dari HP masing-masing, <b>tanpa batas waktu</b>, pakai muka kalian berdua.</p>
      <ul class="pm-list">
        <li>✅ 20+ game berdua & 120 level kebuka semua</li>
        <li>✅ Muka, nama & pesan kalian di dalam game</li>
        <li>✅ Deep Talk, pet 3D, surat rahasia</li>
      </ul>
      <div class="pm-price"><s>${rp(offerTotal())}</s><b>${rp(offerPrice())}</b><small>sekali bayar, selamanya</small></div>
      <a class="btn big pm-go" href="${BUY_URL}" data-buy>💌 Beli sekarang</a>
      <button type="button" class="link-btn pm-back" data-trial-home>Balik ke menu coba</button>
    </div>`;
}

// ---------- Lembar tawaran dari bawah (pas balik ke halaman utama / pencet game kekunci) ----------
let sheetEl = null;
export function offerSheet({ kicker = '💞 Penawaran buat kamu', title, sub = '' } = {}) {
  closeSheet();
  sheetEl = document.createElement('div');
  sheetEl.className = 'os';
  sheetEl.innerHTML = `
    <div class="os-back" data-os-close></div>
    <div class="os-card" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <button type="button" class="os-x" data-os-close aria-label="Tutup">✕</button>
      <span class="os-kick">${esc(kicker)}</span>
      <h3>${esc(title)}</h3>
      ${sub ? `<p class="os-sub">${sub}</p>` : ''}
      ${offerList()}
      ${offerTotalBox()}
      <a class="btn big os-go" href="${BUY_URL}" data-buy>Beli sekarang · ${rp(offerPrice())}</a>
      <button type="button" class="link-btn os-later" data-os-close>Nanti dulu, coba game lain</button>
    </div>`;
  document.body.appendChild(sheetEl);
  requestAnimationFrame(() => sheetEl?.classList.add('show'));
  sheetEl.addEventListener('click', (e) => { if (e.target.closest('[data-os-close]')) closeSheet(); });
}
export function closeSheet() {
  if (!sheetEl) return;
  const el = sheetEl; sheetEl = null;
  el.classList.remove('show');
  setTimeout(() => el.remove(), 250);
}

// Variasi tawaran pas balik ke halaman utama (biar nggak itu-itu aja)
const BACK_OFFERS = [
  { kicker: '🎁 Masih penasaran?', title: 'Semua game kebuka, main bareng dia', sub: 'Yang barusan kamu coba cuma sebagian kecil. Ini semua yang kamu dapet:' },
  { kicker: '💞 Kado yang beda', title: 'Bikin versi kalian sekarang', sub: 'Akun langsung jadi setelah bayar. Isi nama, foto & pesan sendiri, kirim link-nya ke dia.' },
  { kicker: '⏱️ Tanpa batas 20 detik', title: 'Main sepuasnya, berdua', sub: 'Sekali bayar, selamanya. Nggak ada langganan bulanan.' },
];
let backN = 0;
export function backOffer() { const o = BACK_OFFERS[backN++ % BACK_OFFERS.length]; offerSheet(o); }
export function lockedOffer(id) {
  const g = lockedGame(id);
  offerSheet({ kicker: '🔒 Kekunci di mode coba', title: `${g ? g.name : 'Game ini'} kebuka setelah beli`, sub: 'Di versi lengkap semua 20+ game & 120 level bisa dimainin bareng pasanganmu.' });
}
