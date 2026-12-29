'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, CaretDown, Plus, Trash } from '@phosphor-icons/react';
import { twMerge } from 'tailwind-merge';
import { ChipPilihan } from '@/components/ui/ChipPilihan';
import { kelasKartu } from '@/components/ui/Kartu';
import { kelasField, kelasInput } from '@/components/ui/kelas';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { TombolIkon, TombolLembut, TombolUtama } from '@/components/ui/Tombol';
import { GalatKirim, kirimApi, pesanGalat } from '@/components/pendaftaran/kirim';
import { tanggalWib } from '@/lib/pendaftaran/status';
import { NAMA_KELOMPOK, type ButirTatib, type Kelompok, type Tatib } from '@/lib/wawancara/tatib';

type Isian = { id: string; judul: string; pasal: string; inti: string; lengkap: string; pokok: boolean };
const buka = (b: ButirTatib): Isian => ({ ...b, inti: b.inti.join('\n'), lengkap: b.lengkap.join('\n'), pokok: !!b.pokok });
const tutup = (b: Isian): ButirTatib => ({ ...b, inti: b.inti.split('\n'), lengkap: b.lengkap.split('\n') });
const kosong = (): Isian => ({ id: crypto.randomUUID().slice(0, 8), judul: '', pasal: '', inti: '', lengkap: '', pokok: false });
type Draf = { judul: string; butir: Isian[]; pada: string | null };
const muat = (k: Kelompok, t: Tatib | null): Draf => ({ judul: t?.judul ?? `Tata tertib santri ${NAMA_KELOMPOK[k].toLowerCase()}`, butir: t?.butir.map(buka) ?? [], pada: t?.createdAt ?? null });

