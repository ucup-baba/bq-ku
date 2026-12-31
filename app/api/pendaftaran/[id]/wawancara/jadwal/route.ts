import { NextRequest, NextResponse } from 'next/server';
import { requireUser, authErrorResponse } from '@/lib/auth/session';
import { simpanJadwal, yangBentrok, WawancaraBelumSiapError } from '@/lib/db/wawancara-repo';
import { validationResponse } from '@/lib/validation/errors';
import { jadwalSchema } from '@/lib/validation/wawancara';

/** Tanggal, jam (WIB), tempat, pengurus, dan petugas wawancara. Satu orang memegang satu keluarga pada satu waktu. Keluarga melihatnya di tautan mereka. */
export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { supabase } = await requireUser(['SUPERADMIN', 'ADMIN_SANTRI']);
    const parsed = jadwalSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    const { id } = await ctx.params;
    const { data } = await supabase.from('santri').select('id').eq('id', id).not('nomorPendaftaran', 'is', null).maybeSingle();
    if (!data) return NextResponse.json({ error: 'Pendaftar tidak ditemukan' }, { status: 404 });
    const bentrok = await yangBentrok(supabase, id, parsed.data);
    if (bentrok) {
      const pesan = `${parsed.data[bentrok]} sudah mewawancarai keluarga lain di sekitar jam itu. Pilih jam atau orang lain.`;
      return NextResponse.json({ error: 'Validasi gagal', fields: { [bentrok]: pesan } }, { status: 409 });
    }
    await simpanJadwal(supabase, id, parsed.data);
    return NextResponse.json({ success: true, data: parsed.data });
  } catch (e) {
    const authRes = authErrorResponse(e); if (authRes) return authRes;
    if (e instanceof WawancaraBelumSiapError) return NextResponse.json({ error: 'Jalankan migrasi 0024_wawancara.sql dan 0025_pengurus_wawancara.sql dulu.' }, { status: 409 });
    console.error('Jadwal wawancara error:', e);
    return NextResponse.json({ error: 'Jadwal gagal disimpan. Coba lagi.' }, { status: 500 });
  }
}
