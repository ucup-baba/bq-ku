'use client';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import Link from 'next/link';
import kopGambar from '@/app/situsbq/donasi/kop.webp';
import { GambarSitus } from '@/components/situs-publik/GambarSitus';
import { Merek } from '@/components/situs-publik/Huruf';
import { AKHIR_KATA, bulatan, galatBukti, jariMenutup, SALINAN_MS, TITIK_DEFAULT } from '@/lib/situs/donasi-tampil';
import { urlGambar } from '@/lib/situs/gambar';
import { angkaDari, berempat, NAMA_UNTUK, namaPanggil, nomorWa, rupiah, sapaanDari, TITIK, UNTUK, type Langkah, type Panggilan, type Untuk, type Warna } from '@/lib/situs/donasi';
import type { Foto } from '@/lib/situs/isi';
import { terbilang } from '@/lib/utils/terbilang';

export type PilihanTampil = { nominal: number; kata: string; foto: Foto | null; warna: Warna };
export type RekeningTampil = { bank: string; nomor: string; nama: string };
export type PropsDonasi = {
  pilihan: PilihanTampil[]; rekening: RekeningTampil[]; qris: Foto | null; barang: string[];
  fotoBebas: Foto | null; fotoBarang: Foto | null; guna: string; wa: string; alamat: string; peta: string;
  perpus: string | null; alamatDonasi: string;
};
type Tersimpan = { langkah: Langkah; nominal: number | null; panggilan: Panggilan; nama: string; wa: string; lewat: string; untuk: Untuk; kabarId: string | null };

const KUNCI = 'bq-donasi';
const LANGKAH: Langkah[] = ['pilih', 'kirim', 'kabari', 'terima', 'barang'];
const INDUK: Partial<Record<Langkah, Langkah>> = { kirim: 'pilih', kabari: 'kirim', barang: 'pilih' };
const JUDUL: Record<Langkah, string> = { pilih: 'Bisa jadi', kirim: 'Kirim donasinya', kabari: 'Kabari kami', terima: 'Terima kasih', barang: 'Barang juga bisa' };
const PANGGILAN_TAMPIL: Panggilan[] = ['Bapak', 'Ibu', 'Mas', 'Mbak'];
const SAPAAN_SURAT: Record<Panggilan, string> = { Bapak: 'Bapak', Ibu: 'Ibu', Mas: 'Sdr.', Mbak: 'Sdri.', '': 'Bapak/Ibu' };
const gaya = (o: Record<string, string>) => o as CSSProperties;
const waLink = (teks: string, ke = '') => `https://wa.me/${ke}?text=${encodeURIComponent(teks)}`;

