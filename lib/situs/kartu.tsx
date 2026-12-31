import 'server-only';
import fs from 'fs/promises';
import path from 'path';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { idYoutube, gambarYoutube } from '@/lib/youtube/alamat';
import { tahunAjaran, type PengaturanPendaftaran } from '@/lib/pendaftaran/status';
import { ambilSitus } from './data';
import { rupiah } from './donasi';
import { urlGambar } from './gambar';
import type { Foto, PilihanDonasi } from './isi';
import { NAMA_KATEGORI, tanggalKabar, type KabarRingkas } from './kabar';
import { ambilDaftarKabar, ambilKabar } from './kabar-publik';
import { judulKartu, potongFoto, UKURAN_KARTU, type Bidik } from './tautan';

type Kartu = {
  foto: string | null; bidik: Bidik; /** Nama berkas di assets/situs/lukisan, dipakai sebagai ganti foto. */ lukisan?: string; judul: string[]; ukuran: number; atas?: string; bawah?: string;
  /** Judul kabar memakai titik putih biasa: di tengah kalimat titik warna mengganggu bacaan. */
  polos?: boolean;
  /** Latar terang dengan foto bulat di kanan, seperti di halaman donasi. Dipakai kartu donasi dan pendaftaran. */
  latar?: string;
};

const TINTA = '#16112f';
/** Sama dengan `--l-*` di donasi.css. */
const LATAR: Record<PilihanDonasi['warna'], string> = { biru: '#e2e8ff', oranye: '#ffe3d6', limau: '#eef6c0', mint: '#dbf1ea' };
const TITIK = ['#1d46e6', '#ff6420', '#cde72a'];
/** Tinggi baris judul; letak titik huruf ikut dihitung dari sini. */
const BARIS = 0.98;
/** Garis tengah foto bulat. */
const BOLA = 570;

const pusat = (f: Foto): Bidik => ({ x: f.x / 100, y: f.y / 100 });
const dariFoto = (f: Foto | null | undefined) => ({ foto: f ? urlGambar(f.path, 1920) : null, bidik: f ? pusat(f) : { x: 0.5, y: 0.5 } });

function sampul(k: KabarRingkas | undefined, cadangan: Foto | null) {
  const video = k?.tautanVideo ? idYoutube(k.tautanVideo) : null;
  if (k && !k.sampul && video) return { foto: gambarYoutube(video), bidik: { x: 0.5, y: 0.5 } };
  return dariFoto(k?.sampul ?? cadangan);
}

/** Isi kartu untuk satu alamat; null bila halamannya tidak ada. Kabar yang belum tayang tidak terbaca di sini. */
export async function isiKartu(nama: string[]): Promise<Kartu | null> {
  const { isi } = await ambilSitus(), film = isi.film.luas;
  if (nama[0] === 'kabar' && nama.length === 2) {
    const kabar = await ambilKabar(nama[1]);
    if (!kabar) return null;
    const judul = judulKartu(kabar.judul);
    return {
      ...sampul(kabar, film?.foto ?? null), judul: [judul], polos: true, ukuran: judul.length <= 45 ? 92 : judul.length <= 68 ? 80 : 68,
      atas: `${NAMA_KATEGORI[kabar.kategori]}, ${tanggalKabar(kabar.terbitPada)}`,
    };
  }
  if (nama.length !== 1) return null;
  switch (nama[0]) {
    // Benda bundar di film beranda (helm) digeser ke kanan supaya tidak tertutup judul.
    case 'beranda': return {
      ...dariFoto(film?.foto ?? isi.pembuka.foto), ...(film ? { bidik: { x: film.x, y: film.y, diX: 0.8, besar: 1.18 } } : {}),
      judul: ['Bisa jadi', 'apa saja.'], ukuran: 148, bawah: judulKartu(isi.pembuka.keyakinan, 170),
    };
    case 'donasi': {
      const p = isi.donasi.pilihan.find(x => x.foto) ?? isi.donasi.pilihan[0];
      return { ...dariFoto(p?.foto), judul: p ? ['Bisa jadi', p.kata] : ['Donasi'], ukuran: 124, atas: p && rupiah(p.nominal), latar: LATAR[p?.warna ?? 'biru'] };
    }
    case 'kabar': return { ...sampul((await ambilDaftarKabar()).find(k => k.kategori !== 'KAJIAN'), film?.foto ?? null), judul: ['Kabar'], ukuran: 190 };
    case 'kajian': return { ...sampul((await ambilDaftarKabar()).find(k => k.kategori === 'KAJIAN'), isi.pembuka.foto), judul: [isi.kajian.judul], ukuran: 150 };
    case 'galeri': return { ...dariFoto(isi.sekilas.foto), judul: ['Galeri'], ukuran: 190 };
    case 'tentang': return { ...dariFoto(isi.profil.foto ?? isi.motto.foto), judul: ['Tentang', 'kami'], ukuran: 160 };
    default: return null;
  }
}

