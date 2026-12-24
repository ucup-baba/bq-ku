# Spesifikasi Desain — Situs Publik Baitul Qowwam

**Tanggal:** 24 Desember 2026
**Status:** Menunggu pilihan tampilan (A, B, atau C). Belum ada kode aplikasi.
**Kanvas:** https://claude.ai/artifact/48rwXKjM8JLYEZFJpPbAWe (hanya bisa dibuka pemiliknya). Cuplikan: `mockups/2026-12-24-situs/`.

## 1. Latar

- Baitul Qowwam belum punya situs sendiri. Publik hanya bisa membuka situs Perpus BQ dan halaman pendaftaran.
- Isi situs harus bisa diubah, dan kabar bisa diterbitkan, dari dashboard yang sudah ada.

## 2. Keputusan

| Topik | Keputusan | Dari |
|---|---|---|
| Repo | Gabung di `bq-ku`, dengan domain sendiri | Disetujui pengguna |
| Gaya | Modern dan muda, tidak terlalu islami: tanpa kubah, bulan sabit, ornamen arab, atau hijau-emas | Pengguna |
| Tampilan beranda | Satu dari tiga opsi di bagian 3 | Menunggu pengguna |
| Domain | Env baru `SITUS_HOST`, pola sama dengan `PERPUS_HOST`. Kosong = situs tidak aktif | Usulan |
| Pengelola isi | Peran baru `HUMAS`, selain Superadmin | Usulan |
| Nomor rekening | Hanya Superadmin yang bisa mengubah | Usulan |
| Bahasa | Indonesia saja dulu | Usulan |
| Migrasi | `0021`, dijalankan manual. Situs dan dashboard tetap jalan bila belum dijalankan | Kebiasaan proyek |

### Pendekatan yang dipertimbangkan
1. **Satu repo, domain sendiri (dipilih).** Login, peran, unggah gambar, dan database sudah ada. Pola dua domain sudah dipakai Perpus.
2. Repo baru. Deploy terpisah, tetapi login, peran, dan akses database harus dibuat dan dirawat dua kali.
3. CMS luar. Cepat tampil, tetapi admin jadi punya dua dashboard dan data dari aplikasi harus disalin.

## 3. Tiga opsi beranda

| Opsi | Ide | Yang harus diisi | Pertimbangan |
|---|---|---|---|
| **A · 24 Jam** | Langit, lampu jendela, dan warna seluruh halaman mengikuti jam WIB. Pengunjung bisa menggeser jamnya untuk melihat kegiatan di rumah | Jadwal harian yang asli | Tetap terasa hidup walau kabar jarang diperbarui. Pengerjaannya paling banyak |
| **B · Banyak Pintu** | Beranda berupa potongan rumah. Tiap ruangan adalah menu | Kalimat pendek tiap ruangan | Paling mudah dipahami. Menambah menu berarti menggambar ruangan baru |
| **C · Huruf Besar** | Nama dan kabar terbaru jadi gambar utama. Hurufnya melar mengikuti kursor | Kabar baru secara rutin | Paling ringan dan cepat dibuat. Terasa sepi bila kabarnya jarang diperbarui |

Usulan: **A**.

![Opsi A, 24 Jam](mockups/2026-12-24-situs/a-24-jam.webp)
![Opsi B, Banyak Pintu](mockups/2026-12-24-situs/b-banyak-pintu.webp)
![Opsi C, Huruf Besar](mockups/2026-12-24-situs/c-huruf-besar.webp)

Alamat, nomor WhatsApp, legalitas, dan kabar di kanvas diambil dari aplikasi. Jadwal di opsi A dan kalimat tentang keseharian hanya contoh.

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
| `pengaturan`, kunci `situs` | Kalimat pembuka, profil, jadwal harian, kontak, tautan sosial |
| `pengaturan`, kunci `situs_rekening` | Nomor rekening, kebijakan ubah khusus Superadmin |

- `situs_kabar_publik` hanya memuat kabar `TERBIT` yang tanggalnya sudah lewat. `situs_galeri_publik` hanya memuat foto yang `tampil` dan `izin`. `situs_isi_publik` hanya memuat dua kunci di atas.
- Daftar kolom view adalah batas privasi, sama seperti migrasi 0014.
- Bucket publik `situs` untuk gambar. Gambar diubah ke WebP di server, sama seperti sampul buku.
- Peran `HUMAS`: migrasi harus memperbarui constraint `profiles_roles_valid` dan `allowed_emails_roles_valid` (terakhir diatur di 0013). Di aplikasi: `lib/auth/roles.ts`, `lib/auth/rooms.ts`, dan `lib/validation/pengguna.ts`.

## 7. Privasi

- Tidak ada data santri di situs: tanpa nama, NIK, sekolah per anak, atau berkas. Paling jauh hanya jumlah.
- Foto anak hanya tampil bila izin walinya sudah dicentang. Keterangan foto tidak menyebut nama atau sekolah anak. Data lokasi di foto dibuang saat diunggah.
- Nama donatur hanya ditulis bila donatur setuju.

## 8. Alur kabar

Tulis → simpan draf → pratinjau → terbitkan → bisa ditarik kembali. Kabar tanpa foto memakai gambar motif bawaan.

## 9. Tahap

1. Host, layout, dan beranda terpilih dengan isi bawaan.
2. Kabar: dashboard dan halaman publik.
3. Isi halaman, galeri, dan donasi.
4. Domain asli, gambar pratinjau tautan, dan sitemap.

## 10. Yang dibutuhkan dari pengguna

- Pilihan A, B, atau C. Boleh campuran.
- Nama domain, nomor rekening, dan siapa yang menjadi Humas.
- Jadwal harian yang asli (opsi A) dan foto kegiatan beserta izin wali.

## 11. Tidak termasuk

Pembayaran donasi online, komentar pengunjung, versi bahasa Inggris, dan perubahan situs Perpus.

## 12. Kriteria selesai

Tes, `tsc`, dan `next build` hijau; aturan host dan RLS diuji; alur tulis → terbit → tampil dicoba di browser dengan Supabase lokal; beranda dicoba di HP, dengan keyboard saja, dan dalam mode kurangi gerak.
