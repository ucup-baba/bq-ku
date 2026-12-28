'use client';
import { useId, useState } from 'react';
import { FilmSlate, Trash } from '@phosphor-icons/react';
import { kelasTombolLembut, TombolIkon } from '@/components/ui/Tombol';
import { kelasInput, kelasLabel } from '@/components/ui/kelas';
import { urlFilm, urlGambar } from '@/lib/situs/gambar';
import type { Bingkai } from '@/lib/situs/isi';
import { unggahGambar } from '@/lib/situs/unggah';
import { bingkaiPertama, unggahFilm } from '@/lib/situs/unggah-film';

const jepit = (n: number, bawah = 0, atas = 1) => Math.min(atas, Math.max(bawah, Math.round(n * 1000) / 1000));
const GESER: Record<string, [number, number]> = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] };

/** Film pembuka: gambar pertamanya diambil otomatis, lalu benda bulat di dalamnya ditandai. Titik huruf "j" berubah menjadi benda itu. */
export function KolomFilm({ label, bantuan, nilai, onUbah }: { label: string; bantuan?: string; nilai: Bingkai | null; onUbah: (b: Bingkai | null) => void }) {
  const id = useId();
  const [sibuk, setSibuk] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  const pilih = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const berkas = e.target.files?.[0];
    e.target.value = '';
    if (!berkas) return;
    setGalat(null);
    try {
      let foto = berkas, video: string | null = null;
      if (berkas.type.startsWith('video/')) {
        setSibuk('Mengambil gambar pertamanya…');
        foto = await bingkaiPertama(berkas);
        setSibuk('Mengunggah film…');
        video = await unggahFilm(berkas);
      }
      setSibuk('Mengunggah gambar…');
      const gambar = await unggahGambar(foto);
      onUbah({ foto: { ...gambar, alt: nilai?.foto.alt ?? '', x: 50, y: 50 }, video, x: nilai?.x ?? 0.5, y: nilai?.y ?? 0.5, r: nilai?.r ?? 0.08 });
    } catch (err) { setGalat((err as Error).message); }
    setSibuk(null);
  };
  const isian = <input type="file" accept="video/mp4,image/*" className="sr-only" disabled={!!sibuk} onChange={pilih} aria-describedby={galat ? `${id}-galat` : undefined} />;

  return (
    <div className="space-y-2">
      <p className={kelasLabel}>{label}</p>
      {!nilai ? (
        <label className="tekan flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-bq-garis p-4 text-center text-sm font-bold text-bq-tinta hover:border-bq-biru has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-bq-biru">
          <FilmSlate size={24} weight="duotone" aria-hidden="true" className="text-bq-redup" />
          <span role="status">{sibuk ?? 'Pilih film atau foto'}</span>
          <span className="text-xs font-normal text-bq-redup">Film MP4, paling besar 15 MB. {bantuan}</span>
          {isian}
        </label>
      ) : (
        <>
          <div className={`relative mx-auto w-fit max-w-full overflow-hidden rounded-2xl ${sibuk ? 'opacity-50' : ''}`}>
            <img src={urlGambar(nilai.foto.path, 640)} alt="" className="block max-h-96 max-w-full" style={{ aspectRatio: nilai.foto.rasio }} />
            <button type="button" aria-label={`Letak benda bulat: ${Math.round(nilai.x * 100)}% dari kiri, ${Math.round(nilai.y * 100)}% dari atas. Tekan pada gambar, atau geser dengan tombol panah.`}
              className="absolute inset-0 cursor-crosshair focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-bq-biru"
              onClick={e => {
                const k = e.currentTarget.getBoundingClientRect();
                if (e.detail) onUbah({ ...nilai, x: jepit((e.clientX - k.left) / k.width), y: jepit((e.clientY - k.top) / k.height) });
              }}
              onKeyDown={e => {
                const g = GESER[e.key];
                if (!g) return;
                e.preventDefault();
                onUbah({ ...nilai, x: jepit(nilai.x + g[0]), y: jepit(nilai.y + g[1]) });
              }}>
              <span aria-hidden="true" className="absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-bq-tombol/30 shadow-[0_0_0_2px_rgb(0_0_0/0.45)]" style={{ left: `${nilai.x * 100}%`, top: `${nilai.y * 100}%`, width: `${nilai.r * 200}%` }} />
            </button>
          </div>
          <p className="text-xs text-bq-redup">Tekan benda bulat di gambar, misalnya helm atau bola, lalu pas-kan besarnya. Titik huruf “j” akan berubah menjadi benda itu.</p>
          <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-bq-tinta">Besar
            <input type="range" min={0.01} max={0.45} step={0.005} value={nilai.r} onChange={e => onUbah({ ...nilai, r: Number(e.target.value) })} className="h-11 flex-1 accent-bq-tombol" />
          </label>
          <input className={kelasInput} value={nilai.foto.alt} maxLength={200} onChange={e => onUbah({ ...nilai, foto: { ...nilai.foto, alt: e.target.value } })}
            aria-label={`Keterangan ${label.toLowerCase()}`} placeholder="Keterangan, untuk yang tidak bisa melihatnya" />
          <p className="text-xs text-bq-redup">{nilai.video ? <a className="font-bold text-bq-biru hover:underline" href={urlFilm(nilai.video)} target="_blank" rel="noopener">Putar filmnya</a> : 'Baru gambar, belum ada filmnya.'}</p>
          <div className="flex items-center gap-2">
            <label className={`${kelasTombolLembut} cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-bq-biru`}><span role="status">{sibuk ?? 'Ganti film'}</span>{isian}</label>
            <TombolIkon ikon={Trash} label={`Hapus ${label.toLowerCase()}`} varian="polos" onClick={() => onUbah(null)} disabled={!!sibuk} />
          </div>
        </>
      )}
      {galat && <p id={`${id}-galat`} role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-300">{galat}</p>}
    </div>
  );
}
