import { describe, expect, it } from 'vitest';
import { bacaTulisan, fotoTulisan, gabungTulisan, pisahTulisan, potongan, ringkasanDari } from '@/lib/situs/tulisan';

const A = 'gambar/0f8fad5b-d9cb-469f-a165-70867728950e', B = 'gambar/7c9e6679-7425-40de-944b-e07fc1f90ae7';

describe('potongan', () => {
  it('tebal dan miring memakai tanda WhatsApp, ** juga diterima', () => {
    expect(potongan('Ini *tebal*, _miring_, dan **tebal**.')).toEqual(['Ini ', { tebal: ['tebal'] }, ', ', { miring: ['miring'] }, ', dan ', { tebal: ['tebal'] }, '.']);
    expect(potongan('*tebal _dan miring_*')).toEqual([{ tebal: ['tebal ', { miring: ['dan miring'] }] }]);
  });
  it('bintang di hitungan dan garis bawah di nama berkas dibiarkan', () => {
    for (const s of ['5*3*2 = 30', 'nama_file_baru', '2 * 3 * 4', '*tidak ditutup', 'a*b* c']) expect(potongan(s)).toEqual([s]);
  });
  it('tautan bernama, alamat langsung, dan tanda baca di ujungnya', () => {
    expect(potongan('Lihat [petanya](https://maps.contoh.org/a_(b)).')).toEqual(['Lihat ', { tautan: 'https://maps.contoh.org/a_(b)', isi: ['petanya'] }, '.']);
    expect(potongan('Buka https://www.contoh.org/a_b_c/.')).toEqual(['Buka ', { tautan: 'https://www.contoh.org/a_b_c/', isi: ['contoh.org/a_b_c'] }, '.']);
  });
  it('alamat berbahaya tetap tulisan biasa', () => {
    for (const s of ['[klik](javascript:alert(1))', '[klik](//jahat.org)', '[klik](data:text/html,x)', '<script>alert(1)</script>']) expect(potongan(s)).toEqual([s]);
  });
});

describe('bacaTulisan', () => {
  it('paragraf dipisah baris kosong, satu Enter tetap satu paragraf', () => {
    expect(bacaTulisan('Baris satu\nBaris dua\r\n\r\nParagraf dua')).toEqual([
      { jenis: 'paragraf', isi: ['Baris satu\nBaris dua'] }, { jenis: 'paragraf', isi: ['Paragraf dua'] },
    ]);
  });
  it('judul, daftar, dan kutipan dengan nama', () => {
    expect(bacaTulisan('## Persiapan\n- tikar\n- *air*\n1. datang\n2. duduk\n> Seru sekali.\n> — Santri SMP\nLalu pulang.')).toEqual([
      { jenis: 'judul', isi: ['Persiapan'] },
      { jenis: 'daftar', urut: false, butir: [['tikar'], [{ tebal: ['air'] }]] },
      { jenis: 'daftar', urut: true, butir: [['datang'], ['duduk']] },
      { jenis: 'kutipan', isi: ['Seru sekali.'], sumber: 'Santri SMP' },
      { jenis: 'paragraf', isi: ['Lalu pulang.'] },
    ]);
  });
  it('foto berurutan menjadi satu deret, walau dipisah baris kosong', () => {
    expect(bacaTulisan(`Awal\n\n![Satu](${A} 1.5)\n\n![](${B} 0.75)\n\nAkhir`)).toEqual([
      { jenis: 'paragraf', isi: ['Awal'] },
      { jenis: 'foto', foto: [{ path: A, rasio: 1.5, keterangan: 'Satu' }, { path: B, rasio: 0.75, keterangan: '' }] },
      { jenis: 'paragraf', isi: ['Akhir'] },
    ]);
  });
  it('foto dari alamat luar tidak dimuat', () => {
    expect(bacaTulisan('![x](https://jahat.org/a.png)')[0].jenis).toBe('paragraf');
  });
  it('alamat YouTube di barisnya sendiri menjadi video', () => {
    expect(bacaTulisan('https://youtu.be/dQw4w9WgXcQ?si=abc')).toEqual([{ jenis: 'video', id: 'dQw4w9WgXcQ' }]);
    expect(bacaTulisan('Tonton https://youtu.be/dQw4w9WgXcQ')[0].jenis).toBe('paragraf');
  });
});

describe('ringkasanDari', () => {
  it('memakai paragraf pertama tanpa tanda, dipotong di batas kata', () => {
    expect(ringkasanDari('## Judul\n\nIni *kabar* baru.')).toBe('Ini kabar baru.');
    const r = ringkasanDari('kata '.repeat(80), 50);
    expect(r).toMatch(/kata…$/);
    expect(r.length).toBeLessThanOrEqual(51);
    expect(ringkasanDari('')).toBe('');
  });
});

describe('editor', () => {
  it('pisah lalu gabung menghasilkan tulisan yang sama', () => {
    const t = `Awal\n\n![Satu](${A} 1.5)\n\n![Dua](${B} 0.75)\n\nAkhir`;
    expect(pisahTulisan(t).map(b => b.jenis)).toEqual(['teks', 'foto', 'foto', 'teks']);
    expect(gabungTulisan(pisahTulisan(t))).toBe(t);
  });
  it('selalu ada kotak tulisan di awal dan akhir', () => {
    expect(pisahTulisan(`![](${A} 1.5)`).map(b => b.jenis)).toEqual(['teks', 'foto', 'teks']);
    expect(pisahTulisan('')).toEqual([{ jenis: 'teks', isi: '' }]);
  });
  it('keterangan foto tidak bisa merusak tandanya', () => {
    const t = gabungTulisan([{ jenis: 'foto', path: A, rasio: 1.3333333, keterangan: 'Kelas [B]\nsore' }]);
    expect(t).toBe(`![Kelas  B  sore](${A} 1.333)`);
    expect(fotoTulisan(t)).toEqual([A]);
  });
});
