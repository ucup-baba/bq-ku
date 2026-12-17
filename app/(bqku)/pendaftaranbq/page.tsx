import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pendaftaran Santri Baru — Baitul Qowwam',
  description: 'Pendaftaran santri baru Panti Asuhan Baitul Qowwam. Halaman ini sedang dalam perbaikan.',
};

/** Isian yang nanti ada di formulir; di sini hanya digambar sebagai kertas kosong. */
const ISIAN = ['Nama lengkap calon santri', 'Tempat dan tanggal lahir', 'Nama orang tua atau wali', 'Nomor WhatsApp wali', 'Alamat rumah'];

/** Landing page publik pendaftaran santri (tanpa login). Saat ini berstatus maintenance. */
export default function HalamanPendaftaran() {
  return (
    <main className="min-h-dvh bg-bq-bg text-bq-tinta">
      <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-5 py-6 sm:px-8 sm:py-10">
        <header className="flex items-center gap-3">
          <img src="/icons/icon-192.png" alt="" width={40} height={40} className="h-10 w-10 rounded-xl" />
          <p className="text-sm font-extrabold">Panti Asuhan Baitul Qowwam</p>
        </header>

        <div className="grid flex-1 items-center gap-12 py-10 md:grid-cols-[1.1fr_1fr] md:gap-16 md:py-0">
          <section aria-labelledby="judul-pendaftaran" className="max-w-xl">
            <p role="status" className="inline-flex items-center gap-2 rounded-full border border-bq-jingga/30 bg-bq-jingga/10 px-3 py-1 text-sm font-bold text-bq-jingga">
              <span aria-hidden="true" className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-bq-jingga opacity-60 motion-safe:animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-bq-jingga" />
              </span>
              Sedang maintenance
            </p>
            <h1 id="judul-pendaftaran" className="mt-5 text-[2.5rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
              Pendaftaran santri baru
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-bq-tinta/85">
              Halaman pendaftaran sedang dalam perbaikan, jadi formulir belum bisa diisi untuk sementara. Silakan kembali lagi nanti.
            </p>
            <p className="mt-4 leading-relaxed text-bq-redup">
              Butuh informasi pendaftaran sekarang? Tanyakan langsung kepada pengurus Panti Asuhan Baitul Qowwam.
            </p>
          </section>

          <figure aria-hidden="true" className="relative mx-auto w-full max-w-[22rem] md:max-w-sm">
            <div className="-rotate-2 rounded-md border border-bq-garis bg-bq-surface p-6 shadow-angkat sm:p-7">
              <p className="text-sm font-extrabold">Formulir pendaftaran santri baru</p>
              <p className="mt-0.5 text-xs text-bq-redup">Panti Asuhan Baitul Qowwam</p>
              <ul className="mt-6 space-y-5 opacity-60">
                {ISIAN.map((isian) => (
                  <li key={isian}>
                    <span className="block text-[11px] font-semibold text-bq-redup">{isian}</span>
                    <span className="mt-2 block h-px border-b border-dashed border-bq-tinta/25" />
                  </li>
                ))}
              </ul>
              <div className="mt-7 h-10 rounded-lg bg-bq-garis/70" />
            </div>

            <div className="stempel-masuk pointer-events-none absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2">
              <div className="-rotate-12 rounded-xl border-[3px] border-bq-jingga p-1 text-bq-jingga">
                <div className="whitespace-nowrap rounded-lg border border-bq-jingga px-4 py-2 text-center text-2xl font-extrabold tracking-tight">
                  Dalam perbaikan
                </div>
              </div>
            </div>

            <figcaption className="mt-5 rotate-1 text-center font-handwriting text-2xl text-bq-hijau">
              insya Allah segera dibuka
            </figcaption>
          </figure>
        </div>
      </div>
    </main>
  );
}
