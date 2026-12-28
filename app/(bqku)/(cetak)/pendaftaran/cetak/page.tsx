import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { canEditSantri } from '@/lib/auth/roles';
import { ambilPengaturan } from '@/lib/db/pendaftaran-repo';
import { getSantriById } from '@/lib/db/santri-repo';
import { tatibTerbaru } from '@/lib/db/wawancara-repo';
import { bacaPengaturan } from '@/lib/pendaftaran/status';
import { createServerSupabase } from '@/lib/supabase/server';
import { CetakFormulir } from '@/components/cetak/CetakFormulir';

/** Judulnya menjadi nama berkas saat disimpan sebagai PDF. */
export const metadata = { title: 'Formulir santri baru Baitul Qowwam' };
export const revalidate = 0;

/** Formulir kertas untuk keluarga yang tidak bisa mengisi online. Di luar kerangka aplikasi supaya yang tercetak hanya kertasnya. */
export default async function HalamanCetakFormulir({ searchParams }: { searchParams: Promise<{ calon?: string }> }) {
  const user = await getSessionUser();
  if (!user || !canEditSantri(user.roles)) redirect('/');
  const supabase = await createServerSupabase();
  // Kertasnya tetap bisa dicetak walau salah satu migrasi belum dijalankan.
  const { calon } = await searchParams;
  const [pengaturan, putra, putri, santri] = await Promise.all([
    ambilPengaturan(supabase).catch(() => bacaPengaturan(null)),
    tatibTerbaru(supabase, 'IKHWAN').catch(() => null), tatibTerbaru(supabase, 'AKHWAT').catch(() => null),
    calon ? getSantriById(supabase, calon).catch(() => null) : null,
  ]);
  const diterima = santri?.nomorPendaftaran && santri.statusPendaftaran === 'DITERIMA'
    ? { id: santri.id, nama: santri.namaLengkap, nomor: santri.nomorPendaftaran, tujuan: `${santri.jenjang} kelas ${santri.kelas}` } : null;
  return <CetakFormulir calon={diterima} tahunMasuk={santri?.tahunMasuk ?? pengaturan.tahunMasuk} kontakWa={pengaturan.kontakWa} tatib={{ IKHWAN: putra, AKHWAT: putri }} />;
}
