/** Halaman masuk & akun belum aktif: satu kolom tenang dengan logo, sama seperti halaman publik lain. */
export function BingkaiMasuk({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-bq-bg px-4 py-10 text-bq-tinta">
      <div className="w-full max-w-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" width={48} height={48} className="h-12 w-12 rounded-xl shadow-angkat" />
        <h1 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight">{judul}</h1>
        {children}
      </div>
    </main>
  );
}
