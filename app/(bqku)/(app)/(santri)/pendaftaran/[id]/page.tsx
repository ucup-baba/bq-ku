import { notFound, redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { canDeleteSantri, canEditSantri } from '@/lib/auth/roles';
import { getSantriById } from '@/lib/db/santri-repo';
import { ambilPengaturan } from '@/lib/db/pendaftaran-repo';
import { ambilWawancara, listWawancara, namaTim, WawancaraBelumSiapError } from '@/lib/db/wawancara-repo';
import { waktuDaftarUlang } from '@/lib/pendaftaran/status';
import { createServerSupabase } from '@/lib/supabase/server';
import { DetailCalon } from '@/components/pendaftaran/DetailCalon';

export const metadata = { title: 'Periksa calon santri — BQ-ku' };
export const revalidate = 0;

export default async function HalamanDetailCalon({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || !canEditSantri(user.roles)) redirect('/');
  const { id } = await params;
  const supabase = await createServerSupabase();
  const [santri, w, semua, pengaturan] = await Promise.all([
    getSantriById(supabase, id),
    // Tanpa migrasi 0024 dan 0025 halaman ini tetap jalan, hanya panel wawancaranya yang tidak tampil.
    ambilWawancara(supabase, id).catch(e => { if (e instanceof WawancaraBelumSiapError) return undefined; throw e; }),
    listWawancara(supabase), ambilPengaturan(supabase),
  ]);
  if (!santri) notFound();
  // Santri yang didata langsung oleh panitia tidak punya berkas pendaftaran.
  if (!santri.nomorPendaftaran) redirect(`/santri/${id}`);
  // Jawaban keluarga hanya dimuat di halaman wawancara; panel ini cukup keadaannya dan hasilnya.
  const wawancara = w && {
    santriId: w.santriId, ortuDikirimAt: w.ortuDikirimAt, anakDikirimAt: w.anakDikirimAt, jadwalAt: w.jadwalAt, selesaiAt: w.selesaiAt,
    tempat: w.tempat, pengurus: w.pengurus, petugas: w.petugas, nilai: w.nilai, adaCatatan: Object.keys(w.catatan).length + Object.keys(w.nilai).length > 0,
  };
  return <DetailCalon santri={santri} bolehHapus={canDeleteSantri(user.roles)} wawancara={wawancara} timLain={{ pengurus: namaTim(semua, 'pengurus'), petugas: namaTim(semua, 'petugas') }} daftarUlang={waktuDaftarUlang(pengaturan)} />;
}
