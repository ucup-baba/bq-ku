import { NextRequest, NextResponse } from 'next/server';
import { requireUser, authErrorResponse } from '@/lib/auth/session';
import { simpanPengaturan } from '@/lib/db/pendaftaran-repo';
import { pengaturanPendaftaranSchema } from '@/lib/validation/pendaftaran';
import { validationResponse } from '@/lib/validation/errors';

/** Buka/tutup formulir publik, tahun masuk, dan nomor WhatsApp panitia. */
export async function PUT(req: NextRequest) {
  try {
    const { user, supabase } = await requireUser(['SUPERADMIN', 'ADMIN_SANTRI']);
    const parsed = pengaturanPendaftaranSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    const ok = await simpanPengaturan(supabase, parsed.data, user.id);
    return ok
      ? NextResponse.json({ success: true, data: parsed.data })
      : NextResponse.json({ error: 'Pengaturan belum tersedia. Jalankan migrasi 0020_pendaftaran.sql dulu.' }, { status: 409 });
  } catch (e) {
    const authRes = authErrorResponse(e); if (authRes) return authRes;
    console.error('Pengaturan pendaftaran error:', e);
    return NextResponse.json({ error: 'Pengaturan gagal disimpan. Coba lagi.' }, { status: 500 });
  }
}
