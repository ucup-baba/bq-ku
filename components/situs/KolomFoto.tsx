'use client';
import { useId, useState } from 'react';
import { ImageSquare, Trash } from '@phosphor-icons/react';
import { kelasInput, kelasLabel } from '@/components/ui/kelas';
import { kelasTombolLembut, TombolIkon } from '@/components/ui/Tombol';
import { urlGambar } from '@/lib/situs/gambar';
import type { Foto } from '@/lib/situs/isi';
import { unggahGambar } from '@/lib/situs/unggah';

const jepit = (n: number) => Math.min(100, Math.max(0, Math.round(n)));
const GESER: Record<string, [number, number]> = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] };

/**
 * Satu foto situs: unggah, ganti, hapus, keterangan, dan titik pentingnya. Foto dipotong berbeda di HP dan laptop;
 * titik itu yang selalu dijaga tetap terlihat.
 */
export function KolomFoto({ label, nilai, onUbah, bantuan, untuk = 'halaman', tanpaTitik }: {
  label: string; nilai: Foto | null; onUbah: (f: Foto | null) => void; bantuan?: string; untuk?: 'halaman' | 'rekening'; tanpaTitik?: boolean;
}) {
  const id = useId();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  const pilih = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const berkas = e.target.files?.[0];
    e.target.value = '';
    if (!berkas) return;
    setSibuk(true); setGalat(null);
    try { onUbah({ ...(await unggahGambar(berkas, untuk)), alt: nilai?.alt ?? '', x: 50, y: 50 }); } catch (err) { setGalat((err as Error).message); }
    setSibuk(false);
  };
  const isian = <input type="file" accept="image/*" className="sr-only" disabled={sibuk} onChange={pilih} aria-describedby={galat ? `${id}-galat` : undefined} />;

  return (
    <div className="space-y-2">
      <p className={kelasLabel}>{label}</p>
      {!nilai ? (
        <label className="tekan flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-bq-garis p-4 text-center text-sm font-bold text-bq-tinta hover:border-bq-biru has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-bq-biru">
          <ImageSquare size={24} weight="duotone" aria-hidden="true" className="text-bq-redup" />
          {sibuk ? 'Mengunggah…' : 'Pilih foto'}
          {bantuan && <span className="text-xs font-normal text-bq-redup">{bantuan}</span>}
          {isian}
        </label>
      ) : (
        <>
          <div className={`relative overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800 ${sibuk ? 'opacity-50' : ''}`}>
            <img src={urlGambar(nilai.path, 640)} alt="" className="block max-h-72 w-full object-contain" style={{ aspectRatio: nilai.rasio }} />
            {!tanpaTitik && (
              <button type="button" aria-label={`Titik penting foto: ${nilai.x}% dari kiri, ${nilai.y}% dari atas. Tekan pada foto, atau geser dengan tombol panah.`}
                className="absolute inset-0 m-auto h-full max-w-full cursor-crosshair focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-bq-biru" style={{ aspectRatio: nilai.rasio }}
                onClick={e => {
                  const k = e.currentTarget.getBoundingClientRect();
                  if (e.detail) onUbah({ ...nilai, x: jepit(((e.clientX - k.left) / k.width) * 100), y: jepit(((e.clientY - k.top) / k.height) * 100) });
                }}
                onKeyDown={e => {
                  const g = GESER[e.key];
                  if (!g) return;
                  e.preventDefault();
                  onUbah({ ...nilai, x: jepit(nilai.x + g[0]), y: jepit(nilai.y + g[1]) });
                }}>
                <span aria-hidden="true" className="absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-bq-tombol/50 shadow-[0_0_0_2px_rgb(0_0_0/0.45)]" style={{ left: `${nilai.x}%`, top: `${nilai.y}%` }} />
              </button>
            )}
          </div>
          {!tanpaTitik && <p className="text-xs text-bq-redup">Tekan bagian yang paling penting, supaya tidak terpotong di HP.</p>}
          <input className={kelasInput} value={nilai.alt} maxLength={200} onChange={e => onUbah({ ...nilai, alt: e.target.value })}
            aria-label={`Keterangan ${label.toLowerCase()}`} placeholder="Keterangan, untuk yang tidak bisa melihatnya" />
          <div className="flex gap-2">
            <label className={`${kelasTombolLembut} cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-bq-biru`}>{sibuk ? 'Mengunggah…' : 'Ganti foto'}{isian}</label>
            <TombolIkon ikon={Trash} label={`Hapus ${label.toLowerCase()}`} varian="polos" onClick={() => onUbah(null)} disabled={sibuk} />
          </div>
        </>
      )}
      {galat && <p id={`${id}-galat`} role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-300">{galat}</p>}
    </div>
  );
}
