'use client';
import { useState } from 'react';
import { BookBookmark } from '@phosphor-icons/react';
import { ChipPilihan } from '@/components/ui/ChipPilihan';
import { KeadaanKosong } from '@/components/ui/KeadaanKosong';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { PesanGalat } from '@/components/ui/PesanGalat';
import type { StatusPinjaman } from '@/lib/perpus/tipe';
import { KartuPinjaman } from './KartuPinjaman';
import { usePinjaman } from './usePinjaman';

type Saringan = 'dipinjam' | 'diajukan' | 'menunggu_verifikasi' | 'selesai' | 'semua';
const SARINGAN: { value: Saringan; label: string; kosong: string }[] = [
  { value: 'dipinjam', label: 'Dipinjam', kosong: 'Tidak ada buku yang sedang dipinjam.' },
  { value: 'diajukan', label: 'Pengajuan', kosong: 'Tidak ada pengajuan yang menunggu.' },
  { value: 'menunggu_verifikasi', label: 'Perlu dicek', kosong: 'Tidak ada pengembalian yang perlu dicek.' },
  { value: 'selesai', label: 'Selesai', kosong: 'Belum ada pinjaman yang selesai.' },
  { value: 'semua', label: 'Semua', kosong: 'Belum ada pinjaman.' },
];
const SELESAI: StatusPinjaman[] = ['dikembalikan', 'ditolak', 'dibatalkan'];
const cocok = (status: StatusPinjaman, s: Saringan) => s === 'semua' || (s === 'selesai' ? SELESAI.includes(status) : status === s);

export function DaftarPinjaman() {
  const { daftar, galat, sibuk, kirim } = usePinjaman();
  const [saringan, setSaringan] = useState<Saringan>('dipinjam');
  const baris = (daftar ?? []).filter(p => cocok(p.status, saringan));
  return (
    <div className="space-y-4">
      <KepalaHalaman judul="Pinjaman" sub="Semua pinjaman perpustakaan" subTampilDiHp />
      {galat && <PesanGalat pesan={galat} />}
      <ChipPilihan<Saringan> label="Saring status" nilai={saringan} onPilih={setSaringan}
        opsi={SARINGAN.map(s => ({ value: s.value, label: s.label, jumlah: daftar?.filter(p => cocok(p.status, s.value)).length }))} />
      {daftar && baris.length === 0 && (
        <KeadaanKosong ikon={BookBookmark} judul={SARINGAN.find(s => s.value === saringan)!.kosong}>
          Pengajuan dari pembaca di situs perpustakaan masuk ke halaman ini.
        </KeadaanKosong>
      )}
      <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-2">
        {baris.map(p => <KartuPinjaman key={p.id} p={p} sibuk={sibuk === p.id} kirim={kirim} />)}
      </div>
    </div>
  );
}
