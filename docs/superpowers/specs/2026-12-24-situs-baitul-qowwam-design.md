# Spesifikasi Desain — Situs Publik Baitul Qowwam

**Tanggal:** 24 Desember 2026, diperbarui 26 Desember 2026
**Status:** Beranda F sudah diperbaiki dari masukan pengguna. Alur donasi diusulkan. Menunggu persetujuan, belum ada kode aplikasi.
**Kanvas:** https://claude.ai/artifact/48rwXKjM8JLYEZFJpPbAWe (hanya bisa dibuka pemiliknya). Cuplikan: `mockups/2026-12-24-situs/`.

## 1. Latar

- Baitul Qowwam sudah punya situs, www.baitulqowwam.org. Situs itu memakai WordPress, berisi 312 tulisan dan 630 berkas media, dan dikelola terpisah dari aplikasi ini.
- Yang perlu dibenahi: bagian atas berandanya kosong di HP, berandanya sekitar 10 MB, sebagian datanya sudah lama, dan cerita santri tertutup oleh kajian (43 dari 58 tulisan tahun 2026 adalah kajian).
- Situs baru menggantikan situs itu. Tulisan lama dipindahkan dan alamat lamanya dialihkan, supaya tautan yang sudah tersebar tetap hidup.
- Isi situs harus bisa diubah, dan kabar bisa diterbitkan, dari dashboard yang sudah ada.

## 2. Keputusan

| Topik | Keputusan | Dari |
|---|---|---|
| Repo | Gabung di `bq-ku`, dengan domain sendiri | Disetujui pengguna |
| Gaya | Sinematik seperti film dokumenter, modern, muda, dan tidak abstrak. Tidak terlalu islami: tanpa kubah, bulan sabit, ornamen arab, atau hijau-emas | Pengguna |
| Acuan | Situs Wellington College, nomor 1 dari sepuluh referensi | Diminta pengguna untuk dicoba |
| Tampilan beranda | Opsi F di bagian 3 | Usulan, sudah mendapat masukan pengguna |
| Pintu ketiga di beranda | Untuk yang mau bikin acara bagi santri: baksos, games, kelas, lomba. Kata "main" tidak dipakai | Pengguna |
| Sekolah | SMP ditentukan Baitul Qowwam. SMA atau SMK menyesuaikan minat, jarak, dan jurusan yang ada. Situs tidak menulis "bebas memilih" | Pengguna |
| Daftar | Tombolnya langsung ke formulir pendaftaran yang sudah ada | Pengguna |
| Nama santri berprestasi dan orang tuanya | Boleh ditampilkan, dengan syarat di bagian 8 | Pengguna |
| Donasi | Transfer atau QRIS, lalu kabar yang boleh dilewati. Tanpa pembayaran otomatis. Rinciannya di bagian 4 | Usulan |
| Domain | `baitulqowwam.org` yang sudah ada, setelah situs baru selesai dicoba di subdomain. Env baru `SITUS_HOST`, pola sama dengan `PERPUS_HOST`. Kosong = situs tidak aktif | Usulan |
| Pengelola isi | Peran baru `HUMAS`, selain Superadmin | Usulan |
| Nomor rekening | Hanya Superadmin yang bisa mengubah | Usulan |
| Bahasa | Indonesia saja dulu | Usulan |
| Migrasi | `0021` dan `0022`, dijalankan manual. Situs dan dashboard tetap jalan bila belum dijalankan | Kebiasaan proyek |

### Pendekatan yang dipertimbangkan
1. **Satu repo, domain sendiri (dipilih).** Login, peran, unggah gambar, dan database sudah ada. Pola dua domain sudah dipakai Perpus.
2. Repo baru. Deploy terpisah, tetapi login, peran, dan akses database harus dibuat dan dirawat dua kali.
3. CMS luar. Cepat tampil, tetapi admin jadi punya dua dashboard dan data dari aplikasi harus disalin.

## 3. Beranda

### Opsi F · Bisa Jadi (diusulkan)

Baitul Qowwam menulis bahwa setiap anak punya potensinya masing-masing, dan potensi itu bisa digali. Wellington College menulis keyakinan yang hampir sama di berandanya. Jadi yang dicontoh adalah cara berceritanya, dengan isi milik Baitul Qowwam sendiri.

