// Bank ide buat CMS: tombol "💡 Kasih ide" di pesan level & kuis.
// {pasangan} = yang main, {pengirim} = yang ngasih. Kalimat ditulis dari sudut pandang pengirim (aku = pengirim, kamu = pasangan).
// Yang ada [kurung siku] sengaja dikosongin buat diisi sendiri.

export const MSG_IDEAS = [
  'Level beres! Btw aku masih inget pertama kali chat sama kamu, deg-degannya kerasa sampe sekarang 🫣',
  'Kamu menang lagi? Oke fine. Traktir boba sebagai ganti rugi ya 🧋',
  'Fun fact: tiap kamu ketawa, aku ikut senyum. Nyebelin, tapi aku suka 😤💕',
  'Kalau hari ini capek, istirahat dulu ya. Aku bangga sama kamu, serius 🫶',
  '{pasangan} level up! Sayangnya {pengirim} juga, tiap hari ⬆️',
  'Kamu jago banget sih. Curang ya? Pasti curang 🤨',
  'Lagi kangen. Udah, itu aja pesannya 🥺',
  'Inget nggak waktu kita [isi kenangan kalian]? Aku masih suka senyum sendiri kalau inget itu',
  'Makasih udah jadi tempat pulang paling nyaman 🏠',
  'Kita tuh tim paling kompak. Kecuali pas milih mau makan apa 😂',
  'Jarak jauh, tapi kamu tetep yang paling deket. Cheesy? Biarin 🙈',
  'Semangat buat hari ini! Kalau udah beres, kabarin aku ya 📱',
  'Kamu tuh alasan aku senyum liat HP. Iya kamu, bukan meme 🤭',
  'Level ini beres. PR kita tinggal satu: ketemu lagi secepatnya ✈️',
  'Plot twist: hadiah level ini adalah… aku. Nggak bisa ditolak 😌',
  'Aku nggak jago ngomong manis, jadi aku bikinin game aja. Semoga kebaca ya 💌',
  'Makasih udah sabar sama aku yang kadang nyebelin. Kadang ya, bukan sering 😅',
  'Kalau kamu baca ini, berarti kamu udah jago. Aku? Masih kalah terus 😭',
  'Satu level lagi selesai, satu hari lagi aku makin sayang. Gitu aja sih 🤍',
  'Udah minum air putih belum hari ini? Pengingat dari yang sayang kamu 💧',
  'Rekor baru! Screenshot dong, mau aku pamerin 📸',
  'Masih inget lagu yang pertama kali kita dengerin bareng? Aku masih puter sampe sekarang 🎧',
  '{pasangan} = player favorit {pengirim}. Nggak ada saingan 🎮',
  'Nanti pas ketemu, aku mau [isi rencana kalian] bareng kamu. Deal? 🤝',
  'Hal kecil yang aku suka dari kamu: [isi sendiri]. Kecil, tapi bikin aku sayang banget',
  'Capek main? Sini, aku pukpuk dari jauh 🫂',
  'Aku nggak janji selalu bales chat cepet, tapi aku janji selalu balik ke kamu 🤍',
  'Gimana, seru nggak? Kalau seru, bilang makasih. Kalau nggak seru, tetep bilang makasih 😤',
  'Btw kamu cakep hari ini. Aku emang nggak liat, tapi aku yakin 😎',
  'Kita udah sejauh ini. Lanjut terus ya, level berikutnya bareng aku 🚀',
  'Kalau ada lomba pasangan paling gemes, kita nggak usah ikut. Udah pasti menang 🏆',
  'Ini pesan rahasia. Isinya: aku sayang kamu. Udah, jangan bilang siapa-siapa 🤫',
  'Kamu tau nggak bagian favorit aku tiap hari? Pas dapet chat dari kamu 💬',
  'Maaf ya kalau aku pernah bikin kamu bete. Makasih udah tetep di sini 🌷',
  'Next level unlocked: jalan-jalan bareng. Kapan? Kamu yang tentuin 🗺️',
];

