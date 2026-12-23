'use client';

export class GalatKirim extends Error {
  constructor(pesan: string, public fields: Record<string, string> = {}) { super(pesan); }
}

/** Panggilan API panitia; melempar GalatKirim dengan pesan siap tampil. */
export async function kirimApi<T = unknown>(url: string, method: string, isi?: object): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: isi ? JSON.stringify(isi) : undefined });
  } catch { throw new GalatKirim('Tidak ada koneksi. Periksa internet lalu coba lagi.'); }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new GalatKirim(json.error === 'Validasi gagal' ? 'Ada isian yang perlu diperbaiki.' : json.error || 'Gagal menyimpan. Coba lagi.', json.fields);
  return json.data as T;
}

export const pesanGalat = (e: unknown): string => (e instanceof Error ? e.message : 'Gagal menyimpan. Coba lagi.');