![Opsi F, Bisa Jadi](mockups/2026-12-24-situs/f-bisa-jadi.webp)

Urutan halaman:

1. Pembuka sekitar 9 detik yang bisa dilewati. "55 santri. 55 kemungkinan." lalu "Bisa jadi …" dengan kata yang berganti, dan berhenti di "Bisa jadi apa saja."
2. Saat digulir, titik jingga huruf "j" membesar dan menjadi helm jingga di film arung jeram.
3. Kutipan, lalu foto ladang dan asrama dengan empat lingkaran: jumlah santri, sekolah, mondok, dan ekskul.
4. Cerita per kata: juara, guru, peternak, pendekar, sarjana. Cerita prestasi menyebut nama santrinya.
5. Motto, kabar, dan kajian. Kajian punya tempat sendiri supaya cerita santri tidak tertutup.
6. Tiga pintu: nyantri (langsung ke formulir), membantu dari jauh (alur donasi), dan bikin acara (WhatsApp dengan pesan yang sudah disiapkan).

Foto dan video di kanvas adalah dokumentasi Baitul Qowwam, hanya dipotong dan diwarnai. Wajah santri tidak ditampilkan. Berkasnya tidak disimpan di repo ini; cuplikan di atas sengaja hanya memuat adegan huruf.

Kekuatan acuannya ada di film dan foto asli. Bahan yang ada cukup untuk memulai, tetapi film pembuka perlu direkam sendiri supaya hasilnya setara.

### Film pembuka

- 15 sampai 20 detik tanpa suara, dalam dua versi: melebar untuk laptop, tegak untuk HP. Yang direkam kegiatan, benda, dan tempat, tanpa wajah atau nama santri.
- Bingkai pertama memuat satu benda bulat berwarna jelas (helm, bola, lampu), karena titik huruf "j" berubah menjadi benda itu. Letak dan besar lingkarannya disimpan bersama filmnya.
- Penyuntingan dilakukan di luar aplikasi. Kedua berkas MP4 diunggah dari dashboard langsung ke Storage dengan tautan unggah bertanda, sama seperti berkas pendaftaran, karena ukurannya di atas batas kiriman biasa.
- Gambar diam tampil lebih dulu, video menyusul. Pengunjung yang menyalakan mode kurangi gerak atau hemat data mendapat susunan yang diam. Tombol jeda selalu ada.
- Video jauh lebih boros kuota daripada gambar. Film contoh di kanvas 2 MB untuk laptop dan 1,4 MB untuk HP; dibuka 1.000 kali berarti sampai 2 GB. Bandingkan dengan kuota hosting sebelum dipasang.

### Opsi sinematik sebelumnya

Disimpan. Pengguna minta mulai lagi dari referensi.

| Opsi | Ide | Pertimbangan |
|---|---|---|
| D · Satu Hari | Beranda dibuka film pendek: delapan adegan dari subuh sampai malam, masing-masing dengan jam dan satu kalimat | Kuat walau kabar jarang diperbarui, tetapi butuh delapan rekaman |
| E · Serial | Rumah diceritakan seperti serial: kabar menjadi episode, pendaftaran menjadi musim baru | Berenergi, tetapi terasa berhenti kalau episodenya tidak bertambah |

![Opsi D, Satu Hari](mockups/2026-12-24-situs/d-satu-hari.webp)
![Opsi E, Serial](mockups/2026-12-24-situs/e-serial.webp)

Gambar dan video di opsi D dan E adalah contoh buatan komputer, bukan foto Baitul Qowwam.

### Opsi awal

Dinilai pengguna terlalu abstrak.

| Opsi | Ide | Pertimbangan |
|---|---|---|
| A · 24 Jam | Langit, lampu jendela, dan warna halaman mengikuti jam WIB | Hidup tanpa kabar baru, tetapi gambarnya abstrak |
| B · Banyak Pintu | Beranda berupa potongan rumah. Tiap ruangan adalah menu | Mudah dipahami, tetapi gambarnya abstrak |
| C · Huruf Besar | Nama dan kabar terbaru jadi gambar utama | Paling ringan, tetapi tanpa suasana |

![Opsi A, 24 Jam](mockups/2026-12-24-situs/a-24-jam.webp)
![Opsi B, Banyak Pintu](mockups/2026-12-24-situs/b-banyak-pintu.webp)
![Opsi C, Huruf Besar](mockups/2026-12-24-situs/c-huruf-besar.webp)

