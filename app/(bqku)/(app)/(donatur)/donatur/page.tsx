import { Plus } from '@phosphor-icons/react/dist/ssr';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { TautanUtama } from '@/components/ui/Tombol';
import { RingkasanDonatur } from '@/components/donatur/RingkasanDonatur';

export const metadata = { title: 'Ringkasan donasi — BQ-ku' };

export default function RingkasanDonasiPage() {
  return (
    <div className="space-y-4 md:space-y-6">
      <KepalaHalaman judul="Ringkasan donasi" sub="Donasi masuk, surat, dan tren per periode"
        aksi={<TautanUtama href="/donatur/surat/baru" ikon={Plus} className="hidden lg:inline-flex">Buat surat</TautanUtama>} />
      <RingkasanDonatur />
    </div>
  );
}
