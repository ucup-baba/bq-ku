'use client';
import { useState } from 'react';
import { kelasKartu } from '@/components/ui/Kartu';
import { Saklar } from '@/components/ui/Saklar';
import { kirimApi, pesanGalat } from '@/components/pendaftaran/kirim';
import type { Santri } from '@/lib/db/santri-repo';
import type { IzinSantri } from '@/lib/db/santri-izin-repo';
import { formatDateIndonesian } from '@/lib/utils/formatters';

type Catatan = IzinSantri & { izinDiubahAt?: string | null };

/** Izin wali untuk website. Tidak tampil sebelum migrasi 0023 dijalankan. */
export function IzinPublikasi({ santri }: { santri: Santri }) {
  const [izin, setIzin] = useState<Catatan>({ izinNama: !!santri.izinNama, izinFoto: !!santri.izinFoto, izinDiubahAt: santri.izinDiubahAt });
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  if (santri.izinNama === undefined) return null;

  const ubah = async (p: Partial<IzinSantri>) => {
    setSibuk(true); setGalat(null);
    try { setIzin(await kirimApi<Catatan>(`/api/santri/${santri.id}/izin`, 'PATCH', p)); } catch (e) { setGalat(pesanGalat(e)); }
    setSibuk(false);
  };
  return (
    <section className={kelasKartu('biasa', 'p-4 sm:p-5')} aria-labelledby="izin-website">
      <h2 id="izin-website" className="text-base font-extrabold">Izin tampil di website</h2>
      <p className="mt-1 text-sm text-bq-redup">Nyalakan hanya kalau walinya sudah mengizinkan. Matikan lagi kapan saja walinya minta.</p>
      <div className="mt-2 divide-y divide-bq-garis">
        <Saklar className="flex w-full justify-between" label="Nama santri" nyala={izin.izinNama} onUbah={v => ubah({ izinNama: v })} />
        <Saklar className="flex w-full justify-between" label="Foto wajah santri" nyala={izin.izinFoto} onUbah={v => ubah({ izinFoto: v })} />
      </div>
      <p className="mt-2 text-xs text-bq-redup" role="status">{sibuk ? 'Menyimpan…' : izin.izinDiubahAt ? `Dicatat ${formatDateIndonesian(izin.izinDiubahAt.slice(0, 10))}` : 'Belum pernah dicatat'}</p>
      {!izin.izinFoto && <p className="text-xs text-bq-redup">Foto yang sudah tayang perlu disembunyikan lewat menu Website.</p>}
      {galat && <p role="alert" className="mt-2 text-sm font-semibold text-rose-600 dark:text-rose-400">{galat}</p>}
    </section>
  );
}