## 4. Donasi

![Alur donasi di HP](mockups/2026-12-24-situs/f-alur-donasi.webp)

Foto dan nomor rekening sengaja dikosongkan di cuplikan ini.

| Layar | Yang dilakukan donatur |
|---|---|
| 1. Pilih | Memilih 50, 100, 250, 500 ribu, atau mengisi sendiri. Kata dan fotonya ikut berganti, misalnya "Bisa jadi beras." Boleh dilewati |
| 2. Kirim | Menyalin nominal dan nomor rekening, atau memakai QRIS: dipindai di laptop, disimpan ke galeri di HP. Rinciannya bisa dikirim ke WhatsApp sendiri untuk ditransfer nanti |
| 3. Kabari | Mengisi panggilan, nama, nomor WhatsApp, lewat rekening mana, untuk apa, dan bukti transfer bila ada. Boleh dilewati, dan namanya boleh "Hamba Allah" |
| Terima kasih | Melihat contoh surat dengan namanya, dan apa yang terjadi berikutnya |

Yang mau mengirim barang mendapat halaman sendiri: barang yang sedang dicari, alamat, peta, dan WhatsApp. Buku diarahkan ke halaman donatur Perpus BQ.

### Warna

- Layar donasi berlatar putih, sama dengan pembuka beranda. Tidak ada layar yang seluruhnya jingga, biru, atau limau.
- Warna hanya menjadi aksen: titik huruf, titik langkah, tombol Salin, dan kartu QRIS.
- Tiap nominal punya warna lembut sendiri. Yang dipilih menjadi gelap, dan titik huruf "j" mengikuti warna nominalnya.
- Saat pindah layar, warna langkah berikutnya lewat sebagai garis tipis. Kalau pengaturan "kurangi gerak" menyala, layarnya langsung berganti.
- Halaman terima kasih berlatar gelap supaya suratnya menonjol.

### Aturan

- Rekening terlihat tanpa mengisi apa pun, supaya donatur yang terburu-buru tetap bisa transfer.
- Situs tidak tahu apakah uangnya sudah masuk. Karena itu tulisannya "Pengurus mencocokkan transfermu", bukan "donasi diterima".
- Kata per nominal adalah contoh pemakaian, bukan janji membelikan barang tertentu. Katanya diisi pengurus supaya sesuai dengan harga dan kebutuhan sebenarnya.
- Contoh surat ditandai "Contoh", tanpa nomor, tanda tangan, dan stempel. Surat resminya tetap dibuat di bagian Donatur.

### Di dashboard

- Kabar dari situs masuk ke daftar "Perlu dicek" di bagian Donatur. Pengurus mencocokkannya dengan mutasi bank, lalu memilih "Cocok, buat surat" atau "Tidak ketemu".
- "Cocok, buat surat" membuka formulir surat yang sudah ada dengan isian dari donatur. Donatur lama dikenali dari nomor WhatsApp-nya.
- Panggilan Mas menjadi `SDR`, Mbak menjadi `SDRI`, dan yang kosong menjadi `BAPAK_IBU`.
- Infak & sedekah dan Zakat menjadi `ZIS`, Wakaf menjadi `WAKAF`. Pilihan Zakat juga ditulis di keterangan, karena penyalurannya berbeda dari infak.
- Humas mengatur pilihan nominal, katanya, fotonya, dan barang yang dicari. Rekening dan QRIS hanya bisa diubah Superadmin.

### Perlindungan formulir

- Sama seperti formulir pendaftaran: ada kolom umpan untuk robot, ada batas kiriman per jam per jaringan, dan hanya server yang menulis ke database.
- Bukti transfer berupa JPG, PNG, atau PDF paling besar 10 MB, dan masuk ke bucket privat lewat tiket unggah.
- Kabar yang tidak ketemu dihapus bersama buktinya setelah 90 hari.

## 5. Halaman

