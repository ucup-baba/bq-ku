import { idYoutube } from '@/lib/youtube/alamat';

/**
 * Tulisan kabar disimpan sebagai teks biasa dengan tanda seperti di WhatsApp:
 *   *tebal*  _miring_  [tulisan](alamat)  dan alamat web yang langsung jadi tautan.
 * Awal baris: "## " judul kecil, "> " kutipan, "- " atau "1. " daftar.
 * Foto dan video berdiri di barisnya sendiri. Hasilnya elemen, bukan HTML, jadi tidak ada kode yang bisa disisipkan.
 */
export type Potongan = string | { tebal: Potongan[] } | { miring: Potongan[] } | { tautan: string; isi: Potongan[] };
export type FotoTulisan = { path: string; rasio: number; keterangan: string };
export type Blok =
  | { jenis: 'paragraf' | 'judul'; isi: Potongan[] }
  | { jenis: 'kutipan'; isi: Potongan[]; sumber: string }
  | { jenis: 'daftar'; urut: boolean; butir: Potongan[][] }
  /** Foto yang berurutan menjadi satu deret. */
  | { jenis: 'foto'; foto: FotoTulisan[] }
  | { jenis: 'video'; id: string };

const TANDA = /\[([^\]\n]{1,300})\]\(([^\s()]+(?:\([^\s()]*\)[^\s()]*)*)\)|(https?:\/\/[^\s<>]+)|(\*\*|\*|_)(?=\S)([^\n]+?)\4/g;
const FOTO = /^!\[([^\]\n]*)\]\((gambar\/[0-9a-f-]{36})(?: (\d+(?:\.\d+)?))?\)$/;
const alamatAman = (a: string) => /^(https?:\/\/|mailto:|tel:|\/(?!\/))/i.test(a);
/** Tanda di tengah kata atau hitungan (5*3*2, nama_file_baru) bukan tanda tebal atau miring. */
const hurufAngka = (h: string | undefined) => !!h && /[\p{L}\p{N}]/u.test(h);

