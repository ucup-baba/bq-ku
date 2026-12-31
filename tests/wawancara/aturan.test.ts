import { yangBentrok } from '@/lib/db/wawancara-repo';
import { describe, expect, it } from 'vitest';
import { LANGKAH, perluTambahan, PERTANYAAN, tampilJawaban, type Konteks } from '@/lib/wawancara/pertanyaan';
import { langkahBergalat, periksaBagian, periksaPertanyaan, periksaTatib } from '@/lib/wawancara/jawaban';
import { bandingkanTatib, pisahTatib, type ButirTatib } from '@/lib/wawancara/tatib';
import { kurangNilai } from '@/lib/wawancara/nilai';
import { akhirPekan, keadaanWawancara, labelJadwal, pecahJadwal, waktuJadwal } from '@/lib/wawancara/jadwal';
import { tatibSchema, jadwalSchema } from '@/lib/validation/wawancara';

const konteks = (d: Partial<Konteks> = {}): Konteks => ({ jenjang: 'SMP', kelas: '7', statusSosial: 'REGULER', pekerjaanOrtu: null, riwayatTahfidz: null, ...d });
const butir: ButirTatib[] = ['satu', 'dua'].map(id => ({ id, judul: `Aturan ${id}`, pasal: '', inti: ['Contoh aturan'], lengkap: [] }));
const EKONOMI = LANGKAH.ortu[1].pertanyaan;
const ortu = {
  riwayatSekolah: 'TIDAK', kesehatan: 'TIDAK', siapOrtu: ['DATANG'], penghasilan: 'TETAP', kisaran: 'BERTEMU', tanggungan: '4', tanggunganSekolah: '2',
  penanggung: ['AYAH'], biaya: 'PENUH', bantuan: ['TIDAK_ADA'], tatib: { satu: 'SETUJU', dua: 'TANYA' },
};

describe('susunan pertanyaan', () => {
  it('setiap pertanyaan formulir ada tepat di satu langkah, dan semua punya pedoman', () => {
    const dipakai = Object.values(LANGKAH).flat().flatMap(l => l.pertanyaan);
    expect([...dipakai].sort()).toEqual(PERTANYAAN.filter(p => !p.langsung).map(p => p.id).sort());
    expect(PERTANYAAN.every(p => p.gali && p.contoh)).toBe(true);
    for (const bagian of ['ortu', 'anak'] as const) for (const l of LANGKAH[bagian]) for (const id of l.pertanyaan) expect(PERTANYAAN.find(p => p.id === id)!.oleh).toBe(bagian);
  });
  it('ekonomi hanya ditanyakan ke orang tua', () => {
    expect(PERTANYAAN.filter(p => p.topik === 'ekonomi').every(p => p.oleh === 'ortu')).toBe(true);
  });
  it.each(['YATIM', 'PIATU', 'YATIM_PIATU', 'DHUAFA'])('%s mendapat pertanyaan tambahan', s => {
    expect(perluTambahan(konteks({ statusSosial: s }), {})).toBe(true);
  });
  it('reguler hanya bila belum sanggup membayar penuh', () => {
    expect(perluTambahan(konteks(), { biaya: 'PENUH' })).toBe(false);
    expect(perluTambahan(konteks(), { biaya: 'SEBAGIAN' })).toBe(true);
    expect(perluTambahan(konteks(), { biaya: 'BELUM' })).toBe(true);
  });
  it('minat sekolah hanya ditanyakan untuk SMA dan SMK', () => {
    expect(periksaPertanyaan(['lanjutSekolah'], konteks(), {}).galat).toEqual({});
    expect(Object.keys(periksaPertanyaan(['lanjutSekolah'], konteks({ jenjang: 'SMK' }), {}).galat)).toEqual(['sekolahMinat', 'sekolahAlasan', 'sekolahKedua']);
  });
});

