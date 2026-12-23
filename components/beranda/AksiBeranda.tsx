'use client';
import Link from 'next/link';
import { Plus } from '@phosphor-icons/react';
import { useAuth } from '@/components/auth/AuthProvider';
import { aksiCepat } from '@/lib/nav/menu';
import { kelasTombolUtama } from '@/components/ui/Tombol';

/** Tombol buat data di kepala Beranda (desktop); di HP tugas ini dipegang tombol + di bar bawah. */
export function AksiBeranda() {
  const { roles } = useAuth();
  return (
    <div className="hidden items-center gap-2 lg:flex">
      {aksiCepat(roles).map((a, i) => (
        <Link key={a.href} href={a.href} className={i === 0 ? kelasTombolUtama
          : 'tekan inline-flex h-11 items-center gap-2 rounded-2xl border border-bq-garis bg-bq-surface px-4 text-sm font-bold text-bq-tinta transition-colors hover:border-bq-biru hover:text-bq-biru focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru'}>
          <Plus size={18} weight="bold" aria-hidden="true" /> {a.label}
        </Link>
      ))}
    </div>
  );
}
