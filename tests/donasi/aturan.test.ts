import { describe, it, expect } from 'vitest';
import { angkaDari, berempat, jenisDari, keteranganDari, namaPanggil, nomorWa, sapaanDari, TITIK } from '@/lib/situs/donasi';
import { bulatan, galatBukti, jariMenutup } from '@/lib/situs/donasi-tampil';
import { kabarDonasiSchema } from '@/lib/validation/donasi-masuk';

const kabar = {
  id: '3f2b8f0e-6c1a-4b7e-9d2a-1c2b3d4e5f60', nama: 'Rini', sapaan: 'IBU', noWa: '6281234567890',
  nominal: 100000, lewat: 'Bank Contoh', untuk: 'ZAKAT',
};

describe('nomorWa', () => {
  it('menerima berbagai tulisan nomor HP Indonesia', () => {
    expect(nomorWa('0812 3456 7890')).toBe('6281234567890');
    expect(nomorWa('+62 812-3456-7890')).toBe('6281234567890');
    expect(nomorWa('812345678')).toBe('62812345678');
  });
  it('menolak yang bukan nomor HP', () => {
    expect(nomorWa('')).toBeNull();
    expect(nomorWa('0812')).toBeNull();
    expect(nomorWa('abcdef')).toBeNull();
  });
});

describe('aturan donasi', () => {
  it('angka dari ketikan, tanpa titik dan huruf', () => {
    expect(angkaDari('1.250.000')).toBe(1250000);
    expect(angkaDari('')).toBeNull();
  });
  it('zakat ikut akad ZIS dan ditulis di keterangan', () => {
    expect(jenisDari('ZAKAT')).toBe('ZIS');
    expect(keteranganDari('ZAKAT')).toBe('Zakat');
    expect(jenisDari('WAKAF')).toBe('WAKAF');
    expect(keteranganDari('INFAK')).toBe('');
  });
  it('sapaan kosong menjadi Bapak/Ibu, dan nama panggilan memakai nama depan', () => {
    expect(sapaanDari('')).toBe('BAPAK_IBU');
    expect(sapaanDari('Mas')).toBe('SDR');
    expect(namaPanggil('Ibu', 'rini  sari')).toBe('Bu rini');
    expect(namaPanggil('', '  ')).toBe('');
  });
  it('titik "j" mengikuti warna nominal, dua titik lain tidak kembar', () => {
    for (const [warna, susunan] of Object.entries(TITIK)) {
      expect(new Set(susunan).size).toBe(3);
      expect(susunan[1]).toBe(warna);
    }
  });
  it('nomor rekening dikelompokkan empat-empat', () => {
    expect(berempat('0812345678')).toBe('0812 3456 78');
  });
});

describe('tampilan bulatan', () => {
  it('bulatan awal dan akhir memakai titik tekan yang sama', () => {
    expect(bulatan({ x: 10.4, y: 20.6, r: 0 }, 30)).toBe('circle(30px at 10px 21px)');
  });
  it('jarak menutup mencakup sudut terjauh layar', () => {
    expect(jariMenutup({ x: 0, y: 0, r: 0 }, 300, 400)).toBeCloseTo(Math.hypot(300, 400) + 10);
  });
  it('bukti: tipe dan ukuran', () => {
    expect(galatBukti('image/jpeg', 1000)).toBeNull();
    expect(galatBukti('image/gif', 1000)).toMatch(/JPG, PNG/);
    expect(galatBukti('image/png', 11 * 1024 * 1024)).toMatch(/10 MB/);
    expect(galatBukti('application/pdf', 0)).toMatch(/kosong/);
  });
});

describe('kabarDonasiSchema', () => {
  it('kabar yang lengkap lolos, nomor dirapikan', () => {
    const p = kabarDonasiSchema.safeParse({ ...kabar, noWa: '0812 3456 7890' });
    expect(p.success).toBe(true);
    if (p.success) expect(p.data.noWa).toBe('6281234567890');
  });
  it('nama kosong diperbolehkan (Hamba Allah), nominal di bawah Rp1.000 ditolak', () => {
    expect(kabarDonasiSchema.safeParse({ ...kabar, nama: '' }).success).toBe(true);
    expect(kabarDonasiSchema.safeParse({ ...kabar, nominal: 500 }).success).toBe(false);
  });
  it('id harus UUID, untuk harus salah satu dari tiga pilihan', () => {
    expect(kabarDonasiSchema.safeParse({ ...kabar, id: 'bukan-uuid' }).success).toBe(false);
    expect(kabarDonasiSchema.safeParse({ ...kabar, untuk: 'LAINNYA' }).success).toBe(false);
  });
});
