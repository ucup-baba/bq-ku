import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { bacaIsi, bacaRekening, BAGIAN_ISI, ISI_BAWAAN, REKENING_KOSONG } from '@/lib/situs/isi';
import { isiSitusSchema } from '@/lib/validation/situs';

const foto = { path: 'gambar/0f8fad5b-d9cb-469f-a165-70867728950e', alt: 'Ladang', x: 40, y: 50, rasio: 1.5 };

beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { vi.restoreAllMocks(); });

describe('ISI_BAWAAN', () => {
  it('lolos aturan yang sama dengan isian dasbor', () => {
    expect(isiSitusSchema.safeParse(ISI_BAWAAN).error?.issues ?? []).toEqual([]);
  });
  it('tidak menulis foto, nomor WhatsApp, atau rekening di kode', () => {
    const teks = JSON.stringify(ISI_BAWAAN);
    expect(teks).not.toMatch(/"path"/);
    expect(ISI_BAWAAN.kontak.wa).toBe('');
    expect(teks).not.toMatch(/\d{9,}/);
    expect(REKENING_KOSONG).toEqual({ rekening: [], qris: null });
  });
});

describe('bacaIsi', () => {
  it('kosong atau bentuk aneh → bawaan', () => {
    for (const n of [null, undefined, {}, [], 'x', 3]) expect(bacaIsi(n)).toEqual(ISI_BAWAAN);
  });
  it('bagian yang tersimpan dipakai, sisanya bawaan', () => {
    const isi = bacaIsi({ sekilas: { foto, lingkaran: [{ judul: '60', isi: 'santri' }] } });
    expect(isi.sekilas).toEqual({ foto, lingkaran: [{ judul: '60', isi: 'santri' }] });
    expect(isi.pembuka).toEqual(ISI_BAWAAN.pembuka);
  });
  it('satu bagian rusak tidak menjatuhkan bagian lain', () => {
    const isi = bacaIsi({ motto: { baris: 'bukan daftar' }, pesan: { besar: 'Halo.', isi: '', sumber: '' } });
    expect(isi.motto).toEqual(ISI_BAWAAN.motto);
    expect(isi.pesan.besar).toBe('Halo.');
  });
  it('kolom yang belum ada di isi lama memakai bawaan', () => {
    expect(bacaIsi({ kontak: { wa: '6281234567890' } }).kontak).toEqual({ ...ISI_BAWAAN.kontak, wa: '6281234567890' });
  });
  it('kunci yang tidak dikenal dibuang', () => {
    expect(Object.keys(bacaIsi({ rahasia: 'x' }))).toEqual(BAGIAN_ISI);
  });
});

describe('aturan isian', () => {
  const kontak = (k: object) => isiSitusSchema.shape.kontak.safeParse({ ...ISI_BAWAAN.kontak, ...k }).success;
  it('tautan luar hanya https', () => {
    expect(kontak({ youtube: 'https://www.youtube.com/@contoh' })).toBe(true);
    for (const youtube of ['http://contoh.org', 'javascript:alert(1)', 'www.contoh.org']) expect(kontak({ youtube })).toBe(false);
  });
  it('tautan cerita boleh halaman sendiri, tidak boleh // atau javascript:', () => {
    const c = (tautan: string) => isiSitusSchema.shape.cerita.safeParse([{ ...ISI_BAWAAN.cerita[0], tautan }]).success;
    expect(c('/kabar/arung-jeram')).toBe(true);
    expect(c('')).toBe(true);
    for (const t of ['//jahat.com', 'javascript:alert(1)', 'kabar']) expect(c(t)).toBe(false);
  });
  it('foto hanya dari folder yang dikenal', () => {
    const s = (path: string) => isiSitusSchema.shape.sekilas.safeParse({ ...ISI_BAWAAN.sekilas, foto: { ...foto, path } }).success;
    expect(s(foto.path)).toBe(true);
    for (const p of ['../surat/x', 'gambar/abc', 'https://contoh.org/a.webp', `${foto.path}/..`]) expect(s(p)).toBe(false);
  });
});

describe('bacaRekening', () => {
  it('nomor dirapikan dari spasi dan strip', () => {
    const r = bacaRekening({ rekening: [{ bank: 'Bank Contoh', nomor: '1234 5678-90', nama: 'Yayasan Contoh' }], qris: null });
    expect(r.rekening[0].nomor).toBe('1234567890');
  });
  it('nomor keliru atau bentuk rusak → kosong, bukan nomor setengah benar', () => {
    expect(bacaRekening({ rekening: [{ bank: 'B', nomor: '12a45678', nama: 'N' }] })).toEqual(REKENING_KOSONG);
    expect(bacaRekening('x')).toEqual(REKENING_KOSONG);
  });
});
