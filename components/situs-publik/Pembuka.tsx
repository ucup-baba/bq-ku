'use client';
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { BENDA_BAWAAN, type Benda } from '@/lib/situs/adegan';
import { srcSetGambar, urlFilm, urlGambar } from '@/lib/situs/gambar';
import type { Bingkai, IsiSitus } from '@/lib/situs/isi';
import { GambarSitus } from './GambarSitus';
import { BisaJadi, Merek } from './Huruf';
import { BATAS_HP, pasangPanggung, SKRIP_PEMBUKA, type Panggung } from './panggung';

/**
 * Akar beranda. `data-*` di sini diatur skrip sebaris dan `pasangPanggung`, bukan React,
 * jadi nilainya boleh berbeda dari hasil server.
 */
export function BingkaiBeranda({ children }: { children: ReactNode }) {
  return (
    <div className="s-beranda" data-mode="diam" data-ad="usai" suppressHydrationWarning>
      <script type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'} suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: SKRIP_PEMBUKA }} />
      {children}
    </div>
  );
}

const keBenda = (b: Bingkai): Benda => ({ x: b.x, y: b.y, r: b.r, rasio: b.foto.rasio });
const persen = (n: number) => `${n * 100}%`;
const gayaBola = (b: Benda): CSSProperties => ({ left: persen(b.x), top: persen(b.y), width: persen(b.r * 2) });

/** Pengeras suara; dicoret bila tombolnya untuk mematikan. */
const IkonSuara = ({ nyala }: { nyala: boolean }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
    <path d={nyala ? 'M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.2a8.2 8.2 0 0 1 0 11.6' : 'M16 9.5l5 5M21 9.5l-5 5'} />
  </svg>
);

