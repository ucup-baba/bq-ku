import { NextRequest, NextResponse } from 'next/server';
import { requireRoom } from '@/lib/auth/session';
import { satuKabarMasuk, tandaiKabar } from '@/lib/db/donasi-masuk-repo';
import { jawabGalat } from '@/lib/situs/api';
import { periksaKabarSchema } from '@/lib/validation/donasi-masuk';
import { validationResponse } from '@/lib/validation/errors';

type Konteks = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Konteks) {
  try {
    const { supabase } = await requireRoom('donatur');
    return NextResponse.json({ success: true, data: await satuKabarMasuk(supabase, (await params).id) });
  } catch (e) { return jawabGalat(e, 'Gagal memuat kabar donasi'); }
}

/** "Tidak ketemu" atau dikembalikan ke daftar yang perlu dicek. "Cocok" ditandai saat suratnya disimpan. */
export async function PATCH(req: NextRequest, { params }: Konteks) {
  try {
    const { user, supabase } = await requireRoom('donatur');
    const parsed = periksaKabarSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    await tandaiKabar(supabase, (await params).id, parsed.data.status, user.id);
    return NextResponse.json({ success: true });
  } catch (e) { return jawabGalat(e, 'Gagal menyimpan hasil pemeriksaan'); }
}
