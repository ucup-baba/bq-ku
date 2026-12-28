'use client';
import Link from 'next/link';
import {
  CaretRight, PaperPlaneTilt, WhatsappLogo, UserCirclePlus, UserPlus, FolderSimple, BookBookmark, ArrowUUpLeft, QrCode, CheckCircle, HandCoins, type Icon,
} from '@phosphor-icons/react';
import { IkonUbin, type WarnaUbin } from '@/components/ui/IkonUbin';
import { ROOM_LABEL } from '@/lib/auth/rooms';
import type { Notifikasi } from '@/lib/notifikasi/jenis';

const IKON: Record<Notifikasi['id'], { ikon: Icon; warna: WarnaUbin }> = {
  'calon-baru': { ikon: UserPlus, warna: 'hijau' },
  'donasi-masuk': { ikon: HandCoins, warna: 'jingga' },
  'surat-belum-terkirim': { ikon: PaperPlaneTilt, warna: 'jingga' },
  'donatur-tanpa-wa': { ikon: WhatsappLogo, warna: 'hijau' },
  'akun-menunggu': { ikon: UserCirclePlus, warna: 'ungu' },
  'berkas-lembaga': { ikon: FolderSimple, warna: 'jingga' },
  'perpus-pengajuan': { ikon: BookBookmark, warna: 'biru' },
  'perpus-klaim': { ikon: ArrowUUpLeft, warna: 'hijau' },
  'perpus-cek': { ikon: QrCode, warna: 'ungu' },
};

/** Satu tugas; `denganBagian` menambahkan nama bagiannya bagi pengguna yang memegang beberapa bagian. */
export function BarisNotifikasi({ n, denganBagian, className }: { n: Notifikasi; denganBagian: boolean; className?: string }) {
  const g = IKON[n.id];
  return (
    <Link href={n.href} className={`goyang-saat-hover flex items-center gap-3 rounded-2xl transition-colors ${className ?? ''}`}>
      <IkonUbin ikon={g.ikon} warna={g.warna} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold leading-snug text-bq-tinta">{n.judul}</span>
        <span className="block text-xs leading-snug text-bq-redup">
          {denganBagian && n.ruang !== 'akun' && <span className="font-semibold">{ROOM_LABEL[n.ruang]}: </span>}{n.sub}
        </span>
      </span>
      <CaretRight size={16} weight="bold" className="shrink-0 text-bq-redup" aria-hidden="true" />
    </Link>
  );
}

export function SemuaBeres({ className }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className ?? ''}`}>
      <IkonUbin ikon={CheckCircle} warna="hijau" />
      <span>
        <span className="block text-sm font-bold text-bq-tinta">Semua beres</span>
        <span className="block text-xs text-bq-redup">Tidak ada yang perlu ditindaklanjuti.</span>
      </span>
    </div>
  );
}
