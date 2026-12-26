// Service worker Love Quest: bisa dipasang ke home screen, bisa dimainin offline,
// dan menampilkan notifikasi streak.
const CACHE = 'love-quest-v104';
const FONT_CACHE = 'love-quest-fonts';
const FX_CACHE = 'lq-fx-v1'; // ikon 3D (img/fx): nggak ikut kehapus tiap update
let dariSimpanan = false; // halaman yang lagi kebuka diambil dari simpanan (internet lambat / offline)?
const PHOTO_CACHE = 'love-quest-photos';
const AUDIO_CACHE = 'lq-audio-v1'; // celetukan & lagu tiap game (audio/): disimpan pas pertama dimainin, alamatnya ada penanda versinya

// Semua file game disimpan dari awal (kalau nambah file, tambahin juga di sini).
// Halaman admin/owner sengaja nggak disimpan: harus online.
const PRECACHE = [
  '/', '/index.html', '/manifest.webmanifest', '/css/style.css', '/css/app.css', '/css/layar.css', '/css/peta.css', '/css/pet.css', '/css/game3d.css', '/css/landing.css', '/css/offer.css', '/css/trial.css',
  '/js/offer.js', '/js/trial.js', '/js/trial-bots.js', '/js/pixel.js',
  '/js/boot.js', '/js/versi.js', '/js/main.js', '/js/config.js', '/js/audio.js', '/js/suara.js', '/js/suara-data.js', '/js/lagu-data.js', '/js/music.js', '/js/confetti.js', '/js/util.js', '/js/pause.js', '/js/fx.js', '/js/game-look.js', '/js/toon.js', '/js/scene.js', '/js/nav.js', '/js/welcome.js', '/js/track.js', '/js/stats.js', '/js/site.js', '/js/memories.js', '/js/pet.js', '/js/pet3d.js', '/js/pet-model.js', '/js/pet-room.js', '/js/pet-acc.js', '/js/pet-shop.js', '/js/daily.js', '/js/share.js', '/js/settings.js', '/js/game-loader.js', '/js/howto.js', '/js/games/race.js', '/js/games/fight.js', '/js/games/penalty.js', '/js/games/pillow.js', '/js/games/sumo.js', '/js/games/math.js', '/js/games/balloon.js', '/js/games/cook.js', '/js/games/bomb.js', '/js/games/coop.js', 
  '/js/streak.js', '/js/personal.js', '/js/themes.js', '/js/level-map.js', '/js/showcase.js', '/js/talk.js', '/js/talk-cards.js', '/js/online.js', '/js/series.js', '/js/online-games.js', '/js/profile.js', '/js/duo-levels.js', '/js/couple-questions.js', '/js/draw.js',
  '/js/games/memory.js', '/js/games/catch.js', '/js/games/pop.js', '/js/games/quiz.js', '/js/games/puzzle.js',
  '/js/games/odd.js', '/js/games/simon.js', '/js/games/fly.js', '/js/games/stack.js', '/js/games/runner.js',
  '/js/game3d.js', '/js/dunia3d.js', '/js/latar3d.js', '/js/layar3d.js', '/js/peta-rumah.js', '/img/lobi.webp', '/img/peta/m.webp', '/js/peta.js', '/js/ikon.js', '/js/peta-titik.js', '/js/pesan.js', '/js/salin.js', '/js/kunci.js', '/js/gerbang.js', '/js/akun.js', '/css/gerbang.css', '/js/surat.js', '/css/surat.css', '/js/gambar-kata.js', '/js/riwayat.js', '/js/penyelamat.js', '/js/rupa.js', '/js/karakter.js', '/js/grade.js', '/js/etalase.js', '/js/belanja.js', '/js/paket.js', '/js/iklan.js', '/js/chat.js', '/js/mewah.js', '/js/pasang.js', '/js/games/balloon3d.js', '/js/games/bomb3d.js', '/js/games/catch3d.js', '/js/games/cook3d.js', '/js/games/cook-menu.js', '/js/games/coop3d.js', '/js/games/fight3d.js', '/js/games/fly3d.js', '/js/games/maze3d.js', '/js/games/penalty3d.js', '/js/games/pop3d.js', '/js/games/race3d.js', '/js/games/runner3d.js', '/js/games/stack3d.js', '/js/games/sumo3d.js', '/js/games/throw3d.js', '/js/games/timing3d.js', '/js/games/pillow3d.js', '/img/game/bantal.webp',
  '/js/games/throw.js', '/js/games/maze.js', '/js/games/timing.js',
  '/img/contoh-foto.jpg',
  ...['peluk', 'kangen', 'sayang', 'muah', 'ngambek', 'maaf', 'gas', 'ngakak', 'bobo', 'oke', 'laper', 'semangat'].map((n) => `/img/stiker/${n}.webp`),
  ...['ayam', 'bawang', 'cabai', 'daging', 'lontong', 'mie', 'nasi', 'roti', 'selada', 'telur', 'tempe', 'tomat', 'piring', 'balado', 'burger', 'gado', 'geprek', 'lalapan', 'miegoreng', 'nasgor', 'penyet', 'rendang', 'salad', 'sate', 'semur', 'soto', 'steak'].map((n) => `/img/cook/${n}.webp`), // bahan & masakan Masak Bareng
  ...['kirana', 'arga', 'kirana-arga'].map((n) => `/img/contoh/${n}.jpg`),
  '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png', '/icons/apple-touch-icon.png', '/icons/badge-96.png', '/icons/favicon-64.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      // satu file gagal nggak bikin semuanya gagal
      .then((c) => Promise.allSettled(PRECACHE.map((url) => c.add(new Request(url, { cache: 'reload' })))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  const keep = [CACHE, FONT_CACHE, PHOTO_CACHE, FX_CACHE, AUDIO_CACHE];
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Ambil dari simpanan dulu; kalau belum ada, ambil dari internet lalu simpan
function cacheFirst(cacheName, req) {
  return caches.open(cacheName).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok || res.type === 'opaque') c.put(req, res.clone());
    return res;
  })));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Font Google: simpan sekali, pakai terus
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(cacheFirst(FONT_CACHE, req));
    return;
  }
  // Foto pasangan dari CMS (Supabase Storage): nama filenya unik & nggak pernah berubah
  if (url.hostname.endsWith('.supabase.co') && url.pathname.includes('/storage/v1/object/public/')) {
    e.respondWith(cacheFirst(PHOTO_CACHE, req).catch(() => Response.error()));
    return;
  }
  // Selain itu cuma file situs sendiri (API Supabase tetap langsung ke internet)
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith('/video/')) return; // video diputar sepotong-sepotong, biar browser yang ngurus
  if (url.pathname.startsWith('/audio/')) { e.respondWith(cacheFirst(AUDIO_CACHE, req)); return; }
  if (url.pathname.startsWith('/img/fx/') || url.pathname.startsWith('/img/peta/')) { e.respondWith(cacheFirst(FX_CACHE, req)); return; } // ikon 3D & gambar peta: simpan permanen
  if (url.pathname === '/admin' || url.pathname.startsWith('/admin.') || url.pathname === '/owner' || url.pathname.startsWith('/owner.')) return;

  const fromCache = () => caches.match(req, { ignoreSearch: true })
    .then((hit) => hit || (req.mode === 'navigate' ? caches.match('/index.html') : null));
  const saveCopy = (res) => {
    if (res.ok && res.status === 200) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
    }
    return res;
  };

  // Gambar & ikon: langsung dari simpanan (cepat, nggak nunggu internet)
  if (/\.(?:jpg|jpeg|png|webp|gif)$/i.test(url.pathname)) {
    e.respondWith(fromCache().then((hit) => hit || fetch(req).then(saveCopy)).catch(() => Response.error()));
    return;
  }

  // Kode & halaman game (termasuk /c/<kode>): versi terbaru dari internet. Yang nentuin cuma halamannya: kalau 4 detik nggak dateng,
  // satu halaman itu SEMUANYA dari simpanan. Jangan per berkas, nanti yang baru & lama kecampur (kejadian di v102).
  const halaman = req.mode === 'navigate';
  if (halaman) dariSimpanan = false;
  const simpanan = () => caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }).then((hit) => hit || (halaman ? c.match('/index.html') : null)));
  if (!halaman && dariSimpanan) { e.respondWith(simpanan().then((hit) => hit || fetch(req).then(saveCopy)).catch(() => Response.error())); return; }
  e.respondWith(new Promise((resolve) => {
    let beres = false;
    const pakaiSimpanan = () => simpanan().then((hit) => { if (hit && !beres) { beres = true; if (halaman) dariSimpanan = true; resolve(hit); } return hit; });
    const timer = setTimeout(pakaiSimpanan, halaman ? 4000 : 20000);
    fetch(req).then((res) => {
      clearTimeout(timer);
      if (!beres) { beres = true; saveCopy(res); resolve(res); } // telat dateng: jangan disimpan, biar simpanannya tetep satu versi
    }).catch(() => { clearTimeout(timer); pakaiSimpanan().then((hit) => { if (!beres) { beres = true; resolve(hit || Response.error()); } }); });
  }));
});

self.addEventListener('push', (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch { data = { body: e.data?.text() }; }
  const jobs = [
    self.registration.showNotification(data.title || 'Love Quest 💖', {
      body: data.body || '',
      icon: '/icons/icon-192.png',
      badge: '/icons/badge-96.png',
      tag: data.tag || 'streak',
      renotify: true,
      vibrate: data.tag === 'invite' ? [120, 60, 120] : undefined,
      data: { url: data.url || '/' },
    }),
  ];
  if (typeof data.badge === 'number' && self.navigator.setAppBadge) {
    jobs.push(self.navigator.setAppBadge(data.badge).catch(() => {}));
  }
  e.waitUntil(Promise.all(jobs));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = e.notification.data?.url || '/';
  const t = new URL(target, self.location.origin);
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
      // game-nya udah kebuka: pakai jendela itu (ajakan main → langsung pindah ke menu Berdua)
      const win = wins.find((w) => 'focus' in w && new URL(w.url).pathname === t.pathname);
      if (win) { if (t.searchParams.get('duo') === '1') win.postMessage({ type: 'open-duo' }); if (t.searchParams.get('chat') === '1') win.postMessage({ type: 'open-chat' }); return win.focus(); }
      return self.clients.openWindow(target);
    }),
  );
});
