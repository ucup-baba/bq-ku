'use client';
import { useRef, useState } from 'react';
import { angkaDari, NAMA_UNTUK, nomorWa, PANGGILAN, rupiah, sapaanDari, UNTUK } from '@/lib/situs/donasi';
import { galatBukti, TIPE_BUKTI } from '@/lib/situs/donasi-tampil';
import { kirimKabarDonasi, unggahBukti } from '@/lib/situs/kirim-donasi';
import type { PosisiLayar, PropsDonasi } from './jenis';
import { Berwarna, gaya } from './Titik';
import type { AlatIsian } from './useIsian';

/** `surat` = kabarnya terkirim, jadi suratnya bisa dibuat. `tanpaBukti` = kabarnya masuk, tetapi buktinya gagal ikut. */
export type Selesai = { surat: boolean; tanpaBukti: boolean };
type Galat = { nominal?: string; wa?: string; bukti?: string; kirim?: string };

function Pilihan<T extends string>({ label, nama, opsi, nilai, onPilih }: { label: string; nama: string; opsi: { nilai: T; teks: string }[]; nilai: T | ''; onPilih: (v: T) => void }) {
  return (
    <fieldset className="dn-pilihan">
      <legend>{label}</legend>
      <div>{opsi.map(o => <label key={o.nilai}><input type="radio" name={nama} checked={nilai === o.nilai} onChange={() => onPilih(o.nilai)} /><span className="dn-cip">{o.teks}</span></label>)}</div>
    </fieldset>
  );
}

