# Spesifikasi Desain — Situs Publik Baitul Qowwam

**Tanggal:** 24 Desember 2026, diperbarui 25 Desember 2026
**Status:** Arah beranda diusulkan: opsi F. Menunggu persetujuan. Belum ada kode aplikasi.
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
| Tampilan beranda | Opsi F di bagian 3 | Usulan, menunggu pengguna |
| Domain | `baitulqowwam.org` yang sudah ada, setelah situs baru selesai dicoba di subdomain. Env baru `SITUS_HOST`, pola sama dengan `PERPUS_HOST`. Kosong = situs tidak aktif | Usulan |
| Pengelola isi | Peran baru `HUMAS`, selain Superadmin | Usulan |
| Nomor rekening | Hanya Superadmin yang bisa mengubah | Usulan |
| Bahasa | Indonesia saja dulu | Usulan |
| Migrasi | `0021`, dijalankan manual. Situs dan dashboard tetap jalan bila belum dijalankan | Kebiasaan proyek |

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
3. Kutipan, lalu foto ladang dan asrama dengan empat angka.
4. Cerita per kata: juara, guru, peternak, pendekar, sarjana.
5. Motto, kabar, dan kajian. Kajian punya tempat sendiri supaya cerita santri tidak tertutup.
6. Tiga pintu: nyantri, membantu, atau berkunjung.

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

## 4. Halaman

| Alamat | Isi | Sumber |
|---|---|---|
| `/` | Beranda opsi F | Isi halaman, cerita, dan kabar terbaru |
| `/kabar`, `/kabar/[slug]` | Daftar dan isi kabar, termasuk cerita santri | `situs_kabar_publik` |
| `/kajian` | Daftar seri kajian dengan videonya | `situs_kabar_publik`, kategori kajian |
| `/tentang` | Profil, legalitas, alamat | Isi halaman |
| `/galeri` | Foto kegiatan | `situs_galeri_publik` |
| `/donasi` | Cara donasi uang, barang, dan buku; rekening | Isi halaman |
| `/daftar` | Dialihkan ke `/pendaftaranbq` di domain dashboard, jadi saklar buka/tutupnya tetap satu | Sudah ada |
| Perpus, Video | Tautan ke situs Perpus BQ | Sudah ada |
| `/[slug]` | Alamat tulisan lama dari WordPress, dialihkan permanen ke `/kabar/[slug]`. Slug yang tidak dikenal mendapat 404 | `situs_kabar_publik` |

## 5. Struktur kode

- `lib/situs/domain.ts` berisi `hostSitus` dan `ruteHostSitus`, meniru `lib/perpus/domain.ts`. `proxy.ts` memeriksanya setelah host Perpus. Di host situs, semua `/api`, `/auth`, dan halaman dashboard ditolak.
- Di host dashboard, `/situsbq` ditolak 404, sama seperti `/perpusbq`.
- `app/situsbq/` punya root layout, font, dan CSS sendiri.
- Data dibaca lewat `klienAnon()` dan view publik dengan `revalidate = 300`, sama seperti beranda Perpus. Kabar baru tampil paling lama 5 menit; penyegaran langsung saat terbit mengikuti cara yang didukung versi Next di repo ini.
- Dashboard: bagian baru `situs` (label "Website") dengan menu Kabar, Galeri, dan Isi halaman. API di `/api/situs/*` dijaga `requireRoom('situs')`.
- Pemindahan isi: skrip sekali jalan membaca tulisan dan gambar dari WordPress, mengubah gambar ke WebP, lalu menyimpan tulisannya sebagai draf dengan slug yang sama.
- `roomOfPath` wajib mengenal `/situs` dan `/api/situs`. Path yang tidak dikenal dianggap milik bagian Santri.

## 6. Data (migrasi `0021_situs.sql`)

| Tempat | Kolom pokok |
|---|---|
| `situs_kabar` | `slug` unik, `judul`, `ringkasan`, `isi`, `kategori` (`CERITA`/`KEGIATAN`/`KAJIAN`/`PENGUMUMAN`), `sampul`, `tautanVideo`, `status` (`DRAF`/`TERBIT`), `terbitPada`, `penulis` |
| `situs_galeri` | `foto`, `keterangan`, `urutan`, `tampil`, `izin` |
| `pengaturan`, kunci `situs` | Keyakinan, kata pembuka, kutipan, empat angka, cerita per kata (kata, ringkasan, isi, foto atau kutipan, tautan kabar), profil, kontak, tautan sosial, dan film (dua video, dua gambar diam, letak lingkaran) |
| `pengaturan`, kunci `situs_rekening` | Nomor rekening, kebijakan ubah khusus Superadmin |

- `situs_kabar_publik` hanya memuat kabar `TERBIT` yang tanggalnya sudah lewat. `situs_galeri_publik` hanya memuat foto yang `tampil` dan `izin`. `situs_isi_publik` hanya memuat dua kunci di atas.
- Daftar kolom view adalah batas privasi, sama seperti migrasi 0014.
- Bucket publik `situs` untuk gambar dan video. Gambar diubah ke WebP di server, sama seperti sampul buku. Video disimpan apa adanya: hanya MP4, paling besar 15 MB.
- Peran `HUMAS`: migrasi harus memperbarui constraint `profiles_roles_valid` dan `allowed_emails_roles_valid` (terakhir diatur di 0013). Di aplikasi: `lib/auth/roles.ts`, `lib/auth/rooms.ts`, dan `lib/validation/pengguna.ts`.

## 7. Privasi

- Tidak ada data santri di situs: tanpa nama, NIK, sekolah per anak, atau berkas. Paling jauh hanya jumlah.
- Foto anak hanya tampil bila izin walinya sudah dicentang. Keterangan foto tidak menyebut nama atau sekolah anak. Data lokasi di foto dibuang saat diunggah.
- Nama donatur hanya ditulis bila donatur setuju.
- Tulisan lama diperiksa terhadap aturan ini sebelum diterbitkan lagi. Berkas lampiran lama tidak ikut dipindahkan.

## 8. Alur kabar

Tulis → simpan draf → pratinjau → terbitkan → bisa ditarik kembali. Kabar tanpa foto memakai salah satu gambar diam dari film.

## 9. Tahap

1. Host, layout, dan beranda F dengan isi bawaan, dicoba di subdomain.
2. Kabar dan kajian: dashboard dan halaman publik.
3. Isi halaman, galeri, dan donasi.
4. Pemindahan tulisan lama dan pengalihan alamatnya.
5. Pindah ke domain asli, gambar pratinjau tautan, dan sitemap. WordPress baru dimatikan setelah semuanya dicek.

## 10. Yang dibutuhkan dari pengguna

- Persetujuan opsi F, atau bagian mana yang diganti.
- Data terbaru: jumlah santri dan alumni, nomor izin operasional, nama resmi yang dipakai di situs, nomor kontak, dan rekening.
- Akses ke pengelola domain dan WordPress.
- Siapa yang menjadi Humas.
- Film pembuka (syaratnya di bagian 3).
- Bila nanti ada foto kegiatan yang menampilkan anak: izin walinya.

## 11. Tidak termasuk

Pembayaran donasi online, komentar pengunjung, versi bahasa Inggris, dan perubahan situs Perpus.

## 12. Kriteria selesai

Tes, `tsc`, dan `next build` hijau; aturan host dan RLS diuji; alur tulis → terbit → tampil dicoba di browser dengan Supabase lokal; alamat tulisan lama terbukti dialihkan; beranda dicoba di HP, dengan keyboard saja, dan dalam mode kurangi gerak.
