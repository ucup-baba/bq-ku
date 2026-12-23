import { cookies } from 'next/headers';
import { AppShell } from '@/components/layout/AppShell';
import { ciutDariCookie, COOKIE_SIDEBAR } from '@/lib/ui/sidebar';

/** Satu kerangka untuk semua bagian: sidebar & bar bawah tidak dimuat ulang saat berpindah bagian. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ciut = ciutDariCookie((await cookies()).get(COOKIE_SIDEBAR)?.value);
  return <AppShell ciutAwal={ciut}>{children}</AppShell>;
}
