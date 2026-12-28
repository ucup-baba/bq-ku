import { createHmac } from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { kunciSesi } from '@/lib/bagikan/keamanan';

/** Penjaga API yang bisa dipanggil tanpa login. */

/** Hash alamat jaringan: cukup untuk membatasi percobaan tanpa menyimpan alamat IP pengirim. */
export function jejakJaringan(req: { headers: Headers }, untuk: 'daftar' | 'donasi' | 'wawancara'): string {
  const ip = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'tanpa-ip';
  return createHmac('sha256', kunciSesi()).update(`${untuk}:${ip}`).digest('hex');
}

/** Byte awal objek di storage, tanpa mengunduh seluruh berkas. */
export async function byteAwal(admin: SupabaseClient, bucket: string, path: string): Promise<Uint8Array> {
  const { data, error } = await admin.storage.from(bucket).createSignedUrl(path, 60);
  if (error || !data) throw new Error(error?.message ?? 'objek tidak ada');
  const res = await fetch(data.signedUrl, { headers: { Range: 'bytes=0-15' }, cache: 'no-store' });
  if (!res.ok) throw new Error(`storage ${res.status}`);
  return new Uint8Array(await res.arrayBuffer()).slice(0, 16);
}