/** Kartu formulir pendaftaran, yang halamannya ada di domain dasbor. Ajakan mengisi hanya muncul selama formulirnya dibuka. */
export const isiKartuPendaftaran = (p: Pick<PengaturanPendaftaran, 'buka' | 'tahunMasuk'>): Kartu => ({
  foto: null, bidik: { x: 0.5, y: 0.5 }, lukisan: 'santri-datang.svg', latar: LATAR.biru,
  atas: `Tahun ajaran ${tahunAjaran(p.tahunMasuk)}`, judul: ['Pendaftaran', 'santri baru'], ukuran: 116,
  bawah: `Kelas 7 SMP dan 10 SMA/SMK.${p.buka ? '\nIsi dari HP, berkas boleh menyusul.' : ''}`,
});

async function muatAset() {
  const baca = (f: string) => fs.readFile(path.join(process.cwd(), 'assets', 'situs', 'fonts', f));
  const [l7, l8, e7, e8, logo] = await Promise.all([
    baca('gabarito-latin-700-normal.woff'), baca('gabarito-latin-800-normal.woff'), baca('gabarito-latin-ext-700-normal.woff'), baca('gabarito-latin-ext-800-normal.woff'),
    // Mesin gambar next/og tidak bisa membaca WebP.
    fs.readFile(path.join(process.cwd(), 'public', 'icons', 'logo-situs.webp')).then(b => sharp(b).png().toBuffer()),
  ]);
  const huruf = (name: string, data: Buffer, weight: 700 | 800) => ({ name, data, weight, style: 'normal' as const });
  return {
    logo: `data:image/png;base64,${logo.toString('base64')}`,
    fonts: [huruf('Gabarito', l7, 700), huruf('Gabarito', l8, 800), huruf('GabaritoExt', e7, 700), huruf('GabaritoExt', e8, 800)],
  };
}
let aset: ReturnType<typeof muatAset> | null = null;
/** Dibaca sekali per server; kegagalan tidak disimpan supaya percobaan berikutnya membaca ulang. */
const ambilAset = () => (aset ??= muatAset().catch(e => { aset = null; throw e; }));

