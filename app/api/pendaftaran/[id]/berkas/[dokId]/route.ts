import { NextRequest, NextResponse } from 'next/server';
import { requireUser, authErrorResponse } from '@/lib/auth/session';
import { periksaDokumen } from '@/lib/db/pendaftaran-repo';
import { periksaBerkasSchema } from '@/lib/validation/pendaftaran';
import { validationResponse } from '@/lib/validation/errors';

/** Hasil periksa satu berkas calon: disetujui atau perlu diganti (dengan catatan untuk wali). */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string; dokId: string }> }) {
  try {
    const { supabase } = await requireUser(['SUPERADMIN', 'ADMIN_SANTRI']);
    const parsed = periksaBerkasSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    const { id, dokId } = await ctx.params;
    const ok = await periksaDokumen(supabase, id, dokId, parsed.data);
    return ok ? NextResponse.json({ success: true }) : NextResponse.json({ error: 'Berkas tidak ditemukan' }, { status: 404 });
  } catch (e) {
    const authRes = authErrorResponse(e); if (authRes) return authRes;
    console.error('Periksa berkas pendaftaran error:', e);
    return NextResponse.json({ error: 'Hasil periksa gagal disimpan. Coba lagi.' }, { status: 500 });
  }
}
