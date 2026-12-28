import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { calonDariToken } from '@/lib/db/pendaftaran-repo';
import { ambilWawancaraKeluarga, konteksCalon, tatibUntuk, WawancaraBelumSiapError } from '@/lib/db/wawancara-repo';
import { bolehMengisi } from '@/lib/wawancara/jadwal';
import { BingkaiPublik } from '@/components/pendaftaran/Bingkai';
import { FormWawancara } from '@/components/wawancara/FormWawancara';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Formulir wawancara — Baitul Qowwam', robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default async function HalamanFormulirWawancara({ params }: { params: Promise<{ token: string; bagian: string }> }) {
  const { token, bagian } = await params;
  if (bagian !== 'ortu' && bagian !== 'anak') notFound();
  const admin = createAdminSupabase();
  const c = await calonDariToken(admin, token);
  const kembali = `/pendaftaranbq/${token}/wawancara`;
  if (!c || !bolehMengisi(c.statusPendaftaran)) redirect(`/pendaftaranbq/${token}`);
  const w = await ambilWawancaraKeluarga(admin, c.id).catch(e => { if (e instanceof WawancaraBelumSiapError) return undefined; throw e; });
  if (w === undefined) redirect(`/pendaftaranbq/${token}`);
  if (w?.selesaiAt || (bagian === 'ortu' ? w?.ortuDikirimAt : w?.anakDikirimAt)) redirect(kembali);
  const k = await konteksCalon(admin, c.id);
  const tatib = await tatibUntuk(admin, w?.tatibId, k.jenisKelamin);
  const ortu = bagian === 'ortu';
  return (
    <BingkaiPublik>
      <Link href={kembali} className="-ml-1 mt-4 inline-flex min-h-11 w-fit items-center gap-2 rounded-lg px-1 text-sm font-bold text-bq-redup hover:text-bq-tinta focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru lg:mx-auto lg:w-full lg:max-w-2xl"><ArrowLeft size={18} weight="bold" aria-hidden="true" /> Wawancara</Link>
      {/* Hanya data pendaftaran yang dipakai bagian ini yang dikirim ke browser. */}
      <FormWawancara token={token} bagian={bagian} nomor={c.nomorPendaftaran ?? c.id} tatib={tatib} konteks={{
        jenjang: k.jenjang, kelas: k.kelas, statusSosial: ortu ? k.statusSosial : null,
        pekerjaanOrtu: ortu ? k.pekerjaanOrtu : null, riwayatTahfidz: ortu ? null : k.riwayatTahfidz,
      }} />
    </BingkaiPublik>
  );
}
