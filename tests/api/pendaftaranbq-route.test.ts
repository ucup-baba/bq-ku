import { describe, it, expect, vi, beforeEach } from 'vitest';

const db = vi.hoisted(() => ({
  buka: true, boleh: true, buatGagal: null as Error | null, tautanGagal: false, disimpan: [] as any[], dihapus: [] as string[],
  calon: null as any, dokumen: [] as any[], objekDihapus: [] as string[][], isi: [0xff, 0xd8, 0xff, 0xe0], foto: [] as any[],
}));
const T = 'a'.repeat(43);
const UUID = '0f9c1c1e-6b1e-4c2e-9d55-3a4d3f1b2c3d';

vi.mock('@/lib/supabase/admin', () => ({
  createAdminSupabase: () => ({
    from: () => ({
      delete: () => ({ eq: async (_k: string, id: string) => { db.dihapus.push(id); return {}; } }),
      update: (v: any) => ({ eq: async () => { db.foto.push(v); return { error: null }; } }),
    }),
    storage: {
      from: () => ({
        list: async () => ({ data: [] }),
        createSignedUploadUrl: async (path: string) => ({ data: { token: 'tiket', path }, error: null }),
        createSignedUrl: async () => ({ data: { signedUrl: 'http://storage/x' }, error: null }),
        remove: async (p: string[]) => { db.objekDihapus.push(p); return {}; },
      }),
    },
  }),
}));
vi.mock('@/lib/bagikan/keamanan', () => ({ kunciSesi: () => 'kunci-uji', buatToken: () => T, hashToken: (t: string) => t }));
vi.mock('@/lib/lembaga/konteks-berkas', () => ({ bucketBerkas: () => 'berkas', periksaObjekUnggahan: async () => null }));
vi.mock('@/lib/db/santri-repo', async (asli) => ({ ...(await asli<any>()), saveDocument: vi.fn(async (_c: unknown, d: any) => { db.dokumen.push(d); }) }));
vi.mock('@/lib/db/pendaftaran-repo', async (asli) => ({
  ...(await asli<any>()),
  ambilPengaturan: async () => ({ buka: db.buka, tahunMasuk: 2027, kontakWa: null }),
  bolehMencoba: async () => db.boleh,
  buatCalon: async (_c: unknown, d: any, tahun: number) => { if (db.buatGagal) throw db.buatGagal; db.disimpan.push({ ...d, tahun }); return { id: 's1', nomor: 'PSB-2027-0001' }; },
  buatTautan: async () => { if (db.tautanGagal) throw new Error('x'); return { token: T, berlakuSampai: '' }; },
  calonDariToken: async () => db.calon,
}));

import { POST } from '@/app/api/pendaftaranbq/route';
import { POST as TIKET, PUT as KONFIRMASI } from '@/app/api/pendaftaranbq/berkas/route';
import { DuplicateNikError } from '@/lib/db/santri-repo';

const isian = {
  namaLengkap: 'Ahmad Fauzan', nik: '3201010101010001', tempatLahir: 'Bogor', tanggalLahir: `${new Date().getFullYear() - 12}-01-02`, jenisKelamin: 'IKHWAN',
  statusSosial: 'REGULER', kontakWali: '081234567890', alamat: 'Jl. Melati 5, Ciomas, Bogor', jenjang: 'SMP', asalSekolahSebelumnya: 'SDN 1', setuju: true,
};
const req = (b: unknown) => ({ text: async () => (typeof b === 'string' ? b : JSON.stringify(b)), json: async () => b, headers: new Headers({ 'x-real-ip': '1.2.3.4' }) }) as any;

beforeEach(() => {
  Object.assign(db, {
    buka: true, boleh: true, buatGagal: null, tautanGagal: false, disimpan: [], dihapus: [], dokumen: [], objekDihapus: [], isi: [0xff, 0xd8, 0xff, 0xe0], foto: [],
    calon: { id: 's1', statusPendaftaran: 'CALON', fotoFormalPath: null, documents: [] },
  });
  vi.stubGlobal('fetch', vi.fn(async () => new Response(new Uint8Array(db.isi))));
});

