'use client';

import React, { useState, useRef } from 'react';
import {
  Camera, CheckCircle, FilePdf, FileText, SpinnerGap, Trash, UploadSimple, WarningCircle, X,
} from '@phosphor-icons/react';
import { createBrowserSupabase } from '@/lib/supabase/client';
import { ExtractedDocumentData } from '@/lib/ocr/parser';
import { checkNameMatch, toTitleCase } from '@/lib/utils/formatters';
import { petakanTerbatas } from '@/lib/ocr/konkurensi';
import { pesanGagalPindai } from '@/lib/ocr/pesan-gagal';
import { LembarBawah } from '@/components/ui/LembarBawah';
import { TombolIkon, TombolLembut, TombolUtama } from '@/components/ui/Tombol';
import { PilihHalamanPdf } from './PilihHalamanPdf';
import { kumpulkanNama, namaBawaan, milikOrtu } from '@/lib/santri/pilihan-nama';

const MAKS = 10;

type StatusPindai = 'menunggu' | 'mengunggah' | 'memindai' | 'selesai' | 'gagal';
type Unggahan = { fileUrl: string; storagePath: string; fileName: string };

export interface BatchItemResult {
  index: number;
  kategori: string;
  fileUrl: string;
  storagePath?: string;
  fileName: string;
  extracted: ExtractedDocumentData | null;
  error?: string;
  isMatch?: boolean;
}

export interface BatchScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** `namaSantri`: nama yang dipilih admin dari hasil pindai (bukan nama anggota KK). */
  onBatchApply: (results: BatchItemResult[], namaSantri?: string) => void;
  targetNamaSantri?: string;
  tahunMasuk?: number | string;
  jenisKelamin?: string;
}

/** Label ringkas sumber nama di pilihan "Nama santri yang dipakai". */
const LABEL_SUMBER: Record<string, string> = {
  AKTA_KELAHIRAN: 'akta', KARTU_KELUARGA: 'KK', SKL_IJAZAH: 'ijazah', KIP_PIP: 'KIP', KRM_PKH_KKS: 'KRM/PKH', SKTM: 'SKTM', LAINNYA: 'berkas lain',
};

const JENIS: Record<string, string> = {
  KARTU_KELUARGA: 'Kartu keluarga (KK)', AKTA_KELAHIRAN: 'Akta kelahiran', KTP_ORTU: 'KTP orang tua', SKL_IJAZAH: 'SKL atau ijazah', KIP_PIP: 'KIP atau PIP',
  KRM_PKH_KKS: 'KRM, PKH, atau KKS', SKTM: 'Surat keterangan tidak mampu', SERTIFIKAT_PRESTASI: 'Sertifikat prestasi', LAINNYA: 'Berkas lainnya',
};

