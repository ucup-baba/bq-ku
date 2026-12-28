import type { SupabaseClient } from '@supabase/supabase-js';
import { bacaPengaturan, type PengaturanPendaftaran, type StatusPendaftaran } from '@/lib/pendaftaran/status';
import type { DokRingkas } from '@/lib/santri/ringkasan';
import type { DataPendaftaran } from '@/lib/validation/pendaftaran';
import { DuplicateNikError } from '@/lib/db/santri-repo';
import { buatToken, hashToken } from '@/lib/bagikan/keamanan';
import { folderCalon } from '@/lib/pendaftaran/berkas';
import { ubahIzin } from './santri-izin-repo';

export type CalonRingkas = {
  id: string; namaLengkap: string; jenisKelamin: 'IKHWAN' | 'AKHWAT'; jenjang: string; kelas: string;
  tahunMasuk: number | null; asalSekolahSebelumnya: string | null; kontakWali: string | null; alamat: string | null;
  statusPendaftaran: StatusPendaftaran; nomorPendaftaran: string | null; tanggalDaftar: string | null;
  fotoFormalPath: string | null; documents: DokRingkas[];
};

const KOLOM_CALON = 'id, namaLengkap, jenisKelamin, jenjang, kelas, tahunMasuk, asalSekolahSebelumnya, kontakWali, alamat, '
  + 'statusPendaftaran, nomorPendaftaran, tanggalDaftar, fotoFormalPath, documents(kategori, statusVerifikasi)';

/** Kolom/tabel dari migrasi 0020 belum ada di database ini. */
export class PendaftaranBelumSiapError extends Error {
  constructor() { super('Migrasi pendaftaran belum dijalankan'); this.name = 'PendaftaranBelumSiapError'; }
}
const BELUM_ADA = new Set(['42703', '42P01', 'PGRST204', 'PGRST205', 'PGRST202']);
export const belumSiap = (e: { code?: string } | null | undefined): boolean => !!e?.code && BELUM_ADA.has(e.code);

/** Semua pendaftar lewat halaman publik (calon, diterima, tidak diterima), terbaru dulu. */
export async function listPendaftar(client: SupabaseClient): Promise<CalonRingkas[]> {
  const { data, error } = await client.from('santri').select(KOLOM_CALON)
    .not('nomorPendaftaran', 'is', null).order('tanggalDaftar', { ascending: false });
  if (belumSiap(error)) throw new PendaftaranBelumSiapError();
  if (error) throw new Error(`Gagal memuat pendaftar: ${error.message}`);
  return (data ?? []) as unknown as CalonRingkas[];
}

export async function ambilPengaturan(client: SupabaseClient): Promise<PengaturanPendaftaran> {
  const { data, error } = await client.from('pengaturan').select('nilai').eq('kunci', 'pendaftaran').maybeSingle();
  if (belumSiap(error)) return bacaPengaturan(null);
  if (error) throw new Error(`Gagal memuat pengaturan pendaftaran: ${error.message}`);
  return bacaPengaturan(data?.nilai);
}

/** Simpan pendaftar baru sebagai CALON. Nomor & tanggal daftar diisi trigger database. */
export async function buatCalon(client: SupabaseClient, { izinNama, izinFoto, ...d }: DataPendaftaran, tahunMasuk: number): Promise<{ id: string; nomor: string }> {
  // Dicek dulu supaya kiriman ganda tidak menghabiskan nomor urut; indeks unik tetap penjaga terakhir.
  const { data: ada } = await client.from('santri').select('id').eq('nik', d.nik).maybeSingle();
  if (ada) throw new DuplicateNikError(ada.id as string);
  const waktu = new Date().toISOString();
  const { data, error } = await client.from('santri')
    .insert({ ...d, id: crypto.randomUUID(), tahunMasuk, statusPendaftaran: 'CALON', createdAt: waktu, updatedAt: waktu })
    .select('id, nomorPendaftaran').single();
  if (belumSiap(error)) throw new PendaftaranBelumSiapError();
  if (error?.code === '23505') throw new DuplicateNikError('');
  if (error) throw new Error(`Gagal menyimpan pendaftaran: ${error.message}`);
  // Izin yang gagal dicatat dianggap tidak ada; pendaftarannya tetap sah.
  if (izinNama || izinFoto) {
    const { error: galatIzin } = await ubahIzin(client, data.id as string, { izinNama, izinFoto }, null);
    if (galatIzin) console.error('Izin publikasi tidak tercatat:', galatIzin.message);
  }
  return { id: data.id as string, nomor: data.nomorPendaftaran as string };
}

const HARI_TAUTAN = 60;

