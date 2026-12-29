import { adeganFilm, jepit, kemajuanFilm, lamaAdegan, type Benda, type Layar, type Titik } from '@/lib/situs/adegan';
import { suaraPembuka } from './suara';

export const BATAS_HP = '(max-width: 760px)';
const KUNCI_PEMBUKA = 'bq-pembuka';

/**
 * Berjalan sebelum halaman digambar, supaya pembuka tidak didahului kilasan beranda. Tanpa JavaScript, dengan mode
 * kurangi gerak, atau dengan hemat data, atributnya tidak diubah: beranda tampil sebagai susunan diam yang lengkap.
 * Jam pengaman mengembalikannya bila kode React tidak pernah sampai.
 */
export const SKRIP_PEMBUKA = `(function(){var a=document.currentScript.parentElement,d=a.dataset,s;d.siap='1';
if(matchMedia('(prefers-reduced-motion: reduce)').matches||(navigator.connection||{}).saveData)return;
d.mode='gerak';try{s=sessionStorage.getItem('${KUNCI_PEMBUKA}')}catch(e){}
if(!s&&!location.hash&&scrollY<40){d.ad='0';d.huruf='putih'}
setTimeout(function(){if(!d.hidup){d.mode='diam';d.ad='usai';delete d.huruf}},6000)})()`;

const pernahLihat = () => { try { return !!sessionStorage.getItem(KUNCI_PEMBUKA); } catch { return false; } };
const catatLihat = () => { try { sessionStorage.setItem(KUNCI_PEMBUKA, '1'); } catch { /* mode privat: pembuka akan diputar lagi */ } };

export type Panggung = { lewati(): void; tekanSuara(): void; putarBersuara(): void; keFilm(): void; tekanFilm(): void; lepas(): void };
type Opsi = { benda: Record<'luas' | 'hp', Benda>; film: Record<'luas' | 'hp', string | null>; saatPutar: (jalan: boolean) => void; saatSuara: (nyala: boolean) => void };

