'use client';
import { useRef } from 'react';
import Link from 'next/link';

export type TautanMenu = { nama: string; ke: string };

/** Halaman di situs ini dibuka lewat Link; situs lain dan nomor WhatsApp lewat tautan biasa. */
export function TautanSitus({ ke, ...sisa }: { ke: string } & Omit<React.ComponentProps<'a'>, 'href'>) {
  return ke.startsWith('/') ? <Link href={ke} {...sisa} /> : <a href={ke} {...sisa} />;
}

export function NavSitus({ menu, daftar, alamat }: { menu: TautanMenu[]; daftar: { ke: string; teks: string }; alamat: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const tutup = () => dialog.current?.close();
  return (
    <>
      <div className="s-sudut">
        <Link href="/donasi">Donasi</Link>
        <a href={daftar.ke}>{daftar.teks}</a>
        <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
          <span>Menu</span><b className="s-t1" /><b className="s-t2" /><b className="s-t3" />
        </button>
      </div>
      <nav className="s-bar" aria-label="Pintasan"><Link href="/donasi">Donasi</Link><a href={daftar.ke}>{daftar.teks}</a></nav>
      <dialog ref={dialog} className="s-menu s-gelap" aria-label="Menu">
        <div className="s-menu-atas">
          <span className="s-merek">Baitul Qowwam</span>
          <button type="button" className="s-bulat" aria-label="Tutup menu" onClick={tutup}>
            <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 5l14 14M19 5L5 19" /></svg>
          </button>
        </div>
        <nav aria-label="Menu utama">
          {menu.map(m => <TautanSitus key={m.nama} className="s-tebal" ke={m.ke} onClick={tutup}>{m.nama}</TautanSitus>)}
        </nav>
        <p>{alamat}</p>
      </dialog>
    </>
  );
}
