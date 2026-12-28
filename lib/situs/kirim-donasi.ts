import type { Sapaan } from '@/lib/db/donatur-repo';
import type { Untuk } from './donasi';

/** Sisi browser dari kabar donasi: kirim kabar, unggah bukti, dan simpan gambar QRIS. */
export type KabarDonasi = { id: string; nama: string; sapaan: Sapaan; noWa: string; nominal: number; lewat: string; untuk: Untuk; situsWeb: string };

const ALAMAT = '/api/situs-publik/donasi';

async function kirim<T>(url: string, method: 'POST' | 'PUT', isi: unknown): Promise<T> {
  let res: Response;
  try { res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi) }); }
  catch { throw new Error('Tidak ada koneksi. Isianmu masih ada di sini, coba lagi sebentar lagi.'); }
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(Object.values((d.fields ?? {}) as Record<string, string>)[0] ?? d.error ?? 'Belum terkirim. Coba lagi.');
  return d.data as T;
}

/** Kiriman ulang dengan `id` yang sama memperbaiki kabar tadi, bukan membuat kabar kedua. */
export const kirimKabarDonasi = (k: KabarDonasi) => kirim<{ tiket: string }>(ALAMAT, 'POST', k);

/** Berkasnya langsung ke penyimpanan lewat tautan sekali pakai, lalu server memeriksa isinya. */
export async function unggahBukti(tiket: string, berkas: File): Promise<void> {
  const dasar = { tiket, mime: berkas.type, ukuran: berkas.size };
  const { path, url } = await kirim<{ path: string; url: string }>(`${ALAMAT}/bukti`, 'POST', dasar);
  const res = await fetch(url, { method: 'PUT', headers: { 'Content-Type': berkas.type }, body: berkas });
  if (!res.ok) throw new Error('Buktinya gagal diunggah.');
  await kirim(`${ALAMAT}/bukti`, 'PUT', { ...dasar, path });
}

/** HP memakai lembar bagikan supaya gambarnya bisa masuk galeri; laptop mengunduh. */
export async function simpanGambar(url: string): Promise<'bagi' | 'unduh' | 'gagal'> {
  try {
    const gambar = new Image();
    gambar.crossOrigin = 'anonymous';
    gambar.src = url;
    await gambar.decode();
    const kanvas = document.createElement('canvas');
    kanvas.width = gambar.naturalWidth;
    kanvas.height = gambar.naturalHeight;
    kanvas.getContext('2d')!.drawImage(gambar, 0, 0);
    const isi = await new Promise<Blob | null>(ok => kanvas.toBlob(ok, 'image/png'));
    if (!isi) return 'gagal';
    const berkas = new File([isi], 'qris-baitul-qowwam.png', { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [berkas] })) {
      await navigator.share({ files: [berkas] }).catch(() => {});
      return 'bagi';
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(isi);
    a.download = berkas.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return 'unduh';
  } catch { return 'gagal'; }
}
