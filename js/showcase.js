// Contoh "versi jadi" buat halaman depan: pasangan fiktif yang sudah di-custom lengkap.
// Dibuka lewat /?lihat=<id>. Semuanya lokal (tanpa database). Foto contoh: gambar AI (dibuat sendiri).
const IMG = '/img/contoh/';

export const SHOWCASES = {
  // Coba gratis dari landing: yang main = "Kamu", lawan / partnernya bot = "Pasanganmu".
  // Fotonya contoh (gambar AI). Di versi asli, muka & nama ini diganti punya kalian.
  coba: {
    tagline: 'Coba gratis · lawan bot dulu',
    names: { pasangan: 'Kamu', pengirim: 'Pasanganmu' },
    theme: 'ungu',
    characters: { pasangan: 'hamster', pengirim: 'fox' },
    music: 'lucu',
    photo: 'kirana-arga.jpg',
    faces: { pasangan: 'kirana.jpg', pengirim: 'arga.jpg' },
    birthdays: { pasangan: '2015-02-14', pengirim: '2013-05-20' },
    talkCustom: [
      'Kapan pertama kali kamu ngerasa kangen aku?',
      'Kalau kita liburan berdua lagi, mau ke mana dulu?',
    ],
    messages: {
      0: 'Level pertama beres berdua! Liat deh, yang terbang muka kita hehe 📸',
      2: 'Balonnya sampai! Kalau bareng kamu, terbang setinggi apa pun berani 🎈',
    },
    finalLetter: `Hai sayang,

Ini contoh surat rahasia. Di versi kalian, surat ini kamu yang nulis, dan baru kebuka setelah kalian namatin level bareng.

Isinya bebas: ucapan anniv, permintaan maaf, atau sekadar "makasih udah ada" 💙`,
  },
};
// Link lama (iklan / postingan sebelumnya) tetap jalan
const ALIAS = { 'kirana-arga': 'coba' };

// Isi CONFIG dari contoh yang dipilih
export function applyShowcase(CONFIG, id) {
  id = ALIAS[id] || id;
  const s = SHOWCASES[id];
  if (!s) return false;
  CONFIG.demo = false;
  CONFIG.showcase = id;
  CONFIG.trialMode = id === 'coba'; // mode coba gratis (lihat js/trial.js)
  CONFIG.slug = `contoh-${id}`;
  CONFIG.names = { ...s.names };
  CONFIG.theme = s.theme;
  CONFIG.characters = { ...s.characters };
  CONFIG.music = s.music;
  CONFIG.photos = {
    letter: IMG + s.photo,
    bonus: CONFIG.photos.bonus.map(() => IMG + s.photo),
    faces: { pasangan: IMG + s.faces.pasangan, pengirim: IMG + s.faces.pengirim },
  };
  CONFIG.messages = CONFIG.messages.map((m, i) => s.messages[i] ?? m);
  CONFIG.finalLetter = s.finalLetter;
  CONFIG.talkCustom = s.talkCustom || [];
  CONFIG.showcaseBirthdays = s.birthdays || null;
  return true;
}
