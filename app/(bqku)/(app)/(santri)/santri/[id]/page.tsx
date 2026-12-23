import { Suspense } from 'react';
import { notFound, redirect } from 'next/navigation';
import { canEditSantri } from '@/lib/auth/roles';
import { getSessionUser } from '@/lib/auth/session';
import { getSantriById } from '@/lib/db/santri-repo';
import { createServerSupabase } from '@/lib/supabase/server';
import { sudahSantri } from '@/lib/pendaftaran/status';
import { DetailSantri } from '@/components/profile/DetailSantri';

export default async function SantriDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [santri, user] = await Promise.all([getSantriById(await createServerSupabase(), id), getSessionUser()]);
  if (!santri) notFound();
  // Calon & yang tidak diterima belum punya CV santri; datanya diperiksa di halaman pendaftaran.
  if (!sudahSantri(santri)) redirect(`/pendaftaran/${id}`);

  return (
    <Suspense>
      <DetailSantri santri={santri} bolehUbah={!!user && canEditSantri(user.roles)} />
    </Suspense>
  );
}
