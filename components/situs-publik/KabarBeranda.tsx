import Link from 'next/link';
import type { Foto, IsiSitus } from '@/lib/situs/isi';
import type { KabarRingkas } from '@/lib/situs/kabar';
import type { BarisKajian } from '@/lib/situs/kajian';
import { DaftarKajian } from './DaftarKajian';
import { KartuKabar } from './KartuKabar';

/** Kabar dan kajian dipisah: kajian terbit tiap pekan dan kalau dicampur akan menutup cerita santri. */
export function KabarBeranda({ kabar, kajian, isi, cadangan }: { kabar: KabarRingkas[]; kajian: BarisKajian[]; isi: IsiSitus['kajian']; cadangan: Foto | null }) {
  const [utama, ...lain] = kabar.filter(k => k.kategori !== 'KAJIAN').slice(0, 3);
  if (!utama && kajian.length === 0) return null;
  return (
    <div className="s-kabar">
      {utama && (
        <section aria-labelledby="judul-kabar">
          <div className="s-kepala-bagian"><h2 className="s-tebal" id="judul-kabar">Kabar</h2><Link className="s-garis" href="/kabar">Semua kabar</Link></div>
          <div className={`s-kisi ${lain.length ? '' : 'satu'}`}>
            <KartuKabar kabar={utama} cadangan={cadangan} besar />
            {lain.length > 0 && <div className="s-kecil">{lain.map(k => <KartuKabar key={k.id} kabar={k} cadangan={cadangan} />)}</div>}
          </div>
        </section>
      )}
      {kajian.length > 0 && (
        <section className="s-kajian" aria-labelledby="judul-kajian">
          <div><h2 className="s-tebal" id="judul-kajian">{isi.judul}</h2>{isi.isi && <p>{isi.isi}</p>}<p><Link className="s-garis" href="/kajian">Semua kajian</Link></p></div>
          <DaftarKajian kajian={kajian.slice(0, 3)} />
        </section>
      )}
    </div>
  );
}
