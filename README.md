# Love Quest 💖

Game web lucu yang bisa di-custom pembeli untuk pasangannya: 5 dunia × 12 game yang beda-beda (60 level) + 5 bonus puzzle foto,
13 jenis mini-game, muka pasangan jadi karakter game, streak berdua + notifikasi, dan bisa dimainin offline.

| Alamat | Isi |
|---|---|
| `/` | Demo untuk calon pembeli (isi nama, foto & muka sendiri, Dunia 1 terbuka, contoh streak, info paket) |
| `/c/<kode>` | Game milik satu pasangan, isinya dimuat dari CMS |
| `/admin` | CMS: pembeli login lalu ganti nama, lagu, foto, surat, pesan tiap level, kuis, dan (paket Premium) tema & karakter |
| `/owner` | Halaman owner: bikin akun pembeli + paketnya (selamanya / masa aktif), ganti password, hapus akun |

Tes lokal: `/?c=<kode>` sama dengan `/c/<kode>`, dan `/admin.html?contoh` membuka editor tanpa login (nggak menyimpan apa pun).

## Setup CMS (Supabase)

Pakai project Supabase **baru** khusus bisnis ini.

1. **SQL Editor → New query**: paste isi `supabase/schema.sql`, lalu **Run**.
2. **Authentication → Sign In / Providers → Email**: pastikan aktif. Akun pembeli dibuat dari `/owner` (langsung terkonfirmasi, tanpa email).
3. **Project Settings → API**: salin Project URL & publishable key ke `cloud.url` dan `cloud.anonKey` di `js/config.js`.

Keamanan:
- Isi game cuma bisa diambil lewat kodenya (`get_couple`), nggak ada cara melihat daftar semua game.
- Pembeli cuma bisa melihat & mengubah game miliknya sendiri, dan cuma bisa upload foto ke foldernya sendiri.

## Setup tahap 2 (langganan, owner, tema, streak)

1. **SQL Editor**: jalankan `supabase/migration-2.sql`, tapi ganti dulu `GANTI_DENGAN_EMAIL_KAMU` di baris terakhir dengan email akun CMS kamu.
2. **Edge Functions → Deploy a new function → Via Editor**: nama **`streak-push`** (persis), paste `supabase/functions/streak-push/index.ts`, deploy, lalu matikan **Verify JWT**.
3. **Edge Functions → Secrets**: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:email-kamu`), `CRON_SECRET`.
4. **SQL Editor**: jalankan `supabase/cron.sql` (ganti `ISI_CRON_SECRET`).

5. **SQL Editor**: jalankan `supabase/migration-3.sql` (biar main pas offline tetap kecatat di streak dengan tanggal yang benar).
6. **SQL Editor**: jalankan `supabase/migration-4.sql` (muka jadi karakter & pilihan lagu cuma buat paket Premium).

7. **SQL Editor**: jalankan `supabase/migration-5.sql` (pembeli nggak bisa bikin akun/game sendiri lagi).
8. **Edge Functions → Deploy a new function → Via Editor**: nama **`owner-accounts`** (persis), paste `supabase/functions/owner-accounts/index.ts`, deploy, lalu matikan **Verify JWT** (fungsinya ngecek admin sendiri). Nggak butuh secret tambahan.
9. **Authentication → Sign In / Providers**: matikan **Allow new users to sign up**, biar akun cuma bisa dibuat dari `/owner`.
10. **SQL Editor**: jalankan `supabase/migration-6.sql` (dulu buat logo dari foto; sejak v104 logonya selalu Love Quest). Manifest per pasangan dilayani `api/manifest.js` (Vercel Function, otomatis ke-deploy).

## Setup Pembayaran Otomatis (Midtrans Production)

1. **Supabase → Edge Functions**:
   - Buka / deploy fungsi **`checkout`** dari `supabase/functions/checkout/index.ts` (pastikan **Verify JWT** DIMATIKAN).
2. **Supabase → Edge Functions → Secrets**:
   - `MIDTRANS_SERVER_KEY`: Server Key Production dari dashboard Midtrans (tempel langsung di Secrets, jangan ditulis di file ini)
   - `MIDTRANS_PRODUCTION`: `true`
   - `SITE_URL`: `https://lovequest.id`
   - (Opsional) `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID` untuk notifikasi bot Telegram saat ada pesanan masuk.
