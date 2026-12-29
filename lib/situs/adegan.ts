/**
 * Hitungan adegan beranda: titik jingga huruf "j" membesar, lalu ternyata benda bulat di dalam film.
 * Hanya angka, tanpa DOM, supaya bisa dites.
 */
export type Layar = { lebar: number; tinggi: number };
export type Titik = { x: number; y: number; r: number };
/** Letak benda bulat di bingkai pertama film. `x` & `y` pecahan lebar & tinggi gambar, `r` pecahan lebarnya, `rasio` lebar : tinggi. */
export type Benda = { x: number; y: number; r: number; rasio: number };

/** Dipakai selama film belum diunggah: bola jingga yang digambar sendiri di tempat yang sama. */
export const BENDA_BAWAAN: Record<'luas' | 'hp', Benda> = {
  luas: { x: 0.683, y: 0.455, r: 0.056, rasio: 1.77 },
  hp: { x: 0.537, y: 0.46, r: 0.15, rasio: 0.63 },
};

export const jepit = (n: number, bawah = 0, atas = 1): number => Math.min(atas, Math.max(bawah, n));

/** Sampai bagian ini film masih membesar bersama lingkarannya; sesudahnya tinggal lingkaran yang membuka ke seluruh layar. */
const BATAS_SKALA = 0.65;

/** Film selalu menutup layar penuh, digeser supaya bendanya tidak terpotong. */
export function filmPenuh({ lebar: W, tinggi: H }: Layar, benda: Benda, hp: boolean) {
  const lebar = Math.max(W, H * benda.rasio), tinggi = lebar / benda.rasio;
  const bx = benda.x * lebar, by = benda.y * tinggi;
  return { lebar, tinggi, bx, by, kiri: jepit(W * (hp ? 0.5 : 0.66) - bx, W - lebar, 0), atas: jepit(H * 0.46 - by, H - tinggi, 0) };
}

/** Letak film dan lubang lingkarannya pada kemajuan `q` (0 = masih titik huruf, 1 = film memenuhi layar). */
export function adeganFilm(layar: Layar, titik: Titik, benda: Benda, hp: boolean, q: number) {
  const f = filmPenuh(layar, benda, hp);
  const u = jepit(q / BATAS_SKALA), v = jepit((q - BATAS_SKALA) / (1 - BATAS_SKALA));
  const tujuan = { x: f.kiri + f.bx, y: f.atas + f.by };
  const rBenda = benda.r * f.lebar;
  // Jari-jari terbesar yang masih penuh berisi gambar, lalu jari-jari yang menutup sudut layar terjauh.
  const rGambar = Math.max(rBenda, Math.min(f.bx, f.lebar - f.bx, f.by, f.tinggi - f.by));
  const rLayar = Math.hypot(Math.max(tujuan.x, layar.lebar - tujuan.x), Math.max(tujuan.y, layar.tinggi - tujuan.y)) + 4;
  const skala = Math.pow(titik.r / rBenda, 1 - u);
  const jari = v ? rGambar * Math.pow(Math.max(1, rLayar / rGambar), v) : titik.r * Math.pow(rGambar / titik.r, u);
  const jalan = Math.pow(u, 1.5);
  const x = titik.x + (tujuan.x - titik.x) * jalan, y = titik.y + (tujuan.y - titik.y) * jalan;
  return { lebar: f.lebar, tinggi: f.tinggi, x, y, jari, skala, kiri: x - f.bx * skala, atas: y - f.by * skala };
}

/** Kemajuan film (`q`) dan kemunculan kutipannya, dari kemajuan gulir panggung (`p`). */
export const kemajuanFilm = (p: number) => ({ q: jepit((p - 0.03) / 0.74), kutipan: jepit((p - 0.82) / 0.1) });

/** Geseran motto (px) saat melintas dari kanan ke kiri; `z` 0..1. */
export const geserMotto = (lebarLayar: number, lebarTulisan: number, z: number): number =>
  lebarLayar * 0.5 * (1 - z) - Math.max(0, lebarTulisan - lebarLayar) * z;

/** Satu ketukan musik pembuka (milidetik). Semua potongan berganti tepat di ketukan. */
export const KETUKAN = 475;
/** Ketukan untuk tempat, jumlah santri, dan "kemungkinan", lalu untuk tiap kata. */
const KETUKAN_AWAL = [4, 2, 4], KETUKAN_KATA = 2;
/** Musiknya digubah untuk lima kata. */
const KATA_MUSIK = 5;

/** Lama tayang tiap potongan pembuka (milidetik): tempat, jumlah santri, kemungkinan, lalu kata-katanya. 9,5 detik untuk lima kata. */
export function lamaAdegan(jumlahKata: number): number[] {
  return [...KETUKAN_AWAL, ...Array.from({ length: jumlahKata }, () => KETUKAN_KATA)].map(k => k * KETUKAN);
}

/**
 * Potongan musik (detik) yang diputar berurutan supaya nada penutupnya selalu jatuh di "apa saja", berapa pun jumlah katanya.
 * Kata yang kurang dilewati dari depan, kata yang lebih mengulang bagian pertamanya.
 */
export function susunSuara(jumlahKata: number, panjang: number): { pada: number; dari: number; lama: number }[] {
  const d = KETUKAN / 1000, awal = KETUKAN_AWAL.reduce((a, b) => a + b) * d, kata = KETUKAN_KATA * d;
  if (jumlahKata === KATA_MUSIK) return [{ pada: 0, dari: 0, lama: panjang }];
  const depan = awal + Math.max(0, jumlahKata - KATA_MUSIK) * kata;
  const lanjut = awal + Math.max(0, KATA_MUSIK - jumlahKata) * kata;
  return [{ pada: 0, dari: 0, lama: depan }, { pada: depan, dari: lanjut, lama: panjang - lanjut }];
}
