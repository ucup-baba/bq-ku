import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { canManageUsers } from '@/lib/auth/roles';
import { requireRoom } from '@/lib/auth/session';
import { ambilIsi, simpanBagian } from '@/lib/db/situs-isi-repo';
import { jawabGalat, segarkanSitus } from '@/lib/situs/api';
import { BAGIAN_ISI } from '@/lib/situs/isi';
import { validationResponse } from '@/lib/validation/errors';
import { isiSitusSchema } from '@/lib/validation/situs';

const kiriman = z.object({ bagian: z.enum(BAGIAN_ISI as [string, ...string[]]), nilai: z.unknown() });

export async function GET() {
  try {
    const { user, supabase } = await requireRoom('situs');
    return NextResponse.json({ success: true, data: { ...(await ambilIsi(supabase)), bolehRekening: canManageUsers(user.roles) } });
  } catch (e) { return jawabGalat(e, 'Gagal memuat isi situs'); }
}

/** Satu bagian sekali simpan, supaya dua orang yang mengubah bagian berbeda tidak saling menimpa. */
export async function PATCH(req: NextRequest) {
  try {
    const { supabase } = await requireRoom('situs');
    const luar = kiriman.safeParse(await req.json().catch(() => null));
    if (!luar.success) return validationResponse(luar.error);
    const bagian = luar.data.bagian as keyof typeof isiSitusSchema.shape;
    const parsed = isiSitusSchema.shape[bagian].safeParse(luar.data.nilai);
    if (!parsed.success) return validationResponse(parsed.error);
    await simpanBagian(supabase, bagian, parsed.data);
    segarkanSitus();
    return NextResponse.json({ success: true, data: parsed.data });
  } catch (e) { return jawabGalat(e, 'Gagal menyimpan isi situs'); }
}
