import { pesanWa } from '@/lib/situs/kontak';
import { GambarSitus } from '../GambarSitus';
import type { PosisiLayar, PropsDonasi } from './jenis';
import { Berwarna } from './Titik';
import type { AlatSalin } from './useSalin';

const PESAN = "Assalamu'alaikum BQ, saya mau kirim barang.\n\nBarangnya: \nRencana dikirim tanggal: \nNama: ";

export function LayarBarang({ p, salin, pos }: { p: PropsDonasi; salin: AlatSalin; pos: PosisiLayar }) {
  return (
    <section className="dn-ad dn-barang" id="s-barang" data-pos={pos} aria-labelledby="j-barang">
      <div className={`dn-bulatan ${p.fotoBarang ? '' : 'polos'}`}>{p.fotoBarang && <GambarSitus foto={p.fotoBarang} sizes="(max-width: 760px) 64vw, 44vw" />}</div>
      <h1 className="s-tebal" id="j-barang" tabIndex={-1} aria-label="Barang juga bisa."><span aria-hidden="true">Barang<br />juga b<Berwarna warna="oranye" />sa.</span></h1>
      {p.barang.length > 0 && <div className="dn-cari"><h2 style={{ fontSize: '1em', fontWeight: 600 }}>Yang lagi dicari</h2><ul>{p.barang.map(b => <li key={b}>{b}</li>)}</ul></div>}
      <div className="dn-alamat">
        <p><b>{p.alamat}</b></p>
        <div>
          <button type="button" className="s-garis" onClick={() => salin.salin('alamat', `Baitul Qowwam, ${p.alamat}`)}>{salin.teks('alamat', 'Salin alamat')}</button>
          {p.peta && <a className="s-garis" href={p.peta}>Buka peta</a>}
        </div>
      </div>
      <div className="dn-aksi">
        {p.wa && <a className="s-pil" href={pesanWa(PESAN, p.wa)}>Kabari lewat WhatsApp</a>}
        {p.perpus && <a className="s-garis" href={`${p.perpus}/id/donatur`}>Kalau buku, ke Perpus BQ</a>}
      </div>
    </section>
  );
}