3. **Midtrans Dashboard (Mode Production)**:
   - **Settings → Configuration**:
     - *Payment Notification URL*: `https://paymeqnshhmjqypergji.supabase.co/functions/v1/checkout`
     - *Finish Redirect URL*: `https://lovequest.id/bayar`
     - *Unfinish Redirect URL*: `https://lovequest.id/bayar`
     - *Error Redirect URL*: `https://lovequest.id/bayar`

Alur jualan (sekali bayar, akses selamanya: Love Quest Rp29.000, Premium Rp49.000, upgrade Rp20.000): pembeli bayar otomatis di `/bayar` via Midtrans (QRIS/e-wallet/VA), akun langsung jadi otomatis. Atau pembeli bayar manual lewat WhatsApp → kamu buka `/owner` → **➕ Tambah akun pembeli** (email, password, paket, masa aktif **♾️ Selamanya**) → salin pesan login yang muncul dan kirim ke pembeli. Dari kartu tiap pembeli kamu bisa ganti paket ke Premium, set selamanya / masa aktif tertentu, ganti password, atau hapus akun.

## Menulis konten

Di teks mana pun, `{pasangan}` dan `{pengirim}` otomatis diganti nama yang diisi di CMS. `{karakter}`/`{karakter2}` jadi emoji karakter, `{suara}` jadi suara karakter pemandu.

## Lagu

Lagu latar disintesis langsung di browser (`js/music.js`): Ceria, Santai, Romantis, Lucu. Bebas hak cipta, tanpa file mp3.

## Mode tes

Tambahkan `?bukasemua` untuk membuka semua level.

## Jalankan lokal

```bash
python3 -m http.server 5179
```

## Pasang v104 (3 paket, toko, chat)

Urutannya penting: server dulu, baru push.

1. **SQL Editor**: jalankan seluruh isi `supabase/migration-15.sql` sekali.
2. **Edge Functions → pilih fungsinya → Code**: ganti semua isinya dengan berkas di repo, lalu Deploy. Yang wajib: `checkout`, `owner-accounts`, `streak-push`. `owner-report` opsional (cuma laporan mingguan ke Telegram) (`supabase/functions/<nama>/index.ts`). Jangan ubah setelan lain, termasuk **Verify JWT**.
3. Jangan pencet **Test** di `streak-push`: itu ngirim notifikasi beneran ke pembeli.
4. Push ke `main`.

Isi tiap paket diatur di `js/paket.js` (game, level, fitur, tulisan & nilai coret di kartu harga).

## PIN buat buka game (migration-16.sql)

1. Push / deploy web v104 **dulu**, baru jalankan seluruh isi `supabase/migration-16.sql` sekali di **SQL Editor**. Nggak ada edge function yang perlu di-deploy ulang.
2. Game yang dibuat setelah itu otomatis punya PIN 6 angka (kelihatan di CMS). Pertama buka link → masukin PIN sekali per HP → pilih "kamu yang mana".
3. Game lama tetap kebuka kayak biasa sampai pembelinya nyalain PIN di CMS.
4. Pasangan bisa ganti nama & foto karakternya dari Pengaturan → Profil kamu. Kalau pembelinya ganti di CMS, yang dipakai punya CMS.

Kode: `js/gerbang.js` (halaman PIN), `js/kunci.js` (kunci HP, header `x-lq-kunci`), `js/akun.js` (Profil kamu), `js/cms-pin.js` (CMS).

## Deploy

**Cloudflare Workers (utama, lovequest.id):** Workers & Pages → Create → Import a repository → repo ini (deploy command bawaan `npx wrangler deploy`). `wrangler.jsonc` mengatur semuanya: file statis dilayani langsung, `worker.js` cuma jalan buat `/c/<kode>` (game pasangan + manifest per pasangan). `/admin` & `/owner` otomatis dari `admin.html` & `owner.html`. `.assetsignore` menjaga file SQL/README nggak ikut dipublikasikan; `_headers` mengatur service worker.

**Vercel (cadangan):** `vercel.json` + `api/manifest.js` masih ada, jadi deploy lama tetap jalan.
