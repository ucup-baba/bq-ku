import { Suspense } from 'react';
import { canEditSantri, type UserRole } from '@/lib/auth/roles';
import { roomsFor } from '@/lib/auth/rooms';
import { BagianSantri, KerangkaSantri, type TataSantri } from '@/components/santri/beranda/BagianSantri';
import { kartuAman } from './BatasGalat';
import { KartuDonasi } from './KartuDonasi';
import { KartuLembaga } from './KartuLembaga';
import { KartuPendaftaran } from './KartuPendaftaran';
import { KartuPerpus } from './KartuPerpus';
import { KartuSitus } from './KartuSitus';
import { KerangkaKartu } from './KartuBagian';
import { PerluTindakan } from './PerluTindakan';

export const KartuPendaftaranAman = kartuAman('pendaftaran', KartuPendaftaran);
const KartuDonasiAman = kartuAman('donasi', KartuDonasi);
const KartuPerpusAman = kartuAman('perpustakaan', KartuPerpus);
const KartuLembagaAman = kartuAman('berkas yayasan', KartuLembaga);
const KartuSitusAman = kartuAman('website', KartuSitus);

const TATA: TataSantri = { hero: 'order-1 md:col-span-7', angka: 'order-3 md:col-span-12', perlu: 'order-4 md:col-span-6' };

/**
 * Beranda pengguna yang memegang beberapa bagian: dinding foto santri dan daftar tugas di atas,
 * lalu satu kartu per bagian. Tiap kartu memuat datanya sendiri sehingga yang lambat tidak menahan yang lain.
 */
export function BerandaTerpadu({ roles }: { roles: UserRole[] }) {
  const rooms = roomsFor(roles);
  const santri = rooms.includes('santri');
  const kartu = [
    ...(canEditSantri(roles) ? [KartuPendaftaranAman] : []),
    ...(rooms.includes('donatur') ? [KartuDonasiAman] : []),
    ...(rooms.includes('perpus') ? [KartuPerpusAman] : []),
    ...(rooms.includes('lembaga') ? [KartuLembagaAman] : []),
    ...(rooms.includes('situs') ? [KartuSitusAman] : []),
  ];
  // "Perlu dilengkapi" ikut mengisi setengah baris, jadi kartu terakhir melebar bila jumlahnya ganjil.
  const ganjil = (kartu.length + (santri ? 1 : 0)) % 2 === 1;
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-5">
      {santri && <Suspense fallback={<KerangkaSantri tata={TATA} />}><BagianSantri tata={TATA} bolehUbah={canEditSantri(roles)} /></Suspense>}
      <PerluTindakan className={santri ? 'order-2 md:col-span-5' : 'order-2 md:col-span-12'} />
      {kartu.map((K, i) => {
        const kelas = `order-5 ${ganjil && i === kartu.length - 1 ? 'md:col-span-12' : 'md:col-span-6'}`;
        return <Suspense key={i} fallback={<KerangkaKartu className={kelas} />}><K className={kelas} /></Suspense>;
      })}
    </div>
  );
}