describe('periksa jawaban', () => {
  it('jawaban lengkap diterima, angka dirapikan, kunci asing dibuang', () => {
    const h = periksaBagian('ortu', konteks(), butir, { ...ortu, selesaiAt: 'x', pengasuh: 'Nenek' });
    expect(h.galat).toEqual({});
    expect(h.data).toMatchObject({ tanggungan: 4, tatib: { satu: 'SETUJU', dua: 'TANYA' } });
    expect(h.data).not.toHaveProperty('selesaiAt');
    expect(h.data).not.toHaveProperty('pengasuh');
  });
  it('kolom susulan wajib hanya saat muncul', () => {
    expect(periksaPertanyaan(['kesehatan'], konteks(), { kesehatan: 'ADA' }).galat).toEqual({ kesehatanCerita: 'Belum diisi' });
    expect(periksaPertanyaan(['kesehatan'], konteks(), { kesehatan: 'TIDAK', kesehatanCerita: 'lama' }).data).toEqual({ kesehatan: 'TIDAK' });
  });
  it('rupiah menerima titik dan menolak angka yang janggal', () => {
    const cek = (biayaSanggup: string) => periksaPertanyaan(['biaya'], konteks(), { biaya: 'SEBAGIAN', biayaSanggup });
    expect(cek('300.000').data.biayaSanggup).toBe(300000);
    expect(cek('300').galat.biayaSanggup).toBeTruthy();
    expect(cek('999.000.000.000').galat.biayaSanggup).toBeTruthy();
  });
  it('pilihan di luar daftar ditolak', () => {
    expect(periksaPertanyaan(['biaya'], konteks(), { biaya: 'GRATIS' }).galat).toHaveProperty('biaya');
    expect(periksaPertanyaan(['bantuan'], konteks(), { bantuan: ['ASAL'] }).galat).toHaveProperty('bantuan');
  });
  it('tiap aturan harus dijawab, dan formulir kembali ke langkah yang bermasalah', () => {
    const h = periksaTatib(butir, { tatib: { satu: 'SETUJU', dua: 'ASAL' } });
    expect(h.galat).toEqual({ 'tatib:dua': 'Pilih salah satu' });
    expect(langkahBergalat('ortu', h.galat)).toBe(2);
    expect(langkahBergalat('ortu', { biaya: 'x', 'tatib:dua': 'x' })).toBe(EKONOMI.length ? 1 : 0);
  });
  it('tanpa tata tertib, formulir tetap bisa dikirim', () => {
    const h = periksaBagian('ortu', konteks(), [], ortu);
    expect(h.galat).toEqual({});
    expect(h.data).not.toHaveProperty('tatib');
  });
  it('jawaban ditampilkan dalam kata-kata', () => {
    const k = PERTANYAAN.find(p => p.id === 'biaya')!.kolom;
    expect(tampilJawaban(k[0], 'SEBAGIAN')).toBe('Sebagian');
    expect(tampilJawaban(k[1], 300000)).toBe('Rp300.000');
  });
});

describe('aturan pokok', () => {
  const [satu, dua] = butir;
  it('hanya yang ditandai yang ditanyakan; kalau belum ada tanda, semuanya', () => {
    expect(pisahTatib([satu, { ...dua, pokok: true }])).toEqual({ pokok: [{ ...dua, pokok: true }], lain: [satu] });
    expect(pisahTatib(butir)).toEqual({ pokok: butir, lain: [] });
    expect(pisahTatib([satu, { ...dua, pokok: false }]).lain).toEqual([]);
  });
  it('jawaban untuk aturan lain dari draf lama dibuang', () => {
    const h = periksaTatib(pisahTatib([satu, { ...dua, pokok: true }]).pokok, { tatib: { satu: 'TANYA', dua: 'SETUJU' } });
    expect(h).toEqual({ data: { tatib: { dua: 'SETUJU' } }, galat: {} });
  });
});

describe('petugas', () => {
  it('aturan yang ditanyakan atau belum dijawab dibahas lebih dulu', () => {
    const h = bandingkanTatib(butir, { satu: 'SETUJU', dua: 'SETUJU' }, { satu: 'SETUJU', dua: 'TANYA' });
    expect(h.map(x => [x.butir.id, x.bahas])).toEqual([['dua', true], ['satu', false]]);
    expect(bandingkanTatib(butir, { satu: 'SETUJU' }, {}).every(x => x.bahas)).toBe(true);
  });
  it('hasil harus lengkap sebelum ditutup', () => {
    expect(kurangNilai({})).toHaveLength(4);
    const penuh = { akademik: { pilihan: 'SIAP', alasan: 'a' }, ekonomi: { pilihan: 'PENUH', alasan: 'a' }, tatib: { pilihan: 'SIAP', alasan: 'a' }, saran: { pilihan: 'DITERIMA' } };
    expect(kurangNilai(penuh)).toEqual([]);
    expect(kurangNilai({ ...penuh, ekonomi: { pilihan: 'SUBSIDI_SEBAGIAN', alasan: 'a' } })).toHaveLength(1);
    expect(kurangNilai({ ...penuh, akademik: { pilihan: 'SIAP', alasan: ' ' } })).toHaveLength(1);
    expect(kurangNilai({ ...penuh, saran: { pilihan: 'BELUM' } })).toHaveLength(1);
  });
});

