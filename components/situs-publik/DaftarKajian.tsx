import { tanggalKabar } from '@/lib/situs/kabar';
import type { BarisKajian } from '@/lib/situs/kajian';
import { TautanSitus } from './NavSitus';

const menit = (detik: number) => `${Math.max(1, Math.round(detik / 60))} menit`;

export function DaftarKajian({ kajian }: { kajian: BarisKajian[] }) {
  return (
    <ul className="s-daftar-kajian">
      {kajian.map(k => (
        <li key={k.id}>
          <TautanSitus ke={k.ke}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d={k.video ? 'M7 3l14 9-14 9z' : 'M3 5h18v3H3zM3 11h18v3H3zM3 17h11v3H3z'} /></svg>
            <b>{k.judul}</b>
            <span>{tanggalKabar(k.terbitPada)}{k.durasi ? <>, {menit(k.durasi)}</> : null}</span>
          </TautanSitus>
        </li>
      ))}
    </ul>
  );
}
