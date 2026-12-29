import type { Metadata } from 'next';

/** Ukuran kartu yang muncul saat tautan dibagikan di WhatsApp dan media sosial. */
export const UKURAN_KARTU = { width: 1200, height: 630 } as const;

/** Naikkan setiap kali rupa kartunya berubah, supaya WhatsApp mengambil gambar yang baru. */
const RUPA = '2';

/**
 * Metadata kartu untuk satu halaman. `openGraph` milik halaman menggantikan milik layout seluruhnya, jadi nama situs ditulis lagi di sini.
 * `kartu` = nama kartu di situs, atau alamat lengkap untuk halaman di luar domain situs.
 * WhatsApp dan Facebook menyimpan gambar menurut alamatnya; `versi` mengubah alamat itu setiap kali isinya berubah.
 */
export function kartuTautan({ jalur, kartu, alt, versi, judul, terbit }: {
  jalur: string; kartu: string; alt: string; versi?: string; judul?: string; terbit?: string;
}): Pick<Metadata, 'openGraph' | 'twitter'> {
  const gambar = { url: `${/^https?:/.test(kartu) ? kartu : `/kartu/${kartu}`}?v=${versi ? `${RUPA}-${versi}` : RUPA}`, ...UKURAN_KARTU, type: 'image/jpeg', alt };
  return {
    openGraph: {
      siteName: 'Baitul Qowwam', locale: 'id_ID', url: jalur, images: [gambar],
      ...(judul ? { title: judul } : {}),
      ...(terbit ? { type: 'article' as const, publishedTime: terbit } : { type: 'website' as const }),
    },
    twitter: { card: 'summary_large_image', images: [gambar], ...(judul ? { title: judul } : {}) },
  };
}

/** Judul panjang dipotong di batas kata supaya paling banyak tiga baris di kartu. */
export function judulKartu(judul: string, maks = 96): string {
  if (judul.length <= maks) return judul;
  const potong = judul.slice(0, maks);
  return `${potong.slice(0, potong.lastIndexOf(' ') > 0 ? potong.lastIndexOf(' ') : maks).replace(/[\s,.:;–-]+$/, '')}…`;
}

export type Bidik = { x: number; y: number; diX?: number; besar?: number };

/** Potongan foto yang mengisi kartu. `x`,`y` = bagian penting foto (0–1), `diX` = letaknya di kartu, `besar` = pembesaran. */
export function potongFoto(lebar: number, tinggi: number, { x, y, diX = 0.5, besar = 1 }: Bidik) {
  const skala = Math.max(UKURAN_KARTU.width / lebar, UKURAN_KARTU.height / tinggi) * besar;
  const width = Math.min(lebar, Math.round(UKURAN_KARTU.width / skala)), height = Math.min(tinggi, Math.round(UKURAN_KARTU.height / skala));
  const jepit = (n: number, maks: number) => Math.round(Math.min(Math.max(n, 0), maks));
  return { left: jepit(x * lebar - diX * width, lebar - width), top: jepit(y * tinggi - height / 2, tinggi - height), width, height };
}
