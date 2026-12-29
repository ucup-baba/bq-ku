import type { Metadata, Viewport } from 'next';
import { KerangkaSitus } from '@/components/situs-publik/KerangkaSitus';
import { alamatSitus, situsPercobaan } from '@/lib/situs/domain';

export const viewport: Viewport = { themeColor: '#ffffff', viewportFit: 'cover' };

export function generateMetadata(): Metadata {
  const alamat = alamatSitus();
  return {
    ...(alamat ? { metadataBase: new URL(alamat) } : {}),
    ...(situsPercobaan() ? { robots: { index: false, follow: false } } : {}),
    title: { default: 'Baitul Qowwam', template: '%s · Baitul Qowwam' },
    description: 'Rumah pemberdayaan untuk santri SMP, SMA, dan SMK di Tempel, Sleman. Setiap anak punya potensi yang bisa digali.',
    openGraph: { siteName: 'Baitul Qowwam', locale: 'id_ID', type: 'website' },
  };
}

export default function LayoutSitus({ children }: { children: React.ReactNode }) {
  return (
    <KerangkaSitus>
      <a className="s-loncat" href="#isi">Langsung ke isi</a>
      {children}
    </KerangkaSitus>
  );
}
