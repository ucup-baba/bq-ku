import { Gabarito } from 'next/font/google';
import '@/app/situsbq/situs.css';
import '@/app/situsbq/halaman.css';

// latin-ext ikut dimuat di awal karena huruf ȷ (j tanpa titik) di judul ada di sana.
const gabarito = Gabarito({ variable: '--font-gabarito', subsets: ['latin', 'latin-ext'] });

/** Huruf dan gaya situs. Dipakai situsnya sendiri dan pratinjau kabar di dasbor. */
export function KerangkaSitus({ children }: { children: React.ReactNode }) {
  return <html lang="id"><body className={`${gabarito.variable} situs`}>{children}</body></html>;
}