// answer: index jawaban benar (0–3), -1 = semua benar
export const QUIZ_IDEAS = [
  { q: 'Hal yang paling bikin {pengirim} kangen sama {pasangan}?', options: ['Ketawanya', 'Cara ngambeknya', 'Chat panjang tengah malem', 'Semuanya, jelas'], answer: -1, yes: 'Bener semua. Kangennya nggak milih-milih 🥺' },
  { q: 'Kalau {pengirim} lagi bete, obatnya apa?', options: ['Dichat {pasangan}', 'Ditelpon {pasangan}', 'Dikirimin jajan', 'Ketemu {pasangan}'], answer: -1, yes: 'Intinya: {pasangan} 🫶' },
  { q: 'Siapa yang lebih sering bilang kangen duluan?', options: ['{pasangan}', '{pengirim}', 'Barengan', 'Nggak ada yang mau ngaku'], answer: -1, yes: 'Semua jawaban diterima, yang penting kangen 😆' },
  { q: 'Date paling ideal versi kita?', options: ['Nongkrong di kafe', 'Jalan-jalan random', 'Rebahan sambil nonton', 'Yang penting bareng'], answer: -1, yes: 'Apa pun, asal bareng kamu ✨' },
  { q: 'Kalau {pasangan} jadi makanan, jadi apa?', options: ['Martabak manis', 'Seblak level 5', 'Boba', 'Indomie tengah malem'], answer: -1, yes: 'Apa pun itu, tetep favorit {pengirim} 😋' },
  { q: 'Emoji yang paling {pasangan} banget?', options: ['🥺', '😤', '🤭', '🫶'], answer: -1, yes: 'Semuanya kamu banget sih 😆' },
  { q: '{pengirim} paling sering ngapain kalau kangen?', options: ['Scroll foto kita', 'Buka chat lama', 'Dengerin lagu galau', 'Main game ini'], answer: -1, yes: 'Ketauan deh 🙈' },
  { q: 'Siapa yang lebih jago main game ini?', options: ['{pasangan} dong', '{pengirim}', 'Seri', 'Tergantung mood'], answer: 0, yes: 'Iya iya, kamu yang jago 🙄💕' },
  { q: 'Kalau lagi berantem, siapa yang minta maaf duluan?', options: ['{pasangan}', '{pengirim}', 'Dua-duanya', 'Yang laper duluan'], answer: -1, yes: 'Yang penting baikan lagi 🤝' },
  { q: 'Hal yang paling {pengirim} suka dari {pasangan}?', options: ['Senyumnya', 'Perhatiannya', 'Sabarnya', 'Semua, nggak bisa milih'], answer: 3, yes: 'Udah dibilang, nggak bisa milih 😌' },
  { q: 'Kalau bisa teleport sekarang, {pengirim} mau ke mana?', options: ['Ke tempat {pasangan}', 'Ke rumah {pasangan}', 'Ke sebelah {pasangan}', 'Pokoknya deket {pasangan}'], answer: -1, yes: 'Jawabannya sama semua, ketauan ya 😆' },
  { q: 'Rencana kita tahun depan?', options: ['Liburan bareng', 'Nabung bareng', 'Makin jarang berantem', 'Semua di atas'], answer: 3, yes: 'Aamiin! Bareng-bareng ya 🙏' },
  { q: 'Kalau {pasangan} ngambek, cara paling ampuh biar baikan?', options: ['Bawain jajan', 'Minta maaf yang tulus', 'Peluk', 'Ketiganya sekaligus'], answer: 3, yes: 'Combo terbaik 🍫🫂' },
  { q: 'Seberapa sayang {pengirim} sama {pasangan}?', options: ['Banget', 'Banget banget', 'Nggak bisa diukur', 'Semua bener'], answer: 3, yes: 'Nah, pinter 🫶' },
  { q: 'Waktu paling enak buat telponan?', options: ['Pagi sebelum aktivitas', 'Pas istirahat', 'Malem sebelum tidur', 'Kapan aja asal sama kamu'], answer: -1, yes: 'Telpon aku sekarang juga boleh 📞' },
  { q: 'Kebiasaan {pasangan} yang paling bikin gemes?', options: ['Ngambek tapi minta dibujuk', 'Typo pas buru-buru', 'Ketawa sendiri', 'Ngantuk tapi maksa melek'], answer: -1, yes: 'Gemes semua, nggak ada obat 😆' },
  { q: 'Kalau kita jadi duo di film, genrenya apa?', options: ['Rom-com', 'Komedi receh', 'Petualangan', 'Drama Korea'], answer: -1, yes: 'Yang pasti happy ending 🎬' },
  { q: 'Hadiah yang paling {pasangan} suka?', options: ['Makanan', 'Barang lucu', 'Surat tulisan tangan', 'Waktu bareng'], answer: -1, yes: 'Catet, {pengirim} inget semuanya 📝' },
];

// Ambil satu ide acak yang beda dari yang terakhir dipakai
export function pickIdea(bank, current = '') {
  const pool = bank.filter((x) => (typeof x === 'string' ? x : x.q) !== current);
  return pool[Math.floor(Math.random() * pool.length)];
}
