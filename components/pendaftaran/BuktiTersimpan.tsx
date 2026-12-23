'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { X } from '@phosphor-icons/react';
import { bacaBukti, lupakanBukti, type BuktiTersimpan as Bukti } from '@/lib/pendaftaran/bukti-tersimpan';

/** "Pernah mendaftar dari perangkat ini": jalan kembali ke tanda bukti. */
export function BuktiTersimpan({ className }: { className?: string }) {
  const [daftar, setDaftar] = useState<Bukti[]>([]);
  useEffect(() => { setDaftar(bacaBukti()); }, []);
  if (daftar.length === 0) return null;
  return (
    <section aria-label="Pendaftaran dari perangkat ini" className={className}>
      <h2 className="text-sm font-bold">Pernah mendaftar dari perangkat ini</h2>
      <ul className="mt-2 space-y-2">
        {daftar.map(b => (
          <li key={b.nomor} className="flex items-center gap-1 rounded-2xl border border-bq-garis bg-bq-surface pl-4 pr-1">
            <Link href={`/pendaftaranbq/${b.token}`} className="min-w-0 flex-1 py-3 text-sm hover:underline">
              <span className="block truncate font-bold">{b.nama}</span>
              <span className="block text-xs text-bq-redup">Buka tanda bukti {b.nomor}</span>
            </Link>
            <button type="button" aria-label={`Hapus ${b.nama} dari daftar ini`} title="Hapus dari daftar ini"
              onClick={() => { lupakanBukti(b.nomor); setDaftar(bacaBukti()); }}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-bq-redup hover:text-bq-tinta">
              <X size={16} weight="bold" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
