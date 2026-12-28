import { NextRequest, NextResponse } from 'next/server';
import { requireRoom } from '@/lib/auth/session';
import { tautanBukti } from '@/lib/db/donasi-masuk-repo';
import { jawabGalat } from '@/lib/situs/api';

/** Membuka bukti transfer lewat tautan yang hanya berlaku dua menit. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase } = await requireRoom('donatur');
    return NextResponse.redirect(await tautanBukti(supabase, (await params).id), { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) { return jawabGalat(e, 'Gagal membuka bukti transfer'); }
}
