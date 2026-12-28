import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import { canManageUsers } from '@/lib/auth/roles';
import { requireRoom } from '@/lib/auth/session';
import { simpanGambar } from '@/lib/db/situs-repo';
import { GalatSitus, jawabGalat } from '@/lib/situs/api';
import { LEBAR_GAMBAR } from '@/lib/situs/gambar';

/** Di bawah batas body 4,5 MB Vercel; browser sudah mengecilkan foto besar sebelum mengirim. */
const BATAS = 4 * 1024 * 1024;

/**
 * Satu foto disimpan dalam tiga lebar WebP. Keterangan kamera di dalamnya (termasuk lokasi GPS) ikut terbuang
 * karena sharp tidak menyalinnya. `untuk=rekening` dipakai gambar QRIS, khusus Superadmin.
 */
export async function POST(req: NextRequest) {
  try {
    const { user, supabase } = await requireRoom('situs');
    const form = await req.formData(), berkas = form.get('berkas');
    const rekening = form.get('untuk') === 'rekening';
    if (rekening && !canManageUsers(user.roles)) throw new GalatSitus(403, 'Gambar QRIS hanya bisa diganti Superadmin.');
    if (!(berkas instanceof File)) throw new GalatSitus(400, 'Pilih fotonya dulu.');
    if (berkas.size > BATAS) throw new GalatSitus(400, 'Fotonya terlalu besar (maks. 4 MB).');
    let isi: { lebar: number; webp: Buffer }[], rasio: number;
    try {
      const asli = Buffer.from(await berkas.arrayBuffer());
      const hasil = await Promise.all(LEBAR_GAMBAR.map(async lebar => {
        const { data, info } = await sharp(asli).rotate().resize({ width: lebar, withoutEnlargement: true }).webp({ quality: rekening ? 92 : 78 }).toBuffer({ resolveWithObject: true });
        return { lebar, webp: data, rasio: info.width / info.height };
      }));
      isi = hasil;
      rasio = hasil[hasil.length - 1].rasio;
    } catch {
      throw new GalatSitus(400, 'Berkas ini tidak bisa dibaca sebagai foto. Pakai JPG, PNG, atau WebP.');
    }
    const path = `${rekening ? 'rekening' : 'gambar'}/${randomUUID()}`;
    await simpanGambar(supabase, path, isi);
    return NextResponse.json({ success: true, data: { path, rasio: Math.round(rasio * 1000) / 1000 } }, { status: 201 });
  } catch (e) { return jawabGalat(e, 'Gagal mengunggah foto'); }
}
