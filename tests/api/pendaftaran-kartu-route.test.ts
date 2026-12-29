// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import sharp from 'sharp';

const h = vi.hoisted(() => ({ p: { buka: true, tahunMasuk: 2027 } }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/supabase/admin', () => ({ createAdminSupabase: () => ({}) }));
vi.mock('@/lib/db/pendaftaran-repo', () => ({ ambilPengaturan: async () => h.p }));
import { GET } from '@/app/(bqku)/pendaftaranbq/kartu/route';
import { isPublicPath } from '@/lib/auth/public-paths';
import { isiKartuPendaftaran } from '@/lib/situs/kartu';

beforeEach(() => { h.p = { buka: true, tahunMasuk: 2027 }; });

describe('GET /pendaftaranbq/kartu', () => {
  it('JPEG 1200×630 yang bisa dibuka tanpa login', async () => {
    const res = await GET();
    expect(res.headers.get('Content-Type')).toBe('image/jpeg');
    expect(await sharp(Buffer.from(await res.arrayBuffer())).metadata()).toMatchObject({ format: 'jpeg', width: 1200, height: 630 });
    expect(isPublicPath('/pendaftaranbq/kartu')).toBe(true);
  });
  it('ajakan mengisi hanya selama formulirnya dibuka', () => {
    expect(isiKartuPendaftaran({ buka: true, tahunMasuk: 2027 })).toMatchObject({ atas: 'Tahun ajaran 2027/2028', bawah: expect.stringContaining('Isi dari HP') });
    expect(isiKartuPendaftaran({ buka: false, tahunMasuk: 2027 }).bawah).not.toContain('Isi');
  });
});
