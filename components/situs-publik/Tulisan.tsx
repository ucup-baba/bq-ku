import { Fragment } from 'react';
import { srcSetGambar, urlGambar } from '@/lib/situs/gambar';
import { bacaTulisan, type FotoTulisan, type Potongan } from '@/lib/situs/tulisan';
import { TautanSitus } from './NavSitus';
import { VideoSitus } from './VideoSitus';

function Teks({ isi }: { isi: Potongan[] }) {
  return isi.map((p, i) => {
    if (typeof p === 'string') return p.split('\n').map((b, j) => <Fragment key={`${i}-${j}`}>{j > 0 && <br />}{b}</Fragment>);
    if ('tebal' in p) return <strong key={i}><Teks isi={p.tebal} /></strong>;
    if ('miring' in p) return <em key={i}><Teks isi={p.miring} /></em>;
    return <TautanSitus key={i} ke={p.tautan}><Teks isi={p.isi} /></TautanSitus>;
  });
}

/** Keterangannya dibaca pembaca layar lewat alt, jadi tulisan di bawah foto tidak dibacakan dua kali. */
function Gambar({ foto, sendiri }: { foto: FotoTulisan; sendiri: boolean }) {
  return (
    <figure style={{ '--r': foto.rasio } as React.CSSProperties}>
      <img src={urlGambar(foto.path)} srcSet={srcSetGambar(foto.path)} sizes={sendiri ? '(min-width: 761px) 44rem, 92vw' : '(min-width: 761px) 22rem, 46vw'}
        alt={foto.keterangan} width={1200} height={Math.round(1200 / foto.rasio)} loading="lazy" decoding="async" />
      {foto.keterangan && <figcaption aria-hidden="true">{foto.keterangan}</figcaption>}
    </figure>
  );
}

/** Tulisan dari dasbor. Semuanya elemen React dari `bacaTulisan`, tidak ada HTML yang disisipkan. */
export function Tulisan({ teks, judul }: { teks: string; judul: string }) {
  return (
    <div className="s-tulisan">
      {bacaTulisan(teks).map((b, i) => {
        switch (b.jenis) {
          case 'judul': return <h2 key={i}><Teks isi={b.isi} /></h2>;
          case 'paragraf': return <p key={i}><Teks isi={b.isi} /></p>;
          case 'kutipan': return <blockquote key={i}><p><Teks isi={b.isi} /></p>{b.sumber && <footer>{b.sumber}</footer>}</blockquote>;
          case 'daftar': {
            const butir = b.butir.map((x, j) => <li key={j}><span><Teks isi={x} /></span></li>);
            return b.urut ? <ol key={i}>{butir}</ol> : <ul key={i}>{butir}</ul>;
          }
          case 'foto': return <div key={i} className={`s-deret-foto ${b.foto.length > 1 ? 'banyak' : ''}`}>{b.foto.map((f, j) => <Gambar key={j} foto={f} sendiri={b.foto.length === 1} />)}</div>;
          case 'video': return <VideoSitus key={i} id={b.id} judul={judul} />;
        }
      })}
    </div>
  );
}