/** Tautan pribadi wali: hanya hash-nya yang disimpan, jadi tautan lama tidak bisa ditampilkan ulang. */
export async function buatTautan(admin: SupabaseClient, santriId: string): Promise<{ token: string; berlakuSampai: string }> {
  const token = buatToken();
  const berlakuSampai = new Date(Date.now() + HARI_TAUTAN * 86_400_000).toISOString();
  const { error } = await admin.from('pendaftaran_tautan').insert({ tokenHash: hashToken(token), santriId, berlakuSampai });
  if (error) throw new Error(`Gagal membuat tautan: ${error.message}`);
  return { token, berlakuSampai };
}

export type CalonWali = {
  id: string; namaLengkap: string; jenjang: string; kelas: string; tahunMasuk: number | null;
  statusPendaftaran: StatusPendaftaran; nomorPendaftaran: string | null; tanggalDaftar: string | null; fotoFormalPath: string | null;
  documents: { kategori: string; statusVerifikasi: string; catatanVerifikasi: string | null; storagePath: string }[];
};

/** Calon pemilik tautan, atau null bila tautan salah/kedaluwarsa. Hanya kolom yang boleh dilihat wali. */
export async function calonDariToken(admin: SupabaseClient, token: string): Promise<CalonWali | null> {
  const { data: t, error } = await admin.from('pendaftaran_tautan').select('santriId, berlakuSampai').eq('tokenHash', hashToken(token)).maybeSingle();
  if (error && !belumSiap(error)) throw new Error(`Gagal membaca tautan: ${error.message}`);
  if (!t || Date.parse(t.berlakuSampai) <= Date.now()) return null;
  const { data, error: galat } = await admin.from('santri')
    .select('id, namaLengkap, jenjang, kelas, tahunMasuk, statusPendaftaran, nomorPendaftaran, tanggalDaftar, fotoFormalPath, documents(kategori, statusVerifikasi, catatanVerifikasi, storagePath)')
    .eq('id', t.santriId).maybeSingle();
  if (galat) throw new Error(`Gagal membaca pendaftaran: ${galat.message}`);
  return data as unknown as CalonWali | null;
}

/** true bila jaringan ini masih boleh mendaftar (dicatat sekaligus). Pembatas yang gagal tidak menahan pendaftar. */
export async function bolehMencoba(admin: SupabaseClient, jejak: string, maks: number): Promise<boolean> {
  const { data, error } = await admin.rpc('catat_percobaan_daftar', { p_jejak: jejak, p_maks: maks });
  if (belumSiap(error)) throw new PendaftaranBelumSiapError();
  if (error) { console.error('Pembatas pendaftaran error:', error.message); return true; }
  return data === true;
}

/** Keputusan panitia. Berjalan dengan klien pengguna, jadi RLS tetap berlaku. */
export async function putuskan(client: SupabaseClient, id: string, p: { status: StatusPendaftaran; catatan?: string | null }, oleh: string): Promise<boolean> {
  const final = p.status !== 'CALON';
  const { data, error } = await client.from('santri').update({
    statusPendaftaran: p.status, catatanPendaftaran: p.catatan ?? null,
    diputuskanAt: final ? new Date().toISOString() : null, diputuskanOleh: final ? oleh : null, updatedAt: new Date().toISOString(),
  }).eq('id', id).not('nomorPendaftaran', 'is', null).select('id');
  if (error) throw new Error(`Gagal menyimpan keputusan: ${error.message}`);
  return (data ?? []).length > 0;
}

export async function simpanPengaturan(client: SupabaseClient, p: PengaturanPendaftaran, oleh: string): Promise<boolean> {
  const { data, error } = await client.from('pengaturan')
    .update({ nilai: p, updatedAt: new Date().toISOString(), updatedBy: oleh }).eq('kunci', 'pendaftaran').select('kunci');
  if (error) throw new Error(`Gagal menyimpan pengaturan: ${error.message}`);
  return (data ?? []).length > 0;
}

/** Hasil periksa satu berkas milik calon `santriId`; false bila berkasnya bukan miliknya atau tidak boleh diubah. */
export async function periksaDokumen(client: SupabaseClient, santriId: string, dokId: string, p: { status: string; catatan?: string | null }): Promise<boolean> {
  const { data, error } = await client.from('documents')
    .update({ statusVerifikasi: p.status, catatanVerifikasi: p.catatan ?? null }).eq('id', dokId).eq('santriId', santriId).select('id');
  if (error) throw new Error(`Gagal menyimpan hasil periksa: ${error.message}`);
  return (data ?? []).length > 0;
}

/** Bersihkan sisa unggahan calon yang sudah dihapus (berkas yang diunggah tapi tidak pernah dikonfirmasi). */
export async function hapusFolderCalon(client: SupabaseClient, santriId: string): Promise<void> {
  const bucket = client.storage.from(process.env.SUPABASE_STORAGE_BUCKET || 'berkas');
  const { data } = await bucket.list(folderCalon(santriId), { limit: 100 });
  if (data?.length) await bucket.remove(data.map(o => `${folderCalon(santriId)}/${o.name}`));
}
