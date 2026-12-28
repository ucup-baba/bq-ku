'use client';
import { useState } from 'react';
import { berempat, rupiah } from '@/lib/situs/donasi';
import { urlGambar } from '@/lib/situs/gambar';
import { simpanGambar } from '@/lib/situs/kirim-donasi';
import { pesanWa } from '@/lib/situs/kontak';
import type { Pindah, PosisiLayar, PropsDonasi } from './jenis';
import { gaya } from './Titik';
import type { AlatIsian } from './useIsian';
import type { AlatSalin } from './useSalin';

export function LayarKirim({ p, alat, salin, pos, pindah, umumkan }: {
  p: PropsDonasi; alat: AlatIsian; salin: AlatSalin; pos: PosisiLayar; pindah: Pindah; umumkan: (t: string) => void;
}) {
  const { nominal } = alat.isian, nilai = nominal ? rupiah(nominal) : '';
  const [menyimpan, setMenyimpan] = useState(false);
  const adaRekening = p.rekening.length > 0, qris = p.qris;
  const rincian = [`Donasi Baitul Qowwam${nilai && ` ${nilai}`}`, ...p.rekening.map(r => `${r.bank} ${r.nomor} a.n. ${r.nama}`)].join('\n');
  const simpan = async () => {
    setMenyimpan(true);
    const h = await simpanGambar(urlGambar(qris!.path, 1920));
    if (h === 'gagal') open(urlGambar(qris!.path, 1920), '_blank', 'noopener');
    if (h === 'unduh') umumkan('Gambar QRIS sudah diunduh.');
    setMenyimpan(false);
  };
  return (
    <section className={`dn-ad dn-kirim ${qris ? '' : 'tanpa-qris'}`} id="s-kirim" data-pos={pos} aria-labelledby="j-kirim">
      <div>
        <div className="dn-jumlah">
          <h1 className="s-tebal" id="j-kirim" tabIndex={-1} style={gaya({ '--p': nilai.length || 9 })}>{nilai || 'Kirim ke sini.'}</h1>
          {nominal && <button type="button" className="s-pil dn-salin" data-ok={salin.ok('nominal')} aria-label="Salin nominal" onClick={() => salin.salin('nominal', String(nominal))}>{salin.teks('nominal', 'Salin')}</button>}
        </div>
        <p style={{ maxWidth: '30em', textWrap: 'balance' }}>
          {adaRekening ? `Kirim ke salah satu rekening ini${qris ? ', atau lewat QRIS' : ''}. Cek dulu nama penerimanya.`
            : qris ? 'Kirim lewat QRIS. Cek dulu nama penerimanya.'
              : `Rekeningnya belum dipasang di sini. ${p.wa ? 'Tanya dulu lewat WhatsApp, ya.' : 'Coba buka lagi nanti, ya.'}`}
        </p>
      </div>
      <ul className="dn-rek">
        {p.rekening.map((r, i) => (
          <li key={i}>
            <div><p className="dn-bank">{r.bank}</p><p className="s-tebal dn-no">{berempat(r.nomor)}</p><p>a.n. {r.nama}</p></div>
            <button type="button" className="s-pil dn-salin" data-ok={salin.ok(`rek-${i}`)} aria-label={`Salin nomor rekening ${r.bank}`}
              onClick={() => { alat.ubah({ lewat: r.bank }); salin.salin(`rek-${i}`, r.nomor); }}>{salin.teks(`rek-${i}`, 'Salin')}</button>
          </li>
        ))}
      </ul>
      {qris && (
        <div className="dn-qris">
          <img src={urlGambar(qris.path, 1200)} alt="Kode QRIS Baitul Qowwam" />
          <p className="dn-lp" style={{ marginTop: '.9rem', lineHeight: 1.35 }}><b>Scan pakai aplikasi bank atau dompet digital.</b> {nilai ? `Lalu ketik ${nilai}.` : 'Nominalnya ketik sendiri.'}</p>
          <div className="dn-hp">
            <p style={{ lineHeight: 1.25 }}><b>Lewat QRIS.</b> Simpan gambarnya, lalu buka dari galeri di aplikasi bank.</p>
            <button type="button" className="s-garis" disabled={menyimpan} onClick={simpan}>Simpan QRIS</button>
          </div>
        </div>
      )}
      <div className="dn-aksi">
        {adaRekening || qris ? (
          <>
            <button type="button" className="s-pil dn-lekat" onClick={e => pindah('kabari', e.currentTarget)}>Sudah kutransfer</button>
            {adaRekening && <a className="s-garis" href={pesanWa(rincian)}>Kirim rincian ke WA-ku</a>}
            {p.wa && <a className="s-garis" href={pesanWa('', p.wa)}>Tanya dulu</a>}
          </>
        ) : p.wa && <a className="s-pil dn-lekat" href={pesanWa("Assalamu'alaikum BQ, saya mau donasi. Bisa minta nomor rekeningnya?", p.wa)}>Tanya lewat WhatsApp</a>}
      </div>
    </section>
  );
}
