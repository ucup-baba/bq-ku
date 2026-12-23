'use client';
import React from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { useAuth } from '@/components/auth/AuthProvider';
import { NotifikasiProvider } from '@/components/notifikasi/NotifikasiProvider';
import { IntroSplash } from '@/components/intro/IntroSplash';

export function AppShell({ ciutAwal, children }: { ciutAwal?: boolean; children: React.ReactNode }) {
  const { user } = useAuth();
  const pathname = usePathname();
  if (!user) return <div className="min-h-screen bg-bq-bg">{children}</div>;
  return (
    <NotifikasiProvider>
    <div className="flex min-h-screen bg-bq-bg text-bq-tinta transition-colors">
      <Sidebar ciutAwal={ciutAwal} />
      <main className="mx-auto w-full min-w-0 max-w-7xl flex-1 px-4 pb-28 pt-4 sm:px-8 md:pt-8 lg:pb-12">
        {/* key per path → animasi masuk setiap navigasi (template.tsx di route group tidak di-mount ulang) */}
        <div key={pathname} className="animate-halaman">{children}</div>
      </main>
      <BottomNav />
      <IntroSplash />
    </div>
    </NotifikasiProvider>
  );
}