export function LayarKabari({ p, alat, pos, onSelesai }: { p: PropsDonasi; alat: AlatIsian; pos: PosisiLayar; onSelesai: (s: Selesai, dari: Element | null) => void }) {
  const { isian, ubah } = alat, { nominal } = isian;
  // Nominal yang sudah dipilih cukup ditampilkan; kotaknya muncul bila belum ada atau mau diubah.
  const [tulisNominal, setTulisNominal] = useState(!nominal);
  const [bukti, setBukti] = useState<File | null>(null);
  const [galat, setGalat] = useState<Galat>({});
  const [sibuk, setSibuk] = useState(false);
  const umpan = useRef<HTMLInputElement>(null), tombol = useRef<HTMLButtonElement>(null);
  const isiNominal = useRef<HTMLInputElement>(null), isiWa = useRef<HTMLInputElement>(null);
  const lewat = [...(p.qris ? ['QRIS'] : []), ...new Set(p.rekening.map(r => r.bank))].map(b => ({ nilai: b, teks: b }));

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault();
    const noWa = nomorWa(isian.wa);
    const g: Galat = {
      nominal: !nominal ? 'Tulis nominalnya, supaya gampang dicocokkan.' : nominal < 1000 ? 'Paling sedikit Rp1.000.' : undefined,
      wa: !isian.wa.trim() ? 'Isi nomornya dulu, supaya suratnya bisa dikirim. Atau tekan Lewati.' : !noWa ? 'Nomornya belum pas. Contoh: 0812 3456 7890.' : undefined,
      bukti: (bukti && galatBukti(bukti.type, bukti.size)) || undefined,
    };
    setGalat(g);
    if (g.nominal) { setTulisNominal(true); setTimeout(() => isiNominal.current?.focus(), 0); return; }
    if (g.wa) { isiWa.current?.focus(); return; }
    if (g.bukti) return;
    const id = isian.idKabar ?? crypto.randomUUID();
    ubah({ idKabar: id });
    setSibuk(true);
    try {
      const { tiket } = await kirimKabarDonasi({
        id, nama: isian.nama.trim(), sapaan: sapaanDari(isian.panggilan), noWa: noWa!, nominal: nominal!, lewat: isian.lewat, untuk: isian.untuk, situsWeb: umpan.current?.value ?? '',
      });
      let tanpaBukti = false;
      if (bukti) try { await unggahBukti(tiket, bukti); } catch (err) { console.error(err); tanpaBukti = true; }
      onSelesai({ surat: true, tanpaBukti }, tombol.current);
    } catch (err) { setGalat({ kirim: (err as Error).message }); setSibuk(false); }
  };

  return (
    <section className="dn-ad dn-kabari" id="s-kabari" data-pos={pos} aria-labelledby="j-kabari">
      <div>
        <h1 className="s-tebal dn-besar" id="j-kabari" tabIndex={-1} aria-label="Kabari kami."><span aria-hidden="true">Kabar<Berwarna warna="biru" /><br /> kam<Berwarna warna="oranye" />.</span></h1>
        <p style={{ marginTop: '1.2rem', maxWidth: '26em', textWrap: 'pretty' }}>Boleh dilewati, uangnya tetap kami terima. Kalau diisi, surat terima kasihnya kami kirim ke WhatsApp-mu.</p>
        {nominal && !tulisNominal ? (
          <div className="dn-ringkas">
            <p className="s-tebal" style={gaya({ '--p': rupiah(nominal).length })}>{rupiah(nominal)}</p>
            <button type="button" className="s-garis" aria-label="Ubah nominal" onClick={() => { setTulisNominal(true); setTimeout(() => isiNominal.current?.select(), 0); }}>Ubah</button>
          </div>
        ) : (
          <div className="dn-isian" style={{ marginTop: '1.4rem', maxWidth: '24rem' }}>
            <label htmlFor="isi-nominal">Yang dikirim berapa?</label>
            <input id="isi-nominal" ref={isiNominal} type="text" inputMode="numeric" autoComplete="off" placeholder="Rp" value={nominal ? nominal.toLocaleString('id-ID') : ''}
              aria-invalid={!!galat.nominal} aria-describedby="nominal-galat" onChange={e => { ubah({ nominal: angkaDari(e.target.value) }); setGalat(g => ({ ...g, nominal: undefined })); }} />
            <p className="dn-galat" id="nominal-galat" role="alert">{galat.nominal}</p>
          </div>
        )}
      </div>
      <form onSubmit={kirim} noValidate>
        <Pilihan label="Dipanggil apa?" nama="sapaan" opsi={PANGGILAN.map(x => ({ nilai: x, teks: x }))} nilai={isian.panggilan} onPilih={panggilan => ubah({ panggilan })} />
        <div className="dn-dua">
          <div className="dn-isian"><label htmlFor="nama">Nama</label>
            <input id="nama" type="text" autoComplete="name" maxLength={100} placeholder="Boleh Hamba Allah" value={isian.nama} onChange={e => ubah({ nama: e.target.value })} /></div>
          <div className="dn-isian"><label htmlFor="wa">Nomor WhatsApp</label>
            <input id="wa" ref={isiWa} type="tel" inputMode="tel" autoComplete="tel" placeholder="08" value={isian.wa} aria-invalid={!!galat.wa} aria-describedby="wa-galat"
              onChange={e => { ubah({ wa: e.target.value }); setGalat(g => ({ ...g, wa: undefined })); }} />
            <p className="dn-galat" id="wa-galat" role="alert">{galat.wa}</p></div>
        </div>
        {lewat.length > 0 && <Pilihan label="Lewat mana?" nama="lewat" opsi={lewat} nilai={isian.lewat} onPilih={v => ubah({ lewat: v })} />}
        <Pilihan label="Untuk" nama="untuk" opsi={UNTUK.map(u => ({ nilai: u, teks: NAMA_UNTUK[u] }))} nilai={isian.untuk} onPilih={untuk => ubah({ untuk })} />
        <div>
          <label className="dn-bukti">
            <input type="file" accept={TIPE_BUKTI} aria-label="Bukti transfer, boleh menyusul" onChange={e => { setBukti(e.target.files?.[0] ?? null); setGalat(g => ({ ...g, bukti: undefined })); }} />
            <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" style={{ flex: 'none' }}><path d="M12 4v16M4 12h16" /></svg>
            <span>{bukti?.name ?? 'Tambah bukti transfer, boleh menyusul'}</span>
          </label>
          <p className="dn-galat" role="alert">{galat.bukti}</p>
        </div>
        {/* Umpan untuk robot: tidak terlihat dan tidak terjangkau papan ketik. */}
        <input ref={umpan} className="dn-umpan" type="text" name="situsWeb" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <p>Isian ini hanya dilihat pengurus donasi.</p>
        <p className="dn-galat" role="alert">{galat.kirim}</p>
        <div className="dn-aksi">
          <button type="submit" className="s-pil" ref={tombol} disabled={sibuk}>{sibuk ? 'Mengirim…' : 'Kirim kabar'}</button>
          <button type="button" className="s-garis" disabled={sibuk} onClick={e => onSelesai({ surat: false, tanpaBukti: false }, e.currentTarget)}>Lewati</button>
        </div>
      </form>
    </section>
  );
}
