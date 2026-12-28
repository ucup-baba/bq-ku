import { NextRequest, NextResponse } from 'next/server';
import { BUCKET_BUKTI, buktiMilik, jumlahBukti, menungguDicek, pasangBukti, pathBukti } from '@/lib/db/donasi-masuk-repo';
import { periksaObjekUnggahan } from '@/lib/lembaga/konteks-berkas';
import { isiCocok, periksaBerkas } from '@/lib/pendaftaran/berkas';
import { byteAwal } from '@/lib/publik/penjaga';
import { idDariTiket } from '@/lib/situs/tiket-donasi';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { konfirmasiBuktiSchema, tiketBuktiSchema } from '@/lib/validation/donasi-masuk';
import { validationResponse } from '@/lib/validation/errors';

/** Unggahan per kabar, termasuk yang gagal; menahan tiket yang disalahgunakan. */
const MAKS_UNGGAHAN = 5;

const galat = (error: string, status: number) => NextResponse.json({ error }, { status });
const KEDALUWARSA = 'Buktinya tidak bisa disusulkan lagi lewat halaman ini.';

/** Tiket unggah langsung browser → Storage (melewati batas body 4,5 MB Vercel). Path ditentukan server. */
export async function POST(req: NextRequest) {
  try {
    const parsed = tiketBuktiSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    const { tiket, mime, ukuran } = parsed.data;
    const salah = periksaBerkas({ kategori: 'BUKTI', mime, ukuran });
    if (salah) return galat(salah, 400);
    const id = idDariTiket(tiket), admin = createAdminSupabase();
    if (!id || !(await menungguDicek(admin, id))) return galat(KEDALUWARSA, 403);
    if ((await jumlahBukti(admin, id)) >= MAKS_UNGGAHAN) return galat('Terlalu banyak unggahan untuk kabar ini.', 429);
    const path = pathBukti(id, mime, crypto.randomUUID());
    const { data, error } = await admin.storage.from(BUCKET_BUKTI).createSignedUploadUrl(path);
    if (error || !data) throw new Error(error?.message ?? 'tiket kosong');
    return NextResponse.json({ success: true, data: { path, url: data.signedUrl } });
  } catch (e) {
    console.error('Tiket bukti donasi error:', e);
    return galat('Buktinya gagal disiapkan. Coba lagi.', 500);
  }
}

/** Konfirmasi setelah unggah: isi berkas diperiksa dulu, baru dipasang di kabarnya. */
export async function PUT(req: NextRequest) {
  try {
    const parsed = konfirmasiBuktiSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    const { tiket, mime, ukuran, path } = parsed.data;
    const salah = periksaBerkas({ kategori: 'BUKTI', mime, ukuran });
    if (salah) return galat(salah, 400);
    const id = idDariTiket(tiket), admin = createAdminSupabase();
    if (!id || !(await menungguDicek(admin, id))) return galat(KEDALUWARSA, 403);
    if (!buktiMilik(path, id)) return galat('Berkas tidak dikenal.', 400);
    const tolak = await periksaObjekUnggahan(path, ukuran, mime, BUCKET_BUKTI);
    if (tolak) return galat(tolak, 400);
    if (!isiCocok(await byteAwal(admin, BUCKET_BUKTI, path), mime)) {
      await admin.storage.from(BUCKET_BUKTI).remove([path]);
      return galat('Isi berkasnya tidak dikenali. Pakai foto JPG, PNG, atau PDF.', 400);
    }
    await pasangBukti(admin, id, path);
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('Simpan bukti donasi error:', e);
    return galat('Buktinya gagal disimpan. Coba lagi.', 500);
  }
}
