import { BERKAS_WAJIB, type DokRingkas } from '@/lib/santri/ringkasan';
import { labelBerkasDaftar } from './berkas';

type Dok = DokRingkas & { catatanVerifikasi?: string | null };
type Calon = { nama: string; nomor: string; docs: Dok[] | undefined; url: string };

const PENUTUP = '\n\nTerima kasih.\nPanitia Pendaftaran Baitul Qowwam';

/** Pesan WhatsApp berisi tautan tanda bukti, beserta berkas yang masih kurang atau perlu diganti. */
export function pesanTautan({ nama, nomor, docs, url }: Calon): string {
  const kurang = BERKAS_WAJIB.filter(w => !(docs ?? []).some(d => d.kategori === w.kategori && d.statusVerifikasi !== 'REJECTED'))
    .map(w => `- ${labelBerkasDaftar(w.kategori)}`);
  const ganti = (docs ?? []).filter(d => d.statusVerifikasi === 'NEED_FIX')
    .map(d => `- ${labelBerkasDaftar(d.kategori)}${d.catatanVerifikasi ? `: ${d.catatanVerifikasi}` : ''}`);
  return [
    `Assalamu'alaikum, Bapak/Ibu wali dari ${nama} (${nomor}).`,
    ganti.length ? `Berkas yang perlu diganti:\n${ganti.join('\n')}` : '',
    kurang.length ? `Berkas yang belum ada:\n${kurang.join('\n')}` : '',
    ganti.length || kurang.length
      ? `Silakan kirim fotonya lewat tautan ini, tanpa perlu login:\n${url}`
      : `Tanda bukti dan status pendaftaran bisa dilihat di tautan ini:\n${url}`,
  ].filter(Boolean).join('\n\n') + PENUTUP;
}

export const pesanDiterima = ({ nama, nomor }: Pick<Calon, 'nama' | 'nomor'>): string =>
  `Assalamu'alaikum, Bapak/Ibu wali dari ${nama} (${nomor}).\n\nAlhamdulillah, ${nama} diterima sebagai santri Baitul Qowwam. Informasi selanjutnya akan kami sampaikan lewat nomor ini.${PENUTUP}`;

export const tautanWa = (nomor: string, pesan: string): string => `https://wa.me/${nomor}?text=${encodeURIComponent(pesan)}`;
