import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { bolehMencoba, calonDariToken } from '@/lib/db/pendaftaran-repo';
import { ambilWawancaraKeluarga, kirimJawaban, konteksCalon, tatibUntuk, WawancaraBelumSiapError } from '@/lib/db/wawancara-repo';
import { jejakJaringan } from '@/lib/publik/penjaga';
import { validationResponse } from '@/lib/validation/errors';
import { jawabanKeluargaSchema } from '@/lib/validation/wawancara';
import { bolehMengisi } from '@/lib/wawancara/jadwal';
import { periksaBagian } from '@/lib/wawancara/jawaban';
import { pisahTatib } from '@/lib/wawancara/tatib';

const MAKS_PER_JAM = 60;
const MAKS_BODY = 40_000;

const galat = (error: string, status: number, code?: string) => NextResponse.json({ error, code }, { status });

/** Jawaban formulir wawancara dari keluarga. Satu bagian dikirim sekali, lalu terkunci. */
export async function POST(req: NextRequest) {
  try {
    const teks = await req.text();
    if (teks.length > MAKS_BODY) return galat('Isian terlalu panjang', 413);
    let body: unknown;
    try { body = JSON.parse(teks); } catch { return galat('Isian tidak terbaca. Muat ulang halaman lalu coba lagi.', 400); }
    const parsed = jawabanKeluargaSchema.safeParse(body);
    if (!parsed.success) return validationResponse(parsed.error);
    const { token, bagian, tatibId, jawaban } = parsed.data;

    const admin = createAdminSupabase();
    if (!(await bolehMencoba(admin, jejakJaringan(req, 'wawancara'), MAKS_PER_JAM))) return galat('Terlalu banyak percobaan. Coba lagi nanti.', 429, 'TERLALU_SERING');
    const calon = await calonDariToken(admin, token);
    if (!calon) return galat('Tautan tidak berlaku lagi. Minta tautan baru ke panitia.', 404);
    if (!bolehMengisi(calon.statusPendaftaran)) return galat('Formulir wawancara sudah ditutup karena pendaftaran ini sudah diputuskan.', 403);

    const [w, konteks] = await Promise.all([ambilWawancaraKeluarga(admin, calon.id), konteksCalon(admin, calon.id)]);
    if (bagian === 'ortu' ? w?.ortuDikirimAt : w?.anakDikirimAt) return galat('Bagian ini sudah pernah dikirim.', 409, 'SUDAH_DIKIRIM');
    if (w?.selesaiAt) return galat('Wawancara sudah selesai, jadi formulirnya ditutup.', 403);
    const tatib = await tatibUntuk(admin, w?.tatibId, konteks.jenisKelamin);
    // Yang disetujui harus sama dengan yang dibaca.
    if ((tatib?.id ?? null) !== tatibId) return galat('Tata tertibnya baru saja diperbarui. Muat ulang halaman ini, lalu baca bagian tata tertib lagi.', 409, 'TATIB_BERUBAH');

    const hasil = periksaBagian(bagian, konteks, pisahTatib(tatib?.butir ?? []).pokok, jawaban);
    if (Object.keys(hasil.galat).length) return NextResponse.json({ error: 'Validasi gagal', fields: hasil.galat }, { status: 400 });
    if (!(await kirimJawaban(admin, calon.id, bagian, hasil.data, tatibId))) return galat('Bagian ini sudah pernah dikirim.', 409, 'SUDAH_DIKIRIM');
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (e) {
    if (e instanceof WawancaraBelumSiapError) return galat('Formulir wawancara belum dibuka.', 403);
    console.error('Jawaban wawancara error:', e);
    return galat('Jawaban gagal disimpan. Coba kirim lagi.', 500);
  }
}
