'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import type { Langkah, Warna } from '@/lib/situs/donasi';
import { Merek } from '../Huruf';
import type { PosisiLayar, PropsDonasi } from './jenis';
import { LayarBarang } from './LayarBarang';
import { LayarKabari, type Selesai } from './LayarKabari';
import { LayarKirim } from './LayarKirim';
import { LayarPilih } from './LayarPilih';
import { LayarTerima } from './LayarTerima';
import { gaya, Silang } from './Titik';
import { useIsian } from './useIsian';
import { useLayar } from './useLayar';
import { useSalin } from './useSalin';

const URUT: { langkah: Langkah; nama: string; warna: Warna }[] = [
  { langkah: 'pilih', nama: 'Pilih', warna: 'biru' }, { langkah: 'kirim', nama: 'Kirim', warna: 'oranye' }, { langkah: 'kabari', nama: 'Kabari', warna: 'limau' },
];

/** Alur donasi dalam satu halaman: pilih → kirim → kabari → terima kasih, dengan cabang untuk barang. */
export function DonasiKlien(p: PropsDonasi) {
  const [umum, umumkan] = useState('');
  const [selesai, setSelesai] = useState<Selesai | null>(null);
  const sudah = useRef(false);
  const { langkah, lama, akar, riak, pindah, kembali } = useLayar(() => sudah.current);
  const alat = useIsian(p), salin = useSalin(umumkan);
  const sampai = URUT.findIndex(u => u.langkah === langkah);

  const layar = (l: Langkah) => {
    const pos: PosisiLayar = l === langkah ? 'aktif' : 'lama';
    if (l !== langkah && l !== lama) return null;
    switch (l) {
      case 'pilih': return <LayarPilih key={l} p={p} alat={alat} pos={pos} pindah={pindah} umumkan={umumkan} />;
      case 'kirim': return <LayarKirim key={l} p={p} alat={alat} salin={salin} pos={pos} pindah={pindah} umumkan={umumkan} />;
      case 'kabari': return <LayarKabari key={l} p={p} alat={alat} pos={pos} onSelesai={(s, dari) => { sudah.current = true; setSelesai(s); pindah('terima', dari); }} />;
      case 'terima': return selesai && <LayarTerima key={l} p={p} alat={alat} pos={pos} selesai={selesai} />;
      case 'barang': return <LayarBarang key={l} p={p} salin={salin} pos={pos} />;
    }
  };

  return (
    <div className="dn" ref={akar} data-langkah={langkah}>
      {langkah === 'pilih' || langkah === 'terima' ? <Merek /> : (
        <button type="button" className="dn-balik" onClick={kembali}>
          <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 12H5M11 5l-7 7 7 7" /></svg>Kembali
        </button>
      )}
      <div className="dn-sudut">
        {langkah !== 'barang' && (
          <ol aria-label="Langkah donasi">
            {URUT.map((u, i) => (
              <li key={u.nama} data-isi={langkah === 'terima' || i <= sampai ? 'ya' : 'belum'} aria-current={i === sampai ? 'step' : undefined} style={gaya({ '--w': `var(--${u.warna})` })}>
                <i aria-hidden="true" /><span>{u.nama}</span>
              </li>
            ))}
          </ol>
        )}
        <Link className="dn-tutup" href="/" aria-label="Tutup, kembali ke beranda"><Silang /></Link>
      </div>
      {(['pilih', 'kirim', 'kabari', 'terima', 'barang'] as const).map(layar)}
      <div className="dn-riak" ref={riak} aria-hidden="true" />
      <p className="s-tersembunyi" role="status">{umum}</p>
    </div>
  );
}