describe('jadwal', () => {
  it('memakai WIB dan bolak-balik tanpa bergeser', () => {
    const iso = waktuJadwal('2027-01-09', '06:30')!;
    expect(iso).toBe('2027-01-08T23:30:00.000Z');
    expect(pecahJadwal(iso)).toEqual({ tanggal: '2027-01-09', jam: '06:30' });
    expect(labelJadwal(iso)).toBe('Sabtu, 9 Januari 2027 pukul 06.30 WIB');
  });
  it('menolak tanggal dan jam yang tidak ada', () => {
    expect(waktuJadwal('2027-02-30', '09:00')).toBeNull();
    expect(waktuJadwal('2027-01-09', '24:00')).toBeNull();
  });
  it('keterangan di daftar mengikuti langkah terakhir', () => {
    const w = { santriId: 's', ortuDikirimAt: null, anakDikirimAt: null, jadwalAt: null, selesaiAt: null };
    expect(keadaanWawancara(undefined)).toBe('Formulir wawancara belum diisi');
    expect(keadaanWawancara({ ...w, ortuDikirimAt: 'x' })).toBe('Formulir terisi sebagian');
    expect(keadaanWawancara({ ...w, ortuDikirimAt: 'x', anakDikirimAt: 'x' })).toBe('Formulir terisi, belum dijadwalkan');
    expect(keadaanWawancara({ ...w, jadwalAt: '2027-01-09T02:00:00Z' })).toBe('Wawancara 9 Jan, 09.00');
    expect(keadaanWawancara({ ...w, jadwalAt: '2027-01-09T02:00:00Z', selesaiAt: 'x' })).toBe('Sudah wawancara');
    expect(keadaanWawancara({ ...w, jadwalAt: '2027-01-09T02:00:00Z', pengurus: 'A', petugas: 'B' })).toBe('Wawancara 9 Jan, 09.00 bersama A dan B');
  });
});

describe('dua orang untuk satu keluarga', () => {
  const isi = { tanggal: '2027-01-16', jam: '09:00', tempat: 'Kantor', pengurus: 'Pengurus Uji', petugas: 'Petugas Uji' };
  it('pengurus dan petugas wajib diisi dan tidak boleh orang yang sama', () => {
    expect(jadwalSchema.safeParse(isi).success).toBe(true);
    expect(jadwalSchema.safeParse({ ...isi, pengurus: '' }).success).toBe(false);
    expect(jadwalSchema.safeParse({ ...isi, petugas: ' pengurus  uji' }).success).toBe(false);
  });
  it('mengenali Sabtu dan Minggu', () => {
    expect(['2027-01-15', '2027-01-16', '2027-01-17', '2027-01-18'].map(akhirPekan)).toEqual([false, true, true, false]);
  });
  it.each([['Pengurus Uji', 'pengurus'], ['petugas uji', 'petugas'], ['Orang Lain', null]])('%s sedang memegang keluarga lain → %s', async (nama, hasil) => {
    const q: Record<string, unknown> = {};
    for (const k of ['select', 'neq', 'is', 'gt']) q[k] = () => q;
    q.lt = async () => ({ data: [{ pengurus: nama, petugas: null }], error: null });
    const klien = { from: () => q } as never;
    expect(await yangBentrok(klien, 's1', { jadwalAt: '2027-01-16T02:00:00Z', tempat: 'Kantor', pengurus: 'Pengurus Uji', petugas: 'Petugas Uji' })).toBe(hasil);
  });
});

describe('menyimpan tata tertib', () => {
  const isi = { kelompok: 'AKHWAT', judul: 'Tata tertib contoh', butir: [{ id: 'satu', judul: 'Aturan satu', pasal: '', inti: ['A', ''], lengkap: ['1. Ayat', '   a. Huruf  ', ''] }] };
  it('menjaga jorokan dan membuang baris kosong', () => {
    const b = tatibSchema.parse(isi).butir[0];
    expect(b.inti).toEqual(['A']);
    expect(b.lengkap).toEqual(['1. Ayat', '   a. Huruf']);
  });
  it('menolak aturan kosong dan id kembar', () => {
    expect(tatibSchema.parse({ ...isi, butir: [{ ...isi.butir[0], pokok: true }] }).butir[0].pokok).toBe(true);
    expect(tatibSchema.safeParse({ ...isi, butir: [] }).success).toBe(false);
    expect(tatibSchema.safeParse({ ...isi, butir: [{ ...isi.butir[0], inti: [''] }] }).success).toBe(false);
    expect(tatibSchema.safeParse({ ...isi, butir: [isi.butir[0], isi.butir[0]] }).success).toBe(false);
  });
});
