import { FormKabar } from '@/components/situs/FormKabar';
import { alamatSitus } from '@/lib/situs/domain';

export const metadata = { title: 'Kabar baru — BQ-ku' };

export default function KabarBaruPage() {
  return <FormKabar alamatSitus={alamatSitus()} />;
}
