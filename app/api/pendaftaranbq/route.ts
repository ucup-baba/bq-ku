import { createHmac } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { kunciSesi } from '@/lib/bagikan/keamanan';
import { DuplicateNikError } from '@/lib/db/santri-repo';
import { ambilPengaturan, bolehMencoba, buatCalon, buatTautan, PendaftaranBelumSiapError } from '@/lib/db/pendaftaran-repo';
import { pendaftaranSchema } from '@/lib/validation/pendaftaran';
import { validationResponse } from '@/lib/validation/errors';

/** Cukup longgar untuk satu WiFi kantor saat hari pendaftaran, cukup sempit untuk menahan robot. */
const MAKS_PER_JAM = 20;
const MAKS_BODY = 20_000;

/** Hash alamat jaringan: cukup untuk membatasi percobaan tanpa menyimpan alamat IP pendaftar. */
function jejakJaringan(req: NextRequest): string {
  const ip = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'tanpa-ip';
  return createHmac('sha256', kunciSesi()).update(`daftar:${ip}`).digest('hex');
}

const galat = (error: string, status: number, code?: string) => NextResponse.json({ error, code }, { status });

/** Kiriman formulir publik: menyimpan calon santri dan mengembalikan tautan tanda buktinya. */
export async function POST(req: NextRequest) {
  try {
    const teks = await req.text();
    if (teks.length > MAKS_BODY) return galat('Isian terlalu panjang', 413);
    let body: unknown;
    try { body = JSON.parse(teks); } catch { return galat('Isian tidak terbaca. Muat ulang halaman lalu coba lagi.', 400); }
    // Kolom umpan yang tidak terlihat manusia; hanya robot yang mengisinya.
    if ((body as { situsWeb?: unknown } | null)?.situsWeb) return galat('Pendaftaran tidak bisa dikirim. Muat ulang halaman lalu coba lagi.', 400);

    const admin = createAdminSupabase();
    const pengaturan = await ambilPengaturan(admin);
    if (!pengaturan.buka) return galat('Pendaftaran sedang ditutup', 403, 'DITUTUP');
    const parsed = pendaftaranSchema.safeParse(body);
    if (!parsed.success) return validationResponse(parsed.error);
    if (!(await bolehMencoba(admin, jejakJaringan(req), MAKS_PER_JAM))) {
      return galat('Terlalu banyak pendaftaran dari jaringan ini. Coba lagi satu jam lagi.', 429, 'TERLALU_SERING');
    }

    const calon = await buatCalon(admin, parsed.data, pengaturan.tahunMasuk);
    try {
      const { token } = await buatTautan(admin, calon.id);
      return NextResponse.json({ success: true, data: { nomor: calon.nomor, token } }, { status: 201 });
    } catch (e) {
      // Tanpa tautan, wali tidak punya jalan kembali; batalkan supaya NIK-nya bisa didaftarkan lagi.
      await admin.from('santri').delete().eq('id', calon.id);
      throw e;
    }
  } catch (e) {
    if (e instanceof DuplicateNikError) {
      return NextResponse.json({
        error: 'NIK ini sudah terdaftar. Buka tautan tanda bukti yang pernah Anda terima, atau hubungi panitia.',
        code: 'NIK_GANDA', fields: { nik: 'NIK ini sudah terdaftar' },
      }, { status: 409 });
    }
    if (e instanceof PendaftaranBelumSiapError) return galat('Pendaftaran sedang ditutup', 403, 'DITUTUP');
    console.error('Pendaftaran publik error:', e);
    return galat('Pendaftaran gagal disimpan. Coba kirim lagi.', 500);
  }
}
