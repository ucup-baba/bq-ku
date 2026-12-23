'use client';

import { ArrowSquareOut } from '@phosphor-icons/react';
import { LembarBawah } from '@/components/ui/LembarBawah';
import { TombolLembut, TombolUtama } from '@/components/ui/Tombol';
import type { ExtractedDocumentData } from '@/lib/ocr/parser';
import { toTitleCase } from '@/lib/utils/formatters';

export interface DocumentMismatchData {
  extracted: ExtractedDocumentData;
  fileUrl: string;
  kategori: string;
  fileName?: string;
  currentName: string;
  detectedName: string;
  currentAttachedCount?: number;
}

interface DocumentGuardModalProps {
  data: DocumentMismatchData | null;
  onCancel: () => void;
  onOpenNewRegistration?: (data: DocumentMismatchData) => void;
}

/** Berkas atas nama orang lain tidak dimasukkan; admin diberi tahu dan boleh mendaftarkan nama itu tersendiri. */
export function DocumentGuardModal({ data, onCancel, onOpenNewRegistration }: DocumentGuardModalProps) {
  const ortu = data?.extracted.namaAyah || data?.extracted.namaIbu;
  return (
    <LembarBawah buka={!!data} onTutup={onCancel} judul="Berkas ini atas nama orang lain">
      {data && (
        <div className="space-y-4">
          <dl className="divide-y divide-bq-garis rounded-2xl border border-bq-garis text-sm">
            <div className="px-4 py-3">
              <dt className="text-bq-redup">Santri di formulir</dt>
              <dd className="break-words font-bold text-bq-tinta">{data.currentName}</dd>
            </div>
            <div className="px-4 py-3">
              <dt className="text-bq-redup">Nama di berkas</dt>
              <dd className="break-words font-bold text-rose-700 dark:text-rose-300">{data.detectedName}</dd>
              {ortu && <dd className="text-bq-redup">Orang tua: {toTitleCase(ortu)}</dd>}
            </div>
          </dl>
          <p className="text-sm text-bq-redup">Berkasnya tidak dimasukkan, supaya data dua santri tidak tertukar. Isian di formulir tidak berubah.</p>
          <div className="flex flex-col gap-2">
            <TombolUtama onClick={onCancel}>Mengerti</TombolUtama>
            {onOpenNewRegistration && <TombolLembut ikon={ArrowSquareOut} onClick={() => onOpenNewRegistration(data)}>Daftarkan {data.detectedName}</TombolLembut>}
          </div>
        </div>
      )}
    </LembarBawah>
  );
}
