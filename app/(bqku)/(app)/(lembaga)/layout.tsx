import { ModeRuangProvider } from '@/components/ruang/ModeRuang';

/** Halaman santri/donatur/surat di bagian Lembaga memakai komponen yang sama, tetapi hanya baca. */
export default function LembagaLayout({ children }: { children: React.ReactNode }) {
  return <ModeRuangProvider mode="lembaga">{children}</ModeRuangProvider>;
}
