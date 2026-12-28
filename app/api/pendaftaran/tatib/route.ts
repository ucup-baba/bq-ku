import { NextRequest, NextResponse } from 'next/server';
import { requireUser, authErrorResponse } from '@/lib/auth/session';
import { simpanTatib, WawancaraBelumSiapError } from '@/lib/db/wawancara-repo';
import { validationResponse } from '@/lib/validation/errors';
import { tatibSchema } from '@/lib/validation/wawancara';

/** Menyimpan tata tertib sebagai versi baru; keluarga yang sudah menyetujui versi lama tidak terpengaruh. */
export async function POST(req: NextRequest) {
  try {
    const { user, supabase } = await requireUser(['SUPERADMIN', 'ADMIN_SANTRI']);
    const parsed = tatibSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    return NextResponse.json({ success: true, data: await simpanTatib(supabase, parsed.data, user.id) }, { status: 201 });
  } catch (e) {
    const authRes = authErrorResponse(e); if (authRes) return authRes;
    if (e instanceof WawancaraBelumSiapError) return NextResponse.json({ error: 'Jalankan migrasi 0024_wawancara.sql dulu.' }, { status: 409 });
    console.error('Tata tertib error:', e);
    return NextResponse.json({ error: 'Tata tertib gagal disimpan. Coba lagi.' }, { status: 500 });
  }
}
