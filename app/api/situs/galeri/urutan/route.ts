import { NextRequest, NextResponse } from 'next/server';
import { requireRoom } from '@/lib/auth/session';
import { urutkanGaleri } from '@/lib/db/situs-galeri-repo';
import { jawabGalat, segarkanSitus } from '@/lib/situs/api';
import { validationResponse } from '@/lib/validation/errors';
import { urutanSchema } from '@/lib/validation/situs-dasbor';

export async function PUT(req: NextRequest) {
  try {
    const { supabase } = await requireRoom('situs');
    const parsed = urutanSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    await urutkanGaleri(supabase, parsed.data.id);
    segarkanSitus();
    return NextResponse.json({ success: true });
  } catch (e) { return jawabGalat(e, 'Gagal menyimpan urutan'); }
}
