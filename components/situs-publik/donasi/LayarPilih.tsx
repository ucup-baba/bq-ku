'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import { angkaDari, rupiah } from '@/lib/situs/donasi';
import { GambarSitus } from '../GambarSitus';
import type { Pindah, PosisiLayar, PropsDonasi } from './jenis';
import { Berwarna, gaya, Silang } from './Titik';
import type { AlatIsian } from './useIsian';
import { tenang } from './useLayar';

const MULUS = 'cubic-bezier(.5,0,.15,1)';

export function LayarPilih({ p, alat, pos, pindah, umumkan }: { p: PropsDonasi; alat: AlatIsian; pos: PosisiLayar; pindah: Pindah; umumkan: (t: string) => void }) {
  const { isian, ubah, cocok, kata, titik } = alat, { nominal, lain } = isian;
  const bola = useRef<HTMLElement>(null), tulisan = useRef<HTMLSpanElement>(null), foto = useRef<HTMLDivElement>(null);
  const lanjut = useRef<HTMLButtonElement>(null), wadah = useRef<HTMLDivElement>(null), isianLain = useRef<HTMLInputElement>(null);
  const [lamaFoto, setLamaFoto] = useState(-1);
  const lompat = useRef<DOMRect | null>(null);

  // Bola nominal yang ditekan melompat jadi titik huruf j; kata dan fotonya ikut berganti.
  useLayoutEffect(() => {
    const dari = lompat.current, t = bola.current;
    if (!dari || !t || tenang()) return;
    lompat.current = null;
    const k = t.getBoundingClientRect();
    t.animate([{ transform: `translate(${dari.left + dari.width / 2 - k.left - k.width / 2}px, ${dari.top + dari.height / 2 - k.top - k.height / 2}px) scale(${dari.width / k.width})` }, { transform: 'none' }], { duration: 560, easing: MULUS });
    tulisan.current?.animate([{ transform: 'translateY(.4em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 140, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    foto.current?.querySelector('[data-lapis=atas]')?.animate([{ clipPath: 'circle(0% at 14% 74%)' }, { clipPath: 'circle(125% at 14% 74%)' }], { duration: 720, easing: MULUS });
  }, [cocok]);

  const pilih = (i: number, e: HTMLElement) => {
    lompat.current = e.getBoundingClientRect();
    setLamaFoto(cocok);
    ubah({ nominal: p.pilihan[i].nominal, lain: false });
    umumkan(`Bisa jadi ${p.pilihan[i].kata} ${rupiah(p.pilihan[i].nominal)}`);
  };
  const bukaLain = () => { setLamaFoto(cocok); ubah({ lain: true, nominal: null }); setTimeout(() => isianLain.current?.focus(), 60); };
  const batalLain = () => { ubah({ lain: false, nominal: null }); setTimeout(() => wadah.current?.querySelector('input')?.focus(), 60); };
  // Lapisan ke-0 dipakai selama belum ada pilihan, sisanya satu foto per nominal.
  const lapisan = [p.fotoBebas, ...p.pilihan.map(x => x.foto)], warna = ['biru', ...p.pilihan.map(x => x.warna)];
  const lapis = (i: number) => (i === cocok + 1 ? 'atas' : i === lamaFoto + 1 ? 'bawah' : undefined);

  return (
    <section className="dn-ad dn-pilih" id="s-pilih" data-pos={pos} aria-labelledby="j-pilih">
      <div className="dn-bulatan dn-foto" ref={foto}>
        {lapisan.map((f, i) => <div key={i} data-lapis={lapis(i)} style={{ background: `var(--l-${warna[i]})` }}>{f && <GambarSitus foto={f} alt={lapis(i) === 'atas' ? f.alt : ''} sizes="(max-width: 760px) 88vw, 45vw" segera={i === 0} />}</div>)}
      </div>
      <h1 className="s-tebal dn-besar" id="j-pilih" tabIndex={-1} aria-label={`Bisa jadi ${kata}`}>
        <span aria-hidden="true">
          <span>B<Berwarna warna={titik[0]} />sa <Berwarna huruf="ȷ" warna={titik[1]} titikRef={bola} />ad<Berwarna warna={titik[2]} /></span>
          <span className="dn-kata" ref={tulisan}>{kata}</span>
        </span>
      </h1>
      {lain ? (
        <form className="dn-lain" onSubmit={e => { e.preventDefault(); pindah('kirim', lanjut.current); }}>
          <label htmlFor="nominal-lain">Tulis nominalnya</label>
          <div>
            <span className="dn-rp" aria-hidden="true">Rp</span>
            <input id="nominal-lain" ref={isianLain} type="text" inputMode="numeric" autoComplete="off" placeholder="0" value={nominal ? nominal.toLocaleString('id-ID') : ''} onChange={e => ubah({ nominal: angkaDari(e.target.value) })} />
            <button type="button" onClick={batalLain} aria-label="Kembali ke pilihan nominal"><Silang /></button>
          </div>
        </form>
      ) : (
        <fieldset className="dn-nominal">
          <legend>Mau kirim berapa?</legend>
          <div className="dn-bolas" ref={wadah}>
            {p.pilihan.map((x, i) => (
              <label key={x.nominal}>
                <input type="radio" name="nominal" checked={cocok === i} aria-label={rupiah(x.nominal)} onChange={e => pilih(i, e.currentTarget)} />
                <span className="dn-kulit" style={gaya({ '--l': `var(--l-${x.warna})` })}><b>{x.nominal / 1000}</b>ribu</span>
              </label>
            ))}
            <button type="button" onClick={bukaLain}><span className="dn-kulit dn-kosong">Nominal<br />lain</span></button>
          </div>
        </fieldset>
      )}
      <div className="dn-aksi">
        <button type="button" className="s-pil" ref={lanjut} onClick={e => pindah('kirim', e.currentTarget)}>{nominal ? `Lanjut, ${rupiah(nominal)}` : 'Lihat rekeningnya'}</button>
        <button type="button" className="s-garis" onClick={e => pindah('barang', e.currentTarget)}>Kirim barang atau buku</button>
      </div>
      {p.guna && <p className="dn-guna">{p.guna}</p>}
    </section>
  );
}
