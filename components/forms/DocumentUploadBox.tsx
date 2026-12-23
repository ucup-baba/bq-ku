'use client';

import React, { useState, useRef } from 'react';
import {
  ArrowRight, ArrowsClockwise, Camera, CaretDown, CheckCircle, CircleDashed, CircleNotch, Eye, FilePdf, Files, LockKey, Scan, Trash,
  UploadSimple, WarningCircle, X,
} from '@phosphor-icons/react';
import { createBrowserSupabase } from '@/lib/supabase/client';
import type { ExtractedDocumentData } from '@/lib/ocr/parser';
import { sesuaikanDenganSantri } from '@/lib/ocr/anggota-santri';
import { toTitleCase } from '@/lib/utils/formatters';
import { DocumentPreviewModal } from '@/components/ui/DocumentPreviewModal';
import { TombolLembut, TombolUtama } from '@/components/ui/Tombol';
import { BagianForm } from './santri/bagian';
import { BatchScanModal, BatchItemResult } from './BatchScanModal';


export interface DocumentUploadBoxProps {
  onDataExtracted?: (data: ExtractedDocumentData, fileUrl: string, kategori: string, fileName?: string) => void;
  onBatchExtracted?: (results: BatchItemResult[], namaSantri?: string) => void;
  targetNamaSantri?: string;
  tahunMasuk?: number | string;
  jenisKelamin?: string;
  className?: string;
  uploadedDocuments?: Array<{
    kategori: string;
    fileUrl: string;
    nomorDokumen?: string;
    statusVerifikasi?: string;
  }>;
  onRemoveDocument?: (kategori: string) => void;
}

export const DOCUMENT_CATEGORIES = [
  { id: 'KARTU_KELUARGA', label: 'Kartu keluarga (KK)', wajib: true, desc: 'Pindai ini dulu: nama, NIK, dan orang tua ikut terisi.' },
  { id: 'KTP_ORTU', label: 'KTP orang tua', wajib: true, desc: 'Cukup salah satu, ayah atau ibu.' },
  { id: 'AKTA_KELAHIRAN', label: 'Akta kelahiran', wajib: true, desc: 'Akta kelahiran santri.' },
  { id: 'SKL_IJAZAH', label: 'SKL atau ijazah', wajib: true, desc: 'Surat keterangan lulus atau ijazah terakhir.' },
  { id: 'KIP_PIP', label: 'KIP atau PIP', wajib: false, desc: 'Kartu Indonesia Pintar, bila punya.' },
  { id: 'KRM_PKH_KKS', label: 'KRM, PKH, atau KKS', wajib: false, desc: 'Kartu bantuan sosial, bila punya.' },
  { id: 'SKTM', label: 'Surat keterangan tidak mampu', wajib: false, desc: 'Dari kelurahan atau desa.' },
  { id: 'SERTIFIKAT_PRESTASI', label: 'Sertifikat prestasi atau tahfidz', wajib: false, desc: 'Piagam lomba atau syahadah.' },
  { id: 'LAINNYA', label: 'Berkas lainnya', wajib: false, desc: 'Formulir pendaftaran atau berkas tambahan.' },
];

const isUrlPdf = (url: string) => url.split('?')[0].toLowerCase().endsWith('.pdf');

