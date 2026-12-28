import { srcSetGambar, urlGambar } from '@/lib/situs/gambar';
import type { Foto } from '@/lib/situs/isi';

/** `sizes` = lebar foto di layar, supaya HP tidak mengunduh ukuran laptop. Bagian penting foto dijaga tetap terlihat. */
export function GambarSitus({ foto, sizes = '100vw', alt = foto.alt, segera }: { foto: Foto; sizes?: string; alt?: string; segera?: boolean }) {
  return (
    <img src={urlGambar(foto.path)} srcSet={srcSetGambar(foto.path)} sizes={sizes} alt={alt} decoding="async"
      loading={segera ? 'eager' : 'lazy'} style={{ objectPosition: `${foto.x}% ${foto.y}%` }} />
  );
}