export function Pembuka({ pembuka, film }: { pembuka: IsiSitus['pembuka']; film: IsiSitus['film'] }) {
  const { kata, jumlahSantri } = pembuka;
  const bingkai = { luas: film.luas ?? film.hp, hp: film.hp ?? film.luas };
  const benda = { luas: bingkai.luas ? keBenda(bingkai.luas) : BENDA_BAWAAN.luas, hp: bingkai.hp ? keBenda(bingkai.hp) : BENDA_BAWAAN.hp };
  const sumber = { luas: bingkai.luas?.video ? urlFilm(bingkai.luas.video) : null, hp: bingkai.hp?.video ? urlFilm(bingkai.hp.video) : null };
  const adaVideo = !!(sumber.luas || sumber.hp);
  const adaFoto = kata.some(k => k.foto);
  const terpanjang = Math.max('apa saja.'.length, ...kata.map(k => k.kata.length));

  const akar = useRef<HTMLElement>(null);
  const panggung = useRef<Panggung | null>(null);
  const [jalan, setJalan] = useState(false);
  const [bersuara, setBersuara] = useState(false);
  useLayoutEffect(() => {
    const p = panggung.current = pasangPanggung(akar.current!, { benda, film: sumber, saatPutar: setJalan, saatSuara: setBersuara });
    return p.lepas;
    // Isi halaman tidak berubah selama halamannya terbuka.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section ref={akar} className="s-panggung" id="atas" aria-label="Pembuka">
      <div className="s-lekat" data-bagian="lekat">
        <div className="s-buka" data-bagian="buka">
          <div aria-hidden="true">
            <div className={`s-adegan a0 ${pembuka.foto ? 'foto' : ''}`} data-huruf="putih" style={{ background: 'var(--tinta)' }}>
              {pembuka.foto && <GambarSitus foto={pembuka.foto} alt="" />}
            </div>
            <div className="s-adegan a1" data-huruf="putih" style={{ background: 'var(--biru)' }} />
            <div className="s-adegan a2" style={{ background: 'var(--oranye)' }} />
            {kata.map((k, i) => (
              // Kata tanpa foto tampil di latar putih; warna limau hanya sebagai kejutan di antara foto-foto.
              <div key={i} className={`s-adegan a${i + 3} ${k.foto ? 'foto' : ''}`} data-huruf={k.foto ? 'putih' : undefined}
                data-latar={k.foto ? undefined : adaFoto ? 'limau' : 'putih'} style={{ background: k.foto ? 'var(--tinta)' : adaFoto ? 'var(--limau)' : '#fff' }}>
                {k.foto && <GambarSitus foto={k.foto} alt="" sizes="(max-width: 760px) 60vw, 100vw" />}
              </div>
            ))}
          </div>
          <Merek />
          <p className="s-tempat" aria-hidden="true">{pembuka.tempat}</p>
          <p className="s-hitung s-tebal" aria-hidden="true">
            {jumlahSantri}<span className="s-tumpuk"><span className="s-kata k1">santri.</span><span className="s-kata k2">kemungkinan.</span></span>
          </p>
          <h1 className="s-judul s-tebal" aria-label="Bisa jadi apa saja." data-bagian="judul">
            <span aria-hidden="true">
              <BisaJadi />
              <span className="s-tumpuk" style={{ '--n': terpanjang } as CSSProperties}>
                {kata.map((k, i) => <span key={i} className={`s-kata k${i + 3}`}>{k.kata}</span>)}
                <span className="s-kata k-usai">apa saja.</span>
              </span>
            </span>
          </h1>
          <div className="s-bawah" data-bagian="bawah">
            <p>{pembuka.keyakinan}</p>
            <div>
              <a className="s-pil" href="#film" onClick={e => { e.preventDefault(); panggung.current?.keFilm(); }}>Lihat ceritanya</a>
              <button type="button" className="s-polos s-ulang" onClick={() => (bersuara ? panggung.current?.tekanSuara() : panggung.current?.putarBersuara())}>
                <IkonSuara nyala={!bersuara} />
                {bersuara ? 'Matikan suara' : 'Putar dengan suara'}
              </button>
            </div>
          </div>
          <div className="s-kendali">
            <button type="button" className="s-pil s-suara" onClick={() => panggung.current?.tekanSuara()}>
              <IkonSuara nyala={!bersuara} />
              {bersuara ? 'Matikan suara' : 'Nyalakan suara'}
            </button>
            <button type="button" className="s-pil s-lewati" onClick={() => panggung.current?.lewati()}>Lewati</button>
          </div>
        </div>

        <div className={`s-film ${bingkai.luas ? '' : 'polos'}`} id="film" data-bagian="film">
          <div className="s-gbr" data-bagian="gambar">
            {bingkai.luas && bingkai.hp ? (
              <picture>
                <source media={BATAS_HP} srcSet={srcSetGambar(bingkai.hp.foto.path)} sizes="100vw" />
                <img src={urlGambar(bingkai.luas.foto.path)} srcSet={srcSetGambar(bingkai.luas.foto.path)} sizes="100vw" alt={bingkai.luas.foto.alt}
                  fetchPriority="low" decoding="async" style={{ objectPosition: `${persen(bingkai.luas.x)} ${persen(bingkai.luas.y)}` }} />
              </picture>
            ) : <><span className="s-bola-film luas" style={gayaBola(benda.luas)} /><span className="s-bola-film hp" style={gayaBola(benda.hp)} /></>}
            {adaVideo && <video muted playsInline loop preload="none" aria-label={`Video tanpa suara. ${bingkai.luas?.foto.alt ?? ''}`} />}
          </div>
          <div className="s-kutip s-gelap" data-bagian="kutip">
            <blockquote>
              <p className="s-tebal">“{film.kutipan}”</p>
              {film.sumber && <p>{film.sumber}</p>}
            </blockquote>
            {adaVideo && (
              <button type="button" className="s-bulat" aria-label={jalan ? 'Jeda video' : 'Putar video'} onClick={() => panggung.current?.tekanFilm()}>
                <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="currentColor"><path d={jalan ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M8 4l13 8-13 8z'} /></svg>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
