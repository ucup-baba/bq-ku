import { NextRequest, NextResponse } from 'next/server';
import { authErrorResponse, requireUser } from '@/lib/auth/session';
import { belumSiap } from '@/lib/db/pendaftaran-repo';
import { ubahIzin } from '@/lib/db/santri-izin-repo';
import { validationResponse } from '@/lib/validation/errors';
import { izinSantriSchema } from '@/lib/validation/santri';

type Ctx = { params: Promise<{ id: string }> };

/** Mencatat atau mencabut izin wali untuk nama dan foto santri di website. */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  try {
    const { user, supabase } = await requireUser(['SUPERADMIN', 'ADMIN_SANTRI']);
    const parsed = izinSantriSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    const { data, error } = await ubahIzin(supabase, (await ctx.params).id, parsed.data, user.id);
    if (belumSiap(error)) return NextResponse.json({ error: 'Catatan izin belum siap. Jalankan dulu migrasi 0023 di Supabase.' }, { status: 503 });
    if (error) throw new Error(error.message);
    if (!data) return NextResponse.json({ error: 'Santri tidak ditemukan' }, { status: 404 });
    return NextResponse.json({ success: true, data });
  } catch (e) {
    const authRes = authErrorResponse(e); if (authRes) return authRes;
    console.error('Izin santri error:', e);
    return NextResponse.json({ error: 'Izin gagal disimpan. Coba lagi.' }, { status: 500 });
  }
}
