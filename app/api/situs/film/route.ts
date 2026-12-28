import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireRoom } from '@/lib/auth/session';
import { byteAwal } from '@/lib/publik/penjaga';
import { GalatSitus, jawabGalat } from '@/lib/situs/api';
import { iniMp4 } from '@/lib/situs/film';
import { BUCKET_SITUS } from '@/lib/situs/gambar';
import { validationResponse } from '@/lib/validation/errors';
import { konfirmasiFilmSchema, tiketFilmSchema } from '@/lib/validation/situs-dasbor';

/** Tiket unggah langsung browser → Storage (melewati batas body 4,5 MB Vercel). */
export async function POST(req: NextRequest) {
  try {
    const { supabase } = await requireRoom('situs');
    const parsed = tiketFilmSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    const path = `film/${randomUUID()}.mp4`;
    const { data, error } = await supabase.storage.from(BUCKET_SITUS).createSignedUploadUrl(path);
    if (error || !data) throw new Error(error?.message ?? 'tiket kosong');
    return NextResponse.json({ success: true, data: { path, url: data.signedUrl } });
  } catch (e) { return jawabGalat(e, 'Film gagal disiapkan'); }
}

/** Sesudah terunggah, isinya dipastikan memang MP4 sebelum dipakai di halaman. */
export async function PUT(req: NextRequest) {
  try {
    const { supabase } = await requireRoom('situs');
    const parsed = konfirmasiFilmSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    const { path } = parsed.data;
    if (!iniMp4(await byteAwal(supabase, BUCKET_SITUS, path))) {
      await supabase.storage.from(BUCKET_SITUS).remove([path]);
      throw new GalatSitus(400, 'Berkas ini bukan film MP4. Simpan dulu sebagai MP4, lalu pilih lagi.');
    }
    return NextResponse.json({ success: true, data: { path } });
  } catch (e) { return jawabGalat(e, 'Film gagal diperiksa'); }
}