export function potongan(teks: string): Potongan[] {
  const hasil: Potongan[] = [];
  const pola = new RegExp(TANDA);
  const tambah = (s: string) => {
    if (!s) return;
    const akhir = hasil.length - 1;
    if (typeof hasil[akhir] === 'string') hasil[akhir] += s; else hasil.push(s);
  };
  let mulai = 0;
  for (let m = pola.exec(teks); m; m = pola.exec(teks)) {
    const [utuh, tulisan, alamat, url, tanda, dalam] = m;
    let akhir = m.index + utuh.length, jadi: Potongan | null = null;
    if (tulisan) {
      if (alamatAman(alamat)) jadi = { tautan: alamat, isi: [tulisan] };
    } else if (url) {
      const bersih = url.replace(/[.,;:!?'")\]*_]+$/, '');
      akhir = m.index + bersih.length;
      jadi = { tautan: bersih, isi: [bersih.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')] };
    } else if (/\S$/.test(dalam) && !hurufAngka(teks[m.index - 1]) && !hurufAngka(teks[akhir])) {
      jadi = tanda === '_' ? { miring: potongan(dalam) } : { tebal: potongan(dalam) };
    }
    if (!jadi) { pola.lastIndex = m.index + 1; continue; }
    tambah(teks.slice(mulai, m.index));
    hasil.push(jadi);
    mulai = pola.lastIndex = akhir;
  }
  tambah(teks.slice(mulai));
  return hasil;
}

export function bacaTulisan(teks: string): Blok[] {
  const blok: Blok[] = [];
  let paragraf: string[] = [], kutipan: string[] = [];
  const tutup = () => {
    if (paragraf.length) blok.push({ jenis: 'paragraf', isi: potongan(paragraf.join('\n')) });
    if (kutipan.length) {
      // Baris terakhir yang diawali tanda pisah adalah nama orangnya.
      const sumber = kutipan.length > 1 ? /^[—–-]+\s*(\S.*)$/.exec(kutipan[kutipan.length - 1])?.[1] : undefined;
      blok.push({ jenis: 'kutipan', isi: potongan((sumber ? kutipan.slice(0, -1) : kutipan).join('\n')), sumber: sumber ?? '' });
    }
    paragraf = []; kutipan = [];
  };
  let sambung = false; // Baris sebelumnya masih satu daftar atau satu deret foto.
  for (const mentah of teks.replace(/\r\n?/g, '\n').split('\n')) {
    const baris = mentah.trim(), akhir = blok[blok.length - 1];
    const lanjut: boolean = sambung;
    sambung = false;
    if (!baris) { tutup(); sambung = lanjut && akhir?.jenis === 'foto'; continue; }

    const foto = FOTO.exec(baris);
    if (foto) {
      tutup();
      const f = { path: foto[2], rasio: Number(foto[3]) || 1.5, keterangan: foto[1].trim() };
      if (lanjut && akhir?.jenis === 'foto') akhir.foto.push(f); else blok.push({ jenis: 'foto', foto: [f] });
      sambung = true;
      continue;
    }
    const video = /^\S+$/.test(baris) ? idYoutube(baris) : null;
    if (video) { tutup(); blok.push({ jenis: 'video', id: video }); continue; }

    const judul = /^#{1,4}\s+(\S.*)$/.exec(baris);
    if (judul) { tutup(); blok.push({ jenis: 'judul', isi: potongan(judul[1]) }); continue; }

    const butir = /^(?:([-•*])|\d{1,3}[.)])\s+(\S.*)$/.exec(baris);
    if (butir) {
      tutup();
      const urut = !butir[1], isi = potongan(butir[2]);
      if (lanjut && akhir?.jenis === 'daftar' && akhir.urut === urut) akhir.butir.push(isi); else blok.push({ jenis: 'daftar', urut, butir: [isi] });
      sambung = true;
      continue;
    }
    const kutip = /^>\s?(.*)$/.exec(baris);
    if (kutip) {
      if (paragraf.length) tutup();
      if (kutip[1].trim()) kutipan.push(kutip[1].trim());
      continue;
    }
    if (kutipan.length) tutup();
    paragraf.push(baris);
  }
  tutup();
  return blok;
}

export const teksPolos = (p: Potongan[]): string =>
  p.map(x => (typeof x === 'string' ? x : teksPolos('tebal' in x ? x.tebal : 'miring' in x ? x.miring : x.isi))).join('');

/** Dipakai bila ringkasan tidak diisi: paragraf pertama, dipotong di batas kata. */
export function ringkasanDari(teks: string, maks = 180): string {
  const p = bacaTulisan(teks).find(b => b.jenis === 'paragraf');
  if (p?.jenis !== 'paragraf') return '';
  const isi = teksPolos(p.isi).replace(/\s+/g, ' ').trim();
  if (isi.length <= maks) return isi;
  const potong = isi.slice(0, maks);
  return `${potong.slice(0, Math.max(potong.lastIndexOf(' '), 1)).replace(/[\s.,;:–-]+$/, '')}…`;
}

/** Isi editor: kotak tulisan dan foto berselang-seling, supaya foto tampak sebagai foto dan bukan sebagai kode. */
export type BagianEditor = { jenis: 'teks'; isi: string } | ({ jenis: 'foto' } & FotoTulisan);

export function pisahTulisan(teks: string): BagianEditor[] {
  const hasil: BagianEditor[] = [];
  let baris: string[] = [];
  const tutup = () => { hasil.push({ jenis: 'teks', isi: baris.join('\n').replace(/^\n+|\s+$/g, '') }); baris = []; };
  for (const b of teks.replace(/\r\n?/g, '\n').split('\n')) {
    const f = FOTO.exec(b.trim());
    if (!f) { baris.push(b); continue; }
    tutup();
    hasil.push({ jenis: 'foto', path: f[2], rasio: Number(f[3]) || 1.5, keterangan: f[1].trim() });
  }
  tutup();
  // Kotak kosong di antara dua foto dibuang; kotak pertama dan terakhir selalu ada supaya bisa ditulisi.
  return hasil.filter((b, i) => b.jenis === 'foto' || b.isi || i === 0 || i === hasil.length - 1);
}

export const gabungTulisan = (bagian: BagianEditor[]): string =>
  bagian.map(b => (b.jenis === 'teks' ? b.isi.trim() : `![${b.keterangan.replace(/[[\]\n]/g, ' ').trim()}](${b.path} ${+b.rasio.toFixed(3)})`))
    .filter(Boolean).join('\n\n');

/** Semua foto yang dipakai sebuah tulisan, untuk menghapus berkas yang tidak dipakai lagi. */
export const fotoTulisan = (teks: string): string[] => bacaTulisan(teks).flatMap(b => (b.jenis === 'foto' ? b.foto.map(f => f.path) : []));