/** Tiga tahap: tiket dari server, berkas ke penyimpanan lewat tautan sekali pakai, lalu konfirmasi. */
async function unggahBukti(tiket: string, file: File): Promise<void> {
  const salah = galatBukti(file.type, file.size);
  if (salah) throw new Error(salah);
  const dasar = { tiket, mime: file.type, ukuran: file.size };
  const headers = { 'Content-Type': 'application/json' };
  const t = await fetch('/api/situs-publik/donasi/bukti', { method: 'POST', headers, body: JSON.stringify(dasar) });
  const td = await t.json().catch(() => ({}));
  if (!t.ok) throw new Error(td.error ?? 'Buktinya belum terkirim.');
  const up = await fetch(td.data.url, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
  if (!up.ok) throw new Error('Buktinya belum terunggah. Kirim lewat WhatsApp saja ya.');
  const k = await fetch('/api/situs-publik/donasi/bukti', { method: 'PUT', headers, body: JSON.stringify({ ...dasar, path: td.data.path }) });
  if (!k.ok) throw new Error('Buktinya belum tersimpan. Kirim lewat WhatsApp saja ya.');
}

/** Simpan QRIS ke galeri: di HP lewat lembar bagikan, di laptop lewat unduhan. */
async function simpanGambar(url: string): Promise<'bagi' | 'unduh' | 'gagal'> {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    await img.decode();
    const kanvas = document.createElement('canvas');
    kanvas.width = img.naturalWidth; kanvas.height = img.naturalHeight;
    kanvas.getContext('2d')!.drawImage(img, 0, 0);
    const blob = await new Promise<Blob | null>(r => kanvas.toBlob(r, 'image/png'));
    if (!blob) return 'gagal';
    const berkas = new File([blob], 'qris-baitul-qowwam.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [berkas] })) {
      await navigator.share({ files: [berkas], title: 'QRIS Baitul Qowwam' }).catch(() => {});
      return 'bagi';
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = berkas.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return 'unduh';
  } catch {
    return 'gagal';
  }
}

/** Alur donasi di satu halaman: pilih nominal → kirim → kabari → terima kasih. Langkahnya ada di URL (#kirim) supaya tombol kembali bekerja. */
export function DonasiKlien(p: PropsDonasi) {
  const [langkah, setLangkah] = useState<Langkah>('pilih');
  const [siap, setSiap] = useState(false);
  const [nominal, setNominal] = useState<number | null>(null);
  const [lain, setLain] = useState(false);
  const [teksNominal, setTeksNominal] = useState('');
  const [ubahNominal, setUbahNominal] = useState(false);
  const [panggilan, setPanggilan] = useState<Panggilan>('');
  const [nama, setNama] = useState('');
  const [wa, setWa] = useState('');
  const [lewat, setLewat] = useState(p.qris ? 'QRIS' : (p.rekening[0]?.bank ?? ''));
  const [untuk, setUntuk] = useState<Untuk>('INFAK');
  const [bukti, setBukti] = useState<File | null>(null);
  const [kabarId, setKabarId] = useState<string | null>(null);
  const [suratDijanjikan, setSuratDijanjikan] = useState(false);
  const [catatanBukti, setCatatanBukti] = useState<string | null>(null);
  const [galatNominal, setGalatNominal] = useState<string | null>(null);
  const [galatWa, setGalatWa] = useState<string | null>(null);
  const [galatKirim, setGalatKirim] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [salin, setSalin] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const asal = useRef<{ x: number; y: number; r: number } | null>(null);
  const pindahRef = useRef(false);
  const madu = useRef<HTMLInputElement>(null);
  const jamSalin = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Pulihkan isian yang tersimpan di tab ini (mis. setelah pindah ke aplikasi bank), lalu tandai siap disimpan.
  useEffect(() => {
    let s: Tersimpan | null = null;
    try { s = JSON.parse(sessionStorage.getItem(KUNCI) ?? 'null'); } catch { s = null; }
    const dariHash = location.hash.slice(1) as Langkah;
    const awal: Langkah = LANGKAH.includes(dariHash) ? dariHash : (s?.langkah ?? 'pilih');
    if (s) {
      setNominal(s.nominal); setTeksNominal(s.nominal ? s.nominal.toLocaleString('id-ID') : '');
      setPanggilan(s.panggilan); setNama(s.nama); setWa(s.wa); setLewat(s.lewat); setUntuk(s.untuk); setKabarId(s.kabarId);
    }
    setLangkah(awal === 'terima' ? 'pilih' : awal);
    setSiap(true);
  }, []);

  useEffect(() => {
    if (!siap || langkah === 'terima') return;
    const s: Tersimpan = { langkah, nominal, panggilan, nama, wa, lewat, untuk, kabarId };
    try { sessionStorage.setItem(KUNCI, JSON.stringify(s)); } catch { /* mode privat: tidak tersimpan */ }
  }, [siap, langkah, nominal, panggilan, nama, wa, lewat, untuk, kabarId]);

  // Tombol kembali dan maju di browser ikut menggeser langkah.
  useEffect(() => {
    const naik = () => {
      const h = location.hash.slice(1) as Langkah;
      asal.current = null;
      pindahRef.current = true;
      setLangkah(LANGKAH.includes(h) && h !== 'terima' ? h : 'pilih');
    };
    window.addEventListener('popstate', naik);
    return () => window.removeEventListener('popstate', naik);
  }, []);

  useEffect(() => () => clearTimeout(jamSalin.current), []);

  // Setelah pindah layar: animasi lingkaran dari tombol yang ditekan, fokus ke judul baru, dan pengumuman untuk pembaca layar.
  useEffect(() => {
    const layar = document.getElementById(`s-${langkah}`);
    const a = asal.current;
    asal.current = null;
    if (layar && a && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const r1 = jariMenutup(a.x, a.y, innerWidth, innerHeight);
      layar.animate([{ clipPath: bulatan(a.x, a.y, a.r) }, { clipPath: bulatan(a.x, a.y, r1) }], { duration: 640, easing: 'cubic-bezier(.65,0,.2,1)' });
    }
    if (pindahRef.current) {
      pindahRef.current = false;
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      setStatus(`${JUDUL[langkah]}.`);
      requestAnimationFrame(() => document.getElementById(`j-${langkah}`)?.focus({ preventScroll: true }));
    }
  }, [langkah]);

  const pindah = (ke: Langkah, opsi: { ganti?: boolean; dari?: DOMRect | null } = {}) => {
    if (ke === langkah) return;
    const urutan = typeof history.state?.urutan === 'number' ? history.state.urutan : 0;
    if (opsi.ganti) history.replaceState({ urutan }, '', `#${ke}`);
    else history.pushState({ urutan: urutan + 1 }, '', `#${ke}`);
    const d = opsi.dari;
    asal.current = d ? { x: d.left + d.width / 2, y: d.top + d.height / 2, r: Math.min(d.width, d.height) / 2 } : null;
    pindahRef.current = true;
    setLangkah(ke);
  };

  const kembali = () => {
    const urutan = typeof history.state?.urutan === 'number' ? history.state.urutan : 0;
    if (urutan > 0) history.back();
    else pindah(INDUK[langkah] ?? 'pilih', { ganti: true });
  };

  const salinTeks = async (kunci: string, isi: string) => {
    let bisa = true;
    try { await navigator.clipboard.writeText(isi); } catch { bisa = false; }
    setSalin(bisa ? kunci : `gagal-${kunci}`);
    setStatus(bisa ? 'Tersalin' : 'Belum bisa menyalin otomatis. Salin manual, ya.');
    clearTimeout(jamSalin.current);
    jamSalin.current = setTimeout(() => setSalin(null), SALINAN_MS);
  };
  const teks = (kunci: string, biasa: string) => (salin === kunci ? 'Tersalin' : salin === `gagal-${kunci}` ? 'Salin manual, ya' : biasa);

  const pilihIdx = nominal ? p.pilihan.findIndex(x => x.nominal === nominal) : -1;
  const aktif = pilihIdx >= 0 ? p.pilihan[pilihIdx] : null;
  const kata = aktif?.kata ?? AKHIR_KATA;
  const titik = TITIK[aktif?.warna ?? TITIK_DEFAULT];
  const foto = aktif?.foto ?? p.fotoBebas;
  const nilai = nominal ? rupiah(nominal) : '';
  const bank = p.rekening.map(r => r.bank);
  const pilihanLewat = [...(p.qris ? ['QRIS'] : []), ...bank];
  const namaTerima = namaPanggil(panggilan, nama);
  const namaSurat = nama.trim() ? `${SAPAAN_SURAT[panggilan]} ${nama.trim()}` : 'Hamba Allah';
  const pesanRincian = ['Donasi Baitul Qowwam' + (nilai ? ` ${nilai}` : ''), ...p.rekening.map(r => `${r.bank} ${r.nomor} a.n. ${r.nama}`)].join('\n');

  const kirimKabar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const rect = (e.currentTarget.querySelector('[type=submit]') as HTMLElement | null)?.getBoundingClientRect() ?? null;
    const jumlah = nominal ?? angkaDari(teksNominal);
    const noWa = nomorWa(wa);
    const eNom = jumlah ? null : 'Tulis nominalnya, supaya gampang dicocokkan.';
    const eWa = !wa.trim() ? 'Isi nomornya dulu, supaya suratnya bisa dikirim. Atau tekan Lewati.' : noWa ? null : 'Nomornya belum pas. Contoh: 0812 3456 7890.';
    setGalatNominal(eNom); setGalatWa(eWa); setGalatKirim(null);
    if (eNom || eWa || !jumlah || !noWa) {
      (document.getElementById(eNom ? 'nominal-kabar' : 'wa') as HTMLInputElement | null)?.focus();
      return;
    }
    const id = kabarId ?? crypto.randomUUID();
    setKabarId(id);
    setSibuk(true);
    try {
      const res = await fetch('/api/situs-publik/donasi', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, nama: nama.trim(), sapaan: sapaanDari(panggilan), noWa, nominal: jumlah, lewat, untuk, situsWeb: madu.current?.value ?? '' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const pertama = data.fields ? (Object.values(data.fields)[0] as string | undefined) : undefined;
        setGalatKirim(pertama ?? data.error ?? 'Kabarnya belum tersimpan. Coba kirim lagi.');
        return;
      }
      let catatan: string | null = null;
      if (bukti) {
        try { await unggahBukti(data.data.tiket, bukti); } catch (err) { catatan = err instanceof Error ? err.message : 'Buktinya belum terkirim.'; }
      }
      try { sessionStorage.removeItem(KUNCI); } catch { /* tidak apa-apa */ }
      setCatatanBukti(catatan);
      setSuratDijanjikan(true);
      pindah('terima', { dari: rect });
    } catch (err) {
      setGalatKirim(err instanceof TypeError ? 'Tidak ada koneksi. Periksa internet, lalu coba lagi. Isianmu tidak hilang.' : 'Kabarnya gagal dikirim. Coba lagi.');
    } finally {
      setSibuk(false);
    }
  };

  const simpanQris = async () => {
    if (!p.qris) return;
    const hasil = await simpanGambar(urlGambar(p.qris.path, 1920));
    if (hasil === 'gagal') window.open(urlGambar(p.qris.path, 1920), '_blank', 'noopener');
    setStatus(hasil === 'unduh' ? 'Gambar QRIS sudah diunduh.' : hasil === 'bagi' ? 'Lembar bagikan dibuka.' : 'Gambar QRIS dibuka di tab baru.');
  };

  return (
    <div className="dn" data-langkah={langkah}>
      {langkah === 'kirim' || langkah === 'kabari' || langkah === 'barang'
        ? <button type="button" className="dn-balik" onClick={kembali}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 12H5M11 5l-7 7 7 7" /></svg>Kembali
        </button>
        : <Merek />}
      <nav className="dn-sudut" aria-label="Langkah donasi">
        {langkah !== 'barang' && (
          <ol>
            {([['pilih', 'Pilih', 'biru'], ['kirim', 'Kirim', 'oranye'], ['kabari', 'Kabari', 'limau']] as const).map(([k, nama, warna], i) => {
              const sampai = ['pilih', 'kirim', 'kabari'].indexOf(langkah);
              return (
                <li key={k} data-isi={langkah === 'terima' || i <= sampai ? 'ya' : 'belum'} aria-current={i === sampai ? 'step' : undefined} style={gaya({ '--w': `var(--${warna})` })}>
                  <i aria-hidden="true" /><span>{nama}</span>
                </li>
              );
            })}
          </ol>
        )}
        <Link className="dn-tutup" href="/" aria-label="Tutup, kembali ke beranda">
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 5l14 14M19 5L5 19" /></svg>
        </Link>
      </nav>

      {langkah === 'pilih' && (
        <section id="s-pilih" className="dn-ad dn-pilih" aria-labelledby="j-pilih">
          <div className="dn-isi">
            <h1 id="j-pilih" tabIndex={-1} className="dn-judul s-tebal" aria-label={`Bisa jadi ${kata}`}>
              <span aria-hidden="true">
                B<span className="dn-i">ı<b className="dn-tt" style={gaya({ background: `var(--${titik[0]})` })} /></span>sa{' '}
                <span className="dn-i">ȷ<b className="dn-tt" style={gaya({ background: `var(--${titik[1]})` })} /></span>
                ad<span className="dn-i">ı<b className="dn-tt" style={gaya({ background: `var(--${titik[2]})` })} /></span>
                <span className="dn-kata">{kata}</span>
              </span>
            </h1>
            <fieldset className="dn-nominal">
              <legend>Mau kirim berapa?</legend>
              <div className="dn-bolas">
                {p.pilihan.map(x => (
                  <button key={x.nominal} type="button" aria-pressed={!lain && nominal === x.nominal} aria-label={rupiah(x.nominal)}
                    className="dn-bola" style={gaya({ '--l': `var(--l-${x.warna})` })}
                    onClick={() => { setNominal(x.nominal); setTeksNominal(''); setLain(false); }}>
                    <b>{x.nominal / 1000}</b>ribu
                  </button>
                ))}
                <button type="button" aria-pressed={lain} className="dn-bola dn-kosong"
                  onClick={() => { setLain(true); setNominal(null); setTeksNominal(''); }}>Nominal<br />lain</button>
              </div>
            </fieldset>
            {lain && (
              <label className="dn-lain">
                <span>Tulis nominalnya</span>
                <span className="dn-lain-isi">
                  <span aria-hidden="true">Rp</span>
                  <input type="text" inputMode="numeric" autoComplete="off" placeholder="0" value={teksNominal} autoFocus
                    onChange={e => { const n = angkaDari(e.target.value); setNominal(n); setTeksNominal(n ? n.toLocaleString('id-ID') : ''); }} />
                </span>
              </label>
            )}
            <div className="dn-aksi">
              <button type="button" className="s-pil" onClick={e => pindah('kirim', { dari: e.currentTarget.getBoundingClientRect() })}>
                {nominal ? `Lanjut, ${nilai}` : 'Lihat rekeningnya'}
              </button>
              <button type="button" className="s-garis" onClick={e => pindah('barang', { dari: e.currentTarget.getBoundingClientRect() })}>Kirim barang atau buku</button>
            </div>
            <p className="dn-guna">{p.guna}</p>
          </div>
          <div className="dn-foto">{foto ? <GambarSitus foto={foto} alt="" sizes="(max-width: 760px) 90vw, 45vw" /> : <span className="dn-disk" aria-hidden="true" />}</div>
        </section>
      )}

      {langkah === 'kirim' && (
        <section id="s-kirim" className="dn-ad dn-kirim" aria-labelledby="j-kirim">
          <div className="dn-isi">
            <div className="dn-baris">
              <h1 id="j-kirim" tabIndex={-1} className="dn-judul-kecil s-tebal">{nilai || 'Kirim ke sini.'}</h1>
              {nominal && <button type="button" className="s-pil dn-salin" data-ok={salin === 'nominal' ? 'ya' : 'tidak'} onClick={() => salinTeks('nominal', String(nominal))}>{teks('nominal', 'Salin nominal')}</button>}
            </div>
            <p className="dn-pengantar">
              {p.rekening.length > 0 || p.qris ? 'Kirim ke salah satu rekening ini, atau lewat QRIS. Cek dulu nama penerimanya.' : 'Rekeningnya belum dipasang di sini.'}
            </p>
            {p.rekening.length > 0 ? (
              <ul className="dn-rek">
                {p.rekening.map((r, i) => (
                  <li key={`${r.bank}-${i}`}>
                    <div>
                      <p className="dn-bank">{r.bank}</p>
                      <p className="dn-no s-tebal">{berempat(r.nomor)}</p>
                      <p>a.n. {r.nama}</p>
                    </div>
                    <button type="button" className="s-pil dn-salin" data-ok={salin === `rek-${i}` ? 'ya' : 'tidak'} aria-label={`Salin nomor rekening ${r.bank}`}
                      onClick={() => salinTeks(`rek-${i}`, r.nomor)}>{teks(`rek-${i}`, 'Salin')}</button>
                  </li>
                ))}
              </ul>
            ) : !p.qris && p.wa ? (
              <p>Tanya dulu lewat <a className="s-garis" href={waLink('', p.wa)}>WhatsApp</a> sebelum transfer.</p>
            ) : null}
            <div className="dn-aksi">
              <button type="button" className="s-pil" onClick={e => pindah('kabari', { dari: e.currentTarget.getBoundingClientRect() })}>Sudah kutransfer</button>
              <a className="s-garis" href={waLink(pesanRincian)}>Kirim rincian ke WA-ku</a>
              {p.wa && <a className="s-garis" href={waLink('', p.wa)}>Tanya dulu</a>}
            </div>
          </div>
          {p.qris && (
            <div className="dn-qris">
              <GambarSitus foto={p.qris} alt="Gambar QRIS Baitul Qowwam" sizes="(max-width: 760px) 80vw, 24rem" />
              <p><b>Scan pakai aplikasi bank atau dompet digital.</b>{nominal ? ` Lalu ketik ${nilai}.` : ' Nominalnya ketik sendiri.'}</p>
              <button type="button" className="s-garis" onClick={simpanQris}>Simpan QRIS</button>
            </div>
          )}
        </section>
      )}

      {langkah === 'kabari' && (
        <section id="s-kabari" className="dn-ad dn-kabari" aria-labelledby="j-kabari">
          <div className="dn-isi">
            <h1 id="j-kabari" tabIndex={-1} className="dn-judul-kecil s-tebal">Kabari kami.</h1>
            <p className="dn-pengantar">Boleh dilewati, uangnya tetap kami terima. Kalau diisi, surat terima kasihnya kami kirim ke WhatsApp-mu.</p>
            {nominal && !ubahNominal ? (
              <div className="dn-ringkas">
                <p className="s-tebal">{nilai}</p>
                <button type="button" className="s-garis" onClick={() => setUbahNominal(true)}>Ubah</button>
              </div>
            ) : (
              <label className="dn-isian">
                <span>Yang dikirim berapa?</span>
                <input id="nominal-kabar" type="text" inputMode="numeric" autoComplete="off" placeholder="Rp" value={teksNominal}
                  aria-invalid={!!galatNominal} aria-describedby={galatNominal ? 'galat-nominal' : undefined}
                  onChange={e => { const n = angkaDari(e.target.value); setNominal(n); setTeksNominal(n ? n.toLocaleString('id-ID') : ''); setGalatNominal(null); }} />
                {galatNominal && <span id="galat-nominal" className="dn-galat">{galatNominal}</span>}
              </label>
            )}
          </div>

          <form className="dn-form" onSubmit={kirimKabar} noValidate>
            <fieldset className="dn-pilihan">
              <legend>Dipanggil apa?</legend>
              <div>
                {PANGGILAN_TAMPIL.map(s => (
                  <button key={s} type="button" aria-pressed={panggilan === s} className="dn-cip" onClick={() => setPanggilan(panggilan === s ? '' : s)}>{s}</button>
                ))}
              </div>
            </fieldset>
            <div className="dn-dua">
              <label className="dn-isian"><span>Nama</span>
                <input type="text" autoComplete="name" maxLength={100} placeholder="Boleh Hamba Allah" value={nama} onChange={e => setNama(e.target.value)} />
              </label>
              <label className="dn-isian"><span>Nomor WhatsApp</span>
                <input id="wa" type="tel" inputMode="tel" autoComplete="tel" placeholder="08" value={wa}
                  aria-invalid={!!galatWa} aria-describedby={galatWa ? 'galat-wa' : undefined}
                  onChange={e => { setWa(e.target.value); setGalatWa(null); }} />
                {galatWa && <span id="galat-wa" className="dn-galat" role="alert">{galatWa}</span>}
              </label>
            </div>
            {pilihanLewat.length > 0 && (
              <fieldset className="dn-pilihan">
                <legend>Lewat mana?</legend>
                <div>
                  {pilihanLewat.map(b => (
                    <button key={b} type="button" aria-pressed={lewat === b} className="dn-cip" onClick={() => setLewat(b)}>{b}</button>
                  ))}
                </div>
              </fieldset>
            )}
            <fieldset className="dn-pilihan">
              <legend>Untuk</legend>
              <div>
                {UNTUK.map(u => (
                  <button key={u} type="button" aria-pressed={untuk === u} className="dn-cip" onClick={() => setUntuk(u)}>{NAMA_UNTUK[u]}</button>
                ))}
              </div>
            </fieldset>
            <label className="dn-bukti">
              <input type="file" accept="image/jpeg,image/png,application/pdf" aria-label="Bukti transfer, boleh menyusul"
                onChange={e => setBukti(e.target.files?.[0] ?? null)} />
              <span aria-hidden="true">+</span>
              <span>{bukti ? `Bukti: ${bukti.name}` : 'Tambah bukti transfer, boleh menyusul'}</span>
            </label>
            {/* Kolom untuk robot. Manusia tidak mengisinya dan tidak melihatnya. */}
            <input ref={madu} type="text" name="situsWeb" tabIndex={-1} autoComplete="off" aria-hidden="true" className="dn-madu" />
            <p className="dn-privasi">Hanya dilihat pengurus donasi. Nama boleh diisi Hamba Allah.</p>
            {galatKirim && <p role="alert" className="dn-galat">{galatKirim}</p>}
            <div className="dn-aksi">
              <button type="submit" className="s-pil" disabled={sibuk}>{sibuk ? 'Mengirim…' : 'Kirim kabar'}</button>
              <button type="button" className="s-garis" disabled={sibuk} onClick={e => { setSuratDijanjikan(false); pindah('terima', { dari: e.currentTarget.getBoundingClientRect() }); }}>Lewati</button>
            </div>
          </form>
        </section>
      )}

      {langkah === 'terima' && (
        <section id="s-terima" className="dn-ad dn-terima dn-gelap" aria-labelledby="j-terima">
          <div className="dn-isi">
            <h1 id="j-terima" tabIndex={-1} className="dn-judul s-tebal">Terima kasih{namaTerima ? `, ${namaTerima}` : ''}.</h1>
            {suratDijanjikan ? (
              <ol className="dn-lanjut">
                <li><b>1</b><span>Pengurus mencocokkan transfermu.</span></li>
                <li><b>2</b><span>Surat terima kasihnya dikirim ke WhatsApp {wa}.</span></li>
              </ol>
            ) : (
              <p>Kalau nanti mau surat terima kasihnya, tinggal {p.wa ? <a className="s-garis" href={waLink('', p.wa)}>kabari lewat WhatsApp</a> : 'kabari pengurus'}.</p>
            )}
            {catatanBukti && <p className="dn-catatan" role="status">{catatanBukti}</p>}
            <div className="dn-aksi">
              <Link className="s-pil" href="/kabar">Lihat kabar santri</Link>
              <a className="s-garis" href={waLink(`Aku baru donasi ke Baitul Qowwam. Kamu juga bisa, lewat sini: ${p.alamatDonasi}`)}>Ajak teman</a>
            </div>
          </div>
          {suratDijanjikan ? (
            <ContohSurat nama={namaSurat} nominal={nominal} />
          ) : (
            <div className="dn-disk-besar" aria-hidden="true">{p.fotoBebas && <GambarSitus foto={p.fotoBebas} alt="" sizes="60vw" />}</div>
          )}
        </section>
      )}

      {langkah === 'barang' && (
        <section id="s-barang" className="dn-ad dn-barang" aria-labelledby="j-barang">
          <div className="dn-isi">
            <h1 id="j-barang" tabIndex={-1} className="dn-judul s-tebal">Barang juga bisa.</h1>
            {p.barang.length > 0 && (
              <div>
                <h2 className="dn-subjudul">Yang lagi dicari</h2>
                <ul className="dn-cari">{p.barang.map(b => <li key={b}>{b}</li>)}</ul>
              </div>
            )}
            {p.alamat && (
              <div className="dn-alamat">
                <p className="s-tebal">{p.alamat}</p>
                <div>
                  <button type="button" className="s-garis" onClick={() => salinTeks('alamat', p.alamat)}>{teks('alamat', 'Salin alamat')}</button>
                  {p.peta && <a className="s-garis" href={p.peta}>Buka peta</a>}
                </div>
              </div>
            )}
            <div className="dn-aksi">
              {p.wa && <a className="s-pil" href={waLink("Assalamu'alaikum BQ, saya mau kirim barang.\n\nBarangnya: \nRencana dikirim tanggal: \nNama: ", p.wa)}>Kabari lewat WhatsApp</a>}
              {p.perpus && <a className="s-garis" href={`${p.perpus}/id/donatur`}>Kalau buku, ke Perpus BQ</a>}
            </div>
          </div>
          <div className="dn-foto">{p.fotoBarang ? <GambarSitus foto={p.fotoBarang} alt="" sizes="(max-width: 760px) 90vw, 44vw" /> : <span className="dn-disk" aria-hidden="true" />}</div>
        </section>
      )}

      <p className="s-tersembunyi" role="status">{status}</p>
    </div>
  );
}

