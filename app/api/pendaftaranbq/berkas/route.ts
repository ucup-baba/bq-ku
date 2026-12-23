import { NextRequest, NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { bucketBerkas, periksaObjekUnggahan } from '@/lib/lembaga/konteks-berkas';
import { calonDariToken, type CalonWali } from '@/lib/db/pendaftaran-repo';
import { saveDocument } from '@/lib/db/santri-repo';
import { berkasTerkunci, folderCalon, isiCocok, pathBerkasCalon, pathMilikCalon, periksaBerkas, type KategoriDaftar } from '@/lib/pendaftaran/berkas';
import { konfirmasiBerkasSchema, tiketBerkasSchema } from '@/lib/validation/pendaftaran';
import { validationResponse } from '@/lib/validation/errors';

/** Berkas yang pernah diunggah satu calon (termasuk yang diganti); menahan tautan yang disalahgunakan. */
const MAKS_OBJEK = 60;

const galat = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Pemilik tautan yang masih boleh mengubah berkas `kategori`, atau respons penolakannya. */
async function calonBolehUnggah(admin: SupabaseClient, token: string, kategori: KategoriDaftar): Promise<CalonWali | NextResponse> {
  const calon = await calonDariToken(admin, token);
  if (!calon) return galat('Tautan tidak berlaku lagi. Minta tautan baru ke panitia.', 404);
  if (berkasTerkunci(calon.statusPendaftaran, kategori)) return galat('Berkas ini tidak bisa diubah lagi. Hubungi panitia bila ada yang keliru.', 403);
  if (calon.documents.some(d => d.kategori === kategori && d.statusVerifikasi === 'VERIFIED')) {
    return galat('Berkas ini sudah disetujui panitia, tidak perlu diganti.', 403);
  }
  return calon;
}

/** Tiket unggah langsung browser → Storage (melewati batas body 4,5 MB Vercel). Path ditentukan server. */
export async function POST(req: NextRequest) {
  try {
    const parsed = tiketBerkasSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    const { token, kategori, mime, ukuran } = parsed.data;
    const salah = periksaBerkas({ kategori, mime, ukuran });
    if (salah) return galat(salah, 400);
    const admin = createAdminSupabase();
    const calon = await calonBolehUnggah(admin, token, kategori);
    if (calon instanceof NextResponse) return calon;

    const bucket = admin.storage.from(bucketBerkas());
    const { data: isi } = await bucket.list(folderCalon(calon.id), { limit: MAKS_OBJEK });
    if ((isi ?? []).length >= MAKS_OBJEK) return galat('Terlalu banyak unggahan untuk pendaftaran ini. Hubungi panitia.', 429);
    const path = pathBerkasCalon(calon.id, kategori, mime, crypto.randomUUID());
    const { data, error } = await bucket.createSignedUploadUrl(path);
    if (error || !data) throw new Error(error?.message ?? 'tiket kosong');
    return NextResponse.json({ success: true, data: { bucket: bucketBerkas(), path, tiket: data.token } });
  } catch (e) {
    console.error('Tiket berkas pendaftaran error:', e);
    return galat('Gagal menyiapkan unggahan. Coba lagi.', 500);
  }
}

/** Byte awal objek di storage, tanpa mengunduh seluruh berkas. */
async function byteAwal(admin: SupabaseClient, path: string): Promise<Uint8Array> {
  const { data, error } = await admin.storage.from(bucketBerkas()).createSignedUrl(path, 60);
  if (error || !data) throw new Error(error?.message ?? 'objek tidak ada');
  const res = await fetch(data.signedUrl, { headers: { Range: 'bytes=0-15' }, cache: 'no-store' });
  if (!res.ok) throw new Error(`storage ${res.status}`);
  return new Uint8Array(await res.arrayBuffer()).slice(0, 16);
}

/** Konfirmasi setelah unggah: isi berkas diperiksa, lalu dicatat menunggu pemeriksaan panitia. */
export async function PUT(req: NextRequest) {
  try {
    const parsed = konfirmasiBerkasSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    const { token, kategori, mime, ukuran, path } = parsed.data;
    const admin = createAdminSupabase();
    const calon = await calonBolehUnggah(admin, token, kategori);
    if (calon instanceof NextResponse) return calon;
    const salah = periksaBerkas({ kategori, mime, ukuran });
    if (salah) return galat(salah, 400);
    if (!pathMilikCalon(path, calon.id, kategori)) return galat('Berkas tidak dikenal', 400);

    const tolakObjek = await periksaObjekUnggahan(path, ukuran, mime);
    if (tolakObjek) return galat(tolakObjek, 400);
    if (!isiCocok(await byteAwal(admin, path), mime)) {
      await admin.storage.from(bucketBerkas()).remove([path]);
      return galat('Isi berkas tidak dikenali. Unggah foto JPG, PNG, atau PDF asli.', 400);
    }

    if (kategori === 'PAS_FOTO') {
      const { error } = await admin.from('santri').update({ fotoFormalPath: path, updatedAt: new Date().toISOString() }).eq('id', calon.id);
      if (error) throw new Error(error.message);
      if (calon.fotoFormalPath && calon.fotoFormalPath !== path) await admin.storage.from(bucketBerkas()).remove([calon.fotoFormalPath]);
    } else {
      await saveDocument(admin, { santriId: calon.id, kategori, storagePath: path, statusVerifikasi: 'PENDING' });
    }
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('Simpan berkas pendaftaran error:', e);
    return galat('Berkas gagal disimpan. Coba unggah lagi.', 500);
  }
}
