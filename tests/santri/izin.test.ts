// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const requireUser = vi.hoisted(() => vi.fn());
vi.mock('@/lib/auth/session', () => ({
  requireUser: (...a: unknown[]) => requireUser(...a),
  authErrorResponse: (e: unknown) => (e instanceof Error && e.message === 'FORBIDDEN' ? Response.json({}, { status: 403 }) : null),
}));
import { PATCH } from '@/app/api/santri/[id]/izin/route';
import { buatCalon } from '@/lib/db/pendaftaran-repo';

const ubah: any[] = [], masuk: any[] = [];
let hasil: unknown;
const c = {
  from: () => ({
    select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }),
    insert: (v: unknown) => { masuk.push(v); return { select: () => ({ single: async () => ({ data: { id: 's1', nomorPendaftaran: 'PSB-1' }, error: null }) }) }; },
    update: (v: unknown) => { ubah.push(v); return { eq: () => ({ select: () => ({ maybeSingle: async () => hasil }) }) }; },
  }),
} as any;
const kirim = (b: unknown) => PATCH({ json: async () => b } as never, { params: Promise.resolve({ id: 's1' }) });

beforeEach(() => {
  ubah.length = masuk.length = 0;
  hasil = { data: { izinNama: true, izinFoto: false, izinDiubahAt: 'x' }, error: null };
  requireUser.mockReset().mockResolvedValue({ user: { id: 'u1' }, supabase: c });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('izin publikasi', () => {
  it('hanya Superadmin dan Admin Santri, dan mencatat siapa yang mengubah', async () => {
    expect((await kirim({ izinNama: true, statusPendaftaran: 'DITERIMA' })).status).toBe(200);
    expect(requireUser).toHaveBeenCalledWith(['SUPERADMIN', 'ADMIN_SANTRI']);
    expect(ubah[0]).toEqual({ izinNama: true, izinDiubahAt: expect.any(String), izinDiubahOleh: 'u1' });
    requireUser.mockRejectedValueOnce(new Error('FORBIDDEN'));
    expect((await kirim({ izinNama: true })).status).toBe(403);
  });
  it('isian kosong 400, santri tidak ada 404, migrasi belum dijalankan 503', async () => {
    expect((await kirim({})).status).toBe(400);
    hasil = { data: null, error: null };
    expect((await kirim({ izinFoto: false })).status).toBe(404);
    hasil = { data: null, error: { code: 'PGRST204', message: 'kolom' } };
    expect((await kirim({ izinFoto: false })).status).toBe(503);
  });
  it('pendaftaran tetap tersimpan walau izinnya gagal dicatat, dan izin tidak ikut di baris utama', async () => {
    hasil = { data: null, error: { code: 'PGRST204', message: 'kolom' } };
    await expect(buatCalon(c, { nik: '1', izinNama: true, izinFoto: false } as any, 2027)).resolves.toEqual({ id: 's1', nomor: 'PSB-1' });
    expect(masuk[0]).not.toHaveProperty('izinNama');
    expect(ubah[0]).toMatchObject({ izinNama: true, izinFoto: false, izinDiubahOleh: null });
    await buatCalon(c, { nik: '1', izinNama: false, izinFoto: false } as any, 2027);
    expect(ubah).toHaveLength(1);
  });
});
