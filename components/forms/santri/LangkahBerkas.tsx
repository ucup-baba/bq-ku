'use client';

import { ArrowCounterClockwise, CheckCircle, IdentificationCard, Trash, WarningCircle, X, XCircle } from '@phosphor-icons/react';
import { TombolIkon, TombolLembut, TombolUtama } from '@/components/ui/Tombol';
import { toTitleCase } from '@/lib/utils/formatters';
import { DocumentUploadBox } from '../DocumentUploadBox';
import { BagianForm, Kolom } from './bagian';
import type { SantriFormCtx } from './useSantriForm';

const NADA = {
  gagal: { ikon: XCircle, kelas: 'border-rose-300 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40', warna: 'text-rose-600 dark:text-rose-400' },
  hati: { ikon: WarningCircle, kelas: 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40', warna: 'text-amber-700 dark:text-amber-400' },
  baik: { ikon: CheckCircle, kelas: 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40', warna: 'text-bq-hijau' },
} as const;
const nadaKabar = (k: string): keyof typeof NADA => {
  const x = k.toLowerCase();
  return x.includes('tidak dimasukkan') ? 'gagal' : /tidak ditemukan|dikosongkan/.test(x) ? 'hati' : 'baik';
};

/** Langkah 1: nama santri (acuan pencocokan berkas) lalu pindai berkas. */
export function LangkahBerkas({ f }: { f: SantriFormCtx }) {
  const {
    formData, setFormData, ocrFilledFields, fieldErrors, ocrAutoFilledNotice, setOcrAutoFilledNotice, uploadBoxKey,
    isNameLockedFromKk, pendingDocuments, setPendingDocuments, hasExistingDraft, draftInfo, handleRestoreDraft, handleDiscardDraft,
    handleOcrDataExtracted, handleBatchOcrCompleted, handleResetKkAndName,
  } = f;
  const nada = ocrAutoFilledNotice ? NADA[nadaKabar(ocrAutoFilledNotice)] : null;
  return (
    <div className="space-y-4">
      {hasExistingDraft && (
        <div className="flex flex-col gap-3 rounded-kartu border border-sky-200 bg-sky-50 p-4 dark:border-sky-900 dark:bg-sky-950/40 sm:flex-row sm:items-center">
          <p className="min-w-0 flex-1 text-sm text-bq-tinta">
            <b className="block">Ada isian yang belum disimpan</b>
            Data {draftInfo?.name ? <b>{draftInfo.name}</b> : 'santri'}, terakhir diubah pukul {draftInfo?.time}.
          </p>
          <div className="flex gap-2">
            <TombolUtama ikon={ArrowCounterClockwise} onClick={handleRestoreDraft} className="flex-1 sm:flex-none">Lanjutkan</TombolUtama>
            <TombolLembut onClick={handleDiscardDraft} className="flex-1 sm:flex-none">Buang</TombolLembut>
          </div>
        </div>
      )}

      <BagianForm ikon={IdentificationCard} judul="Nama santri" sub="Isi nama dulu. Berkas yang dipindai dicocokkan dengan nama ini.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <Kolom label="Nama lengkap" wajib dariBerkas={isNameLockedFromKk || ocrFilledFields.namaLengkap} galat={fieldErrors.namaLengkap} className="sm:col-span-6"
            petunjuk={isNameLockedFromKk ? 'Mengikuti berkas yang dipindai. Tekan Ganti bila ini bukan santrinya.' : 'Sesuai akta kelahiran'}>
            {p => (
              <div className="flex gap-2">
                <input {...p} name="namaLengkap" type="text" required readOnly={isNameLockedFromKk} value={formData.namaLengkap}
                  onChange={e => { if (!isNameLockedFromKk) setFormData({ ...formData, namaLengkap: e.target.value }); }}
                  onBlur={() => { if (formData.namaLengkap && !isNameLockedFromKk) setFormData(prev => ({ ...prev, namaLengkap: toTitleCase(prev.namaLengkap) })); }}
                  className={`${p.className} min-w-0 flex-1 font-semibold read-only:bg-slate-100 dark:read-only:bg-slate-800`} />
                {isNameLockedFromKk && <TombolLembut ikon={Trash} onClick={handleResetKkAndName} title="Hapus nama dan lepaskan berkas KK" className="text-rose-700 dark:text-rose-300">Ganti</TombolLembut>}
              </div>
            )}
          </Kolom>
          <Kolom label="Nama panggilan" className="sm:col-span-3">
            {p => <input {...p} type="text" value={formData.namaPanggilan} onChange={e => setFormData({ ...formData, namaPanggilan: e.target.value })}
              onBlur={() => { if (formData.namaPanggilan) setFormData(prev => ({ ...prev, namaPanggilan: toTitleCase(prev.namaPanggilan) })); }} />}
          </Kolom>
          <Kolom label="Tahun masuk" wajib className="sm:col-span-3">
            {p => <input {...p} type="number" inputMode="numeric" min={2000} max={2099} required value={formData.tahunMasuk}
              onChange={e => setFormData({ ...formData, tahunMasuk: parseInt(e.target.value, 10) || new Date().getFullYear() })} />}
          </Kolom>
        </div>
      </BagianForm>

      <DocumentUploadBox
        key={uploadBoxKey}
        onDataExtracted={handleOcrDataExtracted}
        onBatchExtracted={handleBatchOcrCompleted}
        targetNamaSantri={formData.namaLengkap}
        tahunMasuk={formData.tahunMasuk}
        jenisKelamin={formData.jenisKelamin}
        uploadedDocuments={pendingDocuments}
        onRemoveDocument={(kategori) => { setPendingDocuments(prev => prev.filter(d => d.kategori !== kategori)); }}
      />

      {nada && (
        <div role="status" className={`flex items-center gap-3 rounded-kartu border p-4 ${nada.kelas}`}>
          <nada.ikon size={22} weight="fill" className={`shrink-0 ${nada.warna}`} aria-hidden="true" />
          <p className="min-w-0 flex-1 text-sm font-semibold text-bq-tinta">{ocrAutoFilledNotice}</p>
          <TombolIkon ikon={X} label="Tutup pemberitahuan" varian="polos" ukuran="sm" onClick={() => setOcrAutoFilledNotice(null)} />
        </div>
      )}
    </div>
  );
}
