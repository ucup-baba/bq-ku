import type { SupabaseClient } from '@supabase/supabase-js';
import { belumSiap } from '@/lib/db/pendaftaran-repo';
import type { KabarMasuk } from '@/lib/donatur/kabar-masuk';
import { EKSTENSI } from '@/lib/pendaftaran/berkas';
import { GalatSitus } from '@/lib/situs/api';
import type { MasukanKabarDonasi } from '@/lib/validation/donasi-masuk';

export const BUCKET_BUKTI = 'bukti-donasi';
const UNIK_DILANGGAR = '23505';
const BUKAN_UUID = '22P02';
const HARI_MS = 86_400_000;
const UMUR_TIDAK_KETEMU = 90;
const COCOK_TERAKHIR = 60;

function lempar(error: { code?: string; message: string }, pesan: string): never {
  if (belumSiap(error)) throw new GalatSitus(503, 'Donasi dari website belum siap. Jalankan dulu migrasi 0022 di Supabase.');
  throw new Error(`${pesan}: ${error.message}`);
}

// ── Sisi pengunjung (klien admin; tabelnya tertutup untuk peran lain) ──────────────────────────────

/** Kiriman dengan id yang sama dianggap koreksi dari donatur yang sama, selama belum diperiksa pengurus. */
export async function catatKabarDonasi(admin: SupabaseClient, m: MasukanKabarDonasi): Promise<void> {
  const { error } = await admin.from('donasi_masuk').insert(m);
  if (!error) return;
  if (error.code !== UNIK_DILANGGAR) lempar(error, 'Gagal menyimpan kabar donasi');
  const { id, ...isi } = m;
  const { error: gagal } = await admin.from('donasi_masuk').update(isi).eq('id', id).eq('status', 'BARU');
  if (gagal) lempar(gagal, 'Gagal memperbarui kabar donasi');
}

export async function menungguDicek(admin: SupabaseClient, id: string): Promise<boolean> {
  const { data, error } = await admin.from('donasi_masuk').select('id').eq('id', id).eq('status', 'BARU').maybeSingle();
  if (error) lempar(error, 'Gagal memuat kabar donasi');
  return !!data;
}

export const pathBukti = (id: string, mime: string, acak: string) => `${id}/${acak}.${EKSTENSI[mime]}`;
export const buktiMilik = (path: string, id: string) => path.startsWith(`${id}/`) && /^[0-9a-f-]{36}\.(jpg|png|pdf)$/.test(path.slice(id.length + 1));

async function berkasBukti(admin: SupabaseClient, id: string): Promise<string[]> {
  const { data, error } = await admin.storage.from(BUCKET_BUKTI).list(id, { limit: 100 });
  if (error) throw new Error(`Gagal melihat bukti transfer: ${error.message}`);
  return data.map(o => `${id}/${o.name}`);
}
export const jumlahBukti = async (admin: SupabaseClient, id: string) => (await berkasBukti(admin, id)).length;

/** Memasang bukti yang sudah diperiksa, lalu membuang unggahan lain dari kabar yang sama. */
export async function pasangBukti(admin: SupabaseClient, id: string, path: string): Promise<void> {
  const { error } = await admin.from('donasi_masuk').update({ bukti: path }).eq('id', id).eq('status', 'BARU');
  if (error) lempar(error, 'Gagal menyimpan bukti transfer');
  const lain = (await berkasBukti(admin, id)).filter(p => p !== path);
  if (lain.length > 0) await admin.storage.from(BUCKET_BUKTI).remove(lain);
}

/** Kabar yang tidak ketemu dihapus bersama buktinya setelah 90 hari. Buktinya dulu, supaya tidak ada yang tertinggal. */
export async function bersihkanKabarLama(admin: SupabaseClient, sekarang = Date.now()): Promise<void> {
  const { data, error } = await admin.from('donasi_masuk').select('id').eq('status', 'TIDAK_KETEMU')
    .lt('diperiksaPada', new Date(sekarang - UMUR_TIDAK_KETEMU * HARI_MS).toISOString()).limit(50);
  if (error) lempar(error, 'Gagal mencari kabar donasi lama');
  if (data.length === 0) return;
  const id = data.map(d => d.id as string);
  const berkas = (await Promise.all(id.map(x => berkasBukti(admin, x)))).flat();
  if (berkas.length > 0) {
    const { error: gagal } = await admin.storage.from(BUCKET_BUKTI).remove(berkas);
    if (gagal) throw new Error(`Gagal menghapus bukti transfer lama: ${gagal.message}`);
  }
  const { error: hapus } = await admin.from('donasi_masuk').delete().in('id', id);
  if (hapus) lempar(hapus, 'Gagal menghapus kabar donasi lama');
}

// ── Sisi dasbor (klien pengguna, tunduk pada RLS) ──────────────────────────────────────────────────

