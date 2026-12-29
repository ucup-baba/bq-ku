import { twMerge } from 'tailwind-merge';

/** Kerangka halaman publik pendaftaran: nama lembaga di atas, tanpa navigasi aplikasi. */
export function BingkaiPublik({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <main className="min-h-dvh bg-bq-bg text-bq-tinta">
      <div className={twMerge('mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-4 py-5 sm:px-8 sm:py-8', className)}>
        <header className="flex items-center gap-3 print:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/logo-bq.webp" alt="" width={34} height={34} className="h-[34px] w-[34px] dark:rounded-xl dark:bg-white dark:p-0.5" />
          <p className="text-sm font-extrabold">Baitul Qowwam</p>
        </header>
        {children}
      </div>
    </main>
  );
}

/** Lembar kertas formulir; sudutnya sengaja lebih tajam daripada kartu di dalam aplikasi. */
export const kelasKertas = 'rounded-md border border-bq-garis bg-bq-surface shadow-angkat';

const WARNA = {
  hijau: 'border-bq-hijau text-bq-hijau', jingga: 'border-bq-jingga text-bq-jingga', biru: 'border-bq-biru text-bq-biru', abu: 'border-bq-redup text-bq-redup',
};

/** Cap yang ditekan sekali ke kertas saat halaman dibuka. */
export function Stempel({ teks, warna, className }: { teks: string; warna: keyof typeof WARNA; className?: string }) {
  return (
    <div className={twMerge('stempel-masuk pointer-events-none', className)}>
      <div className={`inline-block -rotate-12 rounded-xl border-[3px] p-1 ${WARNA[warna]}`}>
        <div className="whitespace-nowrap rounded-lg border border-current px-4 py-1.5 text-center text-2xl font-extrabold tracking-tight">{teks}</div>
      </div>
    </div>
  );
}
