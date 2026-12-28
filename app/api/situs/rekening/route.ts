import { NextRequest, NextResponse } from 'next/server';
import { canManageUsers } from '@/lib/auth/roles';
import { requireRoom } from '@/lib/auth/session';
import { simpanRekening } from '@/lib/db/situs-isi-repo';
import { GalatSitus, jawabGalat, segarkanSitus } from '@/lib/situs/api';
import { validationResponse } from '@/lib/validation/errors';
import { rekeningSitusSchema } from '@/lib/validation/situs';

/** Rekening dan QRIS donasi: hanya Superadmin, karena salah satu angka berarti uangnya ke orang lain. */
export async function PUT(req: NextRequest) {
  try {
    const { user, supabase } = await requireRoom('situs');
    if (!canManageUsers(user.roles)) throw new GalatSitus(403, 'Rekening hanya bisa diubah Superadmin.');
    const parsed = rekeningSitusSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return validationResponse(parsed.error);
    await simpanRekening(supabase, parsed.data, user.id);
    segarkanSitus();
    return NextResponse.json({ success: true, data: parsed.data });
  } catch (e) { return jawabGalat(e, 'Gagal menyimpan rekening'); }
}
