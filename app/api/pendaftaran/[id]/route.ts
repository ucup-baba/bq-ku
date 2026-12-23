import { NextRequest, NextResponse } from 'next/server';
import { requireUser, authErrorResponse } from '@/lib/auth/session';
import { putuskan } from '@/lib/db/pendaftaran-repo';
import { putusanSchema } from '@/lib/validation/pendaftaran';
import { validationResponse } from '@/lib/validation/errors';

/** Keputusan panitia: terima, tidak diterima, atau kembalikan menjadi calon. */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { user, supabase } = await requireUser(['SUPERADMIN', 'ADMIN_SANTRI']);
    const parsed = putusanSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    const ok = await putuskan(supabase, (await ctx.params).id, parsed.data, user.id);
    return ok ? NextResponse.json({ success: true }) : NextResponse.json({ error: 'Pendaftar tidak ditemukan' }, { status: 404 });
  } catch (e) {
    const authRes = authErrorResponse(e); if (authRes) return authRes;
    console.error('Keputusan pendaftaran error:', e);
    return NextResponse.json({ error: 'Keputusan gagal disimpan. Coba lagi.' }, { status: 500 });
  }
}
