import { canEditSantri } from '@/lib/auth/roles';
import { getSessionUser } from '@/lib/auth/session';
import { listSantri } from '@/lib/db/santri-repo';
import { createServerSupabase } from '@/lib/supabase/server';
import { SantriDirectory } from '@/components/directory/SantriDirectory';

export const revalidate = 0;

export default async function SantriPage() {
  const [santriList, user] = await Promise.all([listSantri(await createServerSupabase()), getSessionUser()]);

  return <SantriDirectory initialSantriList={santriList} bolehTambah={!!user && canEditSantri(user.roles)} />;
}
