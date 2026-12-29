import type { Metadata } from 'next';
import Link from 'next/link';
import { KartuKabar } from '@/components/situs-publik/KartuKabar';
import { KepalaSitus } from '@/components/situs-publik/KepalaSitus';
import { ambilSitus } from '@/lib/situs/data';
import { tahunKabar, tanggalKabar, type KabarRingkas } from '@/lib/situs/kabar';
import { ambilDaftarKabar } from '@/lib/situs/kabar-publik';
import { kartuTautan } from '@/lib/situs/tautan';

export const revalidate = 300;
export const metadata: Metadata = {
  title: 'Kabar', description: 'Cerita santri, kegiatan, dan pengumuman dari Baitul Qowwam di Tempel, Sleman.', alternates: { canonical: '/kabar' },
  ...kartuTautan({ jalur: '/kabar', kartu: 'kabar', alt: 'Kabar Baitul Qowwam' }),
};

/** Yang tampil dengan foto; sisanya menjadi arsip per tahun. */
const BERFOTO = 9;

export default async function HalamanKabar() {
  const [{ isi }, semua] = await Promise.all([ambilSitus(), ambilDaftarKabar()]);
  const kabar = semua.filter(k => k.kategori !== 'KAJIAN'), cadangan = isi.film.luas?.foto ?? null;
  const [utama, ...lain] = kabar.slice(0, BERFOTO);
  const arsip = new Map<string, KabarRingkas[]>();
  for (const k of kabar.slice(BERFOTO)) arsip.set(tahunKabar(k.terbitPada), [...(arsip.get(tahunKabar(k.terbitPada)) ?? []), k]);
  return (
    <>
      <KepalaSitus judul="Kabar">
        {utama ? <p>Yang terjadi di asrama, ditulis dari dalam. Kajian rutin ada di <Link href="/kajian">halaman kajian</Link>.</p>
          : <p>Belum ada kabar yang ditulis di sini. Sementara itu, <Link href="/#cerita">cerita santri</Link> bisa dibaca di beranda.</p>}
      </KepalaSitus>
      {utama && (
        <div className="s-daftar-kabar">
          <div className={`s-kisi ${lain.length ? '' : 'satu'}`}>
            <KartuKabar kabar={utama} cadangan={cadangan} besar judulSebagai="h2" segera />
            {lain.length > 0 && <div className="s-kecil">{lain.slice(0, 2).map(k => <KartuKabar key={k.id} kabar={k} cadangan={cadangan} judulSebagai="h2" />)}</div>}
          </div>
          {lain.length > 2 && <div className="s-petak-kabar">{lain.slice(2).map(k => <KartuKabar key={k.id} kabar={k} cadangan={cadangan} judulSebagai="h2" />)}</div>}
        </div>
      )}
      {[...arsip].map(([tahun, daftar]) => (
        <section key={tahun} className="s-arsip" aria-labelledby={`tahun-${tahun}`}>
          <h2 className="s-tebal" id={`tahun-${tahun}`}>{tahun}</h2>
          <ul>{daftar.map(k => <li key={k.id}><Link href={`/kabar/${k.slug}`}><b>{k.judul}</b><span>{tanggalKabar(k.terbitPada)}</span></Link></li>)}</ul>
        </section>
      ))}
    </>
  );
}
