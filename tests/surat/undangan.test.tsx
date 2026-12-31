import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { BuatUndangan } from '@/components/cetak/BuatUndangan';
import { nomorUndangan, pesanUndangan, saringPenerima, semesterDari, ttdUntuk, undanganAwal, yangKurang, type Penerima } from '@/lib/surat/undangan';
import { labelHariTanggal } from '@/lib/surat/tanggal-undangan';

const daftar: Penerima[] = [
  { id: 'a', nama: 'Santri Contoh Satu', gender: 'IKHWAN', jenjang: 'SMP', kelas: '7', wa: '6281200000001', baru: null },
  { id: 'b', nama: 'Santri Contoh Dua', gender: 'AKHWAT', jenjang: 'SMK', kelas: '10', wa: null, baru: null },
];
const pengesah = { nama: 'Pengurus Contoh, S.T', ttd: 'data:image/png;base64,AAAA' };
const u = { ...undanganAwal('2026-12-30'), tanggal: '2027-01-03' };

describe('isi undangan', () => {
  it('menamai semester dari tanggal hari ini', () => {
    expect(semesterDari('2026-12-30')).toBe('Semester Genap 2026/2027');
    expect(semesterDari('2027-01-03')).toBe('Semester Genap 2026/2027');
    expect(semesterDari('2027-07-10')).toBe('Semester Gasal 2027/2028');
  });
  it('menulis Minggu sebagai Ahad', () => expect(labelHariTanggal('2027-01-03')).toBe('Ahad, 3 Januari 2027'));
  it('memberi tahu isian yang kurang', () => {
    expect(yangKurang(undanganAwal('2026-12-30'))).toEqual(['tanggal acara']);
    expect(yangKurang(u)).toEqual([]);
  });
  it('menyisakan titik-titik bila nomor surat kosong', () => {
    expect(nomorUndangan(u)).toBe('........ /PBQ/XII/2026');
    expect(nomorUndangan({ ...u, nomor: '12/PBQ/XII/2026' })).toBe('12/PBQ/XII/2026');
  });
  it('pesan WhatsApp memuat semua yang perlu diketahui wali', () => {
    const p = pesanUndangan(u, 'Santri Contoh Satu');
    for (const t of ['Santri Contoh Satu', u.acara, 'Semester Genap 2026/2027', 'Ahad, 3 Januari 2027', 'Pukul 13.00 WIB', u.tempat, u.catatan]) expect(p).toContain(t);
    expect(pesanUndangan({ ...u, catatan: '', keterangan: '' }, 'X')).not.toMatch(/\n{3}/);
  });
  it('pesan umum tidak menyebut nama santri', () => {
    expect(pesanUndangan(u, null)).toContain('Yth. Bapak/Ibu Wali Santri Baitul Qowwam.');
    expect(pesanUndangan(u, null)).not.toContain('null');
  });
  it('menyaring penerima', () => {
    expect(saringPenerima(daftar, { q: '', gender: 'AKHWAT', jenjang: 'SEMUA', masuk: 'SEMUA' }).map(p => p.id)).toEqual(['b']);
    expect(saringPenerima(daftar, { q: 'satu', gender: 'SEMUA', jenjang: 'SMP', masuk: 'SEMUA' }).map(p => p.id)).toEqual(['a']);
  });
});

it('wali santri baru hanya diundang bila dipilih', () => {
  const d = [...daftar, { ...daftar[0], id: 'c', baru: 2027 }];
  const ids = (masuk: 'MONDOK' | 'BARU' | 'SEMUA') => saringPenerima(d, { q: '', gender: 'SEMUA', jenjang: 'SEMUA', masuk }).map(p => p.id);
  expect(ids('MONDOK')).toEqual(['a', 'b']);
  expect(ids('BARU')).toEqual(['c']);
  expect(ids('SEMUA')).toEqual(['a', 'b', 'c']);
});

describe('halaman undangan', () => {
  let akar: Root;
  let div: HTMLDivElement;
  const buka = async () => {
    div = document.body.appendChild(document.createElement('div'));
    akar = createRoot(div);
    await act(async () => akar.render(<BuatUndangan penerima={daftar} hariIni="2026-12-30" pengesah={pengesah} />));
  };
  const tutup = async () => { await act(async () => akar.unmount()); div.remove(); };
  const tombol = (teks: RegExp) => [...div.querySelectorAll('button')].find(b => teks.test(b.textContent ?? ''))!;
  const klik = (el: Element) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
  const isiTanggal = () => act(async () => {
    const el = div.querySelector<HTMLInputElement>('#undangan-tanggal')!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, '2027-01-03');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const kertas = () => [...div.querySelectorAll('.kertas')].map(k => k.textContent ?? '');

  beforeEach(async () => { localStorage.clear(); await buka(); });
  afterEach(tutup);

  it('mulai dari satu surat untuk semua wali, ditahan sampai tanggalnya diisi', async () => {
    expect(kertas()).toHaveLength(1);
    expect(kertas()[0]).toContain('Bapak/Ibu Wali Santri Baitul Qowwam');
    expect(tombol(/^Cetak surat/).disabled).toBe(true);
    expect(div.querySelector('a[href^="https://wa.me"]')).toBeNull();
    await isiTanggal();
    expect(tombol(/^Cetak surat/).disabled).toBe(false);
    expect(div.querySelector('a[href^="https://wa.me/?text="]')!.textContent).toContain('grup');
  });

  it('tanda tangan hanya dipasang di atas nama pemiliknya, dan bisa dilepas', async () => {
    const ada = () => !!div.querySelector('.kertas img[src^="data:"]');
    expect(kertas()[0]).toContain('Pengurus Pondok Pesantren Baitul Qowwam');
    expect(ada()).toBe(true);
    const centang = [...div.querySelectorAll('label')].find(l => /Pasang tanda tangan/.test(l.textContent ?? ''))!.querySelector('input')!;
    await klik(centang);
    expect(ada()).toBe(false);
    expect(ttdUntuk({ ...u, nama: 'Orang Lain' }, pengesah)).toBeNull();
  });

  it('per santri: surat bernama, tanda dikirim diingat, dan bisa mulai baru', async () => {
    await isiTanggal();
    await klik(tombol(/Per santri/));
    expect(kertas()).toHaveLength(2);
    expect(kertas()[0]).toContain('Santri Contoh Satu');
    await klik(div.querySelector('a[href^="https://wa.me/6281200000001?text="]')!);
    expect(div.textContent).toContain('2 santri dipilih, 1 sudah dikirimi WhatsApp.');
    expect(div.textContent).toContain('Tanpa nomor');
    await klik(div.querySelectorAll('li input[type=checkbox]')[1]);
    expect(kertas()).toHaveLength(1);
    await tutup();
    await buka();
    expect(div.textContent).toContain('2 santri dipilih, 1 sudah dikirimi WhatsApp.');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await klik(tombol(/Mulai undangan baru/));
    expect(kertas()[0]).toContain('Bapak/Ibu Wali Santri Baitul Qowwam');
  });
});
