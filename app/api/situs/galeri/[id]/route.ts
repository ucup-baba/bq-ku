import { NextRequest, NextResponse } from 'next/server';
import { requireRoom } from '@/lib/auth/session';
import { hapusFoto, ubahFoto } from '@/lib/db/situs-galeri-repo';
import { jawabGalat, segarkanSitus } from '@/lib/situs/api';
import { validationResponse } from '@/lib/validation/errors';
import { ubahFotoSchema } from '@/lib/validation/situs-dasbor';

type Konteks = { params: Promise<{ id: string }> };

/** Menampilkan foto wajib disertai `izin`: tidak ada wajah santri, atau walinya sudah setuju. */
export async function PATCH(req: NextRequest, { params }: Konteks) {
  try {
    const { supabase } = await requireRoom('situs');
    const parsed = ubahFotoSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    const data = await ubahFoto(supabase, (await params).id, parsed.data);
    segarkanSitus();
    return NextResponse.json({ success: true, data });
  } catch (e) { return jawabGalat(e, 'Gagal menyimpan foto'); }
}

export async function DELETE(_req: NextRequest, { params }: Konteks) {
  try {
    const { supabase } = await requireRoom('situs');
    await hapusFoto(supabase, (await params).id);
    segarkanSitus();
    return NextResponse.json({ success: true });
  } catch (e) { return jawabGalat(e, 'Gagal menghapus foto'); }
}
