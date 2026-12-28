import { afterEach, expect, it, vi } from 'vitest';
import { GET } from '@/app/situsbq/daftar/route';

afterEach(() => { vi.unstubAllEnvs(); });

it('/daftar dialihkan sementara ke formulir di domain dasbor', () => {
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://dasbor.contoh.org');
  const res = GET();
  expect(res.status).toBe(307);
  expect(res.headers.get('location')).toBe('https://dasbor.contoh.org/pendaftaranbq');
});
