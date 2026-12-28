import type { Situs } from '@/lib/situs/data';
import type { KabarRingkas } from '@/lib/situs/kabar';
import type { BarisKajian } from '@/lib/situs/kajian';
import { pesanAcara } from '@/lib/situs/kontak';
import { CeritaKata } from './CeritaKata';
import { GambarSitus } from './GambarSitus';
import { BisaJadi } from './Huruf';
import { KabarBeranda } from './KabarBeranda';
import { Motto } from './Motto';
import { TautanSitus } from './NavSitus';
import { BingkaiBeranda, Pembuka } from './Pembuka';

export function Beranda({ situs, kabar = [], kajian = [] }: { situs: Situs; kabar?: KabarRingkas[]; kajian?: BarisKajian[] }) {
  const { isi, daftar } = situs, { pesan, sekilas, kontak } = isi;
  const pintu = [
    { judul: 'yang nyantri di sini', isi: 'Formulirnya diisi dari HP. Berkas yang belum siap boleh menyusul.', ajak: daftar.teks, ke: daftar.ke },
    { judul: 'yang bantu dari jauh', isi: 'Bisa uang, barang, atau buku. Kabarnya kami kirim balik.', ajak: 'Mulai donasi', ke: '/donasi' },
    {
      judul: 'yang bikin acara', isi: 'Baksos, games, kelas, atau lomba bareng santri. Kabari dulu, nanti kita atur waktunya.',
      ...(kontak.wa ? { ajak: 'Kabari lewat WhatsApp', ke: pesanAcara(kontak.wa) } : { ajak: 'Lihat alamat kami', ke: '/tentang' }),
    },
  ];
  return (
    <BingkaiBeranda>
      <Pembuka pembuka={isi.pembuka} film={isi.film} />

      <section className="s-pesan" aria-label="Pesan untuk santri">
        <blockquote>
          <p className="s-tebal s-raksasa">{pesan.besar}</p>
          <div className="s-kaki-pesan"><div>{pesan.isi && <p>{pesan.isi}</p>}{pesan.sumber && <p>{pesan.sumber}</p>}</div></div>
        </blockquote>
      </section>

      <section className={`s-sekilas ${sekilas.foto ? '' : 'polos'}`} aria-label="Sekilas Baitul Qowwam">
        {sekilas.foto && <div className="s-sekilas-foto"><GambarSitus foto={sekilas.foto} /></div>}
        <ul className="s-bola">
          {sekilas.lingkaran.map(l => (
            <li key={l.judul} className="s-bl"><b className={`s-tebal ${l.judul.length <= 3 ? 'angka' : ''}`}>{l.judul}</b><span>{l.isi}</span></li>
          ))}
        </ul>
      </section>

      <section className="s-cerita" id="cerita" aria-labelledby="judul-cerita">
        <h2 className="s-tebal s-kt" id="judul-cerita" aria-label="Bisa jadi"><span aria-hidden="true"><BisaJadi /></span></h2>
        <CeritaKata cerita={isi.cerita} />
      </section>

      <Motto motto={isi.motto} />

      <KabarBeranda kabar={kabar} kajian={kajian} isi={isi.kajian} cadangan={isi.film.luas?.foto ?? null} />

      <section className="s-tutup s-gelap" aria-labelledby="judul-tutup">
        <h2 className="s-tebal s-kt" id="judul-tutup" aria-label="Bisa jadi kamu."><span aria-hidden="true"><BisaJadi /> kamu.</span></h2>
        <ul className="s-pintu">
          {pintu.map(p => (
            <li key={p.judul}><TautanSitus ke={p.ke}><b className="s-tebal">{p.judul}</b><span>{p.isi}</span><span className="s-ajak">{p.ajak}</span></TautanSitus></li>
          ))}
        </ul>
      </section>
    </BingkaiBeranda>
  );
}
