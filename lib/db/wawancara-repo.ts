import type { SupabaseClient } from '@supabase/supabase-js';
import { belumSiap } from './pendaftaran-repo';
import { VERSI_FORMULIR, type Bagian, type Konteks } from '@/lib/wawancara/pertanyaan';
import { MENIT_WAWANCARA, type RingkasWawancara } from '@/lib/wawancara/jadwal';
import type { Catatan, IsiCatatan, IsiNilai, KunciNilai, Nilai } from '@/lib/wawancara/nilai';
import type { ButirTatib, Kelompok, Tatib } from '@/lib/wawancara/tatib';

/** Tabel atau kolom dari migrasi 0024 dan 0025 belum ada di database ini. */
export class WawancaraBelumSiapError extends Error {
  constructor() { super('Migrasi wawancara belum dijalankan'); this.name = 'WawancaraBelumSiapError'; }
}
const pastikan = (error: { code?: string; message: string } | null, apa: string) => {
  if (belumSiap(error)) throw new WawancaraBelumSiapError();
  if (error) throw new Error(`Gagal ${apa}: ${error.message}`);
};

export type Wawancara = RingkasWawancara & {
  jawabanOrtu: Record<string, unknown>; jawabanAnak: Record<string, unknown>; tatibId: string | null;
  tempat: string | null; catatan: Catatan; nilai: Nilai;
};
const KOLOM_RINGKAS = 'santriId, ortuDikirimAt, anakDikirimAt, jadwalAt, selesaiAt, pengurus, petugas';
const KOLOM = `${KOLOM_RINGKAS}, jawabanOrtu, jawabanAnak, tatibId, tempat, catatan, nilai`;

export async function ambilWawancara(client: SupabaseClient, santriId: string): Promise<Wawancara | null> {
  const { data, error } = await client.from('wawancara').select(KOLOM).eq('santriId', santriId).maybeSingle();
  pastikan(error, 'memuat wawancara');
  return data as unknown as Wawancara | null;
}

/** Yang boleh dilihat keluarga: jadwal dan bagian mana yang sudah terkirim. Jawaban dan catatan tidak ikut dibaca. */
export type WawancaraKeluarga = RingkasWawancara & { tempat: string | null; tatibId: string | null };
export async function ambilWawancaraKeluarga(admin: SupabaseClient, santriId: string): Promise<WawancaraKeluarga | null> {
  const { data, error } = await admin.from('wawancara').select(`${KOLOM_RINGKAS}, tempat, tatibId`).eq('santriId', santriId).maybeSingle();
  pastikan(error, 'memuat wawancara');
  return data as unknown as WawancaraKeluarga | null;
}

/** Keadaan wawancara untuk daftar pendaftar; kosong bila migrasinya belum dijalankan. */
export async function listWawancara(client: SupabaseClient): Promise<RingkasWawancara[]> {
  const { data, error } = await client.from('wawancara').select(KOLOM_RINGKAS);
  if (belumSiap(error)) return [];
  pastikan(error, 'memuat daftar wawancara');
  return (data ?? []) as unknown as RingkasWawancara[];
}

/** Data pendaftaran yang ikut menentukan pertanyaan. */
export async function konteksCalon(admin: SupabaseClient, santriId: string): Promise<Konteks & { jenisKelamin: Kelompok; namaPanggilan: string | null }> {
  const { data, error } = await admin.from('santri')
    .select('jenjang, kelas, statusSosial, pekerjaanOrtu, riwayatTahfidz, jenisKelamin, namaPanggilan').eq('id', santriId).single();
  if (error) throw new Error(`Gagal membaca calon: ${error.message}`);
  return data as never;
}

// --------------------------------------------------------------------- Tata tertib

const KOLOM_TATIB = 'id, kelompok, judul, butir, createdAt';
export async function tatibTerbaru(client: SupabaseClient, kelompok: Kelompok): Promise<Tatib | null> {
  const { data, error } = await client.from('tatib_santri').select(KOLOM_TATIB).eq('kelompok', kelompok)
    .order('createdAt', { ascending: false }).limit(1).maybeSingle();
  pastikan(error, 'memuat tata tertib');
  return data as unknown as Tatib | null;
}

/** Versi yang sudah dibaca keluarga bila ada, selain itu yang terbaru. */
export async function tatibUntuk(client: SupabaseClient, tatibId: string | null | undefined, kelompok: Kelompok): Promise<Tatib | null> {
  if (!tatibId) return tatibTerbaru(client, kelompok);
  const { data, error } = await client.from('tatib_santri').select(KOLOM_TATIB).eq('id', tatibId).maybeSingle();
  pastikan(error, 'memuat tata tertib');
  return data as unknown as Tatib | null;
}

