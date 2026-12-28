import { notFound, redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { canEditSantri } from '@/lib/auth/roles';
import { getSantriById } from '@/lib/db/santri-repo';
import { ambilWawancara, tatibUntuk, WawancaraBelumSiapError } from '@/lib/db/wawancara-repo';
import { BERKAS_WAWANCARA } from '@/lib/pendaftaran/berkas';
import { createServerSupabase } from '@/lib/supabase/server';
import { labelJadwal } from '@/lib/wawancara/jadwal';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { PerluMigrasiWawancara } from '@/components/wawancara/PerluMigrasi';
import { RuangWawancara } from '@/components/wawancara/RuangWawancara';

export const metadata = { title: 'Wawancara calon santri — BQ-ku' };
export const revalidate = 0;

export default async function HalamanWawancara({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || !canEditSantri(user.roles)) redirect('/');
  const { id } = await params;
  const supabase = await createServerSupabase();
  const s = await getSantriById(supabase, id);
  if (!s) notFound();
  if (!s.nomorPendaftaran) redirect(`/santri/${id}`);
  const kepala = (sub?: string) => (
    <KepalaHalaman judul={`Wawancara ${s.namaLengkap}`} subTampilDiHp sub={[`${s.jenjang} kelas ${s.kelas}`, sub].filter(Boolean).join(', ')} kembali={{ href: `/pendaftaran/${id}`, label: 'Kembali ke data calon' }} />
  );
  try {
    const w = await ambilWawancara(supabase, id);
    const kelompok = s.jenisKelamin === 'AKHWAT' ? 'AKHWAT' : 'IKHWAN';
    const tatib = await tatibUntuk(supabase, w?.tatibId, kelompok);
    return (
      <div className="space-y-4">
        {kepala(w?.jadwalAt ? labelJadwal(w.jadwalAt) : undefined)}
        <RuangWawancara d={{
          santriId: id, panggilan: s.namaPanggilan || s.namaLengkap.split(' ')[0], kelompok, tatib,
          konteks: { jenjang: s.jenjang, kelas: s.kelas, statusSosial: s.statusSosial ?? null, pekerjaanOrtu: s.pekerjaanOrtu ?? null, riwayatTahfidz: s.riwayatTahfidz ?? null },
          ortu: w?.ortuDikirimAt ? w.jawabanOrtu : null, anak: w?.anakDikirimAt ? w.jawabanAnak : null,
          catatan: w?.catatan ?? {}, nilai: w?.nilai ?? {}, selesai: !!w?.selesaiAt,
          rapor: BERKAS_WAWANCARA.flatMap(b => { const url = s.documents?.find(d => d.kategori === b.kategori)?.fileUrl; return url ? [{ label: b.label, url }] : []; }),
        }} />
      </div>
    );
  } catch (e) {
    if (!(e instanceof WawancaraBelumSiapError)) throw e;
    return <div className="space-y-4">{kepala()}<PerluMigrasiWawancara /></div>;
  }
}