| Alamat | Isi | Sumber |
|---|---|---|
| `/` | Beranda opsi F | Isi halaman, cerita, dan kabar terbaru |
| `/kabar`, `/kabar/[slug]` | Daftar dan isi kabar, termasuk cerita santri | `situs_kabar_publik` |
| `/kajian` | Daftar seri kajian dengan videonya | `situs_kabar_publik`, kategori kajian |
| `/tentang` | Profil, legalitas, alamat | Isi halaman |
| `/galeri` | Foto kegiatan | `situs_galeri_publik` |
| `/donasi` | Alur donasi di bagian 4 | Isi halaman; kabarnya masuk ke `donasi_masuk` |
| `/daftar` | Alamat pendek yang dialihkan ke `/pendaftaranbq` di domain dashboard. Tombol di situs langsung ke sana, dan tulisannya mengikuti saklar buka/tutup yang sudah ada | Sudah ada |
| Perpus, Video | Tautan ke situs Perpus BQ | Sudah ada |
| `/[slug]` | Alamat tulisan lama dari WordPress, dialihkan permanen ke `/kabar/[slug]`. Slug yang tidak dikenal mendapat 404 | `situs_kabar_publik` |

## 6. Struktur kode

- `lib/situs/domain.ts` berisi `hostSitus` dan `ruteHostSitus`, meniru `lib/perpus/domain.ts`. `proxy.ts` memeriksanya setelah host Perpus. Di host situs, `/api`, `/auth`, dan halaman dashboard ditolak, kecuali `/api/situs-publik/*` untuk kabar donasi. Polanya sama dengan `/api/perpus-publik`.
- Di host dashboard, `/situsbq` ditolak 404, sama seperti `/perpusbq`.
- `app/situsbq/` punya root layout, font, dan CSS sendiri.
- Data dibaca lewat `klienAnon()` dan view publik dengan `revalidate = 300`, sama seperti beranda Perpus. Kabar baru tampil paling lama 5 menit; penyegaran langsung saat terbit mengikuti cara yang didukung versi Next di repo ini.
- Dashboard: bagian baru `situs` (label "Website") dengan menu Kabar, Galeri, dan Isi halaman. API di `/api/situs/*` dijaga `requireRoom('situs')`. Daftar "Perlu dicek" ada di bagian Donatur yang sudah ada.
- Pemindahan isi: skrip sekali jalan membaca tulisan dan gambar dari WordPress, mengubah gambar ke WebP, lalu menyimpan tulisannya sebagai draf dengan slug yang sama.
- `roomOfPath` wajib mengenal `/situs` dan `/api/situs`, dan tidak menganggap `/api/situs-publik` sebagai bagiannya. Path yang tidak dikenal dianggap milik bagian Santri.

## 7. Data

Migrasi `0021_situs.sql`, lalu `0022_donasi_masuk.sql` untuk tahap donasi.

| Tempat | Kolom pokok |
|---|---|
| `situs_kabar` | `slug` unik, `judul`, `ringkasan`, `isi`, `kategori` (`CERITA`/`KEGIATAN`/`KAJIAN`/`PENGUMUMAN`), `sampul`, `tautanVideo`, `status` (`DRAF`/`TERBIT`), `terbitPada`, `penulis` |
| `situs_galeri` | `foto`, `keterangan`, `urutan`, `tampil`, `izin` |
| `pengaturan`, kunci `situs` | Keyakinan, kata pembuka, kutipan, empat lingkaran (judul dan keterangan), cerita per kata (kata, ringkasan, isi, foto atau kutipan, tautan kabar), profil, kontak, tautan sosial, pilihan nominal donasi (angka, kata, foto), barang yang dicari, dan film (dua video, dua gambar diam, letak lingkaran) |
| `pengaturan`, kunci `situs_rekening` | Nomor rekening dan gambar QRIS, kebijakan ubah khusus Superadmin |
| `donasi_masuk` | `nama`, `sapaan`, `noWa`, `nominal`, `lewat`, `untuk`, `bukti`, `status` (`BARU`/`COCOK`/`TIDAK_KETEMU`), `donasiId`, `diperiksaOleh`, `diperiksaPada` |

