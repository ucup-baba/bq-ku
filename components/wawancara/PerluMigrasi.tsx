import { kelasKartu } from '@/components/ui/Kartu';

export function PerluMigrasiWawancara() {
  return (
    <div className={kelasKartu('peringatan', 'p-5')}>
      <h2 className="font-extrabold">Database belum disiapkan</h2>
      <p className="mt-1 text-sm">Jalankan isi berkas <code className="font-bold">supabase/migrations/0024_wawancara.sql</code> di SQL Editor Supabase, lalu muat ulang halaman ini.</p>
    </div>
  );
}
