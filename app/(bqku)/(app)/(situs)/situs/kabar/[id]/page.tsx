import { FormKabar } from '@/components/situs/FormKabar';
import { alamatSitus } from '@/lib/situs/domain';

export const metadata = { title: 'Ubah kabar — BQ-ku' };

export default async function UbahKabarPage({ params }: { params: Promise<{ id: string }> }) {
  return <FormKabar id={(await params).id} alamatSitus={alamatSitus()} />;
}
