import type { Metadata } from 'next';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { ambilPengaturan } from '@/lib/db/pendaftaran-repo';
import { bacaPengaturan, tahunAjaran } from '@/lib/pendaftaran/status';
import { BingkaiPublik } from '@/components/pendaftaran/Bingkai';
import { FormDaftar } from '@/components/pendaftaran/FormDaftar';
import { PendaftaranTutup } from '@/components/pendaftaran/PendaftaranTutup';

/** Saklar buka/tutup dibaca tiap kali halaman dibuka. */
export const dynamic = 'force-dynamic';

const pengaturan = () => ambilPengaturan(createAdminSupabase()).catch(e => {
  console.error('Pengaturan pendaftaran error:', e);
  return bacaPengaturan(null);
});

export async function generateMetadata(): Promise<Metadata> {
  const p = await pengaturan();
  return {
    title: 'Pendaftaran santri baru — Baitul Qowwam',
    description: p.buka
      ? `Formulir pendaftaran santri baru Baitul Qowwam tahun ajaran ${tahunAjaran(p.tahunMasuk)}. Isi dari HP, berkas boleh menyusul.`
      : 'Informasi pendaftaran santri baru Baitul Qowwam.',
  };
}

/** Halaman publik (tanpa login): formulir saat pendaftaran dibuka, pemberitahuan saat ditutup. */
export default async function HalamanPendaftaran() {
  const p = await pengaturan();
  return p.buka ? <BingkaiPublik><FormDaftar tahunMasuk={p.tahunMasuk} /></BingkaiPublik> : <PendaftaranTutup p={p} />;
}
