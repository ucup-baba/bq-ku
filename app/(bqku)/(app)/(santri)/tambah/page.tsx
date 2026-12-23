import { redirect } from 'next/navigation';
import { canEditSantri } from '@/lib/auth/roles';
import { getSessionUser } from '@/lib/auth/session';
import { SantriForm } from '@/components/forms/SantriForm';

export default async function TambahSantriPage() {
  const user = await getSessionUser();
  if (!user || !canEditSantri(user.roles)) redirect('/');
  return <SantriForm />;
}