/** Pembuka beranda dan adegan titik "j" menjadi benda di film. Mengatur DOM langsung karena berubah di setiap bingkai gulir. */
export function pasangPanggung(panggung: HTMLElement, { benda, film, saatPutar, saatSuara }: Opsi): Panggung {
  const akar = panggung.closest<HTMLElement>('.s-beranda')!;
  const bagian = (nama: string) => panggung.querySelector<HTMLElement>(`[data-bagian="${nama}"]`)!;
  const lekat = bagian('lekat'), buka = bagian('buka'), judul = bagian('judul'), hurufJ = bagian('huruf-j'), titikJ = bagian('titik');
  const bawah = bagian('bawah'), merek = bagian('merek'), wadah = bagian('film'), gambar = bagian('gambar'), kutip = bagian('kutip');
  const video = panggung.querySelector('video');
  const jumlahKata = panggung.querySelectorAll('.s-adegan').length - 3, lama = lamaAdegan(jumlahKata);
  const suara = suaraPembuka();
  const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)'), layarHp = matchMedia(BATAS_HP);
  const hemat = !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  let layar: Layar = { lebar: 0, tinggi: 0 }, titik: Titik | null = null;
  let antre = 0, jam = 0, giliran = 0, lepas = false, dijedaSendiri = false, bersuara = false;

  const tenang = () => kurangiGerak.matches || hemat;
  const versi = () => (layarHp.matches ? 'hp' : 'luas');

  function tampilkan(n: number | 'usai') {
    const adegan = n === 'usai' ? null : panggung.querySelector<HTMLElement>(`.a${n}`);
    akar.dataset.ad = String(n);
    for (const k of ['huruf', 'latar']) {
      const v = adegan?.dataset[k];
      if (v) akar.dataset[k] = v; else delete akar.dataset[k];
    }
  }
  function aturSuara(nyala: boolean) { bersuara = nyala; if (!lepas) saatSuara(nyala); }
  function matikanSuara(detik?: number) { suara.redam(detik); if (bersuara) aturSuara(false); }
  function selesai() {
    giliran++; clearTimeout(jam); catatLihat();
    // Tombol "Lewati" ikut hilang, jadi fokus papan ketik dipindah supaya tidak terlempar ke awal halaman.
    const diLewati = panggung.querySelector('.s-kendali')?.contains(document.activeElement);
    if (akar.dataset.ad !== 'usai') tampilkan('usai');
    if (diLewati) bawah.querySelector('a')?.focus({ preventScroll: true });
  }
  async function mulai() {
    const g = ++giliran;
    clearTimeout(jam);
    suara.redam(0.1);
    tampilkan(0);
    // Potongan pertama menunggu semua gambarnya siap, paling lama 2,5 detik, supaya tidak ada potongan yang kosong.
    const siap = Array.from(panggung.querySelectorAll<HTMLImageElement>('.s-adegan img'), i => i.decode?.().catch(() => {}));
    const [adaSuara] = await Promise.all([bersuara && suara.tunggu(), Promise.race([Promise.all(siap), new Promise(ok => setTimeout(ok, 2500))])]);
    if (lepas || g !== giliran) return;
    if (bersuara && !adaSuara) aturSuara(false);
    const jeda = bersuara ? suara.putar(jumlahKata, () => aturSuara(false)) : 0;
    // Dihitung dari awal, bukan dari potongan sebelumnya, supaya gambar tidak makin tertinggal dari musiknya.
    let batas = performance.now() + jeda;
    const maju = (n: number) => {
      batas += lama[n];
      jam = window.setTimeout(() => {
        if (lepas || g !== giliran) return;
        if (n + 1 < lama.length) { tampilkan(n + 1); maju(n + 1); } else selesai();
      }, batas - performance.now());
    };
    maju(0);
  }

  function muatFilm() {
    const sumber = film[versi()];
    if (!video || !sumber || video.dataset.sumber === sumber) return;
    video.dataset.sumber = sumber;
    video.preload = 'auto';
    video.src = sumber;
  }
  function gulir() {
    if (lepas) return;
    if (akar.dataset.mode !== 'gerak') {
      for (const e of [buka, judul, titikJ, bawah, merek, wadah, gambar, kutip]) e.removeAttribute('style');
      return;
    }
    if (!titik) return;
    const kotak = panggung.getBoundingClientRect();
    const p = jepit(-kotak.top / (panggung.offsetHeight - layar.tinggi)), { q, kutipan } = kemajuanFilm(p);
    if (p > 0.01 && akar.dataset.ad !== 'usai') { matikanSuara(); selesai(); }

    const a = adeganFilm(layar, titik, benda[versi()], layarHp.matches, q);
    wadah.style.visibility = q > 0 ? 'visible' : 'hidden';
    titikJ.style.visibility = q > 0 ? 'hidden' : '';
    wadah.style.clipPath = q >= 1 ? 'none' : `circle(${a.jari.toFixed(1)}px at ${a.x.toFixed(1)}px ${a.y.toFixed(1)}px)`;
    gambar.style.width = `${a.lebar}px`;
    gambar.style.height = `${a.tinggi}px`;
    gambar.style.transform = `translate(${a.kiri.toFixed(1)}px, ${a.atas.toFixed(1)}px) scale(${a.skala.toFixed(4)})`;
    judul.style.transform = `scale(${(1 + 1.6 * q * q).toFixed(4)})`;
    bawah.style.opacity = merek.style.opacity = String(jepit(1 - q * 7));
    buka.style.visibility = q >= 1 ? 'hidden' : '';
    kutip.style.opacity = String(kutipan);
    kutip.style.visibility = kutipan ? 'visible' : 'hidden';

    if (!video) return;
    if (q > 0.1) muatFilm();
    const terlihat = q > 0.97 && kotak.bottom > 60;
    if (terlihat && video.paused && !dijedaSendiri) video.play().catch(() => {});
    if (!terlihat && !video.paused) video.pause();
    // Kembali ke gambar diam sebelum adegannya mengecil lagi, karena letak bendanya dihitung dari bingkai pertama.
    if (q < 0.9 && video.dataset.tampak) { delete video.dataset.tampak; video.currentTime = 0; }
  }
  function ukur() {
    if (lepas) return;
    akar.dataset.mode = tenang() ? 'diam' : 'gerak';
    judul.style.transform = 'none';
    const j = hurufJ.getBoundingClientRect(), b = buka.getBoundingClientRect(), t = judul.getBoundingClientRect();
    const em = parseFloat(getComputedStyle(judul).fontSize) || 0;
    // Angkanya sama dengan letak .s-tt di situs.css: kiri .044em, atas .201em, garis tengah .187em.
    const dx = em * 0.1375, dy = em * 0.2945;
    layar = { lebar: panggung.clientWidth, tinggi: lekat.clientHeight };
    titik = { x: j.left - b.left + dx, y: j.top - b.top + dy, r: Math.max(1, em * 0.0935) };
    judul.style.transformOrigin = `${j.left - t.left + dx}px ${j.top - t.top + dy}px`;
    gulir();
  }

  const saatGulir = () => { antre ||= requestAnimationFrame(() => { antre = 0; gulir(); }); };
  const saatUbahGerak = () => { if (tenang()) { matikanSuara(); selesai(); } ukur(); };
  const saatSembunyi = () => { if (document.hidden) matikanSuara(0.1); };
  const mulaiBersuara = () => { suara.siapkan(); aturSuara(true); scrollTo({ top: 0 }); mulai(); };
  const saatVideoJalan = () => { if (video) video.dataset.tampak = 'ya'; saatPutar(true); };
  const saatVideoJeda = () => saatPutar(false);

  // Datang lewat tautan di dalam situs: skrip sebaris tidak berjalan, jadi keputusannya diambil di sini.
  const lewatTautan = !akar.dataset.siap;
  akar.dataset.siap = akar.dataset.hidup = '1';
  if (lewatTautan && !tenang() && !pernahLihat() && !location.hash) tampilkan(0);
  ukur();
  if (akar.dataset.ad === '0') mulai();
  document.fonts?.ready.then(ukur);
  addEventListener('scroll', saatGulir, { passive: true });
  addEventListener('resize', ukur);
  document.addEventListener('visibilitychange', saatSembunyi);
  kurangiGerak.addEventListener('change', saatUbahGerak);
  video?.addEventListener('playing', saatVideoJalan);
  video?.addEventListener('pause', saatVideoJeda);

  return {
    lewati() { matikanSuara(); selesai(); },
    tekanSuara() { if (bersuara) matikanSuara(); else mulaiBersuara(); },
    putarBersuara: mulaiBersuara,
    keFilm() {
      if (akar.dataset.mode !== 'gerak') return wadah.scrollIntoView();
      const atas = panggung.getBoundingClientRect().top + scrollY;
      scrollTo({ top: atas + (panggung.offsetHeight - layar.tinggi) * 0.95, behavior: 'smooth' });
    },
    tekanFilm() {
      if (!video) return;
      muatFilm();
      dijedaSendiri = !video.paused;
      if (video.paused) video.play().catch(() => {}); else video.pause();
    },
    lepas() {
      lepas = true; clearTimeout(jam); cancelAnimationFrame(antre); suara.lepas();
      document.removeEventListener('visibilitychange', saatSembunyi);
      removeEventListener('scroll', saatGulir);
      removeEventListener('resize', ukur);
      kurangiGerak.removeEventListener('change', saatUbahGerak);
      video?.removeEventListener('playing', saatVideoJalan);
      video?.removeEventListener('pause', saatVideoJeda);
    },
  };
}
