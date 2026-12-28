import { BerandaSitus } from '@/components/situs/BerandaSitus';
import { alamatSitus } from '@/lib/situs/domain';

export const metadata = { title: 'Website — BQ-ku' };

export default function SitusPage() {
  return <BerandaSitus alamatSitus={alamatSitus()} />;
}
