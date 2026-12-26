// ============================================================
//  LOVE QUEST — VERSI DEMO
//  {pasangan} = nama yang main (diisi pengunjung di halaman depan)
//  {pengirim} = nama yang ngasih game ini
// ============================================================

export const CONFIG = {
  // true = halaman demo. Otomatis jadi false kalau game pasangan (/c/<kode>) dimuat.
  demo: true,
  defaultNames: { pasangan: 'Ayang', pengirim: 'Aku' },

  // Diisi dari CMS untuk tiap pasangan (lihat js/boot.js). Di demo pakai nilai bawaan ini.
  names: null,              // { pasangan, pengirim }
  music: 'ceria',           // id lagu dari js/audio.js (TRACKS) atau 'off'
  theme: 'ungu',            // id tema dari js/themes.js (paket Premium)
  characters: { pasangan: 'owl', pengirim: 'cat' }, // id karakter dari js/themes.js (paket Premium)
  photos: { icon: null, letter: null, bonus: [null, null, null, null, null], faces: { pasangan: null, pengirim: null } },

  // Supabase untuk CMS (project khusus bisnis ini, terpisah dari project lain).
  cloud: {
    url: 'https://paymeqnshhmjqypergji.supabase.co',
    anonKey: 'sb_publishable_pDiStBz1jEdLO9q3AOB3Bw_RfeZP57y', // publishable key (aman ditaruh di sini)
    pushFunction: 'streak-push', // nama edge function pengirim notifikasi (harus sama persis dengan di Supabase)
    ownerFunction: 'owner-accounts', // nama edge function buat bikin/kelola akun pembeli dari /owner
    vapidPublicKey: 'BCcMyl6pfxXERZ0HZOe1KW2DpU3Egb5i1Jzj3eUmtA_PLs2S9i5v52oAxWBfRpjxaK051rZtJ0G4-2o9Cp4XYN0',
  },

  // Link pemesanan, contoh: 'https://wa.me/6281234567890?text=Halo%2C%20mau%20pesan%20Love%20Quest'
  // Kalau kosong, tombol pesan disembunyikan.
  orderUrl: 'https://wa.me/6285136086902?text=' + encodeURIComponent('Halo! Aku mau pesan Love Quest 💖'),
  // Bayar otomatis (Midtrans, lihat supabase/functions/checkout). Nyalain kalau edge function + key Midtrans udah siap.
  checkout: { enabled: true, fn: 'checkout' },
  // Meta Pixel (dataset Events Manager) buat iklan FB/IG. Kosongin buat matiin. Lihat js/pixel.js
  metaPixel: '1654558549096649',
  whatsapp: '6285136086902', // cuma buat kontak/bantuan (bayar semuanya otomatis lewat /bayar)

  // Jualan sekarang cuma 1 paket: semua fitur (paket 'custom' di database), sekali bayar, selamanya.
  // Harganya ikut pengaturan owner (prices.custom), cadangannya 99.000.
  // `value` = nilai tiap fitur buat disusun di kartu harga (dicoret, lalu ditotal). Ini nilai fitur, bukan klaim "harga lama".
  offer: {
    name: 'Love Quest Lengkap',
    price: 99000,
    items: [
      { icon: '🎮', text: '120 level petualangan + 20+ game duel & co-op berdua', value: 79000 },
      { icon: '😆', text: 'Muka kalian jadi karakter di game', value: 49000 },
      { icon: '💌', text: 'Pesan tiap level & surat rahasia, isi sendiri lewat CMS', value: 39000 },
      { icon: '💬', text: '100+ kartu Deep Talk buat ngobrol berdua', value: 29000 },
      { icon: '🐾', text: 'Pet 3D (16 hewan), streak & notif ngajak main', value: 29000 },
      { icon: '🎨', text: 'Logo app pakai foto kalian, 7 tema & 4 lagu', value: 25000 },
    ],
    perks: ['Sekali bayar, akses selamanya', 'Akun langsung jadi otomatis', 'Bisa diedit kapan aja'],
  },

  // Coba gratis: 11 game unggulan lawan bot "pasanganmu", tiap game 20 detik. Sisanya kekunci.
  // how: 'solo' = versi sendirian yang udah ada lawan botnya, 'net' = versi berdua dengan bot pura-pura jadi pasangan
  trial: {
    seconds: 20,
    games: [
      { id: 'pillow', name: 'Perang Bantal', img: 'bantal', tag: 'duel', how: 'solo' },
      { id: 'sumo', name: 'Sumo Gemoy', img: 'sumo', tag: 'duel', how: 'solo' },
      { id: 'balloon', name: 'Balon Berdua', img: 'balon', tag: 'co-op', how: 'net' },
      { id: 'cook', name: 'Masak Bareng', img: 'masak', tag: 'co-op', how: 'net' },
      { id: 'fly', name: 'Terbang Berdua', img: 'terbang', tag: 'co-op', how: 'net' },
      { id: 'penalty', name: 'Adu Penalti', img: 'penalti', tag: 'duel', how: 'solo' },
      { id: 'bomb', name: 'Bom Cinta', img: 'bom', tag: 'duel', how: 'solo' },
      { id: 'stackco', name: 'Susun Kue Berdua', img: 'kue', tag: 'co-op', how: 'net' },
      { id: 'memory', name: 'Kartu Kembar', img: 'kartu', tag: 'gantian', how: 'net' },
      { id: 'popco', name: 'Tap si Imut Berdua', img: 'pop', tag: 'co-op', how: 'net' },
      { id: 'race', name: 'Ngebut Pulang', img: 'balapan', tag: 'duel', how: 'net' },
      { id: 'puzzle', name: 'Puzzle Bareng', img: 'puzzle', tag: 'co-op', how: 'net' },
    ],
    locked: [
      { id: 'fight', name: 'Gelut Sayang', img: 'gelut', tag: 'duel' },
      { id: 'coop', name: 'Jalan Pulang Berdua', img: 'coop', tag: 'co-op' },
      { id: 'math', name: 'Adu Hitung', img: 'hitung', tag: 'duel' },
      { id: 'tebak', name: 'Tebak Pasangan', img: 'kuis', tag: 'kenalan' },
      { id: 'throwco', name: 'Lempar Hati Berdua', img: 'lempar', tag: 'co-op' },
      { id: 'catchco', name: 'Tangkap Cinta Berdua', img: 'tangkap', tag: 'co-op' },
      { id: 'simonco', name: 'Ingat Urutan Bareng', img: 'urutan', tag: 'co-op' },
      { id: 'odd', name: 'Cari yang Beda', img: 'beda', tag: 'adu cepet' },
    ],
  },

  // Model: sekali bayar, akses selamanya (nggak ada biaya bulanan).
  // Upgrade Love Quest → Premium = bayar selisihnya (Rp20.000).
  packages: [
    {
      name: 'Love Quest',
      price: 'Rp29.000',
      per: 'sekali bayar',
      note: 'Akses selamanya, tanpa biaya bulanan.',
      tag: 'Paling pas buat mulai',
      highlights: ['120 level game couple dimainin berdua', '21 game duel & kerja sama dari HP masing-masing', 'Isi sendiri lewat CMS: nama, pesan tiap level, foto, surat', 'Deep Talk 100+ kartu, peliharaan 3D & streak berdua', 'Pasangan lagi offline? Latihan lawan bot dulu'],
      features: [
        'Akun CMS (halaman admin) pribadi buat ngelola isi game sendiri, kapan aja, langsung dari HP',
        'Yang bisa kamu ganti: nama kalian, pesan tiap level, kuis, surat, foto surat & foto puzzle',
        'Foto kalian juga muncul di Puzzle Bareng & Kartu Kembar',
        'Perubahan langsung muncul di game pasanganmu, nggak perlu kirim link baru',
        'Petualangan berdua 120 level: 10 dunia, tiap level beres ada pesan dari kamu, surat rahasia kebuka tiap satu dunia tamat',
        'Game couple dimainin bareng dari HP masing-masing: sumo, adu hitung, balon berdua, masak bareng, perang bantal, bom, penalti, balapan, gelut, jalan pulang berdua, tebak pasangan, dll.',
        'Main bebas tanpa level: tiap main lagi makin susah, plus papan skor siapa yang paling sering menang',
        'Pasangan lagi offline? Tetep bisa latihan lawan bot',
        'Tebak Gambar & Gambar Udara: gambar pakai jari di depan kamera, pasangan nebak dari HP-nya',
        'Kartu Deep Talk: 100 pertanyaan buat ngobrol berdua, bisa ditambah pertanyaan sendiri',
        'Peliharaan 3D bareng (kucing): kasih makan, mandiin, ajak main tiap hari',
        'Streak berdua + notifikasi pengingat jam 7 malam',
        'Bisa dipasang di home screen & tetap bisa dimainin offline',
      ],
    },
    {
      name: 'Love Quest Premium',
      price: 'Rp49.000',
      per: 'sekali bayar',
      note: 'Akses selamanya. Udah punya Love Quest? Upgrade ke Premium cukup Rp20.000.',
      tag: 'Tampilan khusus buat kalian',
      highlights: ['Semua isi paket Love Quest', 'Muka kalian jadi karakter game', 'Logo aplikasi pakai foto kalian', 'Semua 16 hewan peliharaan + tema, karakter & lagu', 'Upgrade dari paket biasa cukup Rp20.000'],
      features: [
        'Semua isi paket Love Quest',
        'Muka, logo, tema, karakter & lagu juga bisa kamu atur dan ganti sendiri kapan aja di CMS',
        'Muka kalian jadi karakter game: yang terbang, lari, target lempar hati, sampai yang muncul di Tap si Imut',
        'Logo aplikasi di HP pakai foto kalian',
        'Tema warna pilihan kalian (6 pilihan)',
        'Karakter hewan kesukaan kalian (14 pilihan)',
        'Bebas pilih peliharaan 3D: 16 hewan (panda, rubah, pinguin, dll.)',
        '4 pilihan lagu',
      ],
    },
  ],

  // Pertanyaan Kartu Deep Talk tambahan dari pembeli (lewat CMS), satu string per kartu
  talkCustom: [],

  // Kode tanggal lahir berdua (diisi dari CMS) buat masuk ke profil: { pasangan: hash, pengirim: hash }
  profiles: {},

  // Pesan untuk level utama (6 per dunia, urut dunia 1 → 5)
  messages: [
    "Level pertama beres! {pasangan} emang jago dari awal, kayak waktu {pasangan} bikin {pengirim} jatuh cinta 😳", // Dunia 1
    "{pasangan} jago nangkep yaa… kayak hati {pengirim} yang udah lama ketangkep sama {pasangan} hehe 🧺",
    "Gemes banget sih mainnya. Eh, tapi yang main lebih gemes lagii 🐰",
    "Ingatan {pasangan} hebat banget! Semoga selalu inget juga kalau {pengirim} sayang {pasangan} 💕",
    "{pasangan} makin jago aja! {pengirim} bangga banget punya {pasangan} ✨",
    "Dunia Taman Bunga selesai! Tapi bunga paling cantik ya tetep {pasangan} 🌸",
    "Permennya emang manis, tapi tetep {pasangan} yang paling manis buat {pengirim} 🍭", // Dunia 2
    "{pasangan} tuh kayak gula, bikin hari-hari {pengirim} jadi manis terus 🍬",
    "Tap tap tap! Kalau {pengirim} jadi {karakter2} itu, maunya dielus {pasangan} terus hehe",
    "Makasih ya udah sabar sama {pengirim} selama ini 🥹",
    "Skill {pasangan} naik terus, kayak rasa sayang {pengirim} yang naik tiap hari hehe 📈",
    "Kota Permen beres! {pasangan} itu hadiah paling manis yang pernah {pengirim} dapet 🎁",
    "Pantai Cinta! Pengen deh liat sunset bareng {pasangan} 🌅", // Dunia 3
    "Ombak aja kalah sama semangat {pasangan} 🌊",
    "Senyum {pasangan} itu vitamin buat {pengirim} ☀️",
    "Ayoo tinggal dikit lagi! {pengirim} tau {pasangan} bisa 💪",
    "Keren banget! {pasangan} emang hebat 🥹",
    "Pantai Cinta beres! Sama {pasangan}, ke mana pun rasanya jadi seru 🏝️",
    "Dari miliaran bintang, {pengirim} tetep milih {pasangan} ⭐", // Dunia 4
    "Kalau {pasangan} lagi capek, inget ya: ada {pengirim} yang selalu di sini 🌙",
    "{pasangan} bersinar banget, bintangnya sampe minder ✨",
    "Kuenya tinggi banget sampe ke bintang! {pasangan} emang jago 🎂✨",
    "Satu level lagi! Semangat {pasangan} 🔥",
    "Dunia Langit Bintang beres! Eits, masih ada satu dunia lagi: rumah kita 🏡",
    "Selamat datang di rumah kita! 🏡 Dunia terakhir, ayo {pasangan}!", // Dunia 5
    "Nangkepnya jago banget, kayak {pasangan} yang udah nangkep hati {pengirim} dari lama 🧺",
    "{karakter}{karakter2} muncul terus, soalnya mereka kangen {pasangan} hehe",
    "{pengirim} lari-lari terus, kayak {pengirim} yang lari ke {pasangan} tiap kangen 🏃",
    "Ingatan {pasangan} kuat banget, jangan lupa inget juga semua momen kita yaa 🎵",
    "Yeay tamat! Makasih udah main sampai habis, sekarang buka suratnya yaa 💖",
  ],

  // Pesan stage tambahan (6 per dunia, urut a–f; nomor level ada di komentar)
  stageMessages: [
    "Mata {pasangan} jeli banget! Di mata {pengirim}, {pasangan} yang paling beda sendiri, paling cantik 👀", // Dunia 1 · Level 4 · Cari yang Beda
    "{pasangan} nemu jalan ke {pengirim}! Emang dari awal jalannya ke sini hehe 💞", // Dunia 1 · Level 8 · Labirin Cinta
    "{pasangan} terbang tinggi, kayak perasaan {pengirim} tiap liat {pasangan} 🕊️", // Dunia 1 · Level 6 · Terbang Tinggi
    "Tepat sasaran! Panah cinta {pasangan} kena terus ke hati {pengirim} 💘", // Dunia 1 · Level 9 · Panah Cinta
    "Kuenya tinggi banget! Nanti kita makan kue beneran bareng yaa 🎂", // Dunia 1 · Level 10 · Susun Kue
    "{pengirim} kena lempar hati terus 😆 dari dulu emang udah kena hati {pasangan} sih 🎯", // Dunia 1 · Level 11 · Lempar Hati

    "{pasangan} gemesin banget pas terbang hehe 🕊️", // Dunia 2 · Level 16 · Terbang Tinggi
    "Nemu lagi! Hati {pengirim} juga udah lama ketemu sama {pasangan} kan 🔍", // Dunia 2 · Level 22 · Cari yang Beda
    "Urutannya hafal semua! Pinter banget sih 🎵", // Dunia 2 · Level 18 · Ingat Urutan
    "Lemparannya jago! Kena {pengirim} terus, gapapa kok rela 😝🎯", // Dunia 2 · Level 20 · Lempar Hati
    "Pas banget di tengah! {pasangan} emang selalu tepat, termasuk pas milih {pengirim} hehe 💘", // Dunia 2 · Level 21 · Panah Cinta
    "Labirinnya muter-muter tapi tetep ketemu, kayak takdir hehe 🧭💖", // Dunia 2 · Level 23 · Labirin Cinta

    "{karakter}{karakter2} aja seneng dipencet {pasangan}, apalagi {pengirim}", // Dunia 3 · Level 28 · Ingat Urutan
    "Satu lagi di dunia ini! {pengirim} tau {pasangan} pasti bisa 🔥", // Dunia 3 · Level 35 · Terbang Tinggi
    "Mata {pasangan} tajem banget, nggak ada yang lolos 🔍", // Dunia 3 · Level 30 · Cari yang Beda
    "Sejauh apa pun jalannya, {pasangan} pasti sampe ke {pengirim} 🥹", // Dunia 3 · Level 34 · Labirin Cinta
    "Ombak boleh ganti-ganti, tapi sayang {pengirim} ke {pasangan} tetep sama 🌊", // Dunia 3 · Level 32 · Lempar Hati
    "Bidikan {pasangan} tepat banget, kayak {pasangan} yang tepat sasaran di hati {pengirim} 💘", // Dunia 3 · Level 33 · Panah Cinta

    "Lucu yaa kalian berdua di foto ini 💖", // Dunia 4 · Level 40 · Puzzle Foto
    "{pasangan} jago banget, padahal levelnya udah susah loh 😳", // Dunia 4 · Level 45 · Ingat Urutan
    "{pasangan} terbang sampe ke bintang, kayak {pasangan} yang bikin hari {pengirim} bersinar ✨", // Dunia 4 · Level 41 · Terbang Tinggi
    "Dari semua bintang, yang paling bersinar tetep {pasangan} ⭐", // Dunia 4 · Level 42 · Cari yang Beda
    "{pengirim} kena lagi 😆 lempar terus, nggak bakal kabur kok 🎯", // Dunia 4 · Level 44 · Lempar Hati
    "Makin susah tapi tetep kena! {pasangan} emang jago banget 💘", // Dunia 4 · Level 43 · Panah Cinta

    "Kue di rumah kita tinggi banget! Nanti bikin kue beneran bareng yuk 🎂", // Dunia 5 · Level 52 · Susun Kue
    "Di rumah kita nanti nggak perlu labirin, tinggal peluk aja hehe 🤗🏡", // Dunia 5 · Level 54 · Labirin Cinta
    "Kena lagi! {pengirim} nyerah deh, emang dari awal udah kalah sama {pasangan} 😆🎯", // Dunia 5 · Level 55 · Lempar Hati
    "{pasangan} terbang tinggi banget! Lucu banget sih 🕊️", // Dunia 5 · Level 57 · Terbang Tinggi
    "Yang beda ketemu terus! Tapi buat {pengirim}, {pasangan} itu nggak ada duanya 🔍", // Dunia 5 · Level 58 · Cari yang Beda
    "Hampir beres nih… makasih udah mainin game dari {pengirim} 🥰", // Dunia 5 · Level 59 · Panah Cinta
  ],

  // Pesan setelah level Bonus Puzzle Foto di akhir tiap dunia
  bonusMessages: [
    "Fotonya udah utuh lagi! Kalian lucu banget sih 📸💖",
    "Puzzle foto kedua beres! {pengirim} seneng liat {pasangan} main 🥰",
    "Makin jago nyusun foto, kayak nyusun kenangan bareng {pengirim} 🧩",
    "Puzzle versi susah beres! {pasangan} emang juara 🏆",
    "Puzzle terakhir beres! Makasih udah main sampai habis, love you {pasangan} 💖",
  ],

  // Kuis di akhir tiap dunia. answer: -1 = semua jawaban benar 😆
  quiz: [
    [
      { q: 'Siapa yang paling lucu sedunia?', options: ['{pasangan}', '{pasangan} banget', '{pasangan} pastinya', '{pasangan} 💖'], answer: -1, yes: 'Nggak ada jawaban salah, semuanya {pasangan} 😝' },
      { q: 'Berapa persen {pengirim} sayang {pasangan}?', options: ['50%', '99%', '100%', 'Tak terhingga ♾️'], answer: 3, yes: 'Betul! Nggak bisa diukur pakai angka 🥰' },
      { q: 'Kalau {pasangan} lagi bad mood, {pengirim} harus ngapain?', options: ['Diemin aja', 'Beliin makanan 🍜', 'Peluk 🤗', 'Beliin makanan terus peluk'], answer: 3, yes: 'Paket komplit! Siap laksanakan 🫡' },
    ],
    [
      { q: 'Apa yang paling {pengirim} suka dari {pasangan}?', options: ['Senyumnya', 'Ketawanya', 'Semuanya 💕', 'Pas ngambek lucu'], answer: 2, yes: 'Iya, semuanya! 😚' },
      { q: 'Kalau {pasangan} minta dipeluk jam 2 pagi, {pengirim}…', options: ['Pura-pura tidur', 'Langsung datang 🏃', 'Kirim stiker peluk', 'Peluk guling'], answer: 1, yes: 'Langsung meluncur! 🚀' },
      { q: 'Kalau {pengirim} telat bales chat, artinya…', options: ['Lupa', 'Lagi sibuk tapi tetep mikirin {pasangan}', 'Ketiduran 😴', 'Lupa tapi boong'], answer: 1, yes: 'Selalu kepikiran kok 🧠💖' },
    ],
    [
      { q: 'Emoji yang paling cocok buat {pasangan}?', options: ['🐰', '🌸', '☀️', 'Semuanya!'], answer: 3, yes: 'Lucu, cantik, dan bikin hangat ✨' },
      { q: 'Cara paling ampuh baikan kalau lagi ngambek?', options: ['Minta maaf', 'Bawain jajan 🍰', 'Gombalin', 'Semua jurus sekaligus'], answer: 3, yes: 'Combo attack! 💥💖' },
      { q: 'Tempat terbaik di dunia menurut {pengirim}?', options: ['Pantai', 'Gunung', 'Di samping {pasangan} 🥹', 'Kasur'], answer: 2, yes: 'Di mana pun, asal sama {pasangan} 🥹' },
    ],
    [
      { q: 'Kita cocoknya disebut…', options: ['Temen', 'Partner in crime', 'Pasangan paling lucu', 'B dan C'], answer: 3, yes: 'Partner in crime paling lucu 😎💕' },
      { q: 'Seberapa beruntung {pengirim} punya {pasangan}?', options: ['Beruntung banget', 'Paling beruntung 🍀', 'Nggak bisa diukur', 'Semua di atas'], answer: -1, yes: 'Semuanya bener 🍀' },
      { q: 'Pertanyaan terakhir: mau terus bareng?', options: ['Iya 💖', 'Iya dong!!', 'Pastinya 🥰', 'Selamanya ♾️'], answer: -1, yes: 'Yeay!! 🥹💖' },
    ],

    [
      { q: 'Kalau kita punya rumah nanti, harus ada apa?', options: ['{karakter}', '{karakter2}', 'Dapur buat bikin kue 🎂', 'Semuanya dong!'], answer: 3, yes: 'Setuju! Rumah kita harus lengkap 🏡' },
      { q: 'Hal pertama yang {pengirim} lakuin kalau ketemu {pasangan}?', options: ['Say hi 👋', 'Peluk 🤗', 'Cubit pipi', 'Peluk terus cubit pipi'], answer: 3, yes: 'Hehe bener, dua-duanya wajib 😝' },
      { q: 'Seberapa sayang {pengirim} sama {pasangan}?', options: ['Sayang', 'Sayang banget', 'Sayang banget banget', 'Nggak bisa dihitung ♾️'], answer: -1, yes: 'Semuanya bener, sayangnya nggak ada ujungnya 💖' },
    ],  ],

  // Pesan level 61–120 (dunia 6–10), diisi pembeli lewat CMS. Yang kosong pakai pesan bawaan (lihat duo-levels.js)
  duoMessages: [],

  // Surat rahasia di akhir tiap dunia (urut dunia 1–10). Dunia 5 = `finalLetter` di bawah: dari dulu kebukanya di level 60,
  // jadi surat yang udah ditulis pembeli lama tetap di tempatnya.
  letters: [
    `Hai {pasangan},

Satu dunia beres! Jujur, aku kira kita bakal nyerah di tengah jalan gara-gara rebutan menang 😆

Ini surat pertama dari sepuluh. Sengaja aku umpetin, biar kamu punya alasan buat main terus sama aku.

Lanjut ya, masih banyak yang mau aku ceritain 💌`,
    `Hai lagi, {pasangan} 🍬

Dua puluh empat level bareng kamu, dan aku belum bosen sama sekali. Sama gamenya, apalagi sama kamu.

Makasih ya udah nyempetin main, padahal harimu pasti udah panjang. Hal kecil kayak gini tuh berarti banget buat aku.

Jangan lupa makan. Permen di game nggak dihitung 😤`,
    `{pasangan},

Bayangin kita lagi duduk di pinggir pantai, nggak ngapa-ngapain, cuma dengerin ombak. Buat aku, itu udah cukup banget.

Aku nggak butuh tempat yang jauh atau mahal. Yang penting kamu di sebelah aku.

Nanti kita ke pantai beneran ya? Aku yang bawa tiker, kamu yang bawa jajan 🌊`,
    `{pasangan},

Kalau malem ini kamu lagi capek, baca surat ini pelan-pelan aja ya.

Kamu nggak harus selalu kuat. Kalau lagi berat, cerita ke aku. Aku mungkin nggak selalu punya solusinya, tapi aku selalu punya waktu buat dengerin.

Sekarang istirahat dulu. Besok kita main lagi 🌙`,
    null,
    `{pasangan},

Masuk hutan aja aku berani, asal bareng kamu. Sendirian mah ogah 🍄

Kadang kita juga suka nyasar, kan? Salah paham, diem-dieman, terus baikan lagi. Tapi ujungnya kita selalu ketemu jalan pulang.

Makasih ya udah sabar jalan bareng aku.`,
    `{pasangan},

Di luar mau sedingin apa pun, chat dari kamu tuh selalu bikin anget ❄️

Aku nggak selalu pinter ngomongnya, jadi aku tulis di sini aja: aku sayang kamu. Nggak pakai tapi.

Sini, peluk dulu 🧣`,
    `{pasangan},

Hubungan kita tuh mirip roller coaster. Ada naiknya, ada turunnya, ada teriaknya juga 🎢

Tapi kalau disuruh antre lagi dari awal, aku tetep mau naik. Asal yang duduk di sebelahku tetep kamu.

Habis ini kita ke taman hiburan beneran, yuk?`,
    `{pasangan},

Seratus delapan level. Kita udah sampai luar angkasa 🚀

Dari miliaran orang di bumi, kok bisa ya aku ketemunya sama kamu? Aku juga nggak ngerti, tapi aku bersyukur banget.

Tinggal satu dunia lagi. Di ujungnya ada surat terakhir. Siap-siap tisu ya.`,
    `{pasangan} sayang,

Seratus dua puluh level. Kita beneran nyelesain semuanya, berdua 👑

Aku bikin semua ini cuma buat satu orang, yaitu kamu. Tiap pesan dan tiap surat, semuanya aku siapin sambil bayangin muka kamu pas bacanya.

Makasih udah main sampai akhir. Makasih udah milih aku, tiap hari.

Game-nya boleh tamat. Kitanya jangan ya 💍`,
  ],

  finalLetter: `Hai {pasangan} sayang,

Kalau kamu lagi baca ini, berarti kamu udah main game kecil yang {pengirim} bikin khusus buat kamu. Hebat banget! 🥳

Setiap level, setiap pesan, dan setiap hati yang kamu tangkep, semuanya {pengirim} siapin sambil mikirin kamu.

Makasih ya udah jadi orang yang bikin hari-hari {pengirim} lebih berwarna.

Sayang kamu, hari ini, besok, dan seterusnya 💖`,
};

// Teks pesan bawaan (sebelum diganti isi CMS): pesan yang masih bawaan diganti pesan versi Main Berdua (lihat duo-levels.js)
export const DEFAULT_MSG = new Set([...CONFIG.messages, ...CONFIG.stageMessages]);
// Surat bawaan per dunia: dipakai kalau suratnya dikosongin
export const DEFAULT_LETTERS = CONFIG.letters.map((s) => s ?? CONFIG.finalLetter);
