import { NextRequest, NextResponse } from 'next/server';
import { requireRoom } from '@/lib/auth/session';
import { daftarGaleri, tambahFoto } from '@/lib/db/situs-galeri-repo';
import { jawabGalat } from '@/lib/situs/api';
import { validationResponse } from '@/lib/validation/errors';
import { fotoBaruSchema } from '@/lib/validation/situs-dasbor';

export async function GET() {
  try {
    const { supabase } = await requireRoom('situs');
    return NextResponse.json({ success: true, data: await daftarGaleri(supabase) });
  } catch (e) { return jawabGalat(e, 'Gagal memuat galeri'); }
}

export async function POST(req: NextRequest) {
  try {
    const { user, supabase } = await requireRoom('situs');
    const parsed = fotoBaruSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    return NextResponse.json({ success: true, data: await tambahFoto(supabase, parsed.data.foto, user.id) }, { status: 201 });
  } catch (e) { return jawabGalat(e, 'Gagal menyimpan foto'); }
}
