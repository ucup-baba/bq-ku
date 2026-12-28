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

type Wawancara = { nama: string; nomor: string; url: string };
const BAGIAN_FORMULIR = 'Ada dua bagian: satu diisi orang tua, satu diisi calon santri sendiri. Masing-masing sekitar 10 menit dan boleh dicicil.';

/** Meminta keluarga mengisi formulir sebelum wawancara dijadwalkan. */
export const pesanFormulirWawancara = ({ nama, nomor, url }: Wawancara): string =>
  `Assalamu'alaikum, Bapak/Ibu wali dari ${nama} (${nomor}).\n\nSebelum wawancara, silakan isi formulirnya lewat tautan ini, tanpa perlu login:\n${url}\n\n${BAGIAN_FORMULIR}${PENUTUP}`;

/** Jadwal wawancara. `lengkap` = kedua bagian formulir sudah dikirim, jadi tidak perlu diingatkan lagi. */
export const pesanJadwalWawancara = ({ nama, nomor, url, jadwal, tempat, lengkap }: Wawancara & { jadwal: string; tempat: string; lengkap: boolean }): string =>
  `Assalamu'alaikum, Bapak/Ibu wali dari ${nama} (${nomor}).\n\nJadwal wawancara:\n${jadwal}\nTempat: ${tempat}\n\n${lengkap
    ? `Mohon datang bersama ${nama}. Jadwalnya juga bisa dilihat di tautan ini:\n${url}`
    : `Mohon datang bersama ${nama}. Sebelum hari itu, silakan isi formulir wawancara lewat tautan ini:\n${url}\n\n${BAGIAN_FORMULIR}`}\n\nKalau berhalangan, balas pesan ini supaya kami carikan waktu lain.${PENUTUP}`;

export const tautanWa = (nomor: string, pesan: string): string => `https://wa.me/${nomor}?text=${encodeURIComponent(pesan)}`;