- `situs_kabar_publik` hanya memuat kabar `TERBIT` yang tanggalnya sudah lewat. `situs_galeri_publik` hanya memuat foto yang `tampil` dan `izin`. `situs_isi_publik` hanya memuat dua kunci `pengaturan` di atas, ditambah status buka/tutup pendaftaran.
- Daftar kolom view adalah batas privasi, sama seperti migrasi 0014.
- `donasi_masuk` hanya bisa dibaca Admin Donatur dan Superadmin. Pengunjung tidak punya izin apa pun ke tabel ini.
- Bucket publik `situs` untuk gambar dan video. Gambar diubah ke WebP di server, sama seperti sampul buku. Video disimpan apa adanya: hanya MP4, paling besar 15 MB.
- Peran `HUMAS`: migrasi harus memperbarui constraint `profiles_roles_valid` dan `allowed_emails_roles_valid` (terakhir diatur di 0013). Di aplikasi: `lib/auth/roles.ts`, `lib/auth/rooms.ts`, dan `lib/validation/pengguna.ts`.

## 8. Privasi

- NIK, alamat, nomor telepon, dan berkas santri tidak pernah tampil di situs.
- Santri berprestasi boleh disebut namanya, begitu juga nama orang tuanya, setelah walinya setuju. UU 27/2022 tentang Pelindungan Data Pribadi mewajibkan persetujuan orang tua atau wali untuk data anak (Pasal 25).
- Persetujuan diminta lewat centang di formulir pendaftaran, terpisah untuk nama dan foto, dan bisa dicabut. Untuk santri lama, pengurus mencatatnya di data santri.
- Yang tidak ditulis bersama nama anak: keadaan ekonomi atau keluarganya, alamat rumahnya, dan jadwal atau rute hariannya.
- Foto anak hanya tampil bila izin fotonya ada. Data lokasi di foto dibuang saat diunggah.
- Nama donatur hanya ditulis di situs bila donatur setuju. Bukti transfer hanya bisa dibuka Admin Donatur dan Superadmin.
- Tulisan lama diperiksa terhadap aturan ini sebelum diterbitkan lagi. Berkas lampiran lama tidak ikut dipindahkan.
- Nama santri, foto, dan nomor rekening tidak ditulis di repo ini.

## 9. Alur kabar

Tulis → simpan draf → pratinjau → terbitkan → bisa ditarik kembali. Kabar tanpa foto memakai salah satu gambar diam dari film. Sebelum terbit, penulis menjawab satu pertanyaan: apakah ada nama atau wajah santri, dan apakah walinya sudah setuju.

## 10. Tahap

1. Host, layout, dan beranda F dengan isi bawaan, dicoba di subdomain.
2. Kabar dan kajian: dashboard dan halaman publik.
3. Donasi: alur di situs, kabar masuk, dan daftar "Perlu dicek" di dashboard.
4. Isi halaman, galeri, dan centang izin wali di formulir pendaftaran.
5. Pemindahan tulisan lama dan pengalihan alamatnya.
6. Pindah ke domain asli, gambar pratinjau tautan, dan sitemap. WordPress baru dimatikan setelah semuanya dicek.

Sebelum tahap 4 selesai, isi halaman dan pilihan donasi memakai nilai bawaan yang ditulis di kode, kecuali rekening dan QRIS yang selalu dibaca dari `pengaturan`.

## 11. Yang dibutuhkan dari pengguna

- Persetujuan beranda F dan alur donasi, atau bagian mana yang diganti.
- Daftar ilmu pondok dan ekskul yang benar-benar berjalan.
- Nomor WhatsApp untuk donasi dan acara, rekening yang dipakai, dan gambar QRIS resmi bila ada.
- Kata untuk tiap nominal donasi, dan barang yang sedang dibutuhkan.
- Data terbaru: jumlah santri dan alumni, nomor izin operasional, dan nama resmi yang dipakai di situs.
- Akses ke pengelola domain dan WordPress.
- Siapa yang menjadi Humas.
- Film pembuka (syaratnya di bagian 3).
- Izin wali untuk santri yang nama atau fotonya ditampilkan.

## 12. Tidak termasuk

Pembayaran donasi otomatis, komentar pengunjung, versi bahasa Inggris, dan perubahan situs Perpus.

## 13. Kriteria selesai

Tes, `tsc`, dan `next build` hijau; aturan host dan RLS diuji; alur tulis → terbit → tampil dicoba di browser dengan Supabase lokal; satu kabar donasi dicoba dari situs sampai suratnya terbentuk di bagian Donatur; alamat tulisan lama terbukti dialihkan; beranda dicoba di HP, dengan keyboard saja, dan dalam mode kurangi gerak.
