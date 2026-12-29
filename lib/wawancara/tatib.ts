/** Tata tertib yang dibaca keluarga. Isinya disimpan di database per kelompok dan per versi, bukan di kode. */
export type Kelompok = 'IKHWAN' | 'AKHWAT';
export const NAMA_KELOMPOK: Record<Kelompok, string> = { IKHWAN: 'Putra', AKHWAT: 'Putri' };
/** `pokok`: dijawab keluarga sebelum wawancara. Yang lain dibaca lengkap saat daftar ulang. */
export type ButirTatib = { id: string; judul: string; pasal: string; inti: string[]; lengkap: string[]; pokok?: boolean };
export type Tatib = { id: string; kelompok: Kelompok; judul: string; butir: ButirTatib[]; createdAt: string };

export type PilihanTatib = 'SETUJU' | 'TANYA';
export type JawabanTatib = Record<string, PilihanTatib>;

/** Kunci jawaban tata tertib di dalam jawaban keluarga. */
export const KUNCI_TATIB = 'tatib';
export const KUNCI_TANYA_TATIB = 'tatibTanya';
/** Kunci catatan petugas untuk satu butir. */
export const kunciButir = (id: string) => `tatib:${id}`;

/** Aturan yang ditanyakan sebelum wawancara, dan sisanya. Kalau belum ada yang ditandai, semuanya dianggap pokok. */
export function pisahTatib(butir: ButirTatib[]): { pokok: ButirTatib[]; lain: ButirTatib[] } {
  const pokok = butir.filter(b => b.pokok);
  return pokok.length ? { pokok, lain: butir.filter(b => !b.pokok) } : { pokok: butir, lain: [] };
}

export const bacaTatib = (v: unknown): JawabanTatib =>
  Object.fromEntries(Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {})
    .filter((e): e is [string, PilihanTatib] => e[1] === 'SETUJU' || e[1] === 'TANYA'));

export type BandingTatib = { butir: ButirTatib; ortu: PilihanTatib | null; anak: PilihanTatib | null; bahas: boolean };

/** Yang perlu dibahas lebih dulu: ada yang mau bertanya, atau belum dijawab salah satunya. */
export function bandingkanTatib(butir: ButirTatib[], ortu: JawabanTatib, anak: JawabanTatib): BandingTatib[] {
  const semua = butir.map(b => {
    const o = ortu[b.id] ?? null, a = anak[b.id] ?? null;
    return { butir: b, ortu: o, anak: a, bahas: o !== 'SETUJU' || a !== 'SETUJU' };
  });
  return [...semua.filter(x => x.bahas), ...semua.filter(x => !x.bahas)];
}
