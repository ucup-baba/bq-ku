import { describe, it, expect } from 'vitest';
import { susunNotifikasi, totalNotifikasi, labelLencana } from '@/lib/notifikasi/jenis';

describe('susunNotifikasi', () => {
  it('hanya hitungan > 0 yang tampil, dengan tautan tindak lanjut', () => {
    const n = susunNotifikasi({ suratBelumTerkirim: 3, donaturTanpaWa: 0, akunMenunggu: 1 });
    expect(n.map(x => x.id)).toEqual(['surat-belum-terkirim', 'akun-menunggu']);
    expect(n[0]).toMatchObject({ href: '/donatur/surat?status=BELUM', judul: '3 surat belum dikirim' });
    expect(totalNotifikasi(n)).toBe(4);
  });
  it('tanpa hak apa pun → kosong', () => {
    expect(susunNotifikasi({})).toEqual([]);
  });
});

describe('labelLencana', () => {
  it('dibatasi 9+', () => {
    expect(labelLencana(3)).toBe('3');
    expect(labelLencana(10)).toBe('9+');
  });
});

describe('notifikasi berkas lembaga', () => {
  it('muncul di ruang lembaga dengan tautan ke halaman berkas', () => {
    const [n] = susunNotifikasi({ berkasLembaga: 2 });
    expect(n).toMatchObject({ id: 'berkas-lembaga', ruang: 'lembaga', href: '/lembaga/berkas', judul: '2 berkas lembaga perlu diperpanjang' });
  });
});

describe('notifikasi perpus', () => {
  it('pengajuan & klaim menuju antrian Ruang Perpus', () => {
    const n = susunNotifikasi({ perpusPengajuan: 2, perpusKlaim: 1 });
    expect(n.map(x => x.id)).toEqual(['perpus-pengajuan', 'perpus-klaim']);
    expect(n[0]).toMatchObject({ ruang: 'perpus', href: '/perpus', judul: '2 pengajuan pinjaman baru' });
    expect(n[1]).toMatchObject({ ruang: 'perpus', href: '/perpus', judul: '1 klaim pengembalian menunggu verifikasi' });
  });
});

describe('notifikasi cek bulanan', () => {
  it('belum dimulai', () => {
    const [n] = susunNotifikasi({ perpusCek: { label: 'November 2026', dicek: null } });
    expect(n).toMatchObject({ id: 'perpus-cek', ruang: 'perpus', href: '/perpus/cek', jumlah: 1, judul: 'Cek buku November 2026 belum dimulai' });
  });
  it('berjalan menyebut progres', () => {
    const [n] = susunNotifikasi({ perpusCek: { label: 'November 2026', dicek: 120, total: 232 } });
    expect(n.judul).toBe('Cek buku November 2026 belum selesai: 120/232');
  });
});

describe('notifikasi calon santri', () => {
  it('menuju halaman Pendaftaran dan tampil paling atas', () => {
    const [n] = susunNotifikasi({ suratBelumTerkirim: 1, calonBaru: 3 });
    expect(n).toMatchObject({ id: 'calon-baru', ruang: 'santri', href: '/pendaftaran', jumlah: 3, judul: '3 calon santri menunggu keputusan' });
  });
});
