import type { Metadata } from 'next';
import Link from 'next/link';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { ambilPengaturan, calonDariToken, type CalonWali } from '@/lib/db/pendaftaran-repo';
import { ambilWawancaraKeluarga, WawancaraBelumSiapError, type WawancaraKeluarga } from '@/lib/db/wawancara-repo';
import { susunBerkasCalon } from '@/lib/pendaftaran/berkas';
import { tahunAjaran, waktuDaftarUlang, tanggalWib, type StatusPendaftaran } from '@/lib/pendaftaran/status';
import { statusBerkas } from '@/lib/santri/ringkasan';
import { bolehMengisi, labelJadwal, timWawancara } from '@/lib/wawancara/jadwal';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { kelasTombolUtama } from '@/components/ui/Tombol';
import { AksiBukti } from '@/components/pendaftaran/AksiBukti';
import { BerkasSusulan } from '@/components/pendaftaran/BerkasSusulan';
import { BingkaiPublik, kelasKertas, Stempel } from '@/components/pendaftaran/Bingkai';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Tanda bukti pendaftaran — Baitul Qowwam',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

const CAP: Record<StatusPendaftaran, { teks: string; warna: 'biru' | 'hijau' | 'abu'; judul: string; ket: string }> = {
  CALON: { teks: 'Calon santri', warna: 'biru', judul: 'Pendaftaran sudah masuk', ket: 'Panitia akan memeriksa data dan berkasnya. Status terbaru selalu tampil di halaman ini.' },
  DITERIMA: { teks: 'Diterima', warna: 'hijau', judul: 'Alhamdulillah, diterima sebagai santri', ket: 'Panitia akan memberi tahu langkah berikutnya lewat WhatsApp.' },
  DITOLAK: { teks: 'Belum diterima', warna: 'abu', judul: 'Pendaftaran belum dapat diterima', ket: 'Untuk penjelasan lebih lanjut, silakan hubungi panitia.' },
};

function TautanTidakBerlaku() {
  return (
    <BingkaiPublik>
      <div className="flex flex-1 flex-col items-start justify-center py-16">
        <h1 className="text-3xl font-extrabold tracking-tight">Tautan ini tidak berlaku</h1>
        <p className="mt-3 max-w-md text-bq-redup">Tautannya mungkin tidak tersalin utuh atau sudah habis masa berlakunya. Minta tautan baru ke panitia dengan menyebutkan nomor pendaftaran.</p>
        <Link href="/pendaftaranbq" className="mt-6 inline-flex h-11 items-center rounded-2xl border border-bq-garis bg-bq-surface px-5 text-sm font-bold hover:border-bq-biru">Ke halaman pendaftaran</Link>
      </div>
    </BingkaiPublik>
  );
}

/** Jalan ke formulir dan jadwal wawancara. */
function BagianWawancara({ w, token }: { w: WawancaraKeluarga | null; token: string }) {
  const lengkap = !!w?.ortuDikirimAt && !!w.anakDikirimAt;
  return (
    <section aria-labelledby="judul-wawancara" className="border-y border-bq-garis py-5">
      <h2 id="judul-wawancara" className="text-lg font-extrabold">Wawancara</h2>
      {w?.jadwalAt && !w.selesaiAt && <p className="mt-1 font-bold">{labelJadwal(w.jadwalAt)}, {w.tempat}{timWawancara(w) && `, bersama ${timWawancara(w)}`}</p>}
      <p className="mt-1 text-bq-redup">{w?.selesaiAt ? 'Sudah selesai. Panitia akan mengabarkan hasilnya.'
        : lengkap ? `Formulirnya sudah lengkap.${w?.jadwalAt ? '' : ' Jadwalnya akan dikabarkan panitia lewat WhatsApp.'}`
          : 'Langkah berikutnya: isi formulir wawancara. Ada bagian orang tua dan bagian calon santri.'}</p>
      {!w?.selesaiAt && <Link href={`/pendaftaranbq/${token}/wawancara`} className={lengkap ? 'mt-1 inline-flex min-h-11 items-center font-bold text-bq-biru underline' : `${kelasTombolUtama} mt-4`}>{lengkap ? 'Lihat halaman wawancara' : 'Isi formulir wawancara'}</Link>}
    </section>
  );
}

