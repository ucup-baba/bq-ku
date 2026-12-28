import { NextRequest, NextResponse } from 'next/server';
import { requireUser, authErrorResponse } from '@/lib/auth/session';
import { ambilWawancara, catat, tutupWawancara, WawancaraBelumSiapError } from '@/lib/db/wawancara-repo';
import { validationResponse } from '@/lib/validation/errors';
import { catatSchema, tutupSchema } from '@/lib/validation/wawancara';
import { kurangNilai } from '@/lib/wawancara/nilai';

type Ctx = { params: Promise<{ id: string }> };
const galat = (error: string, status: number) => NextResponse.json({ error }, { status });

function tangani(e: unknown) {
  const authRes = authErrorResponse(e); if (authRes) return authRes;
  if (e instanceof WawancaraBelumSiapError) return galat('Jalankan migrasi 0024_wawancara.sql dulu.', 409);
  console.error('Wawancara error:', e);
  return galat('Catatan gagal disimpan. Coba lagi.', 500);
}

/** Satu catatan atau penilaian petugas, tersimpan sendiri-sendiri. */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  try {
    const { supabase } = await requireUser(['SUPERADMIN', 'ADMIN_SANTRI']);
    const parsed = catatSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    const ok = await catat(supabase, (await ctx.params).id, parsed.data);
    return ok ? NextResponse.json({ success: true }) : galat('Wawancara ini sudah ditandai selesai. Buka lagi untuk mengubahnya.', 409);
  } catch (e) { return tangani(e); }
}

/** Tandai selesai (hasilnya harus lengkap) atau buka lagi. */
export async function PUT(req: NextRequest, ctx: Ctx) {
  try {
    const { user, supabase } = await requireUser(['SUPERADMIN', 'ADMIN_SANTRI']);
    const parsed = tutupSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    const { id } = await ctx.params;
    if (parsed.data.selesai) {
      const kurang = kurangNilai((await ambilWawancara(supabase, id))?.nilai ?? {});
      if (kurang.length) return galat(`${kurang.join('. ')}.`, 400);
    }
    return (await tutupWawancara(supabase, id, parsed.data.selesai, user.id)) ? NextResponse.json({ success: true }) : galat('Wawancara tidak ditemukan', 404);
  } catch (e) { return tangani(e); }
}
