'use client';
import { useEffect, useRef, useState } from 'react';

/** Kiriman WhatsApp dan salin tautan: dua cara yang paling sering dipakai membagikan kabar. */
export function Bagikan({ judul, alamat }: { judul: string; alamat: string }) {
  const [tersalin, setTersalin] = useState(false);
  const jam = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(jam.current), []);
  const salin = async () => {
    try { await navigator.clipboard.writeText(alamat); } catch { window.prompt('Salin tautan ini:', alamat); return; }
    setTersalin(true);
    clearTimeout(jam.current);
    jam.current = setTimeout(() => setTersalin(false), 2600);
  };
  return (
    <div className="s-bagikan">
      <a className="s-garis" href={`https://wa.me/?text=${encodeURIComponent(`${judul}\n${alamat}`)}`}>Kirim ke WhatsApp</a>
      <button type="button" className="s-garis" onClick={salin}>{tersalin ? 'Tautan tersalin' : 'Salin tautan'}</button>
      <span className="s-tersembunyi" role="status">{tersalin ? 'Tautan tersalin' : ''}</span>
    </div>
  );
}