export function DocumentUploadBox({ 
  onDataExtracted, 
  onBatchExtracted,
  targetNamaSantri, 
  tahunMasuk, 
  jenisKelamin, 
  className = '',
  uploadedDocuments = [],
  onRemoveDocument
}: DocumentUploadBoxProps) {
  const isNameEmpty = !targetNamaSantri || !targetNamaSantri.trim();
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  // Baris yang sedang dibuka: mulai dari berkas wajib pertama yang belum ada (KK paling atas).
  const [selectedKategori, setSelectedKategori] = useState(
    () => DOCUMENT_CATEGORIES.find(c => c.wajib && !uploadedDocuments.some(d => d.kategori === c.id))?.id ?? '');
  const [semuaKategori, setSemuaKategori] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [extractedResult, setExtractedResult] = useState<ExtractedDocumentData | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [enhanceDocument, setEnhanceDocument] = useState<boolean>(true);
  const [lihat, setLihat] = useState<{ judul: string; url: string; pdf: boolean } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setSelectedFile(file);
    setUploadedUrl(null);
    setErrorMessage(null);
    setExtractedResult(null);

    // Create preview for images or PDF
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        setFilePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      const blobUrl = URL.createObjectURL(file);
      setFilePreview(blobUrl);
    } else {
      setFilePreview(null);
    }
  };


  const handleStartOcr = async () => {
    if (isNameEmpty) {
      setErrorMessage('Isi nama santri di atas dulu.');
      return;
    }

    if (!selectedFile) {
      setErrorMessage('Pilih berkasnya dulu.');
      return;
    }

    setIsScanning(true);
    setErrorMessage(null);

    try {
      let fileUrl = '';

      // Direct upload ke Supabase jika file > 4MB untuk menghindari limit 4.5MB Vercel
      if (selectedFile.size > 4 * 1024 * 1024) {
        const supabase = createBrowserSupabase();
        const cleanName = selectedFile.name.replace(/[^a-zA-Z0-9.-]/g, '_');
        const pathName = `${Date.now()}_${cleanName}`;
        const { error: upErr } = await supabase.storage.from('berkas').upload(pathName, selectedFile, { upsert: true });
        if (upErr) throw new Error(`Gagal mengunggah berkas: ${upErr.message}`);
        const { data: signed, error: signErr } = await supabase.storage.from('berkas').createSignedUrl(pathName, 3600);
        if (signErr || !signed) throw new Error('Gagal membuat tautan berkas');
        fileUrl = signed.signedUrl;
      } else {
        const uploadFormData = new FormData();
        uploadFormData.append('file', selectedFile);
        uploadFormData.append('kategori', selectedKategori);
        if (tahunMasuk) uploadFormData.append('tahunMasuk', String(tahunMasuk));
        if (jenisKelamin) uploadFormData.append('jenisKelamin', jenisKelamin);
        if (targetNamaSantri) uploadFormData.append('namaSantri', targetNamaSantri);
        if (enhanceDocument) uploadFormData.append('enhance', 'true');

        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          body: uploadFormData,
        });

        const uploadText = await uploadRes.text();
        let uploadJson;
        try {
          uploadJson = JSON.parse(uploadText);
        } catch {
          if (uploadRes.status === 413 || uploadText.includes('Request Entity Too Large')) {
            throw new Error('Berkas terlalu besar (paling besar 4,5 MB). Foto ulang atau kecilkan dulu.');
          }
          throw new Error(uploadText || 'Gagal mengunggah berkas.');
        }

        if (!uploadRes.ok || !uploadJson.success) {
          throw new Error(uploadJson.error || 'Gagal mengunggah file.');
        }

        fileUrl = uploadJson.fileUrl;
      }

      setUploadedUrl(fileUrl);

      // 2. Process OCR
      const ocrRes = await fetch('/api/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kategori: selectedKategori,
          fileUrl: fileUrl,
        }),
      });

      const ocrText = await ocrRes.text();
      let ocrJson;
      try {
        ocrJson = JSON.parse(ocrText);
      } catch {
        throw new Error('Hasil pindai tidak terbaca. Coba lagi.');
      }

      if (ocrRes.status === 429 && ocrJson.code === 'BATAS_AI') {
        // Batas AI tercapai: berkas sudah terunggah — tetap dilampirkan tanpa isian otomatis.
        setErrorMessage(ocrJson.error);
        onDataExtracted?.({} as ExtractedDocumentData, fileUrl, selectedKategori, selectedFile?.name);
        return;
      }
      if (!ocrRes.ok || !ocrJson.success) {
        throw new Error(ocrJson.error || 'Berkas gagal dipindai. Coba lagi.');
      }

      // Data pribadi KK disesuaikan ke santri yang namanya sudah diketik (lihat sesuaikanDenganSantri).
      const finalExtracted: ExtractedDocumentData = sesuaikanDenganSantri(targetNamaSantri, ocrJson.extracted as ExtractedDocumentData);

      setExtractedResult(finalExtracted);

      // Auto-apply immediately to form so user doesn't need to manually click
      if (onDataExtracted && finalExtracted) {
        const jenis = finalExtracted.kategori || selectedKategori;
        onDataExtracted(finalExtracted, fileUrl, jenis, selectedFile?.name);
        // Isi berkas bisa menunjukkan jenis lain dari baris yang dibuka: ikuti jenis yang terbaca.
        if (jenis !== selectedKategori && DOCUMENT_CATEGORIES.some(c => c.id === jenis)) {
          setSelectedKategori(jenis);
          if (!DOCUMENT_CATEGORIES.find(c => c.id === jenis)?.wajib) setSemuaKategori(true);
        }
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Berkas gagal dipindai. Coba lagi.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setFilePreview(null);
    setExtractedResult(null);
    setUploadedUrl(null);
    setErrorMessage(null);
  };

  const wajib = DOCUMENT_CATEGORIES.filter(c => c.wajib);
  const tambahan = DOCUMENT_CATEGORIES.filter(c => !c.wajib);
  const punya = (id: string) => uploadedDocuments.find(d => d.kategori === id);
  const jumlahWajib = wajib.filter(c => punya(c.id)).length;
  const berikut = wajib.find(c => !punya(c.id));
  const tambahanAda = tambahan.filter(c => punya(c.id)).length;
  const tampilTambahan = semuaKategori || tambahanAda > 0;

  /** Isi baris yang terbuka: pilih berkas, lalu pindai, lalu hasilnya. */
  const isiBaris = (cat: (typeof DOCUMENT_CATEGORIES)[number]) => {
    const dok = punya(cat.id);
    const terpasang = !!dok && !!uploadedUrl && dok.fileUrl === uploadedUrl;
    if (selectedFile && !terpasang) {
      const gambar = selectedFile.type.startsWith('image/');
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Lihat berkas yang dipilih" onClick={() => setLihat({ judul: cat.label, url: filePreview ?? '', pdf: !gambar })}
              className="flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-bq-garis bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru dark:bg-slate-800">
              {gambar && filePreview ? <img src={filePreview} alt="" className="h-full w-full object-cover" /> : <FilePdf size={30} weight="fill" className="text-rose-600" aria-hidden="true" />}
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-bq-tinta">{selectedFile.name}</p>
              <p className="text-xs text-bq-redup">{selectedFile.size >= 1048576 ? `${(selectedFile.size / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(selectedFile.size / 1024))} KB`}</p>
              {gambar && (
                <label className="mt-1 inline-flex min-h-9 cursor-pointer items-center gap-2 text-sm text-bq-tinta">
                  <input type="checkbox" checked={enhanceDocument} disabled={isScanning} onChange={e => setEnhanceDocument(e.target.checked)} className="h-4 w-4 accent-bq-tombol" />
                  Perjelas tulisan
                </label>
              )}
            </div>
          </div>
          {errorMessage && <Kabar ikon={WarningCircle} kelas="bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">{errorMessage}</Kabar>}
          {!extractedResult && (
            <div className="flex flex-wrap gap-2">
              <TombolUtama ikon={isScanning ? CircleNotch : Scan} onClick={handleStartOcr} disabled={isScanning} aria-busy={isScanning} className={isScanning ? '[&>svg]:animate-spin' : ''}>
                {isScanning ? 'Membaca berkas…' : errorMessage ? 'Coba pindai lagi' : 'Pindai & isi formulir'}
              </TombolUtama>
              {!isScanning && <TombolLembut ikon={X} onClick={handleReset}>Batal</TombolLembut>}
            </div>
          )}
        </div>
      );
    }
    const terbaca = terpasang && extractedResult ? ringkasTerbaca(extractedResult) : '';
    return (
      <div className="space-y-3">
        {terpasang && extractedResult && (terbaca
          ? <Kabar ikon={CheckCircle} kelas="bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">Terbaca: {terbaca}. Isiannya sudah masuk ke formulir, periksa lagi sebelum menyimpan.</Kabar>
          : <Kabar ikon={WarningCircle} kelas="bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">Berkas sudah terlampir, tetapi tulisannya tidak terbaca. Isi formulirnya sendiri, atau foto ulang lebih dekat dan terang.</Kabar>)}
        {terpasang && errorMessage && <Kabar ikon={WarningCircle} kelas="bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">{errorMessage}</Kabar>}
        {!dok && <p className="text-sm text-bq-redup">{cat.desc}</p>}
        <div className="flex flex-wrap gap-2">
          {terpasang && berikut && <TombolUtama ikon={ArrowRight} onClick={() => { handleReset(); setSelectedKategori(berikut.id); }}>Berikutnya: {berikut.label}</TombolUtama>}
          {dok && <TombolLembut ikon={Eye} onClick={() => setLihat({ judul: cat.label, url: dok.fileUrl, pdf: isUrlPdf(dok.fileUrl) })}>Lihat</TombolLembut>}
          {/* Foto langsung hanya di HP; di laptop kamera sama saja dengan memilih berkas. */}
          {dok ? (
            <>
              <TombolLembut ikon={Camera} className="md:hidden" onClick={() => cameraInputRef.current?.click()}>Foto ulang</TombolLembut>
              <TombolLembut ikon={ArrowsClockwise} onClick={() => fileInputRef.current?.click()}>Ganti berkas</TombolLembut>
            </>
          ) : (
            <>
              <TombolUtama ikon={Camera} className="md:hidden" onClick={() => cameraInputRef.current?.click()}>Foto berkas</TombolUtama>
              <TombolLembut ikon={UploadSimple} className="md:hidden" onClick={() => fileInputRef.current?.click()}>Pilih foto atau PDF</TombolLembut>
              <TombolUtama ikon={UploadSimple} className="hidden md:inline-flex" onClick={() => fileInputRef.current?.click()}>Pilih foto atau PDF</TombolUtama>
            </>
          )}
          {dok && onRemoveDocument && <TombolLembut ikon={Trash} className="text-rose-700 dark:text-rose-300" onClick={() => { handleReset(); onRemoveDocument(cat.id); }}>Hapus</TombolLembut>}
        </div>
      </div>
    );
  };

  const daftar = (isi: typeof DOCUMENT_CATEGORIES) => (
    <ul className="divide-y divide-bq-garis overflow-hidden rounded-2xl border border-bq-garis">
      {isi.map(cat => {
        const dok = punya(cat.id);
        const buka = selectedKategori === cat.id;
        return (
          <li key={cat.id}>
            <button type="button" aria-expanded={buka} disabled={isScanning}
              onClick={() => { handleReset(); setSelectedKategori(buka ? '' : cat.id); }}
              className="flex min-h-14 w-full items-center gap-3 px-3.5 py-2 text-left transition-colors hover:bg-bq-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-bq-biru sm:px-4">
              {dok
                ? <CheckCircle size={22} weight="fill" className="shrink-0 text-bq-hijau" aria-hidden="true" />
                : <CircleDashed size={22} className="shrink-0 text-bq-redup" aria-hidden="true" />}
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-bq-tinta">{cat.label}</span>
                <span className="block truncate text-xs text-bq-redup">{dok ? (dok.nomorDokumen ? `Sudah ada, nomor ${dok.nomorDokumen}` : 'Sudah ada') : 'Belum ada'}</span>
              </span>
              <CaretDown size={16} weight="bold" className={`shrink-0 text-bq-redup transition-transform ${buka ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {buka && <div className="px-3.5 pb-4 pt-1 sm:pl-[3.25rem] sm:pr-4">{isiBaris(cat)}</div>}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className={className}>
      <BagianForm ikon={Files} judul="Berkas" sub="Foto atau unggah berkasnya, lalu isian formulir terisi sendiri dari tulisan di berkas.">
        {isNameEmpty && uploadedDocuments.length === 0 ? (
          <p className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
            <LockKey size={20} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
            <span><b>Isi nama santri di atas dulu.</b> Sambil itu, siapkan kartu keluarga, KTP orang tua, akta kelahiran, dan SKL atau ijazah.</span>
          </p>
        ) : (
          <>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-bq-redup">
                <b className={jumlahWajib === wajib.length ? 'text-bq-hijau' : 'text-bq-tinta'}>{jumlahWajib} dari {wajib.length}</b> berkas wajib sudah ada
              </p>
              <TombolLembut ikon={Scan} onClick={() => setIsBatchModalOpen(true)} disabled={isScanning}>Pindai beberapa sekaligus</TombolLembut>
            </div>
            {daftar(wajib)}
            {tampilTambahan
              ? <div className="space-y-2"><p className="text-sm font-semibold text-bq-tinta">Berkas tambahan <span className="font-normal text-bq-redup">(boleh kosong)</span></p>{daftar(tambahan)}</div>
              : <button type="button" onClick={() => setSemuaKategori(true)} className="inline-flex min-h-11 items-center gap-2 rounded-xl text-sm font-bold text-bq-biru hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru">
                  <CaretDown size={16} weight="bold" aria-hidden="true" /> Tambah berkas lain (KIP, SKTM, sertifikat)
                </button>}
          </>
        )}
        <input ref={fileInputRef} type="file" accept="image/*,.pdf" onChange={handleFileChange} className="hidden" aria-hidden="true" tabIndex={-1} />
        <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleFileChange} className="hidden" aria-hidden="true" tabIndex={-1} />
      </BagianForm>

      <BatchScanModal
        isOpen={isBatchModalOpen}
        onClose={() => setIsBatchModalOpen(false)}
        onBatchApply={(results, namaSantri) => { handleReset(); setSelectedKategori(''); onBatchExtracted?.(results, namaSantri); }}
        targetNamaSantri={targetNamaSantri}
        tahunMasuk={tahunMasuk}
        jenisKelamin={jenisKelamin}
      />
      <DocumentPreviewModal isOpen={!!lihat} onClose={() => setLihat(null)} title={lihat?.judul ?? ''} fileUrl={lihat?.url ?? ''} fileType={lihat?.pdf ? 'pdf' : 'image'} />
    </div>
  );
}

function Kabar({ ikon: Ikon, kelas, children }: { ikon: typeof CheckCircle; kelas: string; children: React.ReactNode }) {
  return (
    <p role="status" className={`flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm ${kelas}`}>
      <Ikon size={18} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" /> <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

/** Isi berkas yang berhasil dibaca, dalam satu kalimat pendek. */
function ringkasTerbaca(e: ExtractedDocumentData): string {
  return [
    e.namaLengkap && `nama ${toTitleCase(e.namaLengkap)}`, e.nik && 'NIK', e.noKk && 'nomor KK', e.tempatLahir && 'tempat lahir',
    e.namaAyah && 'nama ayah', e.namaIbu && 'nama ibu', e.pekerjaanOrtu && 'pekerjaan orang tua', e.alamat && 'alamat',
  ].filter(Boolean).join(', ');
}
