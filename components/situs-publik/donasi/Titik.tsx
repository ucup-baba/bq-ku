import type { CSSProperties } from 'react';
import type { Warna } from '@/lib/situs/donasi';

export const gaya = (o: Record<`--${string}`, string | number>) => o as CSSProperties;

/** Huruf i atau j dengan titik berwarna. Hurufnya memakai ı dan ȷ; pembaca layar memakai aria-label judulnya. */
export function Berwarna({ huruf = 'ı', warna, titikRef }: { huruf?: 'ı' | 'ȷ'; warna: Warna; titikRef?: React.Ref<HTMLElement> }) {
  return <span className={`s-i ${huruf === 'ȷ' ? 's-j' : ''}`}>{huruf}<b ref={titikRef} className="s-tt dn-tw" style={gaya({ '--w': `var(--${warna})` })} /></span>;
}
export const Silang = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 5l14 14M19 5L5 19" /></svg>
);
