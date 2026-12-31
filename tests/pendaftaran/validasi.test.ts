import { describe, it, expect } from 'vitest';
import { galatLangkah, langkahGalat, pendaftaranSchema, pengaturanPendaftaranSchema, periksaBerkasSchema, putusanSchema } from '@/lib/validation/pendaftaran';
import { bacaPengaturan, sudahSantri, tahunAjaran, waktuDaftarUlang } from '@/lib/pendaftaran/status';
import { isPublicPath } from '@/lib/auth/public-paths';

const tahun = new Date().getFullYear();
const isian = {
  namaLengkap: 'Ahmad Fauzan', namaPanggilan: '', nik: '3201010101010001', nisn: '', tempatLahir: 'Bogor', tanggalLahir: `${tahun - 12}-01-02`, jenisKelamin: 'IKHWAN',
  noKk: '', namaAyah: 'Budi', namaIbu: '', pekerjaanOrtu: '', statusSosial: 'YATIM', kontakWali: '0812 3456 7890', alamat: 'Jl. Melati 5, Ciomas, Bogor',
  jenjang: 'SMP', asalSekolahSebelumnya: 'SDN 1 Ciomas', riwayatTahfidz: '', setuju: true,
};

describe('pendaftaranSchema', () => {
  it('isian lengkap: nomor WA dirapikan, isian kosong jadi null, sekolah tujuan menyusul', () => {
    const d = pendaftaranSchema.parse(isian);
    expect(d).toMatchObject({ kontakWali: '6281234567890', nisn: null, namaIbu: null, sekolahSekarang: 'Belum ditentukan', statusSosial: 'YATIM' });
    expect(d).not.toHaveProperty('setuju');
  });
  it('hanya siswa baru: kelas mengikuti jenjang, bukan kiriman pendaftar', () => {
    const kelas = (d: object) => pendaftaranSchema.parse({ ...isian, ...d }).kelas;
    expect([kelas({}), kelas({ jenjang: 'SMA' }), kelas({ jenjang: 'SMK', kelas: '12' })]).toEqual(['7', '10', '10']);
  });
  it('kolom di luar formulir dibuang: pendaftar tidak bisa menerima dirinya sendiri', () => {
    const d = pendaftaranSchema.parse({ ...isian, statusPendaftaran: 'DITERIMA', fotoFormalPath: 'surat/x.png', id: 'x' });
    for (const k of ['statusPendaftaran', 'fotoFormalPath', 'id']) expect(d).not.toHaveProperty(k);
  });
  it.each([
    ['setuju', { setuju: false }], ['kontakWali', { kontakWali: '' }], ['alamat', { alamat: 'Bogor' }], ['nik', { nik: '123' }],
    ['jenjang', { jenjang: 'ALUMNI' }], ['tanggalLahir', { tanggalLahir: `${tahun}-01-01` }],
    ['namaAyah', { namaAyah: 'a'.repeat(501) }],
  ])('galat pada %s', (field, ubah) => {
    const r = pendaftaranSchema.safeParse({ ...isian, ...ubah });
    expect(r.success).toBe(false);
    expect(r.error!.issues.map(i => i.path[0])).toContain(field);
  });
});

describe('langkah formulir', () => {
  it('galat hanya untuk langkah yang sedang diisi', () => {
    expect(Object.keys(galatLangkah(1, {})).sort()).toEqual(['jenisKelamin', 'namaLengkap', 'nik', 'tanggalLahir', 'tempatLahir']);
    expect(galatLangkah(1, isian)).toEqual({});
    expect(galatLangkah(3, { ...isian, jenjang: '' })).toHaveProperty('jenjang');
    expect(galatLangkah(4, {})).toEqual({});
  });
  it('galat server membuka langkah yang tepat', () => {
    expect(langkahGalat({ nik: 'x' })).toBe(1);
    expect(langkahGalat({ kontakWali: 'x', jenjang: 'y' })).toBe(2);
    expect(langkahGalat({ setuju: 'x' })).toBeNull();
  });
});

describe('panitia', () => {
  it('menolak dan meminta perbaikan harus beralasan', () => {
    expect(putusanSchema.safeParse({ status: 'DITOLAK', catatan: ' ' }).success).toBe(false);
    expect(putusanSchema.safeParse({ status: 'DITERIMA' }).success).toBe(true);
    expect(periksaBerkasSchema.safeParse({ status: 'NEED_FIX' }).success).toBe(false);
  });
  it('pengaturan: nomor WA dirapikan, tahun dibatasi', () => {
    expect(pengaturanPendaftaranSchema.parse({ buka: true, tahunMasuk: 2027, kontakWa: '0812-3456-7890' }).kontakWa).toBe('6281234567890');
    expect(pengaturanPendaftaranSchema.safeParse({ buka: true, tahunMasuk: 27, kontakWa: null }).success).toBe(false);
  });
  it('pengaturan: tanggal daftar ulang boleh kosong, tetapi harus nyata', () => {
    const p = (d: object) => pengaturanPendaftaranSchema.safeParse({ buka: true, tahunMasuk: 2027, kontakWa: null, ...d });
    expect(p({}).data).toMatchObject({ daftarUlangSampai: null, daftarUlangTempat: null });
    expect(p({ daftarUlangSampai: '', daftarUlangTempat: ' ' }).data).toMatchObject({ daftarUlangSampai: null, daftarUlangTempat: null });
    expect(p({ daftarUlangSampai: '2027-13-40' }).success).toBe(false);
    expect(waktuDaftarUlang({ daftarUlangSampai: '2027-02-21', daftarUlangTempat: 'kantor' })).toBe('paling lambat Minggu, 21 Februari 2027 di kantor');
    expect(waktuDaftarUlang({ daftarUlangSampai: null, daftarUlangTempat: 'kantor' })).toBeNull();
  });
  it('pengaturan rusak atau belum ada dianggap tertutup', () => {
    for (const n of [null, undefined, 'x', { buka: 'ya' }]) expect(bacaPengaturan(n, new Date('2026-12-23')).buka).toBe(false);
    expect(bacaPengaturan(null, new Date('2026-12-23')).tahunMasuk).toBe(2027);
    expect(tahunAjaran(2027)).toBe('2027/2028');
  });
  it('santri lama tanpa kolom status tetap dihitung santri; calon & ditolak tidak', () => {
    expect(sudahSantri({})).toBe(true);
    expect(sudahSantri({ statusPendaftaran: 'CALON' })).toBe(false);
    expect(sudahSantri({ statusPendaftaran: 'DITOLAK' })).toBe(false);
  });
});

describe('jalur publik', () => {
  it('formulir & API-nya terbuka, halaman panitia tidak', () => {
    for (const p of ['/pendaftaranbq', '/pendaftaranbq/abc', '/api/pendaftaranbq', '/api/pendaftaranbq/berkas']) expect(isPublicPath(p)).toBe(true);
    for (const p of ['/pendaftaran', '/pendaftaran/abc', '/api/pendaftaran/abc', '/pendaftaranbq2']) expect(isPublicPath(p)).toBe(false);
  });
});
