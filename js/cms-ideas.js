// Contoh isi buat CMS (lembar "Pilih contoh"). Pesan gombalnya di js/pesan.js, karena dipakai juga jadi pesan bawaan di game.
// {pasangan} = yang main, {pengirim} = yang ngasih. Aku = pengirim, kamu = pasangan. Yang ada [kurung siku] diisi sendiri.
import { CONFIG } from './config.js';
import { PESAN } from './pesan.js';

export const CONTOH_PESAN = {
  ...PESAN,
  LDR: [
    'Jaraknya jauh, tapi kamu tetep yang paling deket 📍',
    'Kita beda kota, tapi bulannya sama. Lihat ke atas, aku juga lagi lihat 🌕',
    'Satu hari lewat lagi. Berarti satu hari lebih deket buat ketemu ✈️',
    'Sinyal boleh ilang, sayangnya jangan 📡',
    'Nanti pas ketemu, aku mau peluk dulu. Ngobrolnya belakangan 🤗',
    'Kalau kangen bisa dikirim lewat paket, kurirnya udah resign dari kemarin 📦',
    'Aku lebih hafal jam tidur kamu daripada jadwal aku sendiri 🕙',
    'LDR itu berat, tapi lebih berat kalau bukan sama kamu 🧳',
    'Titip peluk lewat layar dulu ya. Sisanya pas ketemu 📱',
    'Jauhnya ratusan kilo, alasannya cuma satu: kamu 🛣️',
  ],
  'Isi sendiri': [
    'Inget nggak waktu kita [momen lucu kalian]? Aku masih suka ketawa sendiri kalau inget 😆',
    'Hal kecil yang aku suka dari kamu: [isi sendiri]. Kecil, tapi bikin sayang banget 🤍',
    'Nanti pas ketemu, aku mau [rencana kalian] bareng kamu. Deal? 🤝',
    'Pertama kali lihat kamu di [tempatnya], aku udah mikir: nah, ini dia 👀',
    'Lagu [judul lagunya] sekarang resmi jadi lagu kamu. Tiap denger, keinget terus 🎶',
    'Makasih ya waktu itu kamu [kebaikan dia]. Aku nggak akan lupa 🌷',
    'Panggilan [panggilan sayang] cuma boleh aku yang pakai. Titik 😤',
    'Kalau kamu menang lagi, aku traktir [makanan favorit dia] 🍽️',
    'Maaf ya soal [kejadiannya]. Aku belajar, dan aku tetep sayang kamu 🫂',
    'Target kita tahun ini: [target kalian]. Bareng-bareng ya 🎯',
  ],
};

