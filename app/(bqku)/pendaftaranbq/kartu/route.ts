import { ambilPengaturan } from '@/lib/db/pendaftaran-repo';
import { buatKartu, isiKartuPendaftaran } from '@/lib/situs/kartu';
import { createAdminSupabase } from '@/lib/supabase/admin';

/** Mengikuti saklar buka/tutup, jadi tidak dibuat saat build. */
export const dynamic = 'force-dynamic';

/** Gambar yang muncul saat tautan formulir pendaftaran dibagikan. */
export async function GET() {
  const p = await ambilPengaturan(createAdminSupabase());
  return new Response(new Uint8Array(await buatKartu(isiKartuPendaftaran(p))), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400' },
  });
}
