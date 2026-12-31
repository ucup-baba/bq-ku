// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const s = vi.hoisted(() => ({
  roles: ['ADMIN_SANTRI'] as string[], boleh: true, calon: null as any, keluarga: null as any, petugas: null as any, tatib: null as any,
  tersimpan: true, terbuka: true, calonAda: true, belumSiap: false, bentrok: null as string | null, panggilan: [] as any[],
}));
const T = 'a'.repeat(43);
const TATIB = '0f9c1c1e-6b1e-4c2e-9d55-3a4d3f1b2c3d';
vi.mock('@/lib/auth/session', () => ({
  requireUser: vi.fn(async (roles?: string[]) => {
    if (roles && !roles.some(r => s.roles.includes(r))) { const e: any = new Error('FORBIDDEN'); e.status = 403; throw e; }
    const q: any = { select: () => q, eq: () => q, not: () => q, maybeSingle: async () => ({ data: s.calonAda ? { id: 's1' } : null }) };
    return { user: { id: 'u1' }, supabase: { from: () => q } };
  }),
  authErrorResponse: (e: any) => (e?.status ? new Response('{}', { status: e.status }) : null),
}));
vi.mock('@/lib/supabase/admin', () => ({ createAdminSupabase: () => ({}) }));
vi.mock('@/lib/bagikan/keamanan', () => ({ kunciSesi: () => 'kunci-uji', buatToken: () => T, hashToken: (t: string) => t }));
vi.mock('@/lib/db/pendaftaran-repo', async asli => ({ ...(await asli<any>()), bolehMencoba: async () => s.boleh, calonDariToken: async () => s.calon }));
vi.mock('@/lib/db/wawancara-repo', async asli => {
  const m = await asli<any>();
  const catat = (nama: string, hasil: () => unknown) => async (_c: unknown, ...a: any[]) => {
    if (s.belumSiap) throw new m.WawancaraBelumSiapError();
    s.panggilan.push([nama, ...a]); return hasil();
  };
  return {
    ...m,
    ambilWawancaraKeluarga: async () => { if (s.belumSiap) throw new m.WawancaraBelumSiapError(); return s.keluarga; },
    ambilWawancara: async () => { if (s.belumSiap) throw new m.WawancaraBelumSiapError(); return s.petugas; },
    konteksCalon: async () => ({ jenjang: 'SMP', kelas: '7', statusSosial: 'REGULER', pekerjaanOrtu: null, riwayatTahfidz: null, jenisKelamin: 'IKHWAN', namaPanggilan: null }),
    tatibUntuk: async () => s.tatib,
    kirimJawaban: catat('kirim', () => s.tersimpan), simpanJadwal: catat('jadwal', () => undefined), yangBentrok: catat('bentrok', () => s.bentrok),
    catat: catat('catat', () => s.terbuka), tutupWawancara: catat('tutup', () => true), simpanTatib: catat('tatib', () => ({ id: TATIB })),
  };
});

import { POST as KIRIM } from '@/app/api/pendaftaranbq/wawancara/route';
import { PATCH as CATAT, PUT as TUTUP } from '@/app/api/pendaftaran/[id]/wawancara/route';
import { PUT as JADWAL } from '@/app/api/pendaftaran/[id]/wawancara/jadwal/route';
import { POST as SIMPAN_TATIB } from '@/app/api/pendaftaran/tatib/route';

const req = (b: unknown) => ({ text: async () => JSON.stringify(b), json: async () => b, headers: new Headers({ 'x-real-ip': '1.2.3.4' }) }) as any;
const ctx: any = { params: Promise.resolve({ id: 's1' }) };
const jawaban = { pelajaranSuka: 'IPA', pelajaranBerat: 'Matematika', bacaQuran: 'IQRA', bangga: 'Rajin', inginMondok: 'AKU', jauhRumah: 'BELUM', hp: 'TIDAK', tatib: { satu: 'SETUJU' } };
const kirim = (d: object = {}) => KIRIM(req({ token: T, bagian: 'anak', tatibId: TATIB, jawaban, ...d }));
const nilai = { akademik: { pilihan: 'SIAP', alasan: 'a' }, ekonomi: { pilihan: 'PENUH', alasan: 'a' }, tatib: { pilihan: 'SIAP', alasan: 'a' }, saran: { pilihan: 'DITERIMA' } };
const butir = [{ id: 'satu', judul: 'Aturan satu', pasal: '', inti: ['Contoh'], lengkap: [] }];

