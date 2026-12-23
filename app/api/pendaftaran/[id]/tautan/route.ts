import { NextRequest, NextResponse } from 'next/server';
import { requireUser, authErrorResponse } from '@/lib/auth/session';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { buatTautan } from '@/lib/db/pendaftaran-repo';

/** Tautan tanda bukti baru untuk wali. Tabelnya hanya bisa ditulis service role, jadi hak dicek dulu di sini. */
export async function POST(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { supabase } = await requireUser(['SUPERADMIN', 'ADMIN_SANTRI']);
    const { id } = await ctx.params;
    const { data } = await supabase.from('santri').select('id').eq('id', id).not('nomorPendaftaran', 'is', null).maybeSingle();
    if (!data) return NextResponse.json({ error: 'Pendaftar tidak ditemukan' }, { status: 404 });
    return NextResponse.json({ success: true, data: await buatTautan(createAdminSupabase(), id) }, { status: 201 });
  } catch (e) {
    const authRes = authErrorResponse(e); if (authRes) return authRes;
    console.error('Tautan pendaftaran error:', e);
    return NextResponse.json({ error: 'Tautan gagal dibuat. Coba lagi.' }, { status: 500 });
  }
}
