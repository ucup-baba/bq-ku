import type { Situs } from '@/lib/situs/data';
import { menuKaki } from '@/lib/situs/menu';
import { nomorTampil } from '@/lib/situs/kontak';
import { TautanSitus } from './NavSitus';

export function KakiSitus({ situs }: { situs: Situs }) {
  const { profil, kontak } = situs.isi;
  return (
    <footer className="s-kaki s-gelap">
      <div className="s-kaki-isi">
        <div>
          <p className="s-tebal s-kaki-nama">Baitul Qowwam</p>
          <p>{profil.sebutan}<br />{profil.alamat}</p>
          {kontak.wa && <p><a className="s-garis" href={`https://wa.me/${kontak.wa}`}>WhatsApp {nomorTampil(kontak.wa)}</a></p>}
          {kontak.peta && <p><a className="s-garis" href={kontak.peta}>Buka di peta</a></p>}
        </div>
        <ul>{menuKaki(situs).map(m => <li key={m.nama}><TautanSitus className="s-garis" ke={m.ke}>{m.nama}</TautanSitus></li>)}</ul>
        <div>
          {profil.legalitas.map(l => <p key={l}>{l}</p>)}
          {profil.catatanFoto && <p style={{ marginTop: '1.1rem' }}>{profil.catatanFoto}</p>}
        </div>
      </div>
    </footer>
  );
}
