'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowSquareOut, CheckCircle, Eye, PaperPlaneTilt } from '@phosphor-icons/react';
import { ChipPilihan } from '@/components/ui/ChipPilihan';
import { Kartu } from '@/components/ui/Kartu';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { kelasTombolLembut, TombolIkon, TombolLembut, TombolUtama } from '@/components/ui/Tombol';
import { kelasField, kelasLabel } from '@/components/ui/kelas';
import type { BarisKabar } from '@/lib/db/situs-repo';
import { bacaDraf, hapusDraf, labelWaktuDraf, simpanDraf } from '@/lib/draf';
import type { Foto } from '@/lib/situs/isi';
import { KATEGORI_KABAR, NAMA_KATEGORI, statusTayang, tanggalKabar, type KategoriKabar } from '@/lib/situs/kabar';
import { titipPratinjau } from '@/lib/situs/pratinjau';
import { ringkasanDari } from '@/lib/situs/tulisan';
import { EditorTulisan } from './EditorTulisan';
import { KolomFoto } from './KolomFoto';
import { LembarTerbit, type JawabanTerbit } from './LembarTerbit';
import { PratinjauKabar } from './PratinjauKabar';

type Isian = { judul: string; ringkasan: string; isi: string; kategori: KategoriKabar; sampul: Foto | null; tautanVideo: string; penulis: string };
const KOSONG: Isian = { judul: '', ringkasan: '', isi: '', kategori: 'KEGIATAN', sampul: null, tautanVideo: '', penulis: '' };
/** Ringkasan yang dibuat otomatis tampil sebagai kotak kosong, supaya tetap ikut berubah bersama tulisannya. */
const dariBaris = (k: BarisKabar): Isian => ({
  judul: k.judul, ringkasan: k.ringkasan === ringkasanDari(k.isi) ? '' : k.ringkasan, isi: k.isi, kategori: k.kategori,
  sampul: k.sampul, tautanVideo: k.tautanVideo ?? '', penulis: k.penulis ?? '',
});
const sama = (a: Isian, b: Isian) => JSON.stringify(a) === JSON.stringify(b);

/** Kabar baru pindah ke alamatnya sendiri setelah disimpan; barisnya dititipkan supaya tidak dimuat dua kali. */
const titipan = new Map<string, { baris: BarisKabar; pesan: string }>();

