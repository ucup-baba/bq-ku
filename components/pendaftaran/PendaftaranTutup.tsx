import { WhatsappLogo } from '@phosphor-icons/react/dist/ssr';
import { tahunAjaran, type PengaturanPendaftaran } from '@/lib/pendaftaran/status';
import { BingkaiPublik, kelasKertas, Stempel } from './Bingkai';
import { BuktiTersimpan } from './BuktiTersimpan';

/** Isian formulir yang di sini hanya digambar sebagai kertas kosong. */
const ISIAN = ['Nama lengkap calon santri', 'Tempat dan tanggal lahir', 'Nama orang tua atau wali', 'Nomor WhatsApp wali', 'Alamat rumah'];

/** Halaman publik saat pendaftaran belum dibuka atau sudah ditutup panitia. */
export function PendaftaranTutup({ p }: { p: PengaturanPendaftaran }) {
  return (
    <BingkaiPublik>
      <div className="grid flex-1 items-center gap-12 py-10 md:grid-cols-[1.1fr_1fr] md:gap-16 md:py-0">
        <section aria-labelledby="judul-pendaftaran" className="max-w-xl">
          <h1 id="judul-pendaftaran" className="text-[2.5rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl">Pendaftaran santri baru</h1>
          <p className="mt-5 text-lg leading-relaxed text-bq-tinta/85">
            Pendaftaran tahun ajaran {tahunAjaran(p.tahunMasuk)} sedang tidak dibuka. Formulirnya akan muncul di halaman ini begitu panitia membukanya.
          </p>
          {p.kontakWa ? (
            <a href={`https://wa.me/${p.kontakWa}`} target="_blank" rel="noopener noreferrer"
              className="tekan mt-6 inline-flex h-12 items-center gap-2 rounded-2xl border border-bq-garis bg-bq-surface px-5 font-bold hover:border-bq-hijau">
              <WhatsappLogo size={22} weight="fill" className="text-bq-hijau" aria-hidden="true" /> Tanya panitia lewat WhatsApp
            </a>
          ) : (
            <p className="mt-4 leading-relaxed text-bq-redup">Untuk informasi pendaftaran, tanyakan langsung kepada pengurus Baitul Qowwam.</p>
          )}
          <BuktiTersimpan className="mt-8" />
        </section>

        <figure aria-hidden="true" className="relative mx-auto w-full max-w-[22rem] md:max-w-sm">
          <div className={`-rotate-2 p-6 sm:p-7 ${kelasKertas}`}>
            <p className="text-sm font-extrabold">Formulir pendaftaran santri baru</p>
            <p className="mt-0.5 text-xs text-bq-redup">Tahun ajaran {tahunAjaran(p.tahunMasuk)}</p>
            <ul className="mt-6 space-y-5 opacity-60">
              {ISIAN.map(isian => (
                <li key={isian}>
                  <span className="block text-xs font-semibold text-bq-redup">{isian}</span>
                  <span className="mt-2 block h-px border-b border-dashed border-bq-tinta/25" />
                </li>
              ))}
            </ul>
            <div className="mt-7 h-10 rounded-lg bg-bq-garis/70" />
          </div>
          <Stempel teks="Belum dibuka" warna="jingga" className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2" />
        </figure>
      </div>
    </BingkaiPublik>
  );
}
