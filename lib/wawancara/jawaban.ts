import { berlaku, cariPertanyaan, kolomTampil, LANGKAH, terjawab, type Bagian, type Jawaban, type Kolom, type Konteks, type NilaiJawaban } from './pertanyaan';
import { bacaTatib, KUNCI_TANYA_TATIB, KUNCI_TATIB, type ButirTatib, type JawabanTatib } from './tatib';

const MAKS = { teks: 150, panjang: 500 };
const ANGKA_MAKS = { angka: 30, rupiah: 100_000_000 };
export const PILIH_SATU = 'Pilih salah satu';

/** Nilai yang rapi, atau pesan galat. undefined = tidak diisi. */
function periksaKolom(k: Kolom, mentah: unknown): { nilai?: NilaiJawaban; galat?: string } {
  switch (k.jenis) {
    case 'pilih': return k.opsi!.some(o => o.nilai === mentah) ? { nilai: mentah as string } : { galat: PILIH_SATU };
    case 'banyak': {
      const v = (Array.isArray(mentah) ? mentah : []) as unknown[];
      const pilihan = k.opsi!.map(o => o.nilai).filter(n => v.includes(n));
      return pilihan.length ? { nilai: pilihan } : { galat: 'Pilih minimal satu' };
    }
    case 'angka': case 'rupiah': {
      const teks = String(mentah ?? '').replace(/\D/g, '');
      if (!teks) return { galat: 'Isi dengan angka' };
      const n = Number(teks);
      if (n > ANGKA_MAKS[k.jenis]) return { galat: 'Angkanya terlalu besar, periksa lagi' };
      return k.jenis === 'rupiah' && n < 1000 ? { galat: 'Tulis dalam rupiah, misalnya 300.000' } : { nilai: n };
    }
    default: {
      const teks = typeof mentah === 'string' ? mentah.trim() : '';
      if (!teks) return { galat: 'Belum diisi' };
      return teks.length > MAKS[k.jenis] ? { galat: `Maksimal ${MAKS[k.jenis]} huruf` } : { nilai: teks };
    }
  }
}

export type HasilPeriksa = { data: Jawaban; galat: Record<string, string> };

/** Periksa beberapa pertanyaan. Kunci yang tidak dikenal dan kolom yang tidak berlaku dibuang. */
export function periksaPertanyaan(ids: string[], konteks: Konteks, isian: Record<string, unknown>): HasilPeriksa {
  const data: Jawaban = {}, galat: Record<string, string> = {};
  const j = isian as Jawaban;
  for (const id of ids) {
    const p = cariPertanyaan(id);
    if (!p || p.langsung || !berlaku(p, konteks, j)) continue;
    for (const k of kolomTampil(p, j)) {
      const kosong = !terjawab(isian[k.kunci] as NilaiJawaban | undefined);
      if (k.opsional && kosong) continue;
      const h = periksaKolom(k, isian[k.kunci]);
      if (h.galat) galat[k.kunci] = h.galat; else data[k.kunci] = h.nilai!;
    }
  }
  return { data, galat };
}

export function periksaTatib(butir: ButirTatib[], isian: Record<string, unknown>): { data: { tatib: JawabanTatib; tatibTanya?: string }; galat: Record<string, string> } {
  const dipilih = bacaTatib(isian[KUNCI_TATIB]);
  const tatib: JawabanTatib = {}, galat: Record<string, string> = {};
  for (const b of butir) {
    if (dipilih[b.id]) tatib[b.id] = dipilih[b.id]; else galat[`tatib:${b.id}`] = PILIH_SATU;
  }
  const tanya = typeof isian[KUNCI_TANYA_TATIB] === 'string' ? (isian[KUNCI_TANYA_TATIB] as string).trim() : '';
  if (tanya.length > MAKS.panjang) galat[KUNCI_TANYA_TATIB] = `Maksimal ${MAKS.panjang} huruf`;
  return { data: { tatib, ...(tanya ? { tatibTanya: tanya } : {}) }, galat };
}

/** Pemeriksaan server untuk satu bagian utuh, memakai aturan yang sama dengan formulir. */
export function periksaBagian(bagian: Bagian, konteks: Konteks, butir: ButirTatib[], isian: Record<string, unknown>): { data: Record<string, unknown>; galat: Record<string, string> } {
  const j = periksaPertanyaan(LANGKAH[bagian].flatMap(l => l.pertanyaan), konteks, isian);
  const t = periksaTatib(butir, isian);
  return { data: { ...j.data, ...(butir.length ? t.data : {}) }, galat: { ...j.galat, ...t.galat } };
}

/** Langkah pertama yang memuat isian bergalat. */
export function langkahBergalat(bagian: Bagian, galat: Record<string, string>): number {
  const kunci = Object.keys(galat);
  const i = LANGKAH[bagian].findIndex(l => kunci.some(k => k.startsWith('tatib')
    ? l.id === 'tatib' : l.pertanyaan.some(id => cariPertanyaan(id)?.kolom.some(c => c.kunci === k))));
  return i < 0 ? 0 : i;
}
