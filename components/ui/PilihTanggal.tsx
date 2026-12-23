'use client';
import { useEffect, useState } from 'react';
import { twMerge } from 'tailwind-merge';
import { kelasField } from './kelas';

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
type Bagian = { hari: string; bulan: string; tahun: string };

export const jumlahHari = (bulan: string, tahun: string) =>
  (bulan ? new Date(Date.UTC(Number(tahun) || 2000, Number(bulan), 0)).getUTCDate() : 31);
export const keIso = ({ hari, bulan, tahun }: Bagian) =>
  (hari && bulan && tahun ? `${tahun}-${bulan.padStart(2, '0')}-${hari.padStart(2, '0')}` : '');
export function dariIso(iso: string): Bagian {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? { tahun: m[1], bulan: String(Number(m[2])), hari: String(Number(m[3])) } : { hari: '', bulan: '', tahun: '' };
}

/**
 * Tanggal lewat tiga pilihan (tanggal, bulan, tahun): tidak perlu menggeser kalender belasan tahun
 * ke belakang, dan tidak tertukar antara bulan dan hari. Nilainya ISO, atau '' selama belum lengkap.
 */
export function PilihTanggal({ nama, label, nilai, onUbah, galat, idKeterangan, className, kelasIsian }: {
  nama: string; label: string; nilai: string; onUbah: (iso: string) => void; galat?: boolean; idKeterangan?: string; className?: string; kelasIsian?: string;
}) {
  const [b, setB] = useState<Bagian>(() => dariIso(nilai));
  // Nilai dari luar (hasil pindai berkas, draf yang dipulihkan, "mulai dari awal") menggantikan pilihan.
  useEffect(() => { setB(lama => (keIso(lama) === nilai ? lama : dariIso(nilai))); }, [nilai]);

  const ubah = (p: Partial<Bagian>) => {
    const baru = { ...b, ...p };
    // 31 Februari tidak ada: harinya dikosongkan supaya dipilih ulang, bukan digeser diam-diam.
    if (baru.hari && Number(baru.hari) > jumlahHari(baru.bulan, baru.tahun)) baru.hari = '';
    setB(baru);
    const iso = keIso(baru);
    if (iso !== nilai) onUbah(iso);
  };
  const tahunIni = new Date().getFullYear();
  const tahun = Array.from({ length: 50 }, (_, i) => String(tahunIni - i));
  if (b.tahun && !tahun.includes(b.tahun)) tahun.push(b.tahun);
  const umum = { 'aria-invalid': galat || undefined, 'aria-describedby': idKeterangan, className: twMerge(kelasField(galat ? 'x' : undefined), 'min-w-0 px-3', kelasIsian) };

  return (
    <div role="group" aria-label={label} className={`grid grid-cols-[4.25rem_minmax(0,1fr)_6.25rem] gap-2 ${className ?? ''}`}>
      <select {...umum} name={nama} aria-label="Tanggal" value={b.hari} onChange={e => ubah({ hari: e.target.value })}>
        <option value="">Tgl</option>
        {Array.from({ length: jumlahHari(b.bulan, b.tahun) }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select>
      <select {...umum} aria-label="Bulan" value={b.bulan} onChange={e => ubah({ bulan: e.target.value })}>
        <option value="">Bulan</option>
        {BULAN.map((x, i) => <option key={x} value={i + 1}>{x}</option>)}
      </select>
      <select {...umum} aria-label="Tahun" value={b.tahun} onChange={e => ubah({ tahun: e.target.value })}>
        <option value="">Tahun</option>
        {tahun.map(t => <option key={t} value={t}>{t}</option>)}
      </select>
    </div>
  );
}
