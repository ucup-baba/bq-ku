# Spesifikasi Desain — Situs Publik Baitul Qowwam

**Tanggal:** 24 Desember 2026
**Status:** Menunggu pilihan tampilan (D atau E). Belum ada kode aplikasi.
**Kanvas:** https://claude.ai/artifact/48rwXKjM8JLYEZFJpPbAWe (hanya bisa dibuka pemiliknya). Cuplikan: `mockups/2026-12-24-situs/`.

## 1. Latar

- Baitul Qowwam belum punya situs sendiri. Publik hanya bisa membuka situs Perpus BQ dan halaman pendaftaran.
- Isi situs harus bisa diubah, dan kabar bisa diterbitkan, dari dashboard yang sudah ada.

## 2. Keputusan

| Topik | Keputusan | Dari |
|---|---|---|
| Repo | Gabung di `bq-ku`, dengan domain sendiri | Disetujui pengguna |
| Gaya | Sinematik seperti film dokumenter. Modern dan muda, tidak terlalu islami: tanpa kubah, bulan sabit, ornamen arab, atau hijau-emas | Pengguna |
| Tampilan beranda | Satu dari dua opsi sinematik di bagian 3 | Menunggu pengguna |
| Domain | Env baru `SITUS_HOST`, pola sama dengan `PERPUS_HOST`. Kosong = situs tidak aktif | Usulan |
| Pengelola isi | Peran baru `HUMAS`, selain Superadmin | Usulan |
| Nomor rekening | Hanya Superadmin yang bisa mengubah | Usulan |
| Bahasa | Indonesia saja dulu | Usulan |
| Migrasi | `0021`, dijalankan manual. Situs dan dashboard tetap jalan bila belum dijalankan | Kebiasaan proyek |

### Pendekatan yang dipertimbangkan
1. **Satu repo, domain sendiri (dipilih).** Login, peran, unggah gambar, dan database sudah ada. Pola dua domain sudah dipakai Perpus.
2. Repo baru. Deploy terpisah, tetapi login, peran, dan akses database harus dibuat dan dirawat dua kali.
3. CMS luar. Cepat tampil, tetapi admin jadi punya dua dashboard dan data dari aplikasi harus disalin.

## 3. Opsi beranda

Opsi A, B, dan C dinilai pengguna terlalu abstrak. Permintaannya: sinematik, seperti film dokumenter. Opsi D dan E menjawab itu.

| Opsi | Ide | Yang harus diisi | Pertimbangan |
|---|---|---|---|
| **D · Satu Hari** | Beranda dibuka film pendek: delapan adegan dari subuh sampai malam, masing-masing dengan jam dan satu kalimat seperti teks film. Kabar, Perpus, pendaftaran, dan donasi menyusul di bawahnya. Kaki halamannya kredit akhir | Delapan rekaman pendek, cukup sekali | Paling dekat dengan permintaan, dan tetap kuat walau kabar jarang diperbarui. Hasilnya bergantung pada mutu rekaman |
| **E · Serial** | Rumah diceritakan seperti serial: cuplikan dengan potongan cepat dan huruf raksasa, kabar menjadi episode, pendaftaran menjadi musim baru | Rekaman yang sama, ditambah kabar secara rutin | Paling berenergi dan mudah dipotong untuk media sosial. Terasa berhenti kalau episodenya tidak bertambah |

Usulan: **D**.

![Opsi D, Satu Hari](mockups/2026-12-24-situs/d-satu-hari.webp)
![Opsi E, Serial](mockups/2026-12-24-situs/e-serial.webp)

Semua gambar dan video di opsi D dan E adalah contoh buatan komputer, bukan foto Baitul Qowwam. Alamat, nomor WhatsApp, legalitas, dan kabar diambil dari aplikasi. Jam dan kalimat tentang keseharian hanya contoh.

### Gambar dan video

- Yang direkam benda, ruang, dan cahaya. Wajah dan nama santri tidak tampil.
- Delapan adegan opsi D: rumah saat subuh, sandal di teras, sepeda berangkat sekolah, kamar yang kosong, jemuran seragam, lapangan sore, meja belajar, rumah saat malam.
- Cara merekam: HP mendatar, diam atau digeser pelan, 10 detik per adegan, saat cahaya miring (pagi atau sore). Benda utama di tengah supaya bisa dipotong tegak untuk HP.
- Penyuntingan dan penggabungan dilakukan di luar aplikasi. Hasilnya dua berkas MP4 tanpa suara: melebar untuk laptop, tegak untuk HP. Keduanya diunggah dari dashboard langsung ke Storage dengan tautan unggah bertanda, sama seperti berkas pendaftaran, karena ukurannya di atas batas kiriman biasa.
- Gambar diam tampil lebih dulu, video menyusul. Pengunjung yang menyalakan mode kurangi gerak atau hemat data hanya melihat gambar diam. Tombol jeda selalu ada.
- Video jauh lebih boros kuota daripada gambar: film 6 MB yang dibuka 1.000 kali menghabiskan 6 GB. Bandingkan dengan kuota hosting sebelum dipasang.

