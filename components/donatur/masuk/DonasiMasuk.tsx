'use client';
import { useState } from 'react';
import { HandCoins } from '@phosphor-icons/react';
import { ChipPilihan } from '@/components/ui/ChipPilihan';
import { KeadaanKosong } from '@/components/ui/KeadaanKosong';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { PesanGalat } from '@/components/ui/PesanGalat';
import type { StatusKabar } from '@/lib/donatur/kabar-masuk';
import { KartuKabarMasuk } from './KartuKabarMasuk';
import { useDonasiMasuk } from './useDonasiMasuk';

const TAB: { value: StatusKabar; label: string; kosong: string; penjelasan: string }[] = [
  { value: 'BARU', label: 'Perlu dicek', kosong: 'Tidak ada yang perlu dicek', penjelasan: 'Donatur yang mengabari sudah transfer lewat website akan muncul di sini.' },
  { value: 'TIDAK_KETEMU', label: 'Tidak ketemu', kosong: 'Kosong', penjelasan: 'Kabar yang transfernya belum terlihat di mutasi bank disimpan di sini selama 90 hari.' },
  { value: 'COCOK', label: 'Sudah cocok', kosong: 'Belum ada yang cocok', penjelasan: 'Kabar yang sudah dibuatkan surat akan tercatat di sini.' },
];

export function DonasiMasuk() {
  const { kabar, galat, sibuk, tandai } = useDonasiMasuk();
  const [tab, setTab] = useState<StatusKabar>('BARU');
  const tampil = kabar?.filter(k => k.status === tab);
  const t = TAB.find(x => x.value === tab)!;
  return (
    <div className="space-y-4">
      <KepalaHalaman judul="Donasi dari website" sub="Cocokkan dengan mutasi bank, lalu buat suratnya" subTampilDiHp />
      {galat && <PesanGalat pesan={galat} />}
      {kabar && (
        <ChipPilihan label="Saring donasi" nilai={tab} onPilih={setTab}
          opsi={TAB.map(({ value, label }) => ({ value, label, jumlah: value === 'COCOK' ? undefined : kabar.filter(k => k.status === value).length }))} />
      )}
      {!kabar && !galat && (
        <div aria-hidden="true" className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {[0, 1].map(i => <div key={i} className="h-56 animate-pulse rounded-kartu bg-slate-200/60 motion-reduce:animate-none dark:bg-slate-800/60" />)}
        </div>
      )}
      {tampil?.length === 0 && <KeadaanKosong ikon={HandCoins} warna="hijau" judul={t.kosong}>{t.penjelasan}</KeadaanKosong>}
      {tampil && tampil.length > 0 && (
        <ul data-audit-daftar className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {tampil.map(k => <KartuKabarMasuk key={k.id} kabar={k} sibuk={sibuk === k.id} onTandai={s => tandai(k.id, s)} />)}
        </ul>
      )}
    </div>
  );
}
