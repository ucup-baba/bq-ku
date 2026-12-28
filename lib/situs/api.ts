import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { authErrorResponse } from '@/lib/auth/session';
import { belumSiap } from '@/lib/db/pendaftaran-repo';

/** Penolakan yang pesannya memang untuk pengguna dasbor. */
export class GalatSitus extends Error {
  constructor(public status: 400 | 403 | 404 | 409 | 503, message: string) { super(message); this.name = 'GalatSitus'; }
}

/** Mengubah galat Supabase menjadi pesan yang jelas; tabel yang belum ada berarti migrasinya belum dijalankan. */
export function lemparGalat(error: { code?: string; message: string }, pesan: string): never {
  if (belumSiap(error)) throw new GalatSitus(503, 'Bagian Website belum siap. Jalankan dulu migrasi 0021 di Supabase.');
  throw new Error(`${pesan}: ${error.message}`);
}

/** Jawaban galat untuk semua route /api/situs. */
export function jawabGalat(e: unknown, pesan: string): NextResponse {
  const auth = authErrorResponse(e);
  if (auth) return auth;
  if (e instanceof GalatSitus) return NextResponse.json({ error: e.message }, { status: e.status });
  console.error(`${pesan}:`, e);
  return NextResponse.json({ error: pesan }, { status: 500 });
}

/** Perubahan dari dasbor langsung tampil, tidak menunggu 5 menit. Alamatnya alamat sesudah ditulis ulang di proxy.ts. */
export const segarkanSitus = () => revalidatePath('/situsbq', 'layout');
