# BQ-ku — Administrasi Berkas Santri

Next.js 16 + Supabase (Auth, Postgres, Storage). Node 22.

## Setup
1. `cp .env.example .env.local` lalu isi nilai Supabase & `NEXT_PUBLIC_APP_URL`.
2. Jalankan `supabase/migrations/0001_init.sql` di **Supabase Dashboard → SQL Editor** (atau `supabase db push`). Migrasi ini mereset seluruh data tabel.
   Berkas lama di bucket dikosongkan terpisah: `npm run empty-bucket` (Node 22).
3. Jalankan juga migrasi berikutnya di `supabase/migrations/` satu per satu sesuai nomor (`0002` sampai `0024`). `0020` sampai `0024` aman dijalankan ulang. Setelah `0024`, isi tata tertib yang dibaca calon santri lewat **Pendaftaran → Tata tertib**; teksnya disimpan di database, bukan di repo. Yang ditandai **Aturan pokok** (sekitar 6) dijawab keluarga sebelum wawancara; sisanya dicetak lengkap untuk daftar ulang.
4. Masuk hanya via **Google**: Google Cloud Console → OAuth Client ID (Web) dengan redirect `https://<project-ref>.supabase.co/auth/v1/callback`; lalu Supabase → Authentication → Providers → Google (isi Client ID/Secret). Di **Authentication → URL Configuration**: Site URL = `NEXT_PUBLIC_APP_URL`; tambahkan `…/auth/callback` ke Redirect URLs.
5. Daftarkan email Google superadmin pertama:
   `npm run seed:admin -- --email nama@gmail.com --nama "Nama"`
   Email lain ditambahkan dari halaman **Kelola Pengguna**. Akun Google yang belum didaftarkan akan melihat halaman "Akun belum diaktifkan".
6. `npm install && npm run dev`, buka `/login`.

## Pendaftaran santri baru
- Formulir publik ada di `/pendaftaranbq`. Bawaannya tertutup; buka dari menu **Santri → Pendaftaran** (Superadmin atau Admin Santri), sekaligus mengisi tahun masuk dan nomor WhatsApp panitia.
- Untuk keluarga yang tidak bisa online, cetak formulir kertas A4 dari **Pendaftaran → Cetak formulir**. Petugas menyalin pendaftarannya lewat **Lihat formulir**, lalu jawaban wawancaranya lewat **Bantu isikan** di halaman calon. Isi kertas memakai sumber yang sama dengan formulir online (`lib/pendaftaran/pilihan.ts`, `lib/wawancara/pertanyaan.ts`).
- Satu petugas mendampingi satu keluarga: namanya diisi saat mengatur jadwal, dan sistem menolak petugas yang sama untuk dua keluarga di jam yang berdekatan (75 menit).
- Isi tanggal dan tempat daftar ulang di **Pengaturan** sebelum pengumuman. Keduanya masuk ke pesan WhatsApp calon yang diterima dan tautan walinya; lembar tanda tangannya dicetak dari halaman calon.
- `/sop-pendaftaran-bq` menampilkan SOP pendaftaran untuk pengurus dan petugas, tanpa perlu masuk (`/usulan-pendaftaran-bq` diarahkan ke sini). Slide **Panduan** bisa dicetak jadi satu halaman untuk petugas dan satu untuk pengurus; ganti nama tombolnya di sana kalau tombol di aplikasi berubah. Isinya di `assets/sop/pendaftaran.html`, gambar pratinjau tautannya di `public/sop-pendaftaran-bq.jpg`. Biaya penuhnya juga ada di `lib/wawancara/biaya.ts`.
- Pendaftar disimpan di tabel `santri` bertanda `statusPendaftaran = 'CALON'` dan baru masuk Direktori setelah diterima. Santri yang ditambahkan panitia langsung bertanda `DITERIMA`.
- Wali mendapat tautan tanda bukti (180 hari) untuk melihat status dan menyusulkan berkas.
- Uji aturan aksesnya: jalankan `supabase/tests/pendaftaran.sql` di SQL Editor; semua perubahannya dibatalkan otomatis.

## Test
`npm test` — unit test selalu jalan. Test integrasi DB hanya jalan bila `SUPABASE_TEST_URL` & `SUPABASE_TEST_SERVICE_ROLE_KEY` diset (pakai proyek Supabase terpisah yang sudah dimigrasi).