const S = CONFIG.letters, bawaan = (judul, wi) => ({ judul, isi: S[wi] ?? CONFIG.finalLetter });
export const CONTOH_SURAT = {
  'Dari hati': [
    bawaan('Surat pertama', 0), bawaan('Hal kecil yang aku suka', 1), bawaan('Makasih ya', 2), bawaan('Kamu itu hebat', 8), bawaan('Sejauh ini, berdua', 4), bawaan('Surat terakhir', 9),
    { judul: 'Singkat aja', isi: `{pasangan},

Suratnya pendek aja.

Aku sayang kamu. Udah. Sisanya aku omongin pas ketemu 🤍` },
  ],
  Momen: [
    { judul: 'Selamat ulang tahun', isi: `Selamat ulang tahun, {pasangan}! 🎂

Hari ini banyak yang ngasih kamu ucapan. Aku mau ngasih janji kecil: aku bakal ada, di hari yang rame kayak gini, juga di hari yang biasa aja.

Semoga tahun ini lebih baik ke kamu. Semoga yang kamu doain diam-diam, kejadian satu-satu.

Tiup lilinnya, terus sebut nama aku. Becanda. Tapi boleh 😌` },
    { judul: 'Happy anniversary', isi: `Happy anniversary, {pasangan}!

Udah [berapa lama] kita bareng. Ada ketawanya, ada nangisnya, ada ribut gara-gara mau makan di mana.

Kalau disuruh ngulang dari awal, aku mau. Sama ribut-ributnya juga.

Makasih udah jalan sejauh ini sama aku. Lanjut terus ya 🥂` },
    bawaan('Maaf ya', 5), bawaan('Kalau kamu lagi capek', 3), bawaan('Rencana kita', 7),
  ],
  Kangen: [
    bawaan('Lagi kangen', 6),
    { judul: 'Buat yang LDR', isi: `{pasangan},

Kita jauh, aku tau. Kadang cuma bisa lihat kamu lewat layar, itu pun sinyalnya suka jahat.

Tapi jarak ngajarin aku satu hal: sayang itu bukan soal seberapa sering ketemu, tapi seberapa sering keinget. Dan kamu ada terus di kepala aku.

Sabar sedikit lagi ya. Nanti pas ketemu, aku nggak mau lepas duluan ✈️` },
  ],
  Lucu: [
    { judul: 'Surat resmi', isi: `Kepada Yth. {pasangan},

Dengan surat ini saya, {pengirim}, melaporkan bahwa senyum Anda telah mengganggu ketertiban hati saya 📄

Sehubungan dengan itu, saya menuntut ganti rugi berupa satu pelukan, dua jam telponan, dan pap setiap hari.

Kalau tidak dipenuhi, saya bakal makin sayang. Ini ancaman.` },
    { judul: 'Pengakuan dosa', isi: `{pasangan},

Aku mau ngaku. Yang ngabisin jajan kamu waktu itu, aku. Yang pura-pura ketiduran pas disuruh pilih tempat makan, aku juga.

Yang diem-diem nyimpen foto kamu pas lagi merem, ya aku.

Tapi yang paling sayang sama kamu juga aku. Jadi impas ya? 😇` },
  ],
};

// Pertanyaan Deep Talk tambahan
export const CONTOH_TANYA = {
  'Tentang kita': [
    'Momen kita yang paling pengen kamu ulang?', 'Foto kita yang paling kamu suka yang mana?', 'Lagu apa yang paling ngingetin kamu sama kita?', 'Kapan kamu sadar kalau kamu sayang aku?',
    'Apa yang kamu pikirin pas pertama kali lihat aku?', 'Kalau kita lagi ribut, cara baikan favorit kamu apa?', 'Besok kita libur seharian, kamu mau ngapain bareng aku?', 'Lima tahun lagi, kamu bayangin kita kayak gimana?',
  ],
  'Tentang aku': [
    'Kapan terakhir kali kamu kangen aku banget?', 'Hal apa dari aku yang paling bikin kamu betah?', 'Kebiasaan aku yang paling bikin kamu gemes?', 'Hal kecil apa yang aku lakuin, tapi berarti banget buat kamu?',
    'Apa yang pengen kamu denger dari aku lebih sering?', 'Kapan kamu ngerasa paling disayang sama aku?', 'Hal apa yang belum pernah kamu ceritain ke aku?', 'Satu janji kecil yang pengen aku bikin buat kamu?',
  ],
};

// Surat bawaan versi lama yang kesimpen di akun pembeli (panjang & awal paragraf keduanya): dihitung masih contoh
const SURAT_LAMA = [[265, 'Satu dunia beres! Jujur, aku kira '], [296, 'Dua puluh empat level bareng kamu,'], [290, 'Bayangin kita lagi duduk di pinggi'], [279, 'Kalau malem ini kamu lagi capek, b'], [377, 'Kalau kamu lagi baca ini, berarti '], [249, 'Masuk hutan aja aku berani, asal b'], [204, 'Di luar mau sedingin apa pun, chat'], [251, 'Hubungan kita tuh mirip roller coa'], [262, 'Seratus delapan level. Kita udah s'], [340, 'Seratus dua puluh level. Kita bene']];
export const suratLama = (t) => SURAT_LAMA.some(([n, awal]) => t.length === n && t.includes(awal));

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
