import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { calonDariToken } from '@/lib/db/pendaftaran-repo';
import { ambilWawancaraKeluarga, konteksCalon, WawancaraBelumSiapError } from '@/lib/db/wawancara-repo';
import { BERKAS_WAWANCARA, susunBerkasCalon } from '@/lib/pendaftaran/berkas';
import { tanggalWib } from '@/lib/pendaftaran/status';
import { bolehMengisi, labelJadwal, timWawancara } from '@/lib/wawancara/jadwal';
import { BerkasSusulan } from '@/components/pendaftaran/BerkasSusulan';
import { BingkaiPublik, kelasKertas } from '@/components/pendaftaran/Bingkai';
import { kelasTombolUtama } from '@/components/ui/Tombol';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Wawancara — Baitul Qowwam', robots: { index: false, follow: false }, referrer: 'no-referrer' };

/** Persiapan wawancara untuk keluarga: jadwal, dua bagian formulir, dan rapor. */
export default async function HalamanWawancaraKeluarga({ params, searchParams }: {
  params: Promise<{ token: string }>; searchParams: Promise<{ terkirim?: string }>;
}) {
  const { token } = await params;
  const admin = createAdminSupabase();
  const c = await calonDariToken(admin, token);
  const bukti = `/pendaftaranbq/${token}`;
  if (!c || !bolehMengisi(c.statusPendaftaran)) redirect(bukti);
  const w = await ambilWawancaraKeluarga(admin, c.id).catch(e => { if (e instanceof WawancaraBelumSiapError) return undefined; throw e; });
  if (w === undefined) redirect(bukti);
  const panggilan = (await konteksCalon(admin, c.id)).namaPanggilan || c.namaLengkap.split(' ')[0];

  const bagian = [
    { id: 'ortu', judul: 'Bagian orang tua atau wali', ket: 'Tentang anak, ekonomi keluarga, dan tata tertib', pada: w?.ortuDikirimAt },
    { id: 'anak', judul: `Bagian ${panggilan}`, ket: 'Diisi sendiri: sekolah, mengaji, soal mondok, dan tata tertib', pada: w?.anakDikirimAt },
  ];
  const semua = bagian.every(b => b.pada);
  const { terkirim } = await searchParams;
  const baru = bagian.find(b => b.id === terkirim && b.pada);
  return (
    <BingkaiPublik className="max-w-2xl">
      <div className="space-y-6 py-6 sm:py-8">
        <Link href={bukti} className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-bold text-bq-redup hover:text-bq-tinta focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru"><ArrowLeft size={18} weight="bold" aria-hidden="true" /> Tanda bukti</Link>
        <div>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight">Wawancara {panggilan}</h1>
          <p className="mt-2 text-bq-redup">{w?.selesaiAt ? 'Wawancara sudah selesai. Panitia akan mengabarkan hasilnya.'
            : semua ? 'Formulirnya sudah lengkap. Saat wawancara, kita mengobrol dari jawaban ini.'
              : 'Isi formulirnya dulu supaya saat bertemu tinggal mengobrol. Masing-masing sekitar 10 menit dan boleh dicicil di HP yang sama.'}</p>
        </div>
        {baru && <p role="status" className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-100"><CheckCircle size={20} weight="fill" aria-hidden="true" className="shrink-0" /> {baru.judul} sudah terkirim. Terima kasih.</p>}

        <section aria-labelledby="judul-jadwal" className={`p-5 sm:p-6 ${kelasKertas}`}>
          <h2 id="judul-jadwal" className="text-sm font-bold text-bq-redup">Jadwal wawancara</h2>
          {w?.jadwalAt
            ? <><p className="mt-1 text-xl font-extrabold leading-snug">{labelJadwal(w.jadwalAt)}</p><p className="mt-1">{w.tempat}</p>{timWawancara(w) && <p>Bersama {timWawancara(w)}</p>}</>
            : <p className="mt-1 font-semibold">Belum dijadwalkan. Panitia akan mengabari lewat WhatsApp.</p>}
        </section>

        <section aria-labelledby="judul-formulir">
          <h2 id="judul-formulir" className="text-lg font-extrabold">Formulir</h2>
          <ul className="mt-2 divide-y divide-bq-garis border-y border-bq-garis">
            {bagian.map(b => (
              <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="font-bold">{b.judul}</p>
                  <p className="text-sm text-bq-redup">{b.ket}</p>
                </div>
                {b.pada
                  ? <p className="inline-flex items-center gap-1.5 text-sm font-bold text-bq-hijau"><CheckCircle size={20} weight="fill" aria-hidden="true" /> Terkirim {tanggalWib(b.pada)}</p>
                  : !w?.selesaiAt && <Link href={`${bukti}/wawancara/${b.id}`} className={kelasTombolUtama}>Isi formulir<span className="sr-only"> {b.judul}</span></Link>}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-bq-redup">Jawaban hanya dibaca panitia dan tidak ditampilkan lagi di halaman ini. Jawaban calon yang tidak diterima dihapus setelah satu tahun.</p>
        </section>

        <section aria-labelledby="judul-rapor">
          <h2 id="judul-rapor" className="text-lg font-extrabold">Foto rapor</h2>
          <p className="mb-3 text-bq-redup">Halaman nilai dari dua semester terakhir. Boleh menyusul, atau bawa aslinya saat wawancara.</p>
          <BerkasSusulan berkas={susunBerkasCalon(c.documents, false, BERKAS_WAWANCARA)} token={token} status={c.statusPendaftaran} />
        </section>
      </div>
    </BingkaiPublik>
  );
}