export function BatchScanModal({
  isOpen,
  onClose,
  onBatchApply,
  targetNamaSantri,
  tahunMasuk,
  jenisKelamin,
}: BatchScanModalProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [batchResults, setBatchResults] = useState<BatchItemResult[] | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [statusBerkas, setStatusBerkas] = useState<StatusPindai[]>([]);
  // PDF yang menunggu dipilih halamannya sebelum masuk daftar pindai (satu per satu).
  const [antreanPdf, setAntreanPdf] = useState<File[]>([]);
  // Nama santri yang dipakai: salah satu nama terbaca dari berkas, atau ditulis sendiri.
  const [namaDipilih, setNamaDipilih] = useState('');
  const [namaSendiri, setNamaSendiri] = useState<string | null>(null);
  // Hasil unggah per berkas disimpan agar "Coba lagi" tidak mengunggah ulang.
  const unggahanRef = useRef<Array<Unggahan | undefined>>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFilesAdded = (newFiles: FileList | File[]) => {
    const filesArray = Array.from(newFiles);
    const validFiles = filesArray.filter(f => 
      f.type.startsWith('image/') || 
      f.type === 'application/pdf' || 
      f.name.toLowerCase().endsWith('.pdf')
    );

    if (validFiles.length === 0) {
      setErrorBanner('Pilih foto (JPG, PNG, WebP) atau PDF.');
      return;
    }

    const isPdf = (f: File) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
    const pdfBaru = validFiles.filter(isPdf);
    if (pdfBaru.length > 0) setAntreanPdf(prev => [...prev, ...pdfBaru]);
    tambahKeDaftar(validFiles.filter(f => !isPdf(f)));
  };

  const tambahKeDaftar = (validFiles: File[]) => {
    if (validFiles.length === 0) return;
    setSelectedFiles(prev => [...prev, ...validFiles].slice(0, MAKS));
    setErrorBanner(selectedFiles.length + validFiles.length > MAKS ? `Paling banyak ${MAKS} berkas sekaligus. Sisanya tidak ikut; pindai lagi setelah ini.` : null);
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    unggahanRef.current = unggahanRef.current.filter((_, i) => i !== index);
  };

  const ubahStatus = (i: number, st: StatusPindai) => setStatusBerkas(prev => { const n = [...prev]; n[i] = st; return n; });

  /** Pindai satu berkas: unggah (sekali) lalu kirim SATU request, sehingga setiap berkas punya batas waktunya sendiri. */
  const pindaiSatu = async (i: number): Promise<BatchItemResult[]> => {
    const file = selectedFiles[i];
    try {
      let item = unggahanRef.current[i];
      if (!item) {
        ubahStatus(i, 'mengunggah');
        const supabase = createBrowserSupabase();
        const pathName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
        const { error: uploadError } = await supabase.storage.from('berkas').upload(pathName, file, { upsert: true });
        if (uploadError) throw new Error(`Gagal mengunggah: ${uploadError.message}`);
        const { data: signed, error: signErr } = await supabase.storage.from('berkas').createSignedUrl(pathName, 3600);
        if (signErr || !signed) throw new Error('Gagal membuat tautan berkas');
        item = { fileUrl: signed.signedUrl, storagePath: pathName, fileName: file.name };
        unggahanRef.current[i] = item;
      }
      ubahStatus(i, 'memindai');
      const res = await fetch('/api/ocr/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [item], namaSantri: targetNamaSantri, tahunMasuk, jenisKelamin }),
      });
      const teks = await res.text();
      let json: any = null;
      try { json = JSON.parse(teks); } catch { /* bukan JSON, mis. halaman galat 504 */ }
      if (!res.ok || !json?.success) throw new Error(pesanGagalPindai(res.status, teks));
      ubahStatus(i, 'selesai');
      return (json.results as BatchItemResult[]).map(r => ({ ...r, index: i }));
    } catch (err: any) {
      ubahStatus(i, 'gagal');
      return [{ index: i, kategori: 'UNKNOWN', fileUrl: '', fileName: file.name, extracted: null, error: err?.message || 'Gagal memindai berkas' }];
    }
  };

  /** Pindai semua berkas (atau hanya `indeks` untuk coba ulang), maksimal 2 berkas bersamaan. */
  const handleStartBatchOcr = async (indeks?: number[]) => {
    if (selectedFiles.length === 0) {
      setErrorBanner('Pilih berkasnya dulu.');
      return;
    }
    const target = indeks ?? selectedFiles.map((_, i) => i);
    setIsProcessing(true);
    setErrorBanner(null);
    setStatusBerkas(prev => selectedFiles.map((_, i) => (target.includes(i) ? 'menunggu' : prev[i] ?? 'selesai')));

    const baru = (await petakanTerbatas(target, 2, pindaiSatu)).flat();
    const sebelumnya = (batchResults ?? []).filter(r => !target.includes(r.index));
    const resultsData = [...sebelumnya, ...baru].sort((a, b) => a.index - b.index);

    setBatchResults(resultsData);
    setNamaDipilih(namaBawaan(kumpulkanNama(resultsData, targetNamaSantri)));
    setNamaSendiri(null);
    setIsProcessing(false);
  };

  const handleApplyAll = () => {
    if (!batchResults) return;
    // Filter out items with errors
    const validResults = batchResults.filter(r => r.extracted && !r.error);
    onBatchApply(validResults, namaAkhir || undefined);
    handleResetModal();
    onClose();
  };

  const handleResetModal = () => {
    setSelectedFiles([]);
    setAntreanPdf([]);
    setNamaDipilih('');
    setNamaSendiri(null);
    setStatusBerkas([]);
    unggahanRef.current = [];
    setBatchResults(null);
    setIsProcessing(false);
    setErrorBanner(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const pilihanNama = batchResults ? kumpulkanNama(batchResults, targetNamaSantri) : [];
  const namaAkhir = (namaSendiri ?? namaDipilih).trim();
  /** Cocok/tidaknya berkas milik santri dihitung terhadap nama yang dipilih. */
  const cocok = (r: BatchItemResult) =>
    !namaAkhir || !r.extracted?.namaLengkap || checkNameMatch(namaAkhir, r.extracted.namaLengkap).isMatch;

  const selesai = statusBerkas.filter(x => x === 'selesai' || x === 'gagal').length;
  const terbaca = batchResults?.filter(r => !r.error).length ?? 0;
  const memilih = !batchResults && !isProcessing;

  return (
    // Menutup lembar tidak membuang pilihan: berkas dan hasilnya masih ada saat dibuka lagi. "Batal" yang mengosongkan.
    <LembarBawah buka={isOpen} onTutup={onClose} judul="Pindai beberapa berkas" lebar>
      <div className="space-y-4">
        {errorBanner && (
          <p role="alert" className="flex items-start gap-2 rounded-2xl bg-rose-50 px-3.5 py-3 text-sm font-semibold text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" /> {errorBanner}
          </p>
        )}

        {/* PDF gabungan: pilih halamannya dulu, hanya halaman tercentang yang dipindai */}
        {memilih && antreanPdf.length > 0 && (
          <PilihHalamanPdf
            key={`${antreanPdf[0].name}-${antreanPdf[0].size}-${antreanPdf[0].lastModified}`}
            berkas={antreanPdf[0]}
            onBatal={() => setAntreanPdf(q => q.slice(1))}
            onSelesai={hasil => { tambahKeDaftar([hasil]); setAntreanPdf(q => q.slice(1)); }}
          />
        )}

        {memilih && antreanPdf.length === 0 && (
          <div onDragOver={e => { e.preventDefault(); setIsDragOver(true); }} onDragLeave={() => setIsDragOver(false)}
            onDrop={e => { e.preventDefault(); setIsDragOver(false); if (e.dataTransfer.files) handleFilesAdded(e.dataTransfer.files); }}
            className={`space-y-4 rounded-2xl border-2 border-dashed p-4 transition-colors ${isDragOver ? 'border-bq-hijau bg-emerald-50 dark:bg-emerald-950/30' : 'border-bq-garis'}`}>
            <p className="text-sm text-bq-redup">
              Kumpulkan KK, akta, KTP orang tua, dan ijazah di sini, paling banyak {MAKS} berkas. Jenisnya dikenali sendiri.
              <span className="hidden md:inline"> Berkas juga bisa ditarik ke kotak ini.</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <TombolLembut ikon={Camera} className="flex-1 md:hidden" onClick={() => cameraInputRef.current?.click()}>Foto berkas</TombolLembut>
              <TombolLembut ikon={UploadSimple} className="flex-1 md:flex-none" onClick={() => fileInputRef.current?.click()}>Pilih foto atau PDF</TombolLembut>
            </div>
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" aria-hidden="true" tabIndex={-1}
              onChange={e => { if (e.target.files) handleFilesAdded(e.target.files); e.target.value = ''; }} />
            <input ref={fileInputRef} type="file" multiple accept="image/*,application/pdf" className="hidden" aria-hidden="true" tabIndex={-1}
              onChange={e => { if (e.target.files) handleFilesAdded(e.target.files); e.target.value = ''; }} />
            {selectedFiles.length > 0 && (
              <ul className="divide-y divide-bq-garis">
                {selectedFiles.map((file, i) => {
                  const pdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
                  const IkonBerkas = pdf ? FilePdf : FileText;
                  return (
                    <li key={i} className="flex items-center gap-3 py-1.5">
                      <IkonBerkas size={22} weight="duotone" className="shrink-0 text-bq-redup" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-bq-tinta">{file.name}</span>
                      <TombolIkon ikon={Trash} label={`Hapus ${file.name}`} varian="polos" onClick={() => handleRemoveFile(i)} />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {isProcessing && (
          <div className="space-y-3">
            <p className="flex items-center gap-2 text-sm font-bold text-bq-tinta">
              <SpinnerGap size={18} className="animate-spin text-bq-hijau" aria-hidden="true" />
              {selesai} dari {selectedFiles.length} berkas selesai dibaca
            </p>
            <ul className="divide-y divide-bq-garis rounded-2xl border border-bq-garis" aria-live="polite">
              {selectedFiles.map((file, i) => {
                const st = statusBerkas[i] ?? 'menunggu';
                const label = { menunggu: 'Menunggu', mengunggah: 'Mengunggah…', memindai: 'Membaca…', selesai: 'Selesai', gagal: 'Gagal' }[st];
                return (
                  <li key={i} className="flex min-h-11 items-center justify-between gap-3 px-3.5 py-2 text-sm">
                    <span className="min-w-0 truncate font-semibold text-bq-tinta">{file.name}</span>
                    <span className={`inline-flex shrink-0 items-center gap-1 font-semibold ${st === 'selesai' ? 'text-bq-hijau' : st === 'gagal' ? 'text-rose-600 dark:text-rose-400' : 'text-bq-redup'}`}>
                      {st === 'selesai' ? <CheckCircle size={16} weight="fill" aria-hidden="true" />
                        : st === 'gagal' ? <WarningCircle size={16} weight="fill" aria-hidden="true" />
                        : st === 'menunggu' ? null : <SpinnerGap size={16} className="animate-spin" aria-hidden="true" />}
                      {label}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {batchResults && !isProcessing && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-bq-tinta">{terbaca} dari {batchResults.length} berkas terbaca</p>
              {batchResults.some(r => r.error) && (
                <TombolLembut onClick={() => handleStartBatchOcr([...new Set(batchResults.filter(r => r.error).map(r => r.index))])}>Coba lagi yang gagal</TombolLembut>
              )}
            </div>
            <ul className="divide-y divide-bq-garis rounded-2xl border border-bq-garis">
              {batchResults.map((r, i) => {
                const ortu = milikOrtu(r.kategori);
                const beda = !r.error && !ortu && !cocok(r);
                return (
                  <li key={i} className="flex items-start gap-3 px-3.5 py-3">
                    {r.error ? <X size={20} weight="bold" className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                      : beda ? <WarningCircle size={20} weight="fill" className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      : <CheckCircle size={20} weight="fill" className="mt-0.5 shrink-0 text-bq-hijau" aria-hidden="true" />}
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-bold text-bq-tinta">{r.error ? r.fileName : JENIS[r.kategori] ?? r.kategori}</p>
                      {r.error ? <p className="text-rose-700 dark:text-rose-300">{r.error}</p> : (
                        <p className="break-words text-bq-redup">
                          {r.extracted?.namaLengkap ? `${ortu ? 'Orang tua: ' : ''}${toTitleCase(r.extracted.namaLengkap)}` : 'Nama tidak terbaca'}
                          {beda && <b className="block text-amber-800 dark:text-amber-300">Namanya berbeda dari santri ini. Periksa sebelum dimasukkan.</b>}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Nama santri yang dipakai: dipilih dari nama yang terbaca di berkas ini (bukan anggota KK) */}
            {(pilihanNama.length > 0 || namaSendiri !== null) && (
              <fieldset className="space-y-2">
                <legend className="text-sm font-bold text-bq-tinta">Nama santri yang dipakai</legend>
                <p className="text-xs text-bq-redup">Pilih ejaan yang benar, biasanya sesuai akta kelahiran.</p>
                {pilihanNama.map(p => (
                  <label key={p.nama} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border border-bq-garis px-3.5 py-2 has-[:checked]:border-bq-hijau has-[:checked]:bg-emerald-50 dark:has-[:checked]:bg-emerald-950/40">
                    <input type="radio" name="nama-santri" className="h-5 w-5 shrink-0 accent-bq-tombol"
                      checked={namaSendiri === null && namaDipilih === p.nama}
                      onChange={() => { setNamaDipilih(p.nama); setNamaSendiri(null); }} />
                    <span className="min-w-0">
                      <b className="block break-words text-sm text-bq-tinta">{p.nama}</b>
                      <span className="text-xs text-bq-redup">dari {[...p.sumber.map(k => LABEL_SUMBER[k] ?? JENIS[k] ?? k), ...(p.dariFormulir ? ['formulir'] : [])].join(', ')}</span>
                    </span>
                  </label>
                ))}
                <label className="flex min-h-12 cursor-pointer flex-wrap items-center gap-3 rounded-2xl border border-bq-garis px-3.5 py-2 has-[:checked]:border-bq-hijau">
                  <input type="radio" name="nama-santri" className="h-5 w-5 shrink-0 accent-bq-tombol"
                    checked={namaSendiri !== null} onChange={() => setNamaSendiri(namaSendiri ?? namaDipilih)} />
                  <span className="shrink-0 text-sm font-bold text-bq-tinta">Tulis sendiri</span>
                  <input type="text" value={namaSendiri ?? ''} placeholder="Nama lengkap santri" aria-label="Tulis nama santri sendiri"
                    onFocus={() => { if (namaSendiri === null) setNamaSendiri(namaDipilih); }}
                    onChange={e => setNamaSendiri(e.target.value)}
                    className="min-h-10 min-w-0 flex-1 rounded-xl border border-bq-garis bg-bq-surface px-3 text-base text-bq-tinta md:text-sm" />
                </label>
              </fieldset>
            )}
          </>
        )}

        {/* Tombol utama tetap terlihat di dasar lembar walau daftarnya panjang */}
        {antreanPdf.length === 0 && (
          <div className="sticky bottom-0 -mb-2 flex gap-2 bg-bq-surface pb-2 pt-3">
            <TombolLembut onClick={() => { handleResetModal(); if (!batchResults) onClose(); }} disabled={isProcessing}>{batchResults ? 'Pindai ulang' : 'Batal'}</TombolLembut>
            {batchResults
              ? <TombolUtama ikon={CheckCircle} onClick={handleApplyAll} disabled={isProcessing || terbaca === 0} className="flex-1">Masukkan ke formulir</TombolUtama>
              : <TombolUtama onClick={() => handleStartBatchOcr()} disabled={selectedFiles.length === 0 || isProcessing} className="flex-1">
                  {isProcessing ? 'Membaca berkas…' : selectedFiles.length > 0 ? `Pindai ${selectedFiles.length} berkas` : 'Pilih berkas dulu'}
                </TombolUtama>}
          </div>
        )}
      </div>
    </LembarBawah>
  );
}
