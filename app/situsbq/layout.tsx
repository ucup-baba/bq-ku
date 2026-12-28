import type { Metadata, Viewport } from 'next';
import { Gabarito } from 'next/font/google';
import './situs.css';
import { alamatSitus } from '@/lib/situs/domain';

// latin-ext ikut dimuat di awal karena huruf ȷ (j tanpa titik) di judul ada di sana.
const gabarito = Gabarito({ variable: '--font-gabarito', subsets: ['latin', 'latin-ext'] });

export const viewport: Viewport = { themeColor: '#ffffff', viewportFit: 'cover' };

export function generateMetadata(): Metadata {
  const alamat = alamatSitus();
  return {
    ...(alamat ? { metadataBase: new URL(alamat) } : {}),
    title: { default: 'Baitul Qowwam', template: '%s · Baitul Qowwam' },
    description: 'Rumah pemberdayaan untuk santri SMP, SMA, dan SMK di Tempel, Sleman. Setiap anak punya potensi yang bisa digali.',
    openGraph: { siteName: 'Baitul Qowwam', locale: 'id_ID', type: 'website' },
  };
}

export default function LayoutSitus({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className={`${gabarito.variable} situs`}>
        <a className="s-loncat" href="#isi">Langsung ke isi</a>
        {children}
      </body>
    </html>
  );
}
