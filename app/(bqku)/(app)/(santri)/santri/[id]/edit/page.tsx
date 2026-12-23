import { notFound, redirect } from 'next/navigation';
import { canEditSantri } from '@/lib/auth/roles';
import { getSessionUser } from '@/lib/auth/session';
import { getSantriById } from '@/lib/db/santri-repo';
import { createServerSupabase } from '@/lib/supabase/server';
import { SantriForm } from '@/components/forms/SantriForm';

export default async function SantriEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user || !canEditSantri(user.roles)) redirect(`/santri/${id}`);
  const santri = await getSantriById(await createServerSupabase(), id);

  if (!santri) {
    notFound();
  }

  return <SantriForm initialData={santri} isEditing />;
}
