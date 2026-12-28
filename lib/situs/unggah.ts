/** Foto HP bisa di atas batas kiriman server (4 MB), jadi yang besar dikecilkan dulu di browser. */
const LANGSUNG_KIRIM = 3_500_000;
const LEBAR_MAKS = 2400;

async function kecilkan(berkas: File): Promise<Blob> {
  if (berkas.size <= LANGSUNG_KIRIM && /^image\/(jpeg|png|webp)$/.test(berkas.type)) return berkas;
  let gambar: ImageBitmap;
  try { gambar = await createImageBitmap(berkas); } catch { throw new Error('Format foto ini tidak bisa dibuka di sini. Simpan dulu sebagai JPG, lalu pilih lagi.'); }
  const skala = Math.min(1, LEBAR_MAKS / Math.max(gambar.width, gambar.height));
  const kanvas = document.createElement('canvas');
  kanvas.width = Math.round(gambar.width * skala);
  kanvas.height = Math.round(gambar.height * skala);
  const g = kanvas.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, kanvas.width, kanvas.height);
  g.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
  gambar.close();
  return new Promise((ok, gagal) => kanvas.toBlob(b => (b ? ok(b) : gagal(new Error('Foto gagal diproses. Coba pilih lagi.'))), 'image/jpeg', 0.86));
}

export async function unggahGambar(berkas: File, untuk: 'halaman' | 'rekening' = 'halaman'): Promise<{ path: string; rasio: number }> {
  const form = new FormData(), isi = await kecilkan(berkas);
  form.set('berkas', new File([isi], 'foto', { type: isi.type }));
  form.set('untuk', untuk);
  let res: Response;
  try { res = await fetch('/api/situs/gambar', { method: 'POST', body: form }); } catch { throw new Error('Tidak bisa terhubung. Periksa internetnya, lalu coba lagi.'); }
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || 'Foto gagal diunggah. Coba lagi.');
  return d.data;
}
