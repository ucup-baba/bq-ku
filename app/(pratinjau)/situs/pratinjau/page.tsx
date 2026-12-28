import { IsiPratinjau } from '@/components/situs/IsiPratinjau';
import { ambilSitus } from '@/lib/situs/data';

export const revalidate = 300;

export default async function HalamanPratinjau() {
  return <IsiPratinjau cadangan={(await ambilSitus()).isi.film.luas?.foto ?? null} />;
}
