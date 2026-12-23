import { describe, it, expect, vi, beforeEach } from 'vitest';

const s = vi.hoisted(() => ({ roles: ['ADMIN_SANTRI'] as string[], panggilan: [] as any[], ketemu: true, calonAda: true }));
vi.mock('@/lib/auth/session', () => ({
  requireUser: vi.fn(async (roles?: string[]) => {
    if (roles && !roles.some(r => s.roles.includes(r))) { const e: any = new Error('FORBIDDEN'); e.status = 403; throw e; }
    const q: any = { select: () => q, eq: () => q, not: () => q, maybeSingle: async () => ({ data: s.calonAda ? { id: 's1' } : null }) };
    return { user: { id: 'u1', roles: s.roles }, supabase: { from: () => q } };
  }),
  authErrorResponse: (e: any) => (e?.status ? new Response('{}', { status: e.status }) : null),
}));
vi.mock('@/lib/supabase/admin', () => ({ createAdminSupabase: () => ({}) }));
vi.mock('@/lib/db/pendaftaran-repo', () => ({
  putuskan: async (_c: unknown, ...a: any[]) => { s.panggilan.push(['putuskan', ...a]); return s.ketemu; },
  periksaDokumen: async (_c: unknown, ...a: any[]) => { s.panggilan.push(['periksa', ...a]); return s.ketemu; },
  buatTautan: async (_c: unknown, ...a: any[]) => { s.panggilan.push(['tautan', ...a]); return { token: 't', berlakuSampai: 'x' }; },
  simpanPengaturan: async (_c: unknown, ...a: any[]) => { s.panggilan.push(['pengaturan', ...a]); return s.ketemu; },
}));

import { PATCH as PUTUSKAN } from '@/app/api/pendaftaran/[id]/route';
import { PATCH as PERIKSA } from '@/app/api/pendaftaran/[id]/berkas/[dokId]/route';
import { POST as TAUTAN } from '@/app/api/pendaftaran/[id]/tautan/route';
import { PUT as PENGATURAN } from '@/app/api/pendaftaran/pengaturan/route';

const req = (b: unknown = {}) => ({ json: async () => b }) as any;
const ctx: any = { params: Promise.resolve({ id: 's1', dokId: 'd1' }) };
const semua = () => Promise.all([
  PUTUSKAN(req({ status: 'DITERIMA' }), ctx), PERIKSA(req({ status: 'VERIFIED' }), ctx), TAUTAN(req(), ctx), PENGATURAN(req({ buka: true, tahunMasuk: 2027, kontakWa: '' })),
]);
beforeEach(() => { Object.assign(s, { roles: ['ADMIN_SANTRI'], panggilan: [], ketemu: true, calonAda: true }); });

describe('API panitia pendaftaran', () => {
  it('Admin Santri boleh semuanya', async () => {
    expect((await semua()).map(r => r.status)).toEqual([200, 200, 201, 200]);
    expect(s.panggilan.find(p => p[0] === 'putuskan')).toEqual(['putuskan', 's1', { status: 'DITERIMA' }, 'u1']);
    expect(s.panggilan.find(p => p[0] === 'periksa').slice(1, 3)).toEqual(['s1', 'd1']);
  });
  it.each(['VIEWER', 'PENGURUS', 'ADMIN_DONATUR', 'PUSTAKAWAN'])('%s ditolak', async (r) => {
    s.roles = [r];
    expect((await semua()).map(x => x.status)).toEqual([403, 403, 403, 403]);
    expect(s.panggilan).toHaveLength(0);
  });
  it('menolak calon & meminta ganti berkas tanpa alasan → 400', async () => {
    expect((await PUTUSKAN(req({ status: 'DITOLAK' }), ctx)).status).toBe(400);
    expect((await PERIKSA(req({ status: 'NEED_FIX' }), ctx)).status).toBe(400);
  });
  it('baris tidak ditemukan atau ditahan RLS → 404; migrasi belum jalan → 409', async () => {
    s.ketemu = false; s.calonAda = false;
    expect((await semua()).map(r => r.status)).toEqual([404, 404, 404, 409]);
  });
});
