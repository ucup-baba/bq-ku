import { KakiSitus } from '@/components/situs-publik/KakiSitus';
import { NavSitus } from '@/components/situs-publik/NavSitus';
import { ambilSitus } from '@/lib/situs/data';
import { menuUtama } from '@/lib/situs/menu';

export default async function LayoutUtama({ children }: { children: React.ReactNode }) {
  const situs = await ambilSitus();
  return (
    <>
      <NavSitus menu={menuUtama(situs)} daftar={situs.daftar} alamat={situs.isi.profil.alamat} />
      <main id="isi" tabIndex={-1}>{children}</main>
      <KakiSitus situs={situs} />
    </>
  );
}
