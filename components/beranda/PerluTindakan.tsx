'use client';
import { useAuth } from '@/components/auth/AuthProvider';
import { useNotifikasi } from '@/components/notifikasi/NotifikasiProvider';
import { BarisNotifikasi, SemuaBeres } from '@/components/notifikasi/BarisNotifikasi';
import { kelasKartu } from '@/components/ui/Kartu';

/** Tugas dari semua bagian dalam satu daftar; hilang sendiri begitu dikerjakan. */
export function PerluTindakan({ className }: { className?: string }) {
  const { rooms } = useAuth();
  const { daftar } = useNotifikasi();
  return (
    <section aria-labelledby="judul-tindakan" className={kelasKartu('biasa', `p-4 md:p-5 ${className ?? ''}`)}>
      <h2 id="judul-tindakan" className="text-sm font-extrabold text-bq-tinta">Perlu ditindaklanjuti</h2>
      {daftar === null ? (
        <div className="mt-3 space-y-3" aria-hidden="true">
          {[0, 1].map(i => <div key={i} className="h-12 animate-pulse rounded-2xl bg-slate-200/60 dark:bg-slate-800/60 motion-reduce:animate-none" />)}
        </div>
      ) : daftar.length === 0 ? <SemuaBeres className="mt-3" /> : (
        <ul className="-mx-2 mt-2 space-y-0.5">
          {daftar.map(n => (
            <li key={n.id}><BarisNotifikasi n={n} denganBagian={rooms.length > 1} className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800/60" /></li>
          ))}
        </ul>
      )}
    </section>
  );
}
