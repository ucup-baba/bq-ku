import { DaftarKabar } from '@/components/situs/DaftarKabar';
import { alamatSitus } from '@/lib/situs/domain';

export const metadata = { title: 'Kabar — BQ-ku' };

export default function KabarPage() {
  return <DaftarKabar alamatSitus={alamatSitus()} />;
}
