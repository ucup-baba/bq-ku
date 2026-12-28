import { MAKS_FILM } from './film';

const TIDAK_BISA = 'Film ini tidak bisa diputar di browser. Simpan dulu sebagai MP4 (H.264), lalu pilih lagi.';

const tunggu = (v: HTMLVideoElement, kejadian: 'loadeddata' | 'seeked') => new Promise<void>((ok, gagal) => {
  const jam = setTimeout(() => gagal(new Error(TIDAK_BISA)), 15_000);
  v.addEventListener(kejadian, () => { clearTimeout(jam); ok(); }, { once: true });
  v.addEventListener('error', () => { clearTimeout(jam); gagal(new Error(TIDAK_BISA)); }, { once: true });
});

/** Gambar pertama film, supaya fotonya persis menyambung saat film mulai jalan. */
export async function bingkaiPertama(berkas: File): Promise<File> {
  const url = URL.createObjectURL(berkas), v = document.createElement('video');
  try {
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    const termuat = tunggu(v, 'loadeddata');
    v.src = url;
    await termuat;
    const sampai = tunggu(v, 'seeked');
    v.currentTime = 0.001;
    await sampai;
    const k = document.createElement('canvas');
    k.width = v.videoWidth; k.height = v.videoHeight;
    k.getContext('2d')!.drawImage(v, 0, 0);
    const isi = await new Promise<Blob | null>(ok => k.toBlob(ok, 'image/jpeg', 0.92));
    if (!isi) throw new Error(TIDAK_BISA);
    return new File([isi], 'bingkai.jpg', { type: 'image/jpeg' });
  } finally { URL.revokeObjectURL(url); v.removeAttribute('src'); }
}

async function minta<T>(method: 'POST' | 'PUT', isi: object): Promise<T> {
  const res = await fetch('/api/situs/film', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi) }).catch(() => null);
  if (!res) throw new Error('Tidak bisa terhubung. Periksa internetnya, lalu coba lagi.');
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(Object.values((d.fields ?? {}) as Record<string, string>)[0] ?? d.error ?? 'Film gagal diunggah. Coba lagi.');
  return d.data;
}

/** Filmnya langsung ke penyimpanan karena lebih besar dari batas kiriman server. */
export async function unggahFilm(berkas: File): Promise<string> {
  if (berkas.size > MAKS_FILM) throw new Error(`Filmnya ${(berkas.size / 1024 / 1024).toFixed(0)} MB. Paling besar 15 MB, jadi potong atau kecilkan dulu.`);
  const { path, url } = await minta<{ path: string; url: string }>('POST', { ukuran: berkas.size });
  const res = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'video/mp4', 'Cache-Control': 'max-age=31536000' }, body: berkas }).catch(() => null);
  if (!res?.ok) throw new Error('Film gagal diunggah. Coba lagi.');
  await minta('PUT', { ukuran: berkas.size, path });
  return path;
}
