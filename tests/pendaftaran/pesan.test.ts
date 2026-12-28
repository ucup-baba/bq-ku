import { describe, it, expect, beforeEach } from 'vitest';
import { pesanBelumDiterima, pesanDiterima, pesanTautan, tautanWa } from '@/lib/pendaftaran/pesan';
import { bacaBukti, lupakanBukti, simpanBukti } from '@/lib/pendaftaran/bukti-tersimpan';
import { tanggalWib } from '@/lib/pendaftaran/status';

const dasar = { nama: 'Siti', nomor: 'PSB-2027-0001', url: 'https://x/pendaftaranbq/t' };
const dok = (kategori: string, statusVerifikasi: string, catatanVerifikasi?: string) => ({ kategori, statusVerifikasi, catatanVerifikasi }) as any;

describe('pesanTautan', () => {
  it('menyebut berkas yang kurang dan yang perlu diganti beserta catatannya', () => {
    const p = pesanTautan({ ...dasar, docs: [dok('KARTU_KELUARGA', 'NEED_FIX', 'Buram'), dok('AKTA_KELAHIRAN', 'VERIFIED')] });
    expect(p).toContain('- Kartu keluarga: Buram');
    expect(p).toContain('- KTP orang tua atau wali');
    expect(p).not.toContain('Akta kelahiran');
    expect(p).toContain(dasar.url);
  });
  it('lengkap: hanya tautan tanda bukti', () => {
    const p = pesanTautan({ ...dasar, docs: ['KARTU_KELUARGA', 'AKTA_KELAHIRAN', 'KTP_ORTU', 'SKL_IJAZAH'].map(k => dok(k, 'VERIFIED')) });
    expect(p).not.toMatch(/belum ada|perlu diganti/);
    expect(tautanWa('628123', p)).toMatch(/^https:\/\/wa\.me\/628123\?text=Assalamu/);
  });
});

describe('tanda bukti di perangkat', () => {
  const b = (n: number) => ({ token: 'a'.repeat(43), nomor: `PSB-2027-000${n}`, nama: `Anak ${n}` });
  beforeEach(() => localStorage.clear());
  it('terbaru di depan, tanpa ganda, maksimal lima, bisa dilupakan', () => {
    for (const n of [1, 2, 3, 4, 5, 6, 6]) simpanBukti(b(n));
    expect(bacaBukti().map(x => x.nomor.slice(-1))).toEqual(['6', '5', '4', '3', '2']);
    lupakanBukti('PSB-2027-0005');
    expect(bacaBukti()).toHaveLength(4);
  });
  it('isi rusak atau token berbahaya diabaikan', () => {
    localStorage.setItem('bq_bukti_daftar', '{rusak');
    expect(bacaBukti()).toEqual([]);
    localStorage.setItem('bq_bukti_daftar', JSON.stringify([{ ...b(1), token: '../../login' }]));
    expect(bacaBukti()).toEqual([]);
  });
});

it('tanggal daftar mengikuti WIB, bukan UTC', () => {
  expect(tanggalWib('2026-12-22T22:30:00Z')).toBe('23 Desember 2026');
});

describe('kabar hasil', () => {
  const c = { nama: 'Contoh', nomor: 'PSB-2027-0001' };
  it('yang diterima mendapat waktu daftar ulang, atau keterangan menyusul', () => {
    const t = pesanDiterima({ ...c, daftarUlang: 'paling lambat Minggu, 21 Februari 2027 di kantor' });
    expect(t).toContain('daftar ulang, paling lambat Minggu, 21 Februari 2027 di kantor.');
    expect(pesanDiterima({ ...c, daftarUlang: null })).toContain('Jadwal daftar ulang akan kami sampaikan');
  });
  it('yang belum diterima dikabari dengan baik, tanpa alasan panitia', () => {
    const t = pesanBelumDiterima(c);
    expect(t).toContain('Contoh belum dapat kami terima');
    expect(t).not.toMatch(/alasan|ditolak/i);
  });
});
