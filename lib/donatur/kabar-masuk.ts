import type { JenisDonasi, Sapaan } from '@/lib/db/donatur-repo';
import { tautanWa } from '@/lib/pendaftaran/pesan';
import { hariIniWib } from '@/lib/perpus/pinjaman';
import { jenisDari, keteranganDari, rupiah, type Untuk } from '@/lib/situs/donasi';
import { labelSapaan } from '@/lib/surat/data';

export type StatusKabar = 'BARU' | 'COCOK' | 'TIDAK_KETEMU';

/** Kabar "sudah transfer" dari situs, belum tentu uangnya sudah masuk. */
export type KabarMasuk = {
  id: string; nama: string; sapaan: Sapaan; noWa: string; nominal: number; lewat: string; untuk: Untuk;
  adaBukti: boolean; status: StatusKabar; createdAt: string; diperiksaPada: string | null;
  /** Donatur lama dengan nomor WhatsApp yang sama. */
  donatur: { id: string; nama: string; sapaan: Sapaan; alamat: string | null } | null;
  /** Surat yang dibuat dari kabar ini; null bila belum ada atau sudah dihapus. */
  suratId: string | null;
};

const TANPA_NAMA = 'Hamba Allah';
export const namaKabar = (k: Pick<KabarMasuk, 'nama' | 'sapaan'>) => (k.nama ? `${labelSapaan(k.sapaan)} ${k.nama}` : TANPA_NAMA);

export type IsianSurat = {
  donatur: { donaturId: string | undefined; nama: string; sapaan: Sapaan; noWa: string; alamat: string };
  jenis: JenisDonasi; nominal: number; tanggal: string; keterangan: string;
};
/** Isian formulir surat dari satu kabar. Donatur lama dipakai apa adanya, supaya namanya tidak tercatat dua kali. */
export function isianSurat(k: KabarMasuk): IsianSurat {
  return {
    donatur: k.donatur
      ? { donaturId: k.donatur.id, nama: k.donatur.nama, sapaan: k.donatur.sapaan, noWa: k.noWa, alamat: k.donatur.alamat ?? '' }
      : { donaturId: undefined, nama: k.nama || TANPA_NAMA, sapaan: k.sapaan, noWa: k.noWa, alamat: '' },
    jenis: jenisDari(k.untuk), nominal: k.nominal, tanggal: hariIniWib(new Date(k.createdAt)), keterangan: keteranganDari(k.untuk),
  };
}

const tanggalPendek = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short' });
const jam = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' });
/** "28 Des, 14.05" dalam WIB, supaya gampang dibandingkan dengan jam di mutasi bank. */
export const waktuKabar = (iso: string) => `${tanggalPendek.format(new Date(iso))}, ${jam.format(new Date(iso))}`;

/** Pesan untuk donatur yang transfernya belum terlihat di mutasi. */
export const tautanTanya = (k: KabarMasuk): string => tautanWa(k.noWa, [
  `Assalamu'alaikum ${namaKabar(k)}, terima kasih sudah mengabari kami lewat website Baitul Qowwam.`, '',
  `Kami belum menemukan transfer ${rupiah(k.nominal)}${k.lewat ? ` lewat ${k.lewat}` : ''}. Boleh kami minta bukti transfernya?`,
].join('\n'));
