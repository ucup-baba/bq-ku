import type { UserRole } from './roles';

/**
 * "Room" = bagian aplikasi yang dijaga izinnya (Santri, Donatur, Lembaga, Perpustakaan).
 * Semua bagian tampil dalam satu dashboard; tidak ada lagi "pindah ruangan".
 */
export type Room = 'santri' | 'donatur' | 'lembaga' | 'perpus';

export const ROOM_HOME: Record<Room, string> = { santri: '/santri', donatur: '/donatur', lembaga: '/lembaga', perpus: '/perpus' };
export const ROOM_LABEL: Record<Room, string> = { santri: 'Santri', donatur: 'Donatur', lembaga: 'Lembaga', perpus: 'Perpustakaan' };

export function roomsFor(roles: UserRole[]): Room[] {
  const out: Room[] = [];
  if (roles.some(r => r === 'SUPERADMIN' || r === 'ADMIN_SANTRI' || r === 'VIEWER')) out.push('santri');
  if (roles.some(r => r === 'SUPERADMIN' || r === 'ADMIN_DONATUR')) out.push('donatur');
  if (roles.some(r => r === 'SUPERADMIN' || r === 'PENGURUS')) out.push('lembaga');
  if (roles.some(r => r === 'SUPERADMIN' || r === 'PUSTAKAWAN')) out.push('perpus');
  return out;
}

/** Path milik semua peran (beranda, akun, notifikasi): tidak dicek per bagian. */
export function pathNetral(pathname: string): boolean {
  return pathname === '/' || pathname === '/akun' || pathname === '/api/notifikasi';
}

/** Bagian yang dituju sebuah path. Default: santri. */
export function roomOfPath(pathname: string): Room {
  const di = (awal: string) => pathname === awal || pathname.startsWith(awal + '/');
  if (di('/perpus') || di('/api/perpus')) return 'perpus';
  if (di('/lembaga') || di('/api/lembaga')) return 'lembaga';
  if (di('/donatur') || di('/api/donatur')) return 'donatur';
  return 'santri';
}
