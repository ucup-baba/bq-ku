import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { PilihTanggal, dariIso, jumlahHari, keIso } from '@/components/ui/PilihTanggal';

describe('PilihTanggal', () => {
  it('mengubah pilihan menjadi ISO, dan kosong selama belum lengkap', () => {
    expect(keIso({ hari: '7', bulan: '2', tahun: '2014' })).toBe('2014-02-07');
    expect(keIso({ hari: '7', bulan: '', tahun: '2014' })).toBe('');
    expect(dariIso('2014-02-07')).toEqual({ hari: '7', bulan: '2', tahun: '2014' });
    expect(dariIso('07/02/2014')).toEqual({ hari: '', bulan: '', tahun: '' });
  });
  it('jumlah hari mengikuti bulan dan tahun kabisat', () => {
    expect(jumlahHari('2', '2014')).toBe(28);
    expect(jumlahHari('2', '2016')).toBe(29);
    expect(jumlahHari('4', '2014')).toBe(30);
    expect(jumlahHari('', '')).toBe(31);
  });
  it('menampilkan nilai yang ada, termasuk tahun di luar daftar, dan bernama untuk fokus galat', () => {
    const h = renderToStaticMarkup(<PilihTanggal nama="tanggalLahir" label="Tanggal lahir" nilai="1960-08-17" onUbah={() => {}} galat idKeterangan="ket" />);
    expect(h).toContain('name="tanggalLahir"');
    expect(h).toMatch(/<option value="17" selected="">17/);
    expect(h).toMatch(/<option value="8" selected="">Agustus/);
    expect(h).toMatch(/<option value="1960" selected="">1960/);
    expect(h).toContain('aria-invalid="true"');
    expect(h).toContain('aria-describedby="ket"');
  });
});
