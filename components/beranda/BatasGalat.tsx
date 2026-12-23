import { PesanGalat } from '@/components/ui/PesanGalat';

/** Menjalankan satu kartu beranda; bila datanya gagal dimuat, hanya kartu itu yang menampilkan galat. */
export function kartuAman(nama: string, Kartu: (p: { className?: string }) => Promise<React.ReactElement | null>) {
  return async function KartuAman({ className }: { className?: string }) {
    try {
      return await Kartu({ className });
    } catch (e) {
      console.error(`Beranda (${nama}) error:`, e);
      return <div className={className}><PesanGalat pesan={`Data ${nama} gagal dimuat. Muat ulang halaman ini.`} /></div>;
    }
  };
}
