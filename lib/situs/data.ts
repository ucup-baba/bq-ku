import 'server-only';
import { cache } from 'react';
import { belumSiap } from '@/lib/db/pendaftaran-repo';
import { env } from '@/lib/env';
import { klienAnon } from '@/lib/supabase/anon';
import { alamatPerpus } from './domain';
import { bacaIsi, bacaRekening, type IsiSitus, type RekeningSitus } from './isi';

export type Situs = {
  isi: IsiSitus;
  rekening: RekeningSitus;
  /** Formulir santri baru ada di domain dasbor; tulisannya mengikuti saklar buka/tutup di sana. */
  daftar: { ke: string; teks: string };
  perpus: string | null;
};

/**
 * Isi situs yang diatur dari dasbor. Sebelum migrasi 0021 dijalankan, situs tetap tampil dengan isi bawaan.
 * Galat lain sengaja dilempar: Next mempertahankan halaman terakhir yang berhasil, bukan menggantinya dengan isi bawaan.
 */
export const ambilSitus = cache(async (): Promise<Situs> => {
  const { data, error } = await klienAnon().from('situs_isi_publik').select('isi, rekening, pendaftaranBuka').maybeSingle();
  if (error && !belumSiap(error)) throw new Error(`Gagal memuat isi situs: ${error.message}`);
  return {
    isi: bacaIsi(data?.isi),
    rekening: bacaRekening(data?.rekening),
    daftar: { ke: `${env.APP_URL}/pendaftaranbq`, teks: data?.pendaftaranBuka ? 'Daftar santri' : 'Info pendaftaran' },
    perpus: alamatPerpus(),
  };
});
