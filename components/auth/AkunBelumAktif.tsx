'use client';
import { SignOut } from '@phosphor-icons/react';
import { BingkaiMasuk } from './BingkaiMasuk';

export function AkunBelumAktif({ email, onLogout }: { email: string; onLogout: () => void }) {
  return (
    <BingkaiMasuk judul="Akun belum diaktifkan">
      <p className="mt-3 leading-relaxed text-bq-redup">
        Anda masuk sebagai <span className="break-all font-bold text-bq-tinta">{email}</span>, tetapi email ini belum didaftarkan oleh panitia. Hubungi Superadmin untuk mengaktifkan akses.
      </p>
      <button type="button" onClick={onLogout}
        className="tekan mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-bq-garis bg-bq-surface font-bold hover:border-bq-biru focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru">
        <SignOut size={20} weight="bold" aria-hidden="true" /> Keluar
      </button>
    </BingkaiMasuk>
  );
}