export async function simpanTatib(client: SupabaseClient, d: { kelompok: Kelompok; judul: string; butir: ButirTatib[] }, oleh: string): Promise<Tatib> {
  const { data, error } = await client.from('tatib_santri').insert({ ...d, createdBy: oleh }).select(KOLOM_TATIB).single();
  pastikan(error, 'menyimpan tata tertib');
  return data as unknown as Tatib;
}

// --------------------------------------------------------------------- Keluarga (service role)

/** Simpan satu bagian dan menguncinya. false = bagian itu sudah pernah dikirim, atau tata tertibnya berganti versi. */
export async function kirimJawaban(
  admin: SupabaseClient, santriId: string, bagian: Bagian, jawaban: Record<string, unknown>, tatibId: string | null,
): Promise<boolean> {
  const { error: galatBaris } = await admin.from('wawancara').upsert({ santriId }, { onConflict: 'santriId', ignoreDuplicates: true });
  pastikan(galatBaris, 'menyiapkan wawancara');
  const waktu = new Date().toISOString();
  const [isi, dikirim] = bagian === 'ortu' ? ['jawabanOrtu', 'ortuDikirimAt'] : ['jawabanAnak', 'anakDikirimAt'];
  let q = admin.from('wawancara')
    .update({ [isi]: jawaban, [dikirim]: waktu, versiFormulir: VERSI_FORMULIR, updatedAt: waktu, ...(tatibId ? { tatibId } : {}) })
    .eq('santriId', santriId).is(dikirim, null);
  if (tatibId) q = q.or(`tatibId.is.null,tatibId.eq.${tatibId}`);
  const { data, error } = await q.select('santriId');
  pastikan(error, 'menyimpan jawaban');
  return (data ?? []).length > 0;
}

// --------------------------------------------------------------------- Petugas (RLS berlaku)

export type JadwalBaru = { jadwalAt: string; tempat: string; pengurus: string; petugas: string };

/** Pengurus atau petugas yang sudah memegang keluarga lain di jam yang berdekatan, atau null. */
export async function yangBentrok(client: SupabaseClient, santriId: string, d: JadwalBaru): Promise<'pengurus' | 'petugas' | null> {
  const geser = (menit: number) => new Date(Date.parse(d.jadwalAt) + menit * 60_000).toISOString();
  const { data, error } = await client.from('wawancara').select('pengurus, petugas').neq('santriId', santriId).is('selesaiAt', null)
    .gt('jadwalAt', geser(-MENIT_WAWANCARA)).lt('jadwalAt', geser(MENIT_WAWANCARA));
  pastikan(error, 'memeriksa jadwal');
  const sibuk = new Set((data ?? []).flatMap(w => [w.pengurus, w.petugas]).flatMap(n => (n ? [n.toLowerCase()] : [])));
  return (['pengurus', 'petugas'] as const).find(k => sibuk.has(d[k].toLowerCase())) ?? null;
}

/** Nama yang pernah dijadwalkan, untuk saran isian supaya ejaannya tetap sama. */
export const namaTim = (daftar: RingkasWawancara[], k: 'pengurus' | 'petugas'): string[] =>
  [...new Set(daftar.flatMap(w => w[k] ?? []))].sort((a, b) => a.localeCompare(b, 'id'));

export async function simpanJadwal(client: SupabaseClient, santriId: string, d: JadwalBaru): Promise<void> {
  const { data, error } = await client.from('wawancara').update({ ...d, updatedAt: new Date().toISOString() }).eq('santriId', santriId).select('santriId');
  pastikan(error, 'menyimpan jadwal');
  if ((data ?? []).length) return;
  const { error: galat } = await client.from('wawancara').insert({ santriId, ...d });
  pastikan(galat, 'menyimpan jadwal');
}

/** Satu catatan atau penilaian; `isi` null menghapusnya. false = wawancara sudah ditutup. */
export async function catat(client: SupabaseClient, santriId: string, d:
  { kolom: 'catatan'; kunci: string; isi: IsiCatatan | null } | { kolom: 'nilai'; kunci: KunciNilai; isi: IsiNilai | null }): Promise<boolean> {
  const { data, error } = await client.rpc('catat_wawancara', { p_santri: santriId, p_kolom: d.kolom, p_kunci: d.kunci, p_isi: d.isi });
  pastikan(error, 'menyimpan catatan');
  return data === true;
}

export async function tutupWawancara(client: SupabaseClient, santriId: string, selesai: boolean, oleh: string): Promise<boolean> {
  const waktu = new Date().toISOString();
  const { data, error } = await client.from('wawancara')
    .update({ selesaiAt: selesai ? waktu : null, selesaiOleh: selesai ? oleh : null, updatedAt: waktu }).eq('santriId', santriId).select('santriId');
  pastikan(error, 'menutup wawancara');
  return (data ?? []).length > 0;
}