/** Tiga huruf i/j pertama bertitik warna, seperti judul di beranda. Ukuran titiknya sama dengan `.s-tt` di situs.css. */
function Judul({ judul, ukuran, polos }: Kartu) {
  let ke = polos ? TITIK.length : 0;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', fontSize: ukuran, lineHeight: BARIS, fontWeight: 800, letterSpacing: '-0.036em' }}>
      {judul.map((b, n) => (
        <div key={n} style={{ display: 'flex', flexWrap: 'wrap' }}>
          {b.split(/\s+/).map((kata, k) => (
            <div key={k} style={{ display: 'flex', marginRight: ukuran * 0.2 }}>
              {kata.split(/([ij])/).filter(Boolean).map((h, i) => {
                if ((h !== 'i' && h !== 'j') || ke >= TITIK.length) return <div key={i} style={{ display: 'flex' }}>{h}</div>;
                return (
                  <div key={i} style={{ display: 'flex', position: 'relative' }}>
                    {h === 'i' ? 'ı' : 'ȷ'}
                    <div style={{
                      position: 'absolute', left: ukuran * (h === 'i' ? 0.037 : 0.044), top: ukuran * (0.201 - (1.2 - BARIS) / 2),
                      width: ukuran * 0.187, height: ukuran * 0.187, borderRadius: '50%', background: TITIK[ke++],
                    }} />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

async function lapisanTulisan(k: Kartu): Promise<Buffer> {
  const { logo, fonts } = await ambilAset();
  const gambar = new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', fontFamily: 'Gabarito, GabaritoExt', color: k.latar ? TINTA : '#fff' }}>
      <div style={{ display: 'flex', flexDirection: 'column', padding: '150px 48px 44px 52px',
        ...(k.latar ? {} : { backgroundImage: 'linear-gradient(to top, rgba(22,17,47,.86) 0%, rgba(22,17,47,.64) 52%, rgba(22,17,47,.4) 74%, rgba(22,17,47,.1) 91%, rgba(22,17,47,0) 100%)' }) }}>
        {k.atas && <div style={{ display: 'flex', marginBottom: 14, fontSize: k.latar ? 50 : 38, fontWeight: 700 }}>{k.atas}</div>}
        <Judul {...k} />
        {k.bawah && <div style={{ display: 'flex', maxWidth: k.latar ? 660 : 1100, whiteSpace: 'pre-wrap', marginTop: 26, fontSize: 37, lineHeight: 1.26, fontWeight: 700, letterSpacing: '-0.01em' }}>{k.bawah}</div>}
      </div>
      {/* Ditulis terakhir supaya bayangan foto tidak menutupi alas putih logonya. */}
      <div style={{ position: 'absolute', top: 0, left: 0, display: 'flex', alignItems: 'center', gap: 12, padding: '12px 26px 12px 22px', background: '#fff', color: TINTA, borderBottomRightRadius: 32, fontSize: 30, fontWeight: 700, letterSpacing: '-0.01em' }}>
        <img src={logo} width={48} height={48} alt="" />
        Baitul Qowwam
      </div>
    </div>,
    { ...UKURAN_KARTU, fonts },
  );
  return Buffer.from(await gambar.arrayBuffer());
}

async function muatFoto(k: Kartu): Promise<Buffer | null> {
  if (k.lukisan) return fs.readFile(path.join(process.cwd(), 'assets', 'situs', 'lukisan', k.lukisan));
  const res = k.foto ? await fetch(k.foto) : null;
  // Foto yang sudah dihapus diganti warna polos; gangguan lain dilempar supaya kartu terakhir yang berhasil tetap dipakai.
  if (res && res.status >= 500) throw new Error(`Gagal memuat foto kartu: ${res.status}`);
  return res?.ok ? Buffer.from(await res.arrayBuffer()) : null;
}

async function latarFoto(k: Kartu) {
  const berkas = await muatFoto(k);
  if (!berkas) return sharp({ create: { ...UKURAN_KARTU, channels: 3, background: k.latar ?? TINTA } });
  const foto = sharp(berkas), { width, height } = await foto.metadata();
  if (k.latar) {
    const bulat = Buffer.from(`<svg width="${BOLA}" height="${BOLA}"><circle cx="${BOLA / 2}" cy="${BOLA / 2}" r="${BOLA / 2}"/></svg>`);
    const sisi = Math.min(width, height), geser = (pusat: number, panjang: number) => Math.round(Math.min(Math.max(pusat * panjang - sisi / 2, 0), panjang - sisi));
    const bola = await foto.extract({ left: geser(k.bidik.x, width), top: geser(k.bidik.y, height), width: sisi, height: sisi }).resize(BOLA, BOLA).ensureAlpha().composite([{ input: bulat, blend: 'dest-in' }]).png().toBuffer();
    // Lingkarannya sedikit keluar dari tepi kanan kartu.
    const tampak = await sharp(bola).extract({ left: 0, top: 0, width: BOLA - 60, height: BOLA }).toBuffer();
    const polos = await sharp({ create: { ...UKURAN_KARTU, channels: 3, background: k.latar } }).composite([{ input: tampak, left: UKURAN_KARTU.width - BOLA + 60, top: (UKURAN_KARTU.height - BOLA) / 2 }]).png().toBuffer();
    return sharp(polos);
  }
  return foto.extract(potongFoto(width, height, k.bidik)).resize(UKURAN_KARTU.width, UKURAN_KARTU.height, { fit: 'cover' });
}

/** WhatsApp bisa mengabaikan gambar yang berat, jadi mutunya diturunkan sampai muat. */
const BERAT_MAKS = 290_000;

export async function buatKartu(k: Kartu): Promise<Buffer> {
  const [dasar, tulisan] = await Promise.all([latarFoto(k), lapisanTulisan(k)]);
  const utuh = await dasar.composite([{ input: tulisan }]).png({ compressionLevel: 1 }).toBuffer();
  for (let mutu = 84; ; mutu -= 8) {
    const jpg = await sharp(utuh).jpeg({ quality: mutu, mozjpeg: true }).toBuffer();
    if (jpg.length <= BERAT_MAKS || mutu <= 52) return jpg;
  }
}
