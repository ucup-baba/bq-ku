'use client';
import { useState } from 'react';
import Link from 'next/link';
import { CaretRight, CheckCircle } from '@phosphor-icons/react';
import { IkonUbin } from '@/components/ui/IkonUbin';
import { InisialUbin } from '@/components/ui/InisialUbin';
import { kelasKartu } from '@/components/ui/Kartu';
import { statusBerkas, type DokRingkas } from '@/lib/santri/ringkasan';
import { TombolPengingatWa } from '../TombolPengingatWa';

type SantriPerlu = { id: string; namaLengkap: string; kontakWali?: string | null; documents?: DokRingkas[] };
const AWAL = 4;

/** Santri yang berkas wajibnya belum lengkap. Baris membuka tab berkasnya; ikon WhatsApp mengingatkan wali. */
export function PerluDilengkapi({ santri, bolehUbah = true, className }: { santri: SantriPerlu[]; bolehUbah?: boolean; className?: string }) {
  const [semua, setSemua] = useState(false);
  const tampil = semua ? santri : santri.slice(0, AWAL);
  return (
    <section aria-labelledby="judul-perlu-lengkap" className={kelasKartu('biasa', `p-4 md:p-5 ${className ?? ''}`)}>
      <h2 id="judul-perlu-lengkap" className="text-sm font-extrabold text-bq-tinta">
        Berkas santri belum lengkap {santri.length > 0 && <span className="text-bq-jingga">({santri.length})</span>}
      </h2>
      {santri.length === 0 ? (
        <div className="mt-3 flex items-center gap-3">
          <IkonUbin ikon={CheckCircle} warna="hijau" doodle="bintang" />
          <p className="text-sm text-bq-tinta">Semua berkas wajib sudah lengkap. Alhamdulillah!</p>
        </div>
      ) : (
        <>
          <ul className="-mx-2 mt-2 space-y-0.5">
            {tampil.map((s, i) => {
              const st = statusBerkas(s.documents);
              return (
                <li key={s.id} className="flex flex-wrap items-center rounded-2xl transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60">
                  <Link href={`/santri/${s.id}?tab=berkas`} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru">
                    <InisialUbin nama={s.namaLengkap} indeks={i} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-bq-tinta">{s.namaLengkap}</span>
                      {st.kurang.length > 0 && <span className="block text-xs leading-snug text-bq-redup">Kurang {st.kurang.join(', ')}</span>}
                      {st.perluPerbaikan.length > 0 && <span className="block text-xs leading-snug text-bq-jingga">Perlu perbaikan: {st.perluPerbaikan.join(', ')}</span>}
                    </span>
                    {!bolehUbah && <CaretRight size={16} weight="bold" className="shrink-0 text-bq-redup" aria-hidden="true" />}
                  </Link>
                  {bolehUbah && <TombolPengingatWa santriId={s.id} nama={s.namaLengkap} kontakWali={s.kontakWali} docs={s.documents} />}
                </li>
              );
            })}
          </ul>
          {santri.length > AWAL && (
            <button type="button" onClick={() => setSemua(v => !v)} aria-expanded={semua}
              className="mt-1 h-11 w-full rounded-xl text-sm font-bold text-bq-biru hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru dark:hover:bg-slate-800/60">
              {semua ? 'Tampilkan lebih sedikit' : `Tampilkan ${santri.length - AWAL} santri lainnya`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