export function FormKabar({ id, alamatSitus }: { id?: string; alamatSitus: string | null }) {
  const router = useRouter(), kunciDraf = id ? `kabar_${id}` : 'kabar_baru';
  const [baris, setBaris] = useState<BarisKabar | null>(null);
  const [isian, setIsian] = useState<Isian | null>(id ? null : KOSONG);
  const [versi, setVersi] = useState(0);
  const [dipulihkan, setDipulihkan] = useState<number | null>(null);
  const [sibuk, setSibuk] = useState<'simpan' | 'terbit' | 'tarik' | 'hapus' | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [bidang, setBidang] = useState<Record<string, string>>({});
  const [pesan, setPesan] = useState<string | null>(null);
  const [lembar, setLembar] = useState<'terbit' | 'pratinjau' | null>(null);
  const [yakinHapus, setYakinHapus] = useState(false);

  const tersimpan = baris ? dariBaris(baris) : KOSONG;
  const berubah = !!isian && !sama(isian, tersimpan);

  /** Draf di perangkat dipakai bila berbeda dari yang tersimpan: tulisannya belum sempat dikirim. */
  const pakai = useCallback((dari: Isian) => {
    const d = bacaDraf<Isian>(kunciDraf);
    const lama = d && !sama({ ...KOSONG, ...d.isi }, dari) ? d : null;
    setIsian(lama ? { ...KOSONG, ...lama.isi } : dari);
    setDipulihkan(lama?.savedAt ?? null);
    setVersi(v => v + 1);
  }, [kunciDraf]);

  useEffect(() => {
    if (!id) { pakai(KOSONG); return; }
    const t = titipan.get(id);
    if (t) { titipan.delete(id); setBaris(t.baris); setPesan(t.pesan); pakai(dariBaris(t.baris)); return; }
    let batal = false;
    (async () => {
      const res = await fetch(`/api/situs/kabar/${id}`).catch(() => null);
      const d = await res?.json().catch(() => ({}));
      if (batal) return;
      if (!res?.ok) { setGalat(d?.error || 'Kabar gagal dimuat. Periksa internetnya, lalu buka ulang.'); return; }
      setBaris(d.data); pakai(dariBaris(d.data));
    })();
    return () => { batal = true; };
  }, [id, pakai]);

  // Yang belum disimpan dijaga di perangkat; ditulis juga saat halaman ditinggalkan.
  const jaga = useRef<() => void>(() => {});
  jaga.current = () => { if (berubah && isian) simpanDraf(kunciDraf, isian); };
  useEffect(() => { const t = setTimeout(() => jaga.current(), 600); return () => clearTimeout(t); }, [isian]);
  useEffect(() => () => jaga.current(), []);

  if (!isian) {
    return (
      <div className="space-y-4">
        <KepalaHalaman judul="Ubah kabar" kembali={{ href: '/situs/kabar', label: 'Kembali ke daftar kabar' }} />
        {galat ? <PesanGalat pesan={galat} /> : <div aria-hidden="true" className="h-96 animate-pulse rounded-kartu bg-slate-200/60 motion-reduce:animate-none dark:bg-slate-800/60" />}
      </div>
    );
  }
  const ubah = (p: Partial<Isian>) => { setIsian(lama => lama && { ...lama, ...p }); setPesan(null); };

  const minta = async (url: string, metode: string, isi?: unknown): Promise<BarisKabar | null> => {
    setGalat(null); setBidang({});
    const res = await fetch(url, { method: metode, ...(isi === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi) }) }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    if (res?.ok) return d.data ?? ({} as BarisKabar);
    if (d?.fields) setBidang(d.fields);
    setGalat(d?.fields ? Object.values(d.fields).join(' · ') : d?.error || 'Tidak bisa terhubung. Tulisanmu masih aman di perangkat ini, coba lagi sebentar lagi.');
    return null;
  };
  const kirim = async () => {
    const k = await minta(baris ? `/api/situs/kabar/${baris.id}` : '/api/situs/kabar', baris ? 'PATCH' : 'POST', isian);
    if (k) { hapusDraf(kunciDraf); setDipulihkan(null); setBaris(k); setIsian(dariBaris(k)); }
    return k;
  };
  const selesai = (k: BarisKabar, teks: string) => {
    if (id) { setBaris(k); setPesan(teks); return; }
    titipan.set(k.id, { baris: k, pesan: teks });
    router.replace(`/situs/kabar/${k.id}`);
  };
  const simpan = async () => {
    setSibuk('simpan');
    const k = await kirim();
    if (k) selesai(k, k.status === 'TERBIT' ? 'Perubahannya sudah tampil di situs.' : 'Draf tersimpan.');
    setSibuk(null);
  };
  const terbitkan = async (j: JawabanTerbit) => {
    setSibuk('terbit');
    const k = berubah || !baris ? await kirim() : baris;
    const jadi = k && await minta(`/api/situs/kabar/${k.id}/terbit`, 'POST', j);
    if (jadi) { setLembar(null); selesai(jadi, statusTayang(jadi) === 'TERJADWAL' ? `Dijadwalkan tampil pada ${tanggalKabar(jadi.terbitPada!)}.` : 'Kabarnya sudah tampil di situs.'); }
    setSibuk(null);
  };
  const tarik = async () => {
    setSibuk('tarik');
    const k = await minta(`/api/situs/kabar/${baris!.id}/terbit`, 'DELETE');
    if (k) { setBaris(k); setPesan('Ditarik dari situs. Tulisannya kembali menjadi draf.'); }
    setSibuk(null);
  };
  const hapus = async () => {
    setSibuk('hapus');
    if (await minta(`/api/situs/kabar/${baris!.id}`, 'DELETE')) { hapusDraf(kunciDraf); setIsian(tersimpan); router.replace('/situs/kabar'); return; }
    setSibuk(null);
  };
  const pratinjau = () => {
    titipPratinjau({
      ...isian, judul: isian.judul || 'Judul kabar', ringkasan: isian.ringkasan || ringkasanDari(isian.isi), tautanVideo: isian.tautanVideo || null, penulis: isian.penulis || null,
      terbitPada: baris?.terbitPada ?? new Date().toISOString(),
    });
    setLembar('pratinjau');
  };

  const status = baris ? statusTayang(baris) : 'DRAF', terbit = status !== 'DRAF';
  const tautan = status === 'TAYANG' && alamatSitus ? `${alamatSitus}/kabar/${baris!.slug}` : null;
  const salah = (nama: keyof Isian) => (bidang[nama] ? { 'aria-invalid': true, 'aria-describedby': `galat-${nama}` } : {});
  const keterangan = (nama: keyof Isian) => bidang[nama] && <span id={`galat-${nama}`} className="block text-xs font-semibold text-rose-600 dark:text-rose-300">{bidang[nama]}</span>;

  return (
    <div className="space-y-4 pb-16 lg:pb-0">
      <KepalaHalaman judul={id ? 'Ubah kabar' : 'Kabar baru'} subTampilDiHp kembali={{ href: '/situs/kabar', label: 'Kembali ke daftar kabar' }}
        sub={status === 'DRAF' ? 'Draf, belum tampil di situs' : status === 'TERJADWAL' ? `Tampil pada ${tanggalKabar(baris!.terbitPada!)}` : `Tampil di situs, tanggal ${tanggalKabar(baris!.terbitPada!)}`} />
      {dipulihkan && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sky-50 px-4 py-2 text-sm text-bq-tinta dark:bg-sky-900/20">
          <span>Tulisan yang belum disimpan ({labelWaktuDraf(dipulihkan)}) sudah dipulihkan.</span>
          <button type="button" className="min-h-11 font-bold text-bq-biru hover:underline" onClick={() => { hapusDraf(kunciDraf); setIsian(tersimpan); setDipulihkan(null); setVersi(v => v + 1); }}>{id ? 'Pakai yang tersimpan' : 'Mulai dari kosong'}</button>
        </div>
      )}
      {pesan && !berubah && (
        <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-emerald-50 px-4 py-2 text-sm font-semibold text-bq-tinta dark:bg-emerald-900/20">
          <CheckCircle size={20} weight="fill" aria-hidden="true" className="text-bq-hijau" />{pesan}
          {tautan && <a href={tautan} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-1 font-bold text-bq-biru hover:underline">Lihat di situs <ArrowSquareOut size={14} weight="bold" aria-hidden="true" /></a>}
        </div>
      )}
      {galat && lembar !== 'terbit' && <PesanGalat pesan={galat} />}

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <Kartu className="p-4 md:p-6">
          <div className="grid">
            <div aria-hidden="true" className="invisible col-start-1 row-start-1 whitespace-pre-wrap break-words px-1 py-1 text-2xl font-extrabold leading-tight tracking-tight md:text-3xl">{`${isian.judul || 'Judul kabar'} `}</div>
            <textarea aria-label="Judul kabar" placeholder="Judul kabar" rows={1} maxLength={200} value={isian.judul} {...salah('judul')} onChange={e => ubah({ judul: e.target.value.replace(/\n/g, ' ') })}
              className="col-start-1 row-start-1 resize-none overflow-hidden rounded-xl bg-transparent px-1 py-1 text-2xl font-extrabold leading-tight tracking-tight text-bq-tinta placeholder:text-bq-redup/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru/40 md:text-3xl" />
          </div>
          {keterangan('judul')}
          <div className="mt-3"><EditorTulisan key={versi} awal={isian.isi} onUbah={isi => ubah({ isi })} /></div>
        </Kartu>

        <div className="space-y-4">
          <Kartu className="space-y-5 p-4 md:p-5">
            <div className="space-y-2">
              <p className={kelasLabel}>Jenis kabar</p>
              <ChipPilihan label="Jenis kabar" nilai={isian.kategori} onPilih={kategori => ubah({ kategori })} opsi={KATEGORI_KABAR.map(k => ({ value: k, label: NAMA_KATEGORI[k] }))} />
            </div>
            <KolomFoto label="Foto sampul" nilai={isian.sampul} onUbah={sampul => ubah({ sampul })} bantuan="Tanpa sampul, situs memakai cuplikan film beranda." />
          </Kartu>
          <Kartu className="space-y-4 p-4 md:p-5">
            <label className="block space-y-1.5"><span className={kelasLabel}>Tautan video (boleh kosong)</span>
              <input className={kelasField(bidang.tautanVideo)} inputMode="url" placeholder="https://youtu.be/…" value={isian.tautanVideo} {...salah('tautanVideo')} onChange={e => ubah({ tautanVideo: e.target.value })} />{keterangan('tautanVideo')}</label>
            <label className="block space-y-1.5"><span className={kelasLabel}>Ringkasan (boleh kosong)</span>
              <textarea className={kelasField(bidang.ringkasan)} rows={3} maxLength={400} placeholder={ringkasanDari(isian.isi, 120) || 'Diambil dari paragraf pertama'} value={isian.ringkasan} {...salah('ringkasan')} onChange={e => ubah({ ringkasan: e.target.value })} />{keterangan('ringkasan')}</label>
            <label className="block space-y-1.5"><span className={kelasLabel}>Penulis (boleh kosong)</span>
              <input className={kelasField(bidang.penulis)} maxLength={80} value={isian.penulis} {...salah('penulis')} onChange={e => ubah({ penulis: e.target.value })} />{keterangan('penulis')}</label>
          </Kartu>
          {baris && (
            <Kartu className="space-y-2 p-4 md:p-5">
              {terbit ? (
                <>
                  {tautan && <a href={tautan} target="_blank" rel="noopener" className={`${kelasTombolLembut} w-full`}><ArrowSquareOut size={18} weight="bold" aria-hidden="true" />Lihat di situs</a>}
                  <TombolLembut className="w-full" disabled={!!sibuk} onClick={() => setLembar('terbit')}>Ubah tanggal</TombolLembut>
                  <TombolLembut className="w-full" disabled={!!sibuk} onClick={tarik}>{sibuk === 'tarik' ? 'Menarik…' : 'Tarik dari situs'}</TombolLembut>
                </>
              ) : yakinHapus ? (
                <>
                  <p className="text-sm text-bq-tinta">Tulisan dan fotonya akan hilang untuk selamanya.</p>
                  <div className="flex gap-2">
                    <TombolLembut className="flex-1 border-rose-300 text-rose-700 hover:border-rose-500 hover:text-rose-700 dark:text-rose-300" disabled={!!sibuk} onClick={hapus}>{sibuk === 'hapus' ? 'Menghapus…' : 'Ya, hapus'}</TombolLembut>
                    <TombolLembut className="flex-1" onClick={() => setYakinHapus(false)}>Batal</TombolLembut>
                  </div>
                </>
              ) : <button type="button" onClick={() => setYakinHapus(true)} className="min-h-11 text-sm font-bold text-rose-700 hover:underline dark:text-rose-300">Hapus draf ini</button>}
            </Kartu>
          )}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-bq-garis bg-bq-surface/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:sticky lg:-mx-2 lg:bg-bq-bg/95 lg:px-2 lg:pb-3">
        <p className="hidden min-w-0 flex-1 truncate text-sm text-bq-redup sm:block" role="status">{sibuk === 'simpan' ? 'Menyimpan…' : berubah ? 'Ada perubahan yang belum disimpan' : baris ? 'Semua perubahan tersimpan' : ''}</p>
        <TombolIkon ikon={Eye} label="Pratinjau" onClick={pratinjau} className="sm:hidden" />
        <TombolLembut ikon={Eye} onClick={pratinjau} className="hidden sm:inline-flex">Pratinjau</TombolLembut>
        {terbit
          ? <TombolUtama onClick={simpan} disabled={!!sibuk || !berubah} className="flex-1 sm:flex-none">{sibuk === 'simpan' ? 'Menyimpan…' : 'Simpan perubahan'}</TombolUtama>
          : (
            <>
              <TombolLembut onClick={simpan} disabled={!!sibuk || !berubah} className="flex-1 px-3 sm:flex-none sm:px-4">{sibuk === 'simpan' ? 'Menyimpan…' : 'Simpan draf'}</TombolLembut>
              <TombolUtama ikon={PaperPlaneTilt} onClick={() => { setGalat(null); setLembar('terbit'); }} disabled={!!sibuk} className="flex-1 px-3 sm:flex-none sm:px-4">Terbitkan</TombolUtama>
            </>
          )}
      </div>

      {lembar === 'terbit' && <LembarTerbit awal={{ izinSantri: baris?.izinSantri ?? null, terbitPada: baris?.terbitPada ?? null }} sibuk={sibuk === 'simpan' || sibuk === 'terbit'} galat={galat} onTutup={() => setLembar(null)} onTerbit={terbitkan} />}
      {lembar === 'pratinjau' && <PratinjauKabar onTutup={() => setLembar(null)} />}
    </div>
  );
}