describe('POST /api/pendaftaranbq', () => {
  it('menyimpan calon dengan tahun dari pengaturan dan mengembalikan nomor + tautan', async () => {
    const res = await POST(req({ ...isian, statusPendaftaran: 'DITERIMA', tahunMasuk: 1999 }));
    expect(res.status).toBe(201);
    expect((await res.json()).data).toEqual({ nomor: 'PSB-2027-0001', token: T });
    expect(db.disimpan[0].tahun).toBe(2027);
    expect(db.disimpan[0]).not.toHaveProperty('statusPendaftaran');
  });
  it('izin nama terpisah, tidak dicentang berarti tidak, dan izin foto tidak lagi diterima', async () => {
    await POST(req(isian));
    await POST(req({ ...isian, izinNama: true, izinFoto: true }));
    expect(db.disimpan.map(d => [d.izinNama, d.izinFoto])).toEqual([[false, undefined], [true, undefined]]);
  });
  it.each([
    ['ditutup', () => { db.buka = false; }, isian, 403],
    ['terlalu sering', () => { db.boleh = false; }, isian, 429],
    ['umpan robot terisi', () => {}, { ...isian, situsWeb: 'http://x' }, 400],
    ['tanpa persetujuan', () => {}, { ...isian, setuju: false }, 400],
    ['JSON rusak', () => {}, '{', 400],
    ['kepanjangan', () => {}, 'x'.repeat(20_001), 413],
  ])('ditolak saat %s, tanpa menyimpan apa pun', async (_n, siapkan, body, status) => {
    siapkan();
    expect((await POST(req(body))).status).toBe(status);
    expect(db.disimpan).toHaveLength(0);
  });
  it('NIK ganda: pesan jelas dan tidak membocorkan data pemiliknya', async () => {
    db.buatGagal = new DuplicateNikError('rahasia-id');
    const res = await POST(req(isian));
    const teks = await res.text();
    expect(res.status).toBe(409);
    expect(teks).not.toContain('rahasia-id');
    expect(JSON.parse(teks).fields.nik).toBeTruthy();
  });
  it('tautan gagal dibuat: calon dibatalkan supaya NIK bisa didaftarkan lagi', async () => {
    db.tautanGagal = true;
    expect((await POST(req(isian))).status).toBe(500);
    expect(db.dihapus).toEqual(['s1']);
  });
});

describe('/api/pendaftaranbq/berkas', () => {
  const tiket = { token: T, kategori: 'KARTU_KELUARGA', mime: 'image/jpeg', ukuran: 1000 };
  const path = `pendaftaran/s1/kartu_keluarga-${UUID}.jpg`;
  it('tiket hanya untuk folder calon pemilik tautan', async () => {
    const j = await (await TIKET(req(tiket))).json();
    expect(j.data.path).toMatch(/^pendaftaran\/s1\/kartu_keluarga-[0-9a-f-]{36}\.jpg$/);
  });
  it('konfirmasi mencatat berkas sebagai belum diperiksa', async () => {
    expect((await KONFIRMASI(req({ ...tiket, path }))).status).toBe(200);
    expect(db.dokumen[0]).toMatchObject({ santriId: 's1', kategori: 'KARTU_KELUARGA', storagePath: path, statusVerifikasi: 'PENDING' });
  });
  it('isi berkas palsu ditolak dan dihapus dari storage', async () => {
    db.isi = [0x3c, 0x68, 0x74, 0x6d, 0x6c];
    expect((await KONFIRMASI(req({ ...tiket, path }))).status).toBe(400);
    expect(db.objekDihapus).toEqual([[path]]);
    expect(db.dokumen).toHaveLength(0);
  });
  it('path di luar folder calon ditolak tanpa menghapus objeknya', async () => {
    expect((await KONFIRMASI(req({ ...tiket, path: `pendaftaran/s2/kartu_keluarga-${UUID}.jpg` }))).status).toBe(400);
    expect(db.objekDihapus).toHaveLength(0);
  });
  it.each([
    ['tautan tidak dikenal', () => { db.calon = null; }, 404],
    ['tidak diterima', () => { db.calon.statusPendaftaran = 'DITOLAK'; }, 403],
    ['berkas sudah disetujui', () => { db.calon.documents = [{ kategori: 'KARTU_KELUARGA', statusVerifikasi: 'VERIFIED' }]; }, 403],
  ])('%s: tidak bisa mengunggah', async (_n, siapkan, status) => {
    siapkan();
    expect((await TIKET(req(tiket))).status).toBe(status);
    expect((await KONFIRMASI(req({ ...tiket, path }))).status).toBe(status);
    expect(db.dokumen).toHaveLength(0);
  });
  it('setelah diterima: berkas yang kurang boleh menyusul, pas foto resmi tidak', async () => {
    db.calon.statusPendaftaran = 'DITERIMA';
    expect((await TIKET(req(tiket))).status).toBe(200);
    expect((await TIKET(req({ ...tiket, kategori: 'PAS_FOTO' }))).status).toBe(403);
  });
  it('pas foto mengganti foto formal dan membuang yang lama', async () => {
    db.calon.fotoFormalPath = 'pendaftaran/s1/lama.jpg';
    const foto = `pendaftaran/s1/pas_foto-${UUID}.jpg`;
    expect((await KONFIRMASI(req({ ...tiket, kategori: 'PAS_FOTO', path: foto }))).status).toBe(200);
    expect(db.foto[0].fotoFormalPath).toBe(foto);
    expect(db.objekDihapus).toEqual([['pendaftaran/s1/lama.jpg']]);
  });
});
