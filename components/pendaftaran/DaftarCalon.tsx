'use client';
import { useDeferredValue, useMemo, useState } from 'react';
import Link from 'next/link';
import { MagnifyingGlass } from '@phosphor-icons/react';
import { twMerge } from 'tailwind-merge';
import { BadgeBerkas } from '@/components/santri/BadgeBerkas';
import { ChipPilihan } from '@/components/ui/ChipPilihan';
import { InisialUbin } from '@/components/ui/InisialUbin';
import { kelasKartu } from '@/components/ui/Kartu';
import { kelasInput } from '@/components/ui/kelas';
import type { CalonRingkas } from '@/lib/db/pendaftaran-repo';
import { keadaanWawancara, type RingkasWawancara } from '@/lib/wawancara/jadwal';
import { LABEL_STATUS, tanggalWib, type StatusPendaftaran } from '@/lib/pendaftaran/status';

const STATUS: StatusPendaftaran[] = ['CALON', 'DITERIMA', 'DITOLAK'];
const KOSONG: Record<StatusPendaftaran, string> = {
  CALON: 'Belum ada calon yang menunggu keputusan.',
  DITERIMA: 'Belum ada calon yang diterima.',
  DITOLAK: 'Tidak ada calon yang ditolak.',
};

/** Daftar pendaftar per status, terbaru dulu. */
export function DaftarCalon({ daftar, wawancara = [] }: { daftar: CalonRingkas[]; wawancara?: RingkasWawancara[] }) {
  const perCalon = useMemo(() => new Map(wawancara.map(w => [w.santriId, w])), [wawancara]);
  const [status, setStatus] = useState<StatusPendaftaran>('CALON');
  const [cari, setCari] = useState('');
  const q = useDeferredValue(cari.trim().toLowerCase());
  const cocok = useMemo(() => daftar.filter(c => !q
    || [c.namaLengkap, c.nomorPendaftaran, c.asalSekolahSebelumnya, c.kontakWali, perCalon.get(c.id)?.pengurus, perCalon.get(c.id)?.petugas].some(v => v?.toLowerCase().includes(q))), [daftar, q, perCalon]);
  const tampil = cocok.filter(c => c.statusPendaftaran === status);

  return (
    <section aria-label="Daftar pendaftar" className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <ChipPilihan<StatusPendaftaran> label="Saring status" nilai={status} onPilih={setStatus} className="self-start"
          opsi={STATUS.map(s => ({ value: s, label: LABEL_STATUS[s], jumlah: cocok.filter(c => c.statusPendaftaran === s).length }))} />
        <div className="relative sm:w-72">
          <MagnifyingGlass size={18} weight="bold" aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-bq-redup" />
          <input type="search" value={cari} onChange={e => setCari(e.target.value)} placeholder="Cari nama, nomor, pengurus" aria-label="Cari pendaftar" className={twMerge(kelasInput, 'pl-11')} />
        </div>
      </div>
      {tampil.length === 0 ? (
        <p className={kelasKartu('biasa', 'p-6 text-sm text-bq-redup')}>{q ? `Tidak ada pendaftar berstatus ${LABEL_STATUS[status].toLowerCase()} yang cocok dengan "${cari.trim()}".` : KOSONG[status]}</p>
      ) : (
        <ul className={kelasKartu('biasa', 'divide-y divide-bq-garis overflow-hidden')}>
          {tampil.map((c, i) => (
            <li key={c.id}>
              <Link href={`/pendaftaran/${c.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-bq-biru dark:hover:bg-slate-800/60">
                <InisialUbin nama={c.namaLengkap} indeks={i} />
                <span className="grid min-w-0 flex-1 gap-x-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">{c.namaLengkap}</span>
                    <span className="block truncate text-xs tabular-nums text-bq-redup">{c.nomorPendaftaran}</span>
                  </span>
                  <span className="min-w-0 text-xs text-bq-redup lg:text-sm lg:text-bq-tinta">
                    <span className="block truncate">{c.jenjang} kelas {c.kelas}<span className="hidden lg:inline">{c.asalSekolahSebelumnya ? `, dari ${c.asalSekolahSebelumnya}` : ''}</span></span>
                    {status === 'CALON' && <span className={`block truncate lg:text-xs ${perCalon.get(c.id)?.jadwalAt ? 'font-semibold text-bq-tinta' : 'text-bq-redup'}`}>{keadaanWawancara(perCalon.get(c.id))}</span>}
                  </span>
                  <span className="hidden truncate text-sm text-bq-redup lg:block">{tanggalWib(c.tanggalDaftar)}</span>
                </span>
                <BadgeBerkas docs={c.documents} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
