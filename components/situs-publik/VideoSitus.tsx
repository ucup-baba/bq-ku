'use client';
import { useCallback, useState } from 'react';
import { gambarYoutube } from '@/lib/youtube/alamat';

/** YouTube baru dimuat setelah ditekan, supaya halaman tetap ringan dan pengunjung tidak dilacak sebelum menonton. */
export function VideoSitus({ id, judul }: { id: string; judul: string }) {
  const [putar, setPutar] = useState(false);
  const [tanpaGambar, setTanpaGambar] = useState(false);
  // Gambarnya bisa gagal dimuat sebelum halaman aktif, jadi diperiksa juga saat dipasang.
  const periksa = useCallback((el: HTMLImageElement | null) => { if (el?.complete && el.naturalWidth === 0) setTanpaGambar(true); }, []);
  return (
    <div className="s-video">
      {putar ? (
        <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={judul}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      ) : (
        <button type="button" onClick={() => setPutar(true)} aria-label={`Putar video: ${judul}`}>
          {!tanpaGambar && <img ref={periksa} src={gambarYoutube(id)} alt="" loading="lazy" decoding="async" onError={() => setTanpaGambar(true)} />}
          <span className="s-putar"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M7 3l14 9-14 9z" /></svg></span>
        </button>
      )}
    </div>
  );
}