const SATUAN_KOSONG = '…';

/** Contoh surat terima kasih: tanpa nomor, tanda tangan, atau stempel. Hanya nama dan nominal yang diisi sesuai donasinya. */
function ContohSurat({ nama, nominal }: { nama: string; nominal: number | null }) {
  const tanggal = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <div className="dn-surat" role="img" aria-label="Contoh surat terima kasih dari Baitul Qowwam, sudah berisi nama dan nominal donasi">
      <img src={kopGambar.src} alt="" className="dn-kop" />
      <p className="dn-tanggal"><span>Tempel,</span> <span className="dn-isi-tulis">{tanggal}</span></p>
      <p>Hal : Ucapan Terima Kasih</p>
      <p>Kepada Yth. <span className="dn-isi-tulis">{nama}</span></p>
      <p>Assalamu’alaikum Wr. Wb.</p>
      <p>Dengan surat ini kami mengucapkan banyak terima kasih atas penyaluran zakat/infaq/shadaqah kepada Panti Asuhan Baitul Qowwam, sebesar:</p>
      <p>Rp. : <span className="dn-isi-tulis">{nominal ? `${nominal.toLocaleString('id-ID')},-` : SATUAN_KOSONG}</span></p>
      <p>Terbilang : <span className="dn-isi-tulis">{nominal ? `${terbilang(nominal)} Rupiah` : SATUAN_KOSONG}</span></p>
      <p className="dn-tengah">Teriring Do’a</p>
      <p className="dn-tengah"><b>JAZAKUMULLAHU KHAIRAN JAZAA</b></p>
      <p className="dn-stiker"><b>Contoh</b>Aslinya bernomor dan berstempel</p>
    </div>
  );
}
