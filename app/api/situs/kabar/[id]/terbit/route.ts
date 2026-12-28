import { NextRequest, NextResponse } from 'next/server';
import { requireRoom } from '@/lib/auth/session';
import { tarikKabar, terbitkanKabar } from '@/lib/db/situs-repo';
import { jawabGalat, segarkanSitus } from '@/lib/situs/api';
import { validationResponse } from '@/lib/validation/errors';
import { terbitkanSchema } from '@/lib/validation/kabar';

type Konteks = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Konteks) {
  try {
    const { supabase } = await requireRoom('situs');
    const parsed = terbitkanSchema.safeParse(await req.json());
    if (!parsed.success) return validationResponse(parsed.error);
    const data = await terbitkanKabar(supabase, (await params).id, parsed.data);
    segarkanSitus();
    return NextResponse.json({ success: true, data });
  } catch (e) { return jawabGalat(e, 'Gagal menerbitkan kabar'); }
}

/** Menarik kabar dari situs; tulisannya kembali menjadi draf. */
export async function DELETE(_req: NextRequest, { params }: Konteks) {
  try {
    const { supabase } = await requireRoom('situs');
    const data = await tarikKabar(supabase, (await params).id);
    segarkanSitus();
    return NextResponse.json({ success: true, data });
  } catch (e) { return jawabGalat(e, 'Gagal menarik kabar'); }
}