### Opsi awal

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
| `/` | Beranda sesuai opsi terpilih | Isi halaman dan kabar terbaru |
| `/kabar`, `/kabar/[slug]` | Daftar dan isi kabar | `situs_kabar_publik` |
| `/tentang` | Profil, legalitas, alamat | Isi halaman |
| `/galeri` | Foto kegiatan | `situs_galeri_publik` |
| `/donasi` | Cara donasi uang, barang, dan buku; rekening | Isi halaman |
| `/daftar` | Dialihkan ke `/pendaftaranbq` di domain dashboard, jadi saklar buka/tutupnya tetap satu | Sudah ada |
| Perpus, Video | Tautan ke situs Perpus BQ | Sudah ada |

## 5. Struktur kode

- `lib/situs/domain.ts` berisi `hostSitus` dan `ruteHostSitus`, meniru `lib/perpus/domain.ts`. `proxy.ts` memeriksanya setelah host Perpus. Di host situs, semua `/api`, `/auth`, dan halaman dashboard ditolak.
- Di host dashboard, `/situsbq` ditolak 404, sama seperti `/perpusbq`.
- `app/situsbq/` punya root layout, font, dan CSS sendiri.
- Data dibaca lewat `klienAnon()` dan view publik dengan `revalidate = 300`, sama seperti beranda Perpus. Kabar baru tampil paling lama 5 menit; penyegaran langsung saat terbit mengikuti cara yang didukung versi Next di repo ini.
- Dashboard: bagian baru `situs` (label "Website") dengan menu Kabar, Galeri, dan Isi halaman. API di `/api/situs/*` dijaga `requireRoom('situs')`.
- `roomOfPath` wajib mengenal `/situs` dan `/api/situs`. Path yang tidak dikenal dianggap milik bagian Santri.

## 6. Data (migrasi `0021_situs.sql`)

| Tempat | Kolom pokok |
|---|---|
| `situs_kabar` | `slug` unik, `judul`, `ringkasan`, `isi`, `kategori`, `sampul`, `status` (`DRAF`/`TERBIT`), `terbitPada`, `penulis` |
| `situs_galeri` | `foto`, `keterangan`, `urutan`, `tampil`, `izin` |
| `pengaturan`, kunci `situs` | Kalimat pembuka, profil, kontak, tautan sosial, film (dua video, dua gambar diam), dan daftar adegan (detik mulai, jam, judul, kalimat) |
| `pengaturan`, kunci `situs_rekening` | Nomor rekening, kebijakan ubah khusus Superadmin |

- `situs_kabar_publik` hanya memuat kabar `TERBIT` yang tanggalnya sudah lewat. `situs_galeri_publik` hanya memuat foto yang `tampil` dan `izin`. `situs_isi_publik` hanya memuat dua kunci di atas.
- Daftar kolom view adalah batas privasi, sama seperti migrasi 0014.
- Bucket publik `situs` untuk gambar dan video. Gambar diubah ke WebP di server, sama seperti sampul buku. Video disimpan apa adanya: hanya MP4, paling besar 15 MB.
- Peran `HUMAS`: migrasi harus memperbarui constraint `profiles_roles_valid` dan `allowed_emails_roles_valid` (terakhir diatur di 0013). Di aplikasi: `lib/auth/roles.ts`, `lib/auth/rooms.ts`, dan `lib/validation/pengguna.ts`.

## 7. Privasi

- Tidak ada data santri di situs: tanpa nama, NIK, sekolah per anak, atau berkas. Paling jauh hanya jumlah.
- Foto anak hanya tampil bila izin walinya sudah dicentang. Keterangan foto tidak menyebut nama atau sekolah anak. Data lokasi di foto dibuang saat diunggah.
- Nama donatur hanya ditulis bila donatur setuju.

## 8. Alur kabar

Tulis → simpan draf → pratinjau → terbitkan → bisa ditarik kembali. Kabar tanpa foto memakai salah satu gambar diam dari film.

## 9. Tahap

1. Host, layout, dan beranda terpilih dengan isi bawaan.
2. Kabar: dashboard dan halaman publik.
3. Isi halaman, galeri, dan donasi.
4. Domain asli, gambar pratinjau tautan, dan sitemap.

## 10. Yang dibutuhkan dari pengguna

- Pilihan D atau E. Boleh campuran.
- Delapan rekaman pendek (daftarnya di bagian 3), jam kegiatan yang asli, dan satu kalimat untuk tiap adegan.
- Nama domain, nomor rekening, dan siapa yang menjadi Humas.
- Bila nanti ada foto kegiatan yang menampilkan anak: izin walinya.

## 11. Tidak termasuk

Pembayaran donasi online, komentar pengunjung, versi bahasa Inggris, dan perubahan situs Perpus.

## 12. Kriteria selesai

Tes, `tsc`, dan `next build` hijau; aturan host dan RLS diuji; alur tulis → terbit → tampil dicoba di browser dengan Supabase lokal; beranda dicoba di HP, dengan keyboard saja, dan dalam mode kurangi gerak.
