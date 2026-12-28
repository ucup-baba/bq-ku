import type { BagianEditor } from './tulisan';

export type Pilihan = { teks: string; mulai: number; akhir: number };
/** Ganti `mulai`..`akhir` dengan `ganti`, lalu pilih ulang `pilih` supaya tombolnya bisa ditekan lagi untuk membatalkan. */
export type Sunting = { mulai: number; akhir: number; ganti: string; pilih: [number, number] };

const AWALAN = /^(#{1,4}\s+|>\s?|[-•]\s+|\d{1,3}[.)]\s+)/;

/** Tebal atau miring. Tanpa pilihan, kata di sekitar kursor yang dipakai; tiap baris diberi tandanya sendiri. */
export function bungkus({ teks, mulai, akhir }: Pilihan, tanda: '*' | '_'): Sunting {
  if (mulai === akhir) {
    while (mulai > 0 && /[\p{L}\p{N}]/u.test(teks[mulai - 1])) mulai--;
    while (akhir < teks.length && /[\p{L}\p{N}]/u.test(teks[akhir])) akhir++;
  }
  while (mulai < akhir && /\s/.test(teks[mulai])) mulai++;
  while (akhir > mulai && /\s/.test(teks[akhir - 1])) akhir--;
  const isi = teks.slice(mulai, akhir);
  if (teks[mulai - 1] === tanda && teks[akhir] === tanda) return { mulai: mulai - 1, akhir: akhir + 1, ganti: isi, pilih: [mulai - 1, akhir - 1] };
  if (isi.length > 2 && isi[0] === tanda && isi[isi.length - 1] === tanda && !isi.includes('\n')) return { mulai, akhir, ganti: isi.slice(1, -1), pilih: [mulai, akhir - 2] };
  if (!isi) return { mulai, akhir, ganti: tanda + tanda, pilih: [mulai + 1, mulai + 1] };
  const ganti = isi.split('\n').map(b => (b.trim() ? `${tanda}${b.trim()}${tanda}` : b)).join('\n');
  return { mulai, akhir, ganti, pilih: isi.includes('\n') ? [mulai, mulai + ganti.length] : [mulai + 1, mulai + ganti.length - 1] };
}

/** Judul kecil, kutipan, atau daftar untuk semua baris yang terpilih. Ditekan lagi = tandanya dilepas. */
export function awali({ teks, mulai, akhir }: Pilihan, awalan: '## ' | '> ' | '- '): Sunting {
  const dari = teks.lastIndexOf('\n', mulai - 1) + 1, ujung = teks.indexOf('\n', akhir), sampai = ujung < 0 ? teks.length : ujung;
  const baris = teks.slice(dari, sampai).split('\n'), berisi = baris.filter(b => b.trim());
  const lepas = berisi.length > 0 && berisi.every(b => b.startsWith(awalan));
  const ganti = baris.map(b => (lepas ? b.slice(b.startsWith(awalan) ? awalan.length : 0) : b.trim() || baris.length === 1 ? awalan + b.replace(AWALAN, '') : b)).join('\n');
  return { mulai: dari, akhir: sampai, ganti, pilih: baris.length === 1 ? [dari + ganti.length, dari + ganti.length] : [dari, dari + ganti.length] };
}

/** Enter di dalam daftar: butir berikutnya siap diisi; butir kosong mengakhiri daftarnya. Null = Enter biasa. */
export function enterDaftar({ teks, mulai, akhir }: Pilihan): Sunting | null {
  if (mulai !== akhir) return null;
  const dari = teks.lastIndexOf('\n', mulai - 1) + 1, m = /^([-•]|(\d{1,3})[.)])\s+(.*)$/.exec(teks.slice(dari, mulai));
  if (!m) return null;
  if (!m[3].trim()) return { mulai: dari, akhir: mulai, ganti: '', pilih: [dari, dari] };
  const ganti = `\n${m[2] ? `${Number(m[2]) + 1}.` : m[1]} `;
  return { mulai, akhir, ganti, pilih: [mulai + ganti.length, mulai + ganti.length] };
}

type Satuan = { teks: string } | { foto: Extract<BagianEditor, { jenis: 'foto' }> };

/** Menggeser foto melewati satu paragraf (atau satu foto) ke atas (-1) atau ke bawah (1). */
export function geserFoto(bagian: BagianEditor[], indeks: number, arah: -1 | 1): BagianEditor[] {
  const satuan: Satuan[] = [];
  let di = -1;
  bagian.forEach((b, i) => {
    if (b.jenis === 'foto') { if (i === indeks) di = satuan.length; satuan.push({ foto: b }); return; }
    for (const p of b.isi.split(/\n\s*\n/)) if (p.trim()) satuan.push({ teks: p.trim() });
  });
  const tujuan = di + arah;
  if (di < 0 || tujuan < 0 || tujuan >= satuan.length) return bagian;
  [satuan[di], satuan[tujuan]] = [satuan[tujuan], satuan[di]];
  return rapikanBagian(satuan.map(s => ('foto' in s ? s.foto : { jenis: 'teks', isi: s.teks })));
}

/** Kotak tulisan yang bersebelahan digabung; kotak pertama dan terakhir selalu tulisan supaya bisa ditulisi. */
export function rapikanBagian(bagian: BagianEditor[]): BagianEditor[] {
  const hasil: BagianEditor[] = [];
  for (const b of bagian) {
    const akhir = hasil[hasil.length - 1];
    if (b.jenis === 'teks' && akhir?.jenis === 'teks') hasil[hasil.length - 1] = { jenis: 'teks', isi: [akhir.isi, b.isi].filter(s => s.trim()).join('\n\n') };
    else hasil.push(b);
  }
  if (hasil[0]?.jenis !== 'teks') hasil.unshift({ jenis: 'teks', isi: '' });
  if (hasil[hasil.length - 1].jenis !== 'teks') hasil.push({ jenis: 'teks', isi: '' });
  return hasil;
}
