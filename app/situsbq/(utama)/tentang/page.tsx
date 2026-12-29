import type { Metadata } from 'next';
import Link from 'next/link';
import { GambarSitus } from '@/components/situs-publik/GambarSitus';
import { KepalaSitus } from '@/components/situs-publik/KepalaSitus';
import { Tulisan } from '@/components/situs-publik/Tulisan';
import { ambilSitus } from '@/lib/situs/data';
import { nomorTampil, pesanAcara } from '@/lib/situs/kontak';
import { kartuTautan } from '@/lib/situs/tautan';

export const revalidate = 300;
export const metadata: Metadata = {
  title: 'Tentang kami', description: 'Profil, alamat, dan legalitas Baitul Qowwam di Tempel, Sleman.', alternates: { canonical: '/tentang' },
  ...kartuTautan({ jalur: '/tentang', kartu: 'tentang', alt: 'Tentang Baitul Qowwam' }),
};

export default async function HalamanTentang() {
  const { isi: { profil, kontak, pembuka, motto }, daftar } = await ambilSitus();
  return (
    <>
      <KepalaSitus judul="Tentang kami"><p>{profil.sebutan}</p></KepalaSitus>
      {profil.foto && <div className="s-sampul s-sampul-atas"><GambarSitus foto={profil.foto} sizes="94vw" segera /></div>}
      <div className="s-badan">
        <aside className="s-samping s-alamat">
          <h2>Alamat</h2>
          <address>{profil.alamat}</address>
          {kontak.peta && <p><a className="s-garis" href={kontak.peta}>Buka di peta</a></p>}
          {kontak.wa && <p><a className="s-garis" href={`https://wa.me/${kontak.wa}`}>WhatsApp {nomorTampil(kontak.wa)}</a></p>}
        </aside>
        <div>
          <p className="s-keyakinan s-tebal">{pembuka.keyakinan}</p>
          {profil.tentang && <Tulisan teks={profil.tentang} judul="Tentang Baitul Qowwam" />}
          <section className="s-butir-tentang" aria-labelledby="motto">
            <h2 id="motto">Motto</h2>
            <p>{motto.baris.map(b => b.replace(/\.$/, '')).join(', ').toLowerCase().replace(/^./, h => h.toUpperCase())}.</p>
          </section>
          {profil.legalitas.length > 0 && (
            <section className="s-butir-tentang" aria-labelledby="legalitas">
              <h2 id="legalitas">Legalitas</h2>
              <ul>{profil.legalitas.map(l => <li key={l}>{l}</li>)}</ul>
            </section>
          )}
          <p className="s-deret">
            <Link className="s-pil" href="/donasi">Donasi</Link>
            {kontak.wa && <a className="s-garis" href={pesanAcara(kontak.wa)}>Bikin acara bareng santri</a>}
            <a className="s-garis" href={daftar.ke}>{daftar.teks}</a>
          </p>
        </div>
      </div>
    </>
  );
}
