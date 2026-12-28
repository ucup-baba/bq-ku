import { NextRequest, NextResponse } from 'next/server';
import { catatKabarDonasi } from '@/lib/db/donasi-masuk-repo';
import { bolehMencoba, PendaftaranBelumSiapError } from '@/lib/db/pendaftaran-repo';
import { jejakJaringan } from '@/lib/publik/penjaga';
import { GalatSitus } from '@/lib/situs/api';
import { buatTiket } from '@/lib/situs/tiket-donasi';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { kabarDonasiSchema } from '@/lib/validation/donasi-masuk';
import { validationResponse } from '@/lib/validation/errors';

/** Cukup longgar untuk satu acara yang tamunya memakai WiFi yang sama, cukup sempit untuk menahan robot. */
const MAKS_PER_JAM = 30;
const MAKS_BODY = 4_000;

const galat = (error: string, status: number) => NextResponse.json({ error }, { status });
const BELUM_BISA = 'Kabarnya belum bisa dikirim lewat halaman ini.';

/** Donatur mengabari sudah transfer. Uangnya belum tentu masuk, jadi hanya dicatat untuk dicek pengurus. */
export async function POST(req: NextRequest) {
  try {
    const teks = await req.text();
    if (teks.length > MAKS_BODY) return galat('Isiannya terlalu panjang.', 413);
    let body: unknown;
    try { body = JSON.parse(teks); } catch { return galat('Isiannya tidak terbaca. Muat ulang halaman, lalu coba lagi.', 400); }
    // Kolom umpan yang tidak terlihat manusia; hanya robot yang mengisinya.
    if ((body as { situsWeb?: unknown } | null)?.situsWeb) return galat(BELUM_BISA, 400);
    const parsed = kabarDonasiSchema.safeParse(body);
    if (!parsed.success) return validationResponse(parsed.error);

    const admin = createAdminSupabase();
    if (!(await bolehMencoba(admin, jejakJaringan(req, 'donasi'), MAKS_PER_JAM))) {
      return galat('Terlalu banyak kiriman dari jaringan ini. Coba lagi satu jam lagi.', 429);
    }
    await catatKabarDonasi(admin, parsed.data);
    return NextResponse.json({ success: true, data: { tiket: buatTiket(parsed.data.id) } }, { status: 201 });
  } catch (e) {
    console.error('Kabar donasi error:', e);
    // Migrasi belum dijalankan: pesannya untuk donatur, bukan untuk pengurus.
    if (e instanceof PendaftaranBelumSiapError || e instanceof GalatSitus) return galat(BELUM_BISA, 503);
    return galat('Kabarnya gagal disimpan. Coba kirim lagi.', 500);
  }
}
