'use client';
import { createBrowserSupabase } from '@/lib/supabase/client';
import { periksaBerkas, type KategoriDaftar } from './berkas';

const SISI_MAKS = 2048;

/**
 * Foto kamera HP bisa 5–12 MB. Dikecilkan ke sisi 2048px (tulisan KK/akta tetap terbaca) agar cepat
 * di jaringan lambat; sekaligus mengubah WebP/HEIC yang bisa dibaca browser menjadi JPG.
 */
export async function siapkanBerkas(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) return file;
  try {
    const gambar = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const skala = Math.min(1, SISI_MAKS / Math.max(gambar.width, gambar.height));
    if (skala === 1 && file.size < 1_500_000 && (file.type === 'image/jpeg' || file.type === 'image/png')) { gambar.close(); return file; }
    const kanvas = document.createElement('canvas');
    kanvas.width = Math.round(gambar.width * skala);
    kanvas.height = Math.round(gambar.height * skala);
    const ctx = kanvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, kanvas.width, kanvas.height);
    ctx.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
    gambar.close();
    const blob = await new Promise<Blob | null>(r => kanvas.toBlob(r, 'image/jpeg', 0.85));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
  } catch { return file; }
}

const kirim = async (method: 'POST' | 'PUT', isi: object) => {
  const res = await fetch('/api/pendaftaranbq/berkas', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || 'Berkas gagal diunggah. Coba lagi.');
  return json.data;
};

/** Unggah satu berkas calon: minta tiket, kirim ke storage, lalu konfirmasi. Melempar Error berpesan siap tampil. */
export async function unggahBerkas(token: string, kategori: KategoriDaftar, file: File): Promise<void> {
  const siap = await siapkanBerkas(file);
  const data = { token, kategori, mime: siap.type, ukuran: siap.size };
  const salah = periksaBerkas(data);
  if (salah) throw new Error(salah);
  try {
    const t = await kirim('POST', data);
    const { error } = await createBrowserSupabase().storage.from(t.bucket).uploadToSignedUrl(t.path, t.tiket, siap, { contentType: siap.type });
    if (error) throw new Error('Unggahan terputus. Coba lagi.');
    await kirim('PUT', { ...data, path: t.path });
  } catch (e) {
    throw e instanceof TypeError ? new Error('Tidak ada koneksi. Periksa internet lalu coba lagi.') : e;
  }
}
