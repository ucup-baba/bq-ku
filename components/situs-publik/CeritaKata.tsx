'use client';
import { useState } from 'react';
import Link from 'next/link';
import type { CeritaKata as Cerita } from '@/lib/situs/isi';
import { GambarSitus } from './GambarSitus';

/** Kata-kata pengganti "apa saja", masing-masing membuka satu cerita. Yang pertama sudah terbuka. */
export function CeritaKata({ cerita }: { cerita: Cerita[] }) {
  const [buka, setBuka] = useState(0);
  return (
    <div>
      {cerita.map((c, i) => {
        const terbuka = i === buka, polos = !c.foto && !c.besar;
        return (
          <div key={i} className="s-baris">
            <h3>
              <button type="button" aria-expanded={terbuka} aria-controls={`cerita-${i}`} onClick={() => setBuka(terbuka ? -1 : i)}>
                <span className="s-tebal s-kt">{c.kata}</span>{' '}
                <span className="s-ring"><span>{c.ringkas}</span><span className="s-plus" aria-hidden="true" /></span>
              </button>
            </h3>
            <div className="s-lipat" id={`cerita-${i}`} data-buka={terbuka ? 'ya' : 'tidak'}>
              <div>
                <div className={`s-dua ${polos ? 'satu' : ''}`}>
                  {!polos && (
                    <div className="s-petak">
                      {c.foto ? <GambarSitus foto={c.foto} sizes="(max-width: 760px) 92vw, 56vw" /> : (
                        <div>
                          <p className={`s-tebal s-petak-besar ${c.besar.length <= 4 ? 'angka' : ''}`}>{c.besar}</p>
                          {c.kecil && <p>{c.kecil}</p>}
                        </div>
                      )}
                    </div>
                  )}
                  <div>
                    <p>{c.isi}</p>
                    {c.tautan && <p><Link className="s-garis" href={c.tautan}>{c.teksTautan || 'Baca ceritanya'}</Link></p>}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
