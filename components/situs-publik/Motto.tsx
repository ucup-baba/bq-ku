'use client';
import { useEffect, useRef } from 'react';
import { geserMotto, jepit } from '@/lib/situs/adegan';
import type { IsiSitus } from '@/lib/situs/isi';
import { GambarSitus } from './GambarSitus';

/** Motto melintas ke samping mengikuti gulir. Pada susunan diam ditulis berbaris biasa. */
export function Motto({ motto }: { motto: IsiSitus['motto'] }) {
  const akar = useRef<HTMLElement>(null);
  const tulisan = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const e = akar.current!, t = tulisan.current!, beranda = e.closest<HTMLElement>('.s-beranda')!;
    let antre = 0;
    const gambar = () => {
      antre = 0;
      if (beranda.dataset.mode !== 'gerak') { t.style.transform = ''; return; }
      const kotak = e.getBoundingClientRect(), tinggi = innerHeight;
      const z = jepit((-kotak.top + tinggi * 0.35) / (kotak.height - tinggi * 0.65));
      t.style.transform = `translateX(${geserMotto(e.clientWidth, t.offsetWidth, z).toFixed(1)}px)`;
    };
    const minta = () => { antre ||= requestAnimationFrame(gambar); };
    minta();
    addEventListener('scroll', minta, { passive: true });
    addEventListener('resize', minta);
    return () => { cancelAnimationFrame(antre); removeEventListener('scroll', minta); removeEventListener('resize', minta); };
  }, []);
  return (
    <section ref={akar} className="s-motto" aria-label="Motto">
      <div className="s-motto-lekat">
        {motto.foto && <div className="s-motto-foto"><GambarSitus foto={motto.foto} /></div>}
        <h2 ref={tulisan} className="s-jalan s-tebal">
          {motto.baris.map((b, i) => <span key={i}>{b.replace(/\.$/, '')}<i>.</i>{' '}</span>)}
        </h2>
        {motto.keterangan && <p className="s-motto-ket">{motto.keterangan}</p>}
      </div>
    </section>
  );
}
