'use client';
import Link from 'next/link';
import { CheckCircle } from '@phosphor-icons/react';
import { Kartu } from '@/components/ui/Kartu';
import { IkonUbin } from '@/components/ui/IkonUbin';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { hariIniWib, susunAntrian } from '@/lib/perpus/pinjaman';
import { KartuPinjaman } from './KartuPinjaman';
import { usePinjaman } from './usePinjaman';

export function AntrianPinjaman() {
  const { daftar, galat, sibuk, kirim } = usePinjaman();
  if (!daftar) return galat ? <PesanGalat pesan={galat} /> : null;
  const a = susunAntrian(daftar, hariIniWib());
  const bagian = [
    ['Pengajuan baru', a.pengajuan],
    ['Dikembalikan, perlu dicek', a.klaim],
    ['Terlambat', a.terlambat],
  ] as const;
  const kosong = bagian.every(([, rows]) => rows.length === 0);
  return (
    <section className="space-y-3">
      {galat && <PesanGalat pesan={galat} />}
      {kosong && (
        <Kartu className="flex flex-wrap items-center gap-x-3 gap-y-1 p-4">
          <IkonUbin ikon={CheckCircle} warna="hijau" />
          <div className="min-w-0 flex-1 basis-48 text-sm">
            <p className="font-bold text-bq-tinta">Tidak ada yang perlu diproses</p>
            <p className="text-bq-redup">Pengajuan baru, pengembalian, dan pinjaman terlambat muncul di sini.</p>
          </div>
          <Link href="/perpus/pinjaman" className="inline-flex h-11 shrink-0 items-center rounded-xl text-xs max-sm:ml-[3.25rem] sm:px-2 font-bold text-bq-biru hover:underline">Semua pinjaman</Link>
        </Kartu>
      )}
      {bagian.map(([judul, rows]) => rows.length > 0 && (
        <div key={judul} className="space-y-2">
          <h2 className="font-extrabold text-bq-tinta">{judul} ({rows.length})</h2>
          {rows.map(p => <KartuPinjaman key={p.id} p={p} sibuk={sibuk === p.id} kirim={kirim} />)}
        </div>
      ))}
    </section>
  );
}
