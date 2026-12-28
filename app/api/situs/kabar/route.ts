import { NextRequest, NextResponse } from 'next/server';
import { requireRoom } from '@/lib/auth/session';
import { buatKabar, daftarKabar } from '@/lib/db/situs-repo';
import { jawabGalat } from '@/lib/situs/api';
import { validationResponse } from '@/lib/validation/errors';
import { kabarSchema } from '@/lib/validation/kabar';

export async function GET() {
  try {
    const { supabase } = await requireRoom('situs');
    return NextResponse.json({ success: true, data: await daftarKabar(supabase) });
  } catch (e) { return jawabGalat(e, 'Gagal memuat kabar'); }
}

/** Kabar baru selalu tersimpan sebagai draf. */
export async function POST(req: NextRequest) {
  try {
    const { user, supabase } = await requireRoom('situs');
    const parsed = kabarSchema.safeParse(await req.json());
    if (!parsed.success) return validationResponse(parsed.error);
    return NextResponse.json({ success: true, data: await buatKabar(supabase, parsed.data, user.id) }, { status: 201 });
  } catch (e) { return jawabGalat(e, 'Gagal menyimpan kabar'); }
}
