import { NextRequest, NextResponse } from 'next/server';
import { requireRoom } from '@/lib/auth/session';
import { hapusKabar, satuKabar, ubahKabar } from '@/lib/db/situs-repo';
import { jawabGalat, segarkanSitus } from '@/lib/situs/api';
import { validationResponse } from '@/lib/validation/errors';
import { kabarSchema } from '@/lib/validation/kabar';

type Konteks = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Konteks) {
  try {
    const { supabase } = await requireRoom('situs');
    return NextResponse.json({ success: true, data: await satuKabar(supabase, (await params).id) });
  } catch (e) { return jawabGalat(e, 'Gagal memuat kabar'); }
}

export async function PATCH(req: NextRequest, { params }: Konteks) {
  try {
    const { supabase } = await requireRoom('situs');
    const parsed = kabarSchema.safeParse(await req.json());
    if (!parsed.success) return validationResponse(parsed.error);
    const data = await ubahKabar(supabase, (await params).id, parsed.data);
    if (data.status === 'TERBIT') segarkanSitus();
    return NextResponse.json({ success: true, data });
  } catch (e) { return jawabGalat(e, 'Gagal menyimpan kabar'); }
}

export async function DELETE(_req: NextRequest, { params }: Konteks) {
  try {
    const { supabase } = await requireRoom('situs');
    await hapusKabar(supabase, (await params).id);
    return NextResponse.json({ success: true });
  } catch (e) { return jawabGalat(e, 'Gagal menghapus kabar'); }
}
