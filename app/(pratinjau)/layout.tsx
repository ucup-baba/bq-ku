import type { Metadata } from 'next';
import { KerangkaSitus } from '@/components/situs-publik/KerangkaSitus';

export const metadata: Metadata = { title: 'Pratinjau — BQ-ku', robots: { index: false } };

/** Akar sendiri supaya pratinjau memakai huruf dan gaya situs, bukan gaya dasbor. Dijaga proxy sebagai bagian Website. */
export default function LayoutPratinjau({ children }: { children: React.ReactNode }) {
  return <KerangkaSitus>{children}</KerangkaSitus>;
}
