import Link from 'next/link';
import { namaPanggil, nomorWa } from '@/lib/situs/donasi';
import { nomorTampil, pesanWa } from '@/lib/situs/kontak';
import { GambarSitus } from '../GambarSitus';
import { ContohSurat } from './ContohSurat';
import type { PosisiLayar, PropsDonasi } from './jenis';
import type { Selesai } from './LayarKabari';
import { Berwarna, gaya } from './Titik';
import type { AlatIsian } from './useIsian';

export function LayarTerima({ p, alat, pos, selesai }: { p: PropsDonasi; alat: AlatIsian; pos: PosisiLayar; selesai: Selesai }) {
  const { isian } = alat, orang = selesai.surat ? namaPanggil(isian.panggilan, isian.nama) : '';
  const ajak = `Aku baru donasi ke Baitul Qowwam. Kamu juga bisa${p.alamatDonasi ? `, lewat sini: ${p.alamatDonasi}` : '.'}`;
  return (
    <section className="dn-ad dn-terima s-gelap" id="s-terima" data-pos={pos} aria-labelledby="j-terima">
      <h1 className="s-tebal" id="j-terima" tabIndex={-1} aria-label={`Terima kasih${orang && `, ${orang}`}.`}>
        <span aria-hidden="true">
          Ter<Berwarna warna="oranye" />ma<br className="dn-lp" /> kas<Berwarna warna="limau" />h{orang ? ',' : '.'}
          {orang && <span className="dn-nm" style={gaya({ '--p': orang.length + 1 })}>{orang}.</span>}
        </span>
      </h1>
      {selesai.surat ? (
        <ol className="dn-lanjutan">
          <li style={gaya({ '--w': 'var(--oranye)' })}><b>1</b><span>Pengurus mencocokkan transfermu.</span></li>
          <li style={gaya({ '--w': 'var(--limau)' })}><b>2</b><span>Surat terima kasihnya dikirim ke WhatsApp <span style={{ whiteSpace: 'nowrap' }}>{nomorTampil(nomorWa(isian.wa) ?? '')}</span>.</span></li>
        </ol>
      ) : (
        <p className="dn-catatan">Kalau nanti mau surat terima kasihnya, tinggal {p.wa ? <a href={pesanWa('', p.wa)}>kabari lewat WhatsApp</a> : 'kabari pengurus'}.</p>
      )}
      {selesai.tanpaBukti && <p className="dn-catatan" role="status">Kabarmu sudah masuk, tapi foto buktinya belum ikut terkirim. {p.wa ? <><a href={pesanWa('', p.wa)}>Kirim lewat WhatsApp</a> saja, ya.</> : 'Simpan dulu, ya.'}</p>}
      <div className="dn-aksi">
        <Link className="s-pil" href="/kabar">Lihat kabar santri</Link>
        <a className="s-garis" href={pesanWa(ajak)}>Ajak teman</a>
      </div>
      {selesai.surat ? <ContohSurat panggilan={isian.panggilan} nama={isian.nama} nominal={isian.nominal ?? 0} />
        : <div className={`dn-bulatan ${p.fotoBebas ? '' : 'polos'}`}>{p.fotoBebas && <GambarSitus foto={p.fotoBebas} sizes="(max-width: 760px) 118vw, 46vw" />}</div>}
    </section>
  );
}
