'use client';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { GoogleLogo } from '@phosphor-icons/react';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { BingkaiMasuk } from './BingkaiMasuk';
import { createBrowserSupabase } from '@/lib/supabase/client';

export function LoginForm() {
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(
    params.get('error') === 'tautan-tidak-valid' ? 'Proses masuk gagal. Silakan coba lagi.' : null,
  );

  const signIn = async () => {
    setBusy(true); setError(null);
    // Tujuan setelah masuk dititipkan lewat cookie: URL callback harus persis sama
    // dengan entri Redirect URLs di Supabase (query string ikut dicocokkan).
    const next = params.get('next') || '/';
    document.cookie = `bq_next=${encodeURIComponent(next.startsWith('/') ? next : '/')}; path=/; max-age=600; samesite=lax`;
    const { error } = await createBrowserSupabase().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) { setBusy(false); setError('Tidak dapat menghubungi Google. Coba lagi.'); }
  };

  return (
    <BingkaiMasuk judul="Masuk ke Baitul Qowwam">
      <p className="mt-3 leading-relaxed text-bq-redup">Untuk panitia dan pengurus. Gunakan email Google yang sudah didaftarkan.</p>
      {error && <PesanGalat pesan={error} className="mt-6" />}
      <button type="button" onClick={signIn} disabled={busy}
        className="tekan mt-8 flex h-14 w-full items-center justify-center gap-3 rounded-2xl border border-bq-garis bg-bq-surface text-base font-bold shadow-kartu hover:border-bq-hijau disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru">
        <GoogleLogo size={24} weight="bold" className="text-bq-hijau" aria-hidden="true" /> {busy ? 'Mengalihkan ke Google…' : 'Masuk dengan Google'}
      </button>
      <p className="mt-10 border-t border-bq-garis pt-5 text-sm text-bq-redup">
        Ingin mendaftarkan calon santri? <Link href="/pendaftaranbq" className="inline-flex min-h-11 items-center font-bold text-bq-biru underline">Buka formulir pendaftaran</Link>
      </p>
    </BingkaiMasuk>
  );
}
