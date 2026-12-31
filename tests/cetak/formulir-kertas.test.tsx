import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { KertasDaftarUlang, KertasPendaftaran, KertasTatib, KertasTatibLengkap, KertasWawancara } from '@/components/cetak/FormulirKertas';
import { BERKAS_DAFTAR } from '@/lib/pendaftaran/berkas';
import { IZIN, KEADAAN, PERNYATAAN } from '@/lib/pendaftaran/pilihan';
import { cariPertanyaan, LANGKAH, pemicuKolom, PERTANYAAN, type Bagian } from '@/lib/wawancara/pertanyaan';

/** Teks yang terbaca di kertas, tanpa tag. */
const baca = (el: React.ReactElement) => {
  const d = document.createElement('div');
  d.innerHTML = renderToStaticMarkup(el);
  return d.textContent ?? '';
};
const kosong = { tempat: '', batas: '' };

describe('formulir pendaftaran kertas', () => {
  it('memuat semua isian, pilihan, berkas, dan pernyataan formulir online', () => {
    const t = baca(<KertasPendaftaran tahun="2027/2028" kontakWa={null} kembali={kosong} />);
    for (const label of ['Nama lengkap calon santri', 'Nama panggilan', 'Jenis kelamin', 'NIK', 'NISN', 'Tempat lahir', 'Tanggal lahir', 'Nama ayah', 'Nama ibu',
      'Nomor WhatsApp wali', 'Pekerjaan orang tua', 'Nomor kartu keluarga', 'Alamat rumah', 'Jenjang', 'SMP (kelas 7)', 'SMK (kelas 10)', 'Sekolah asal', 'Hafalan',
      ...KEADAAN.map(k => k.label), ...BERKAS_DAFTAR.map(b => b.label), IZIN, PERNYATAAN]) expect(t).toContain(label);
    for (const x of ['Sekolah tujuan', 'Masuk ke kelas', 'Foto anak saya']) expect(t).not.toContain(x);
    expect(t).toContain('Nomor pendaftaran');
  });

  it('menulis nomor panitia dan tempat pengembalian bila diisi', () => {
    const t = baca(<KertasPendaftaran tahun="2027/2028" kontakWa="6281200000000" kembali={{ tempat: 'Masjid contoh', batas: '28 Januari' }} />);
    expect(t).toContain('0812-0000-0000');
    expect(t).toContain('Serahkan ke: Masjid contoh');
    expect(t).toContain('Paling lambat: 28 Januari');
  });
});

describe('formulir wawancara kertas', () => {
  for (const bagian of ['ortu', 'anak'] as Bagian[]) {
    it(`memuat semua pertanyaan bagian ${bagian}, tanpa pedoman petugas`, () => {
      const t = baca(<KertasWawancara bagian={bagian} tahun="2027/2028" />);
      const id = LANGKAH[bagian].flatMap(l => l.pertanyaan);
      for (const p of id.map(i => cariPertanyaan(i)!)) {
        expect(t).toContain(p.tanya);
        for (const o of p.kolom.flatMap(k => k.opsi ?? [])) expect(t).toContain(o.label);
      }
      for (const p of PERTANYAAN) {
        if (!id.includes(p.id)) expect(t).not.toContain(p.tanya);
        for (const g of [p.gali, p.contoh].flat().filter((x): x is string => !!x)) expect(t).not.toContain(g);
      }
    });
  }

  it('setiap kolom susulan punya jawaban pemicu, jadi "Kalau …" selalu tertulis', () => {
    for (const p of PERTANYAAN) for (const k of p.kolom) if (k.bila) expect(pemicuKolom(p, k), `${p.id}.${k.kunci}`).not.toEqual([]);
  });
});

it('tata tertib menampilkan ringkasan dengan centang orang tua dan anak', () => {
  const t = baca(<KertasTatib tahun="2027/2028" tatib={{ kelompok: 'IKHWAN', butir: [{ id: 'a', judul: 'Aturan contoh', pasal: 'Pasal 1', inti: ['Isi ringkas.'], lengkap: ['Isi panjang.'] }] } as never} />);
  expect(t).toContain('Aturan contoh');
  expect(t).toContain('Isi ringkas.');
  expect(t).not.toContain('Isi panjang.');
  expect(t.match(/Setuju/g)).toHaveLength(2);
});

it('aturan pokok dicentang sebelum wawancara, teks lengkapnya untuk daftar ulang', () => {
  const b = (id: string, pokok?: boolean) => ({ id, judul: `Aturan ${id}`, pasal: 'Pasal 1', inti: [`Ringkas ${id}.`], lengkap: ['Pasal 1', `Panjang ${id}.`], pokok });
  const tatib = { kelompok: 'AKHWAT', butir: [b('a', true), b('b')] } as never;
  const t = baca(<KertasTatib tahun="2027/2028" tatib={tatib} />), l = baca(<KertasTatibLengkap tahun="2027/2028" tatib={tatib} />);
  expect(t).toContain('Ringkas a.'); expect(t).not.toContain('Ringkas b.'); expect(t).toContain('saat daftar ulang');
  for (const x of ['santri putri', 'Pasal 1. Aturan a', 'Panjang a.', 'Panjang b.']) expect(l).toContain(x);
});

it('lembar daftar ulang memuat data calon, tetapi biayanya tetap kosong untuk disepakati', () => {
  const t = baca(<KertasDaftarUlang tahun="2027/2028" calon={{ id: 'x', nama: 'Contoh Santri', nomor: 'PSB-2027-0001', tujuan: 'SMP kelas 7' }} />);
  for (const x of ['Nama santri: Contoh Santri', 'PSB-2027-0001', 'SMP kelas 7', 'Kesanggupan biaya', 'tata tertib', 'Petugas']) expect(t).toContain(x);
  expect(t).toMatch(/Dibayar per bulan: Rp(?!\d)/);
  expect(baca(<KertasDaftarUlang tahun="2027/2028" calon={null} />)).toContain('Nama santri:');
});