function Bukti({ c, token, gagal, kontakWa, wawancara, daftarUlang }: { c: CalonWali; token: string; gagal: number; kontakWa: string | null; wawancara: WawancaraKeluarga | null | undefined; daftarUlang: string | null }) {
  const cap = CAP[c.statusPendaftaran];
  const s = statusBerkas(c.documents);
  const nomor = c.nomorPendaftaran ?? '';
  const rincian: [string, string][] = [
    ['Nama', c.namaLengkap], ['Tujuan', `${c.jenjang} kelas ${c.kelas}`],
    ['Tahun ajaran', c.tahunMasuk ? tahunAjaran(c.tahunMasuk) : '-'], ['Tanggal daftar', tanggalWib(c.tanggalDaftar)],
  ];
  return (
    <BingkaiPublik className="max-w-4xl">
      <div className="grid gap-8 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-12 md:py-12">
        <div className="space-y-5">
          <section aria-label="Tanda bukti" className={`relative overflow-hidden p-6 sm:p-7 ${kelasKertas}`}>
            <p className="text-sm font-bold text-bq-redup">Tanda bukti pendaftaran</p>
            <p className="mt-1 text-3xl font-extrabold tabular-nums tracking-tight">{nomor}</p>
            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-dashed border-bq-tinta/25 pt-5">
              {rincian.map(([l, v], i) => <div key={l} className={i === 0 || i === 3 ? 'col-span-2' : ''}><dt className="text-sm text-bq-redup">{l}</dt><dd className="font-bold">{v}</dd></div>)}
            </dl>
            <Stempel teks={cap.teks} warna={cap.warna} className="mt-4 flex justify-end pr-1 pt-3" />
          </section>
          <div className="print:hidden"><AksiBukti nama={c.namaLengkap} nomor={nomor} /></div>
          <p className="text-sm text-bq-redup print:hidden">Simpan tautan halaman ini. Siapa pun yang memegangnya bisa melihat status dan mengirim berkas pendaftaran ini.</p>
        </div>

        <div className="space-y-6 print:hidden">
          <div>
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{cap.judul}</h1>
            <p className="mt-2 text-bq-redup">{c.statusPendaftaran === 'DITERIMA' && daftarUlang ? `Langkah berikutnya daftar ulang, ${daftarUlang}. Datanglah bersama calon santri dan bawa berkas asli.` : cap.ket}</p>
            {kontakWa && (
              <a href={`https://wa.me/${kontakWa}?text=${encodeURIComponent(`Assalamu'alaikum, saya ingin bertanya tentang pendaftaran ${c.namaLengkap} (${nomor}).`)}`}
                target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center font-bold text-bq-biru underline">Hubungi panitia lewat WhatsApp</a>
            )}
          </div>
          {gagal > 0 && c.statusPendaftaran === 'CALON' && !s.lengkap && (
            <PesanGalat pesan={`${gagal} berkas gagal terkirim, tetapi data pendaftaran sudah aman tersimpan. Unggah lagi berkasnya di bawah.`} />
          )}
          {wawancara !== undefined && <BagianWawancara w={wawancara} token={token} />}
          <section aria-labelledby="judul-berkas">
            <h2 id="judul-berkas" className="text-lg font-extrabold">Berkas</h2>
            <p className="mb-3 text-bq-redup">{s.kurang.length === 0 ? 'Semua berkas yang diperlukan sudah terkirim.' : `${s.ada} dari ${s.total} berkas yang diperlukan sudah terkirim.${c.statusPendaftaran === 'DITOLAK' ? '' : ' Sisanya boleh disusulkan di sini.'}`}</p>
            <BerkasSusulan berkas={susunBerkasCalon(c.documents, !!c.fotoFormalPath)} token={token} status={c.statusPendaftaran} />
          </section>
        </div>
      </div>
    </BingkaiPublik>
  );
}

/** Tanda bukti calon santri untuk wali (tanpa akun): nomor, status, dan unggah berkas susulan. */
export default async function HalamanBukti({ params, searchParams }: {
  params: Promise<{ token: string }>; searchParams: Promise<{ gagal?: string }>;
}) {
  const { token } = await params;
  const admin = createAdminSupabase();
  const [calon, pengaturan] = await Promise.all([calonDariToken(admin, token), ambilPengaturan(admin)]);
  if (!calon) return <TautanTidakBerlaku />;
  // undefined = tidak ditampilkan: sudah diputuskan, atau migrasi wawancara belum dijalankan.
  const wawancara = bolehMengisi(calon.statusPendaftaran)
    ? await ambilWawancaraKeluarga(admin, calon.id).catch(e => { if (e instanceof WawancaraBelumSiapError) return undefined; throw e; })
    : undefined;
  return <Bukti c={calon} token={token} gagal={Number((await searchParams).gagal) || 0} kontakWa={pengaturan.kontakWa} wawancara={wawancara} daftarUlang={waktuDaftarUlang(pengaturan)} />;
}
