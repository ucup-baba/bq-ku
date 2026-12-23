import { notFound, redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { canDeleteSantri, canEditSantri } from '@/lib/auth/roles';
import { getSantriById } from '@/lib/db/santri-repo';
import { createServerSupabase } from '@/lib/supabase/server';
import { DetailCalon } from '@/components/pendaftaran/DetailCalon';

export const metadata = { title: 'Periksa calon santri — BQ-ku' };
export const revalidate = 0;

export default async function HalamanDetailCalon({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || !canEditSantri(user.roles)) redirect('/');
  const { id } = await params;
  const santri = await getSantriById(await createServerSupabase(), id);
  if (!santri) notFound();
  // Santri yang didata langsung oleh panitia tidak punya berkas pendaftaran.
  if (!santri.nomorPendaftaran) redirect(`/santri/${id}`);
  return <DetailCalon santri={santri} bolehHapus={canDeleteSantri(user.roles)} />;
}