type SuratRingkas = { id: string };
type Baris = Omit<KabarMasuk, 'adaBukti' | 'donatur' | 'suratId'> & { bukti: string | null; donasi: { surat: SuratRingkas[] | SuratRingkas | null } | null };
const KOLOM = 'id, nama, sapaan, noWa, nominal, lewat, untuk, bukti, status, createdAt, diperiksaPada, donasi(surat(id))';

/** Donatur lama dikenali dari nomor WhatsApp-nya; bila tercatat dua kali, yang lebih dulu dipakai. */
async function kenali(c: SupabaseClient, baris: Baris[]): Promise<KabarMasuk[]> {
  const nomor = [...new Set(baris.map(b => b.noWa))];
  const { data, error } = nomor.length > 0
    ? await c.from('donatur').select('id, nama, sapaan, alamat, noWa').in('noWa', nomor).order('createdAt', { ascending: false })
    : { data: [], error: null };
  if (error) throw new Error(`Gagal mengenali donatur: ${error.message}`);
  const buku = new Map((data as (NonNullable<KabarMasuk['donatur']> & { noWa: string })[]).map(({ noWa, ...d }) => [noWa, d]));
  return baris.map(({ bukti, donasi, ...b }) => ({
    ...b, adaBukti: !!bukti, donatur: buku.get(b.noWa) ?? null, suratId: [donasi?.surat ?? []].flat()[0]?.id ?? null,
  }));
}

/** Semua yang belum cocok, ditambah yang terakhir cocok. */
export async function daftarKabarMasuk(c: SupabaseClient): Promise<KabarMasuk[]> {
  const dasar = () => c.from('donasi_masuk').select(KOLOM).order('createdAt', { ascending: false });
  const [belum, cocok] = await Promise.all([dasar().neq('status', 'COCOK'), dasar().eq('status', 'COCOK').limit(COCOK_TERAKHIR)]);
  const error = belum.error ?? cocok.error;
  if (error) lempar(error, 'Gagal memuat kabar donasi');
  return kenali(c, [...belum.data!, ...cocok.data!] as unknown as Baris[]);
}

async function satuBaris(c: SupabaseClient, id: string): Promise<Baris> {
  const { data, error } = await c.from('donasi_masuk').select(KOLOM).eq('id', id).maybeSingle();
  if (error && error.code !== BUKAN_UUID) lempar(error, 'Gagal memuat kabar donasi');
  if (!data) throw new GalatSitus(404, 'Kabar donasi ini tidak ditemukan. Mungkin sudah terhapus.');
  return data as unknown as Baris;
}
export const satuKabarMasuk = async (c: SupabaseClient, id: string): Promise<KabarMasuk> => (await kenali(c, [await satuBaris(c, id)]))[0];

/** Tautan bukti transfer yang hanya berlaku sebentar. */
export async function tautanBukti(c: SupabaseClient, id: string): Promise<string> {
  const { bukti } = await satuBaris(c, id);
  if (!bukti) throw new GalatSitus(404, 'Kabar ini tidak menyertakan bukti transfer.');
  const { data, error } = await c.storage.from(BUCKET_BUKTI).createSignedUrl(bukti, 120);
  if (error) throw new Error(`Gagal membuka bukti transfer: ${error.message}`);
  return data.signedUrl;
}

/** Yang sudah dibuatkan surat hanya bisa dikembalikan bila suratnya sudah dihapus. */
export async function tandaiKabar(c: SupabaseClient, id: string, status: 'BARU' | 'TIDAK_KETEMU', oleh: string): Promise<void> {
  const selesai = status !== 'BARU';
  const { data, error } = await c.from('donasi_masuk')
    .update({ status, donasiId: null, diperiksaOleh: selesai ? oleh : null, diperiksaPada: selesai ? new Date().toISOString() : null })
    .eq('id', id).or('status.neq.COCOK,donasiId.is.null').select('id');
  if (error && error.code !== BUKAN_UUID) lempar(error, 'Gagal menyimpan hasil pemeriksaan');
  if (!data?.length) throw new GalatSitus(409, 'Kabar ini sudah dibuatkan surat atau sudah terhapus. Muat ulang daftarnya.');
}

export async function pastikanBelumCocok(c: SupabaseClient, id: string): Promise<void> {
  if ((await satuBaris(c, id)).status === 'COCOK') throw new GalatSitus(409, 'Kabar donasi ini sudah dibuatkan surat. Lihat di Donasi dari website, bagian Sudah cocok.');
}
export async function cocokkanKabar(c: SupabaseClient, id: string, donasiId: string, oleh: string): Promise<void> {
  const { error } = await c.from('donasi_masuk').update({ status: 'COCOK', donasiId, diperiksaOleh: oleh, diperiksaPada: new Date().toISOString() }).eq('id', id);
  if (error) lempar(error, 'Gagal menandai kabar donasi');
}