beforeEach(() => {
  Object.assign(s, {
    roles: ['ADMIN_SANTRI'], boleh: true, calon: { id: 's1', statusPendaftaran: 'CALON' }, keluarga: null, petugas: { nilai }, tersimpan: true, terbuka: true, calonAda: true, belumSiap: false, bentrok: null, panggilan: [],
    tatib: { id: TATIB, kelompok: 'IKHWAN', judul: 'x', createdAt: '', butir },
  });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('formulir keluarga', () => {
  it('menyimpan jawaban yang sudah dirapikan', async () => {
    expect((await kirim({ jawaban: { ...jawaban, nilai: 'DITERIMA' } })).status).toBe(201);
    expect(s.panggilan[0].slice(0, 3)).toEqual(['kirim', 's1', 'anak']);
    expect(s.panggilan[0][3]).toEqual(jawaban);
    expect(s.panggilan[0][4]).toBe(TATIB);
  });
  it('yang belum diisi disebut per kolom', async () => {
    const r = await kirim({ jawaban: { ...jawaban, bangga: '', tatib: {} } });
    expect(r.status).toBe(400);
    expect(Object.keys((await r.json()).fields)).toEqual(['bangga', 'tatib:satu']);
    expect(s.panggilan).toHaveLength(0);
  });
  it('hanya aturan pokok yang wajib dijawab', async () => {
    s.tatib = { ...s.tatib, butir: [{ ...butir[0], pokok: true }, { ...butir[0], id: 'lain' }] };
    expect((await kirim()).status).toBe(201);
    expect((await (await kirim({ jawaban: { ...jawaban, tatib: { lain: 'SETUJU' } } })).json()).fields).toEqual({ 'tatib:satu': 'Pilih salah satu' });
  });
  it('tidak bisa dikirim dua kali, termasuk saat dua HP mengirim bersamaan', async () => {
    s.keluarga = { anakDikirimAt: 'x' };
    expect((await kirim()).status).toBe(409);
    s.keluarga = null; s.tersimpan = false;
    expect((await kirim()).status).toBe(409);
  });
  it('tata tertib yang berganti harus dibaca ulang', async () => {
    const r = await kirim({ tatibId: null });
    expect([r.status, (await r.json()).code]).toEqual([409, 'TATIB_BERUBAH']);
  });
  it('menolak tautan mati, calon yang sudah diputuskan, wawancara yang selesai, dan terlalu sering', async () => {
    s.boleh = false; expect((await kirim()).status).toBe(429);
    s.boleh = true; s.calon = null; expect((await kirim()).status).toBe(404);
    s.calon = { id: 's1', statusPendaftaran: 'DITERIMA' }; expect((await kirim()).status).toBe(403);
    s.calon = { id: 's1', statusPendaftaran: 'CALON' }; s.keluarga = { selesaiAt: 'x' }; expect((await kirim()).status).toBe(403);
    expect(s.panggilan).toHaveLength(0);
  });
  it('menolak kiriman raksasa, rusak, dan saat migrasi belum jalan', async () => {
    expect((await kirim({ jawaban: { bangga: 'x'.repeat(50_000) } })).status).toBe(413);
    expect((await KIRIM({ ...req({}), text: async () => '{' })).status).toBe(400);
    s.belumSiap = true; expect((await kirim()).status).toBe(403);
  });
});

const petugas = () => Promise.all([
  CATAT(req({ kolom: 'catatan', kunci: 'hp', isi: { status: 'COCOK' } }), ctx), TUTUP(req({ selesai: true }), ctx),
  JADWAL(req({ tanggal: '2027-01-09', jam: '09:00', tempat: 'Kantor', pengurus: 'Pengurus Uji', petugas: ' Petugas  Uji ' }), ctx), SIMPAN_TATIB(req({ kelompok: 'AKHWAT', judul: 'Contoh', butir })),
]);
describe('petugas', () => {
  it('Admin Santri boleh semuanya', async () => {
    expect((await petugas()).map(r => r.status)).toEqual([200, 200, 200, 201]);
    expect(s.panggilan.find(p => p[0] === 'jadwal')).toEqual(['jadwal', 's1', { jadwalAt: '2027-01-09T02:00:00.000Z', tempat: 'Kantor', pengurus: 'Pengurus Uji', petugas: 'Petugas Uji' }]);
    expect(s.panggilan.find(p => p[0] === 'tatib')[2]).toBe('u1');
  });
  it.each(['VIEWER', 'PENGURUS', 'ADMIN_DONATUR', 'PUSTAKAWAN', 'HUMAS'])('%s ditolak', async r => {
    s.roles = [r];
    expect((await petugas()).map(x => x.status)).toEqual([403, 403, 403, 403]);
    expect(s.panggilan).toHaveLength(0);
  });
  it('catatan kosong menghapus, pertanyaan dan pilihan asing ditolak', async () => {
    await CATAT(req({ kolom: 'catatan', kunci: 'tatib:satu', isi: { catatan: '  ' } }), ctx);
    expect(s.panggilan[0][2]).toEqual({ kolom: 'catatan', kunci: 'tatib:satu', isi: null });
    expect((await CATAT(req({ kolom: 'catatan', kunci: 'asing', isi: null }), ctx)).status).toBe(400);
    expect((await CATAT(req({ kolom: 'nilai', kunci: 'saran', isi: { pilihan: 'SIAP' } }), ctx)).status).toBe(400);
  });
  it('yang sudah selesai tidak bisa dicatat lagi', async () => {
    s.terbuka = false;
    expect((await CATAT(req({ kolom: 'catatan', kunci: 'hp', isi: { status: 'COCOK' } }), ctx)).status).toBe(409);
  });
  it('hasil yang belum lengkap menahan penutupan, tetapi membuka lagi selalu bisa', async () => {
    s.petugas = { nilai: { ...nilai, saran: undefined } };
    const r = await TUTUP(req({ selesai: true }), ctx);
    expect([r.status, (await r.json()).error]).toEqual([400, 'Saran pengurus belum dinilai.']);
    expect((await TUTUP(req({ selesai: false }), ctx)).status).toBe(200);
  });
  it('satu orang tidak bisa dijadwalkan untuk dua keluarga di jam yang sama', async () => {
    s.bentrok = 'petugas';
    const r = await JADWAL(req({ tanggal: '2027-01-09', jam: '09:00', tempat: 'Kantor', pengurus: 'Pengurus Uji', petugas: 'Petugas Uji' }), ctx);
    expect(r.status).toBe(409);
    expect((await r.json()).fields.petugas).toContain('Petugas Uji sudah mewawancarai');
    expect(s.panggilan.some(p => p[0] === 'jadwal')).toBe(false);
    s.bentrok = null;
    expect((await JADWAL(req({ tanggal: '2027-01-09', jam: '09:00', tempat: 'Kantor', pengurus: 'Pengurus Uji', petugas: '' }), ctx)).status).toBe(400);
  });
  it('jadwal: tanggal salah → 400, bukan pendaftar → 404; migrasi belum jalan → 409', async () => {
    expect((await JADWAL(req({ tanggal: '2027-02-30', jam: '09:00', tempat: 'Kantor', pengurus: 'Pengurus Uji', petugas: ' Petugas  Uji ' }), ctx)).status).toBe(400);
    s.calonAda = false;
    expect((await JADWAL(req({ tanggal: '2027-01-09', jam: '09:00', tempat: 'Kantor', pengurus: 'Pengurus Uji', petugas: ' Petugas  Uji ' }), ctx)).status).toBe(404);
    s.calonAda = true; s.belumSiap = true;
    expect((await petugas()).map(r => r.status)).toEqual([409, 409, 409, 409]);
  });
});
