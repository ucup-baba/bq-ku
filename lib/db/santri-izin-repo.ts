import type { SupabaseClient } from '@supabase/supabase-js';

export type IzinSantri = { izinNama: boolean; izinFoto: boolean };

/** `oleh` null berarti walinya sendiri, lewat formulir pendaftaran. */
export const ubahIzin = (c: SupabaseClient, id: string, izin: Partial<IzinSantri>, oleh: string | null) =>
  c.from('santri').update({ ...izin, izinDiubahAt: new Date().toISOString(), izinDiubahOleh: oleh }).eq('id', id)
    .select('izinNama, izinFoto, izinDiubahAt').maybeSingle();
