import { listSantri, type Santri } from '@/lib/db/santri-repo';
import { createServerSupabase } from '@/lib/supabase/server';
import { ringkasanSantri, perluDilengkapi } from '@/lib/santri/ringkasan';
import { fotoDinding } from '@/lib/santri/dinding-foto';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { HeroSantri } from './HeroSantri';
import { CarouselAngkaSantri } from './CarouselAngkaSantri';
import { PerluDilengkapi } from './PerluDilengkapi';
import { SantriTerbaru } from './SantriTerbaru';

export type TataSantri = { hero: string; angka: string; perlu: string; terbaru?: string };

/**
 * Potongan-potongan beranda santri dari satu kali baca database. Mengembalikan fragment supaya
 * tiap potongan menempati selnya sendiri di grid beranda (kelas diberikan lewat `tata`).
 */
export async function BagianSantri({ tata, bolehUbah }: { tata: TataSantri; bolehUbah: boolean }) {
  let daftar: Santri[];
  try {
    daftar = await listSantri(await createServerSupabase());
  } catch (e) {
    console.error('Beranda santri error:', e);
    return <div className={tata.hero}><PesanGalat pesan="Data santri gagal dimuat. Muat ulang halaman ini." /></div>;
  }
  const ringkasan = ringkasanSantri(daftar);
  return (
    <>
      <HeroSantri className={tata.hero} ringkasan={ringkasan} foto={fotoDinding(daftar)} />
      <CarouselAngkaSantri className={tata.angka} ringkasan={ringkasan} />
      <PerluDilengkapi className={tata.perlu} santri={perluDilengkapi(daftar)} bolehUbah={bolehUbah} />
      {tata.terbaru && <SantriTerbaru className={tata.terbaru} santri={daftar} />}
    </>
  );
}

export function KerangkaSantri({ tata }: { tata: TataSantri }) {
  const blok = 'animate-pulse rounded-kartu bg-slate-200/60 dark:bg-slate-800/60 motion-reduce:animate-none';
  return (
    <>
      <div className={`${blok} h-44 ${tata.hero}`} />
      <div className={`${blok} h-24 ${tata.angka}`} />
      <div className={`${blok} h-36 ${tata.perlu}`} />
    </>
  );
}
