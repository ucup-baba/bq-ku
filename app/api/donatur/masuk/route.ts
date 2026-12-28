import { after, NextResponse } from 'next/server';
import { requireRoom } from '@/lib/auth/session';
import { bersihkanKabarLama, daftarKabarMasuk } from '@/lib/db/donasi-masuk-repo';
import { jawabGalat } from '@/lib/situs/api';
import { createAdminSupabase } from '@/lib/supabase/admin';

/** Kabar donasi dari situs. Yang tidak ketemu lebih dari 90 hari dibersihkan sesudah jawabannya terkirim. */
export async function GET() {
  try {
    const { supabase } = await requireRoom('donatur');
    const data = await daftarKabarMasuk(supabase);
    after(() => bersihkanKabarLama(createAdminSupabase()).catch(e => console.error('Bersih-bersih kabar donasi:', e)));
    return NextResponse.json({ success: true, data });
  } catch (e) { return jawabGalat(e, 'Gagal memuat donasi dari website'); }
}
