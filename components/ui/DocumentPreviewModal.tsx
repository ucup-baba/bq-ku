'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowSquareOut, DownloadSimple, MagnifyingGlassMinus, MagnifyingGlassPlus, X } from '@phosphor-icons/react';

interface DocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  fileUrl: string;
  fileType?: string; // 'pdf' | 'image' | 'application/pdf' | etc.
  badge?: string;
}

export function DocumentPreviewModal({
  isOpen,
  onClose,
  title,
  fileUrl,
  fileType,
  badge,
}: DocumentPreviewModalProps) {
  const [zoom, setZoom] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [gagal, setGagal] = useState(false);

  // onClose disimpan di ref: tanpa ini tiap render induk mengulang efek di bawah dan pratinjau kembali "Memuat berkas…".
  const tutupRef = useRef(onClose);
  tutupRef.current = onClose;

  // Tombol Escape menutup; halaman di belakang tidak ikut bergulir.
  useEffect(() => {
    if (!isOpen) return;

    setZoom(1);
    setIsLoading(true);
    setGagal(false);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') tutupRef.current();
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, fileUrl]);

  if (!isOpen || !fileUrl || typeof document === 'undefined') return null;

  const isPdf = 
    fileType === 'pdf' || 
    fileType?.includes('pdf') || 
    fileUrl.toLowerCase().includes('.pdf') ||
    fileUrl.startsWith('data:application/pdf');

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.25, 0.5));

  const tombol = 'tekan inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-white/10 text-sm font-bold text-white transition-colors hover:bg-white/20 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-white';

  // Portal ke <body>: induk ber-transform/backdrop-blur membuat `fixed` terkurung di kartu.
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} className="pointer-events-auto fixed inset-0 z-[100] flex flex-col bg-slate-950/95 text-white" onClick={onClose}>
      <div className="flex items-center gap-2 px-3 py-2.5 sm:px-5" onClick={e => e.stopPropagation()}>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-bold">{title}</h3>
          {badge && <p className="truncate text-xs text-slate-300">{badge}</p>}
        </div>
        {!isPdf && (
          <div className="hidden gap-2 sm:flex">
            <button type="button" onClick={handleZoomOut} disabled={zoom <= 0.5} aria-label="Perkecil" title="Perkecil" className={`${tombol} w-11`}><MagnifyingGlassMinus size={20} aria-hidden="true" /></button>
            <button type="button" onClick={handleZoomIn} disabled={zoom >= 3} aria-label="Perbesar" title="Perbesar" className={`${tombol} w-11`}><MagnifyingGlassPlus size={20} aria-hidden="true" /></button>
          </div>
        )}
        <a href={fileUrl} target="_blank" rel="noopener noreferrer" aria-label="Buka di tab baru" title="Buka di tab baru" className={`${tombol} w-11 md:w-auto md:px-4`}>
          <ArrowSquareOut size={20} aria-hidden="true" /><span className="hidden md:inline">Tab baru</span>
        </a>
        <a href={fileUrl} download target="_blank" rel="noopener noreferrer" aria-label="Unduh berkas" title="Unduh berkas" className={`${tombol} w-11 md:w-auto md:px-4`}>
          <DownloadSimple size={20} aria-hidden="true" /><span className="hidden md:inline">Unduh</span>
        </a>
        <button type="button" autoFocus onClick={onClose} aria-label="Tutup" title="Tutup" className={`${tombol} w-11`}><X size={20} weight="bold" aria-hidden="true" /></button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto p-2 sm:p-4">
        {isLoading && !gagal && (
          <div role="status" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 text-sm text-slate-300">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" /> Memuat berkas…
          </div>
        )}
        {gagal && <p role="alert" className="max-w-xs text-center text-sm" onClick={e => e.stopPropagation()}>Berkas tidak bisa ditampilkan di sini. Tekan tombol tab baru di atas untuk membukanya.</p>}
        {isPdf ? (
          <div className="flex h-full w-full max-w-5xl flex-col gap-2" onClick={e => e.stopPropagation()}>
            <iframe src={`${fileUrl}#toolbar=1&navpanes=0`} title={title} onLoad={() => setIsLoading(false)} className="min-h-0 w-full flex-1 rounded-xl bg-slate-800" />
            {/* Kebanyakan peramban HP tidak menampilkan PDF di dalam halaman. */}
            <a href={fileUrl} target="_blank" rel="noopener noreferrer" className={`${tombol} shrink-0 md:hidden`}><ArrowSquareOut size={20} aria-hidden="true" /> Buka PDF</a>
          </div>
        ) : !gagal && (
          <img src={fileUrl} alt={title} onClick={e => e.stopPropagation()} onLoad={() => setIsLoading(false)} onError={() => { setIsLoading(false); setGagal(true); }}
            style={{ transform: `scale(${zoom})` }} className="max-h-full max-w-full rounded-lg object-contain transition-transform duration-200" />
        )}
      </div>
    </div>,
    document.body
  );
}
