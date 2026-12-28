import { Suspense } from 'react';
import { getSessionUser } from '@/lib/auth/session';
import { canEditSantri } from '@/lib/auth/roles';
import { ruangTunggal } from '@/lib/nav/menu';
import { hariIniWib } from '@/lib/perpus/pinjaman';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { AksiBeranda } from '@/components/beranda/AksiBeranda';
import { BerandaTerpadu, KartuPendaftaranAman } from '@/components/beranda/BerandaTerpadu';
import { KerangkaKartu } from '@/components/beranda/KartuBagian';
import { BagianSantri, KerangkaSantri, type TataSantri } from '@/components/santri/beranda/BagianSantri';
import { RingkasanDonatur } from '@/components/donatur/RingkasanDonatur';
import { BerandaPerpus } from '@/components/perpus/BerandaPerpus';
import { BerandaLembaga } from '@/components/lembaga/BerandaLembaga';
import { BerandaSitus } from '@/components/situs/BerandaSitus';
import { alamatSitus } from '@/lib/situs/domain';

export const metadata = { title: 'Beranda — BQ-ku' };

const tanggalLengkap = () => new Date(`${hariIniWib()}T00:00:00Z`)
  .toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const tataSantri = (editor: boolean): TataSantri => ({
  hero: 'order-1 md:col-span-7', perlu: 'order-3 md:order-2 md:col-span-5',
  angka: 'order-2 md:order-3 md:col-span-12', terbaru: editor ? 'order-5 md:col-span-12' : 'order-4 md:col-span-12',
});

/**
 * Satu beranda untuk semua peran. Pemegang satu bagian langsung mendapat ringkasan lengkap bagiannya;
 * pemegang beberapa bagian mendapat gabungannya.
 */
export default async function BerandaPage() {
  const user = await getSessionUser();
  if (!user) return null; // RootLayout menampilkan "Akun belum diaktifkan"
  const kepala = { judul: `Assalamu'alaikum, ${user.nama.trim().split(/\s+/)[0]}`, sub: tanggalLengkap() };
  const ruang = ruangTunggal(user.roles);
  if (ruang === 'perpus') return <BerandaPerpus kepala={kepala} />;
  if (ruang === 'lembaga') return <BerandaLembaga kepala={kepala} />;
  if (ruang === 'situs') return <BerandaSitus kepala={kepala} alamatSitus={alamatSitus()} />;

  const editor = canEditSantri(user.roles);
  const tata = tataSantri(editor);
  return (
    <div className="space-y-4 md:space-y-6">
      <KepalaHalaman {...kepala} subTampilDiHp aksi={<AksiBeranda />} />
      {ruang === 'donatur' ? <RingkasanDonatur /> : ruang === 'santri' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-5">
          <Suspense fallback={<KerangkaSantri tata={tata} />}><BagianSantri tata={tata} bolehUbah={editor} /></Suspense>
          {editor && (
            <Suspense fallback={<KerangkaKartu className="order-4 md:col-span-12" />}><KartuPendaftaranAman className="order-4 md:col-span-12" /></Suspense>
          )}
        </div>
      ) : <BerandaTerpadu roles={user.roles} />}
    </div>
  );
}
