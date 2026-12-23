'use client';
import { Student, GraduationCap, Certificate, FolderSimpleUser } from '@phosphor-icons/react';
import { DeretAngka, KartuAngka } from '@/components/ui/KartuAngka';
import { AngkaNaik } from '@/components/ui/AngkaNaik';
import type { RingkasanSantri } from '@/lib/santri/ringkasan';

export function AngkaSantri({ ringkasan, className }: { ringkasan: RingkasanSantri; className?: string }) {
  return (
    <DeretAngka label="Ringkasan angka santri" className={className}>
      <KartuAngka ikon={Student} warna="biru" nilai={<AngkaNaik nilai={ringkasan.smp} />} label="SMP" />
      <KartuAngka ikon={GraduationCap} warna="hijau" nilai={<AngkaNaik nilai={ringkasan.smaSmk} />} label="SMA / SMK" />
      <KartuAngka ikon={Certificate} warna="ungu" nilai={<AngkaNaik nilai={ringkasan.alumni} />} label="Alumni" />
      <KartuAngka ikon={FolderSimpleUser} warna="jingga" doodle="bintang" label="Berkas lengkap"
        nilai={<><AngkaNaik nilai={ringkasan.berkasLengkap} /><span className="text-base font-bold text-bq-redup">/{ringkasan.total}</span></>} />
    </DeretAngka>
  );
}
