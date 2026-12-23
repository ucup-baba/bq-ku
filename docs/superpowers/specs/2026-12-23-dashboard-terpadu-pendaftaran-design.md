# Spesifikasi Desain — Dashboard Terpadu & Pendaftaran Calon Santri

**Tanggal:** 23 Desember 2026
**Status:** Disetujui (rancangan & aturan berkas dipilih pengguna)
**Menggantikan:** konsep "pindah ruangan" di `2026-09-23-ui-tahap-1-design.md` dan `2026-09-25-ruang-lembaga-tahap-a-design.md`. Aturan izin per peran tetap.

## 1. Latar

- Aplikasi terbagi 4 ruangan dengan beranda, menu, dan halaman Akun masing-masing. Di HP, pindah ruangan harus lewat halaman Akun.
- `/pendaftaranbq` hanya gambar formulir berstatus maintenance.

## 2. Keputusan

| Topik | Keputusan | Dari |
|---|---|---|
| Navigasi | Satu dashboard; menu dikelompokkan per bagian dan mengikuti peran | Pengguna |
| Berkas saat mendaftar | Boleh menyusul; wali mendapat tautan untuk melengkapi | Pengguna |
| Data calon | Tabel `santri` yang sama, ditandai `statusPendaftaran = 'CALON'` | Pengguna ("langsung ke database, diberi tanda calon") |
| Alamat halaman lama | Tetap berlaku; `/donatur/akun`, `/lembaga/akun`, `/perpus/akun` dialihkan ke `/akun` | Usulan |
| Saklar pendaftaran | Bawaan **ditutup**; Admin Santri/Superadmin membukanya dari halaman Pendaftaran | Usulan |
| Migrasi | Dijalankan manual oleh pengguna di SQL Editor. Aplikasi tetap jalan bila migrasi belum dijalankan | Kebiasaan proyek |

### Pendekatan yang dipertimbangkan
1. **Satu menu berkelompok di atas rute yang ada (dipilih).** Paling sedikit mengubah izin dan alamat, hasilnya terasa satu aplikasi.
2. Mempercepat tombol pindah ruangan. Kecil, tetapi masih harus pindah.
3. Meleburkan rute `/lembaga/santri` ke `/santri`, dst. Lebih rapi di kode, tetapi menyentuh semua izin baca Pengurus.

## 3. Navigasi

- `lib/nav/menu.ts` → `susunMenu(roles)` mengembalikan kelompok: Beranda, Santri, Donatur, Perpustakaan, Lembaga, Pengaturan. Kelompok tanpa hak tidak muncul.
- Salinan baca-saja di Lembaga (Santri, Donatur, Surat) hanya muncul bila pengguna tidak punya versi kerjanya.
- Pengguna satu bagian: beranda `/` langsung berisi beranda bagian itu, dan item "Ringkasan" bagian itu disembunyikan.
- Desktop (≥1024 px): sidebar 256 px, kelompok bisa dilipat, bisa diciutkan jadi 76 px. Angka tugas tampil di item terkait.
- HP/tablet: bar bawah bertakik yang sudah ada, slot terakhir **Menu** membuka lembar berisi semua kelompok, akun, dan notifikasi.
- `proxy.ts`: `/` dan `/akun` netral (semua peran). Halaman tanpa hak dialihkan ke `/`; API tetap 403.

## 4. Beranda (`/`)

Pengguna multi-bagian: sapaan, "Perlu ditindaklanjuti" (dari notifikasi), aksi cepat, lalu satu kartu per bagian. Tiap kartu dimuat terpisah; satu gagal tidak merobohkan yang lain.

## 5. Pendaftaran publik (`/pendaftaranbq`)

- Ditutup → halaman pemberitahuan. Dibuka → formulir 5 langkah: Calon, Orang tua, Sekolah, Berkas, Periksa.
- Kirim: data disimpan lebih dulu (dapat nomor `PSB-<tahun>-<urut>` dan tautan pribadi), lalu berkas diunggah satu per satu. Unggahan yang gagal bisa diulang dari halaman tautan.
- `/pendaftaranbq/[token]` = tanda bukti calon santri: nomor, status, kelengkapan berkas, unggah susulan. Tidak menampilkan NIK, KK, atau isi berkas.
- Berkas: KK, akta, KTP orang tua, SKL/ijazah (wajib-tapi-boleh-menyusul); KIP/PIP, KRM/PKH/KKS, SKTM, sertifikat, pas foto (opsional). PDF/JPG/PNG maks. 10 MB, dikecilkan di HP sebelum dikirim.

### Pengaman jalur publik
- Tulis hanya lewat server (service role); anon tidak punya hak apa pun di tabel.
- Token acak 32 byte, DB menyimpan hash-nya saja, berlaku 60 hari, tabel terpisah dari `upload_tokens` agar tidak bisa dipakai di `/upload-mandiri`.
- Berkas disimpan di `pendaftaran/<santriId>/…` dengan nama acak, sehingga pendaftar bernama sama tidak bisa menimpa berkas santri lain.
- Isi berkas diperiksa (tanda awal berkas), bukan hanya klaim peramban. Status selalu `PENDING`.
- Batas 10 percobaan per jam per jaringan, kolom jebakan bot, NIK ganda ditolak.
- Berkas yang sudah disetujui tidak bisa diubah wali. Setelah diterima, berkas yang kurang tetap boleh disusulkan (kecuali pas foto); setelah ditolak, semuanya terkunci.

## 6. Admin pendaftaran (`/pendaftaran`)

- Hanya Superadmin & Admin Santri. Daftar calon dengan saringan status, pencarian, saklar buka/tutup, tahun masuk, dan nomor WA panitia.
- Detail: biodata, berkas (Setujui / Minta perbaikan + catatan), Terima, Tolak (alasan), Kembalikan ke calon, tautan berkas untuk wali, hapus (Superadmin).
- Calon tidak masuk direktori, hitungan santri, ataupun ringkasan lembaga sampai diterima.
- Viewer tidak bisa membaca data atau berkas calon (RLS).
- Notifikasi "n calon santri menunggu diperiksa".

## 7. Perbaikan yang ikut dikerjakan
- Halaman masuk dan unggah mandiri memakai gaya aplikasi yang sekarang.
- Unggahan mandiri & unggahan admin: nama berkas diberi pembeda, karena dua santri bernama sama di tahun yang sama saling menimpa berkas.

## 8. Tidak termasuk
Notifikasi WhatsApp otomatis, pembayaran pendaftaran, isi modul Surat Santri & Keuangan, perubahan situs publik perpus.

## 9. Kriteria selesai
Tes, `tsc`, dan `next build` hijau; alur daftar → unggah → periksa → terima dicoba di browser dengan Supabase lokal; aturan RLS calon diuji dengan SQL.