function Butir({ b, i, jumlah, galat, awalBuka, onUbah, onGeser, onHapus }: {
  b: Isian; i: number; jumlah: number; galat: Record<string, string>; awalBuka: boolean; onUbah: (b: Isian) => void; onGeser: (arah: -1 | 1) => void; onHapus: () => void;
}) {
  const g = (n: string) => Object.entries(galat).find(([k]) => k === `butir.${i}.${n}` || k.startsWith(`butir.${i}.${n}.`))?.[1];
  const id = (n: string) => `tatib-${b.id}-${n}`;
  const teks = (n: 'inti' | 'lengkap', label: string, ket: string, baris: number) => (
    <div>
      <label htmlFor={id(n)} className="text-sm font-bold">{label}</label>
      <textarea id={id(n)} rows={baris} value={b[n]} onChange={e => onUbah({ ...b, [n]: e.target.value })} aria-describedby={`${id(n)}-ket`} className={`${kelasField(g(n))} mt-1.5`} />
      <p id={`${id(n)}-ket`} className={`mt-1 text-sm ${g(n) ? 'font-semibold text-rose-600 dark:text-rose-400' : 'text-bq-redup'}`}>{g(n) ?? ket}</p>
    </div>
  );
  return (
    <details open={awalBuka || !!g('judul') || !!g('inti') || !!g('lengkap') || undefined} className="group">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-bq-biru sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1"><span className="block truncate font-bold">{b.judul || 'Aturan baru'}</span>{b.pasal && <span className="block truncate text-xs text-bq-redup">{b.pasal}</span>}</span>
        {b.pokok && <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">Pokok</span>}
        <CaretDown size={18} weight="bold" aria-hidden="true" className="shrink-0 text-bq-redup transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-4 px-4 pb-5 sm:px-5">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div><label htmlFor={id('judul')} className="text-sm font-bold">Judul</label><input id={id('judul')} value={b.judul} maxLength={100} onChange={e => onUbah({ ...b, judul: e.target.value })} className={`${kelasField(g('judul'))} mt-1.5`} />
            {g('judul') && <p role="alert" className="mt-1 text-sm font-semibold text-rose-600 dark:text-rose-400">{g('judul')}</p>}</div>
          <div><label htmlFor={id('pasal')} className="text-sm font-bold">Pasal <span className="font-normal text-bq-redup">(boleh kosong)</span></label><input id={id('pasal')} value={b.pasal} maxLength={60} onChange={e => onUbah({ ...b, pasal: e.target.value })} className={twMerge(kelasInput, 'mt-1.5')} /></div>
        </div>
        <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
          <input type="checkbox" checked={b.pokok} onChange={e => onUbah({ ...b, pokok: e.target.checked })} className="mt-0.5 h-5 w-5 shrink-0 accent-bq-tombol" />
          <span><span className="block text-sm font-bold">Aturan pokok</span><span className="block text-sm text-bq-redup">Dijawab orang tua dan anak di formulir sebelum wawancara.</span></span>
        </label>
        {teks('inti', 'Yang paling penting', 'Satu aturan per baris. Ini yang langsung terbaca di formulir.', 4)}
        {teks('lengkap', 'Teks lengkap', 'Dibuka bila keluarga ingin membaca semuanya. Boleh kosong.', 6)}
        <div className="flex flex-wrap items-center gap-2">
          <TombolIkon ikon={ArrowUp} label={`Naikkan ${b.judul}`} disabled={i === 0} onClick={() => onGeser(-1)} />
          <TombolIkon ikon={ArrowDown} label={`Turunkan ${b.judul}`} disabled={i === jumlah - 1} onClick={() => onGeser(1)} />
          <TombolLembut ikon={Trash} onClick={onHapus} className="ml-auto text-rose-700 dark:text-rose-300">Hapus</TombolLembut>
        </div>
      </div>
    </details>
  );
}

/** Mengatur tata tertib yang dibaca keluarga, terpisah untuk putra dan putri. */
export function PengaturTatib({ awal }: { awal: Record<Kelompok, Tatib | null> }) {
  const router = useRouter();
  const [kelompok, setKelompok] = useState<Kelompok>('IKHWAN');
  const [draf, setDraf] = useState<Record<Kelompok, Draf>>({ IKHWAN: muat('IKHWAN', awal.IKHWAN), AKHWAT: muat('AKHWAT', awal.AKHWAT) });
  const [kotor, setKotor] = useState<Record<Kelompok, boolean>>({ IKHWAN: false, AKHWAT: false });
  const [baru, setBaru] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [sibuk, setSibuk] = useState(false);
  const [tersimpan, setTersimpan] = useState(false);
  const d = draf[kelompok];
  const pokok = d.butir.filter(b => b.pokok).length;

  const ubah = (baruDraf: Partial<Draf>) => { setDraf(x => ({ ...x, [kelompok]: { ...x[kelompok], ...baruDraf } })); setKotor(k => ({ ...k, [kelompok]: true })); setTersimpan(false); setFields({}); setGalat(null); };
  const geser = (i: number, arah: -1 | 1) => { const b = [...d.butir]; [b[i], b[i + arah]] = [b[i + arah], b[i]]; ubah({ butir: b }); };
  const tambah = () => { const b = kosong(); setBaru(b.id); ubah({ butir: [...d.butir, b] }); setTimeout(() => document.getElementById(`tatib-${b.id}-judul`)?.focus(), 0); };
  const simpan = async () => {
    if (sibuk) return;
    setSibuk(true); setGalat(null); setFields({});
    try {
      const t = await kirimApi<Tatib>('/api/pendaftaran/tatib', 'POST', { kelompok, judul: d.judul, butir: d.butir.map(tutup) });
      setDraf(x => ({ ...x, [kelompok]: muat(kelompok, t) }));
      setKotor(k => ({ ...k, [kelompok]: false }));
      setTersimpan(true); setBaru(null);
      router.refresh();
    } catch (e) {
      if (e instanceof GalatKirim) setFields(e.fields);
      setGalat((e instanceof GalatKirim && e.fields.butir) || pesanGalat(e));
    } finally { setSibuk(false); }
  };

  return (
    <div className="space-y-4">
      <ChipPilihan<Kelompok> label="Tata tertib untuk" nilai={kelompok} onPilih={k => { setKelompok(k); setGalat(null); setFields({}); setTersimpan(false); }}
        opsi={(['IKHWAN', 'AKHWAT'] as const).map(k => ({ value: k, label: `${NAMA_KELOMPOK[k]}${kotor[k] ? ' (belum disimpan)' : ''}` }))} />
      <p className="text-sm text-bq-redup">{d.pada ? `Terakhir diubah ${tanggalWib(d.pada)}. Keluarga yang sudah membaca versi sebelumnya tetap tercatat menyetujui versi itu.`
        : `Tata tertib ${NAMA_KELOMPOK[kelompok].toLowerCase()} belum diisi. Selama kosong, formulir memberi tahu keluarga bahwa aturannya dibacakan saat wawancara.`}</p>
      <form noValidate onSubmit={e => { e.preventDefault(); simpan(); }} className="space-y-4">
        <div><label htmlFor="tatib-judul" className="text-sm font-bold">Judul</label><input id="tatib-judul" value={d.judul} maxLength={150} onChange={e => ubah({ judul: e.target.value })} className={`${kelasField(fields.judul)} mt-1.5`} />
          {fields.judul && <p role="alert" className="mt-1 text-sm font-semibold text-rose-600 dark:text-rose-400">{fields.judul}</p>}</div>
        {d.butir.length > 0 && <p aria-live="polite" className="text-sm"><b>{pokok ? `${pokok} aturan pokok.` : 'Belum ada aturan pokok, jadi semuanya ditanyakan di formulir.'}</b> <span className="text-bq-redup">{pokok ? 'Hanya ini yang dijawab sebelum wawancara. Sisanya dibaca lengkap saat daftar ulang.' : 'Tandai sekitar 6 yang paling penting supaya formulirnya ringan.'}</span></p>}
        {d.butir.length > 0 && (
          <div className={kelasKartu('biasa', 'divide-y divide-bq-garis overflow-hidden')}>
            {d.butir.map((b, i) => <Butir key={b.id} b={b} i={i} jumlah={d.butir.length} galat={fields} awalBuka={b.id === baru} onGeser={a => geser(i, a)}
              onUbah={x => ubah({ butir: d.butir.map(y => (y.id === x.id ? x : y)) })} onHapus={() => ubah({ butir: d.butir.filter(y => y.id !== b.id) })} />)}
          </div>
        )}
        {galat && <PesanGalat pesan={galat} />}
        <div className="flex flex-wrap items-center gap-3">
          <TombolLembut ikon={Plus} onClick={tambah}>Tambah aturan</TombolLembut>
          <TombolUtama type="submit" aria-disabled={sibuk}>{sibuk ? 'Menyimpan…' : `Simpan tata tertib ${NAMA_KELOMPOK[kelompok].toLowerCase()}`}</TombolUtama>
          <p role="status" className="text-sm font-semibold text-bq-hijau">{tersimpan ? 'Tersimpan' : ''}</p>
        </div>
      </form>
    </div>
  );
}
