import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Beranda } from '@/components/situs-publik/Beranda';
import { KakiSitus } from '@/components/situs-publik/KakiSitus';
import type { Situs } from '@/lib/situs/data';
import { ISI_BAWAAN, REKENING_KOSONG, type Foto } from '@/lib/situs/isi';

const foto: Foto = { path: 'gambar/0f8fad5b-d9cb-469f-a165-70867728950e', alt: 'Ladang', x: 40, y: 50, rasio: 1.5 };
const situs = (ubah: Partial<Situs['isi']> = {}, lain: Partial<Situs> = {}): Situs => ({
  isi: { ...ISI_BAWAAN, ...ubah }, rekening: REKENING_KOSONG,
  daftar: { ke: 'https://dasbor.contoh.org/pendaftaranbq', teks: 'Daftar santri' }, perpus: null, ...lain,
});

beforeEach(() => { vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://db.contoh.org'); });
afterEach(() => { vi.unstubAllEnvs(); document.body.innerHTML = ''; });

describe('beranda situs, hasil server', () => {
  it('tanpa JavaScript sudah lengkap: susunan diam, pembuka selesai, semua kata ada', () => {
    const html = renderToStaticMarkup(<Beranda situs={situs()} />);
    expect(html).toContain('data-mode="diam" data-ad="usai"');
    expect(html).toContain('aria-label="Bisa jadi apa saja."');
    for (const k of ISI_BAWAAN.cerita) expect(html).toContain(k.kata);
    expect(html).not.toContain('<video');
  });
  it('pintu daftar langsung ke formulir, tulisannya mengikuti saklar pendaftaran', () => {
    const html = renderToStaticMarkup(<Beranda situs={situs({}, { daftar: { ke: 'https://dasbor.contoh.org/pendaftaranbq', teks: 'Info pendaftaran' } })} />);
    expect(html).toContain('href="https://dasbor.contoh.org/pendaftaranbq"');
    expect(html).toContain('Info pendaftaran');
    expect(html).not.toContain('Daftar santri');
  });
  it('nomor WhatsApp kosong → tidak ada tautan WhatsApp sama sekali', () => {
    const html = renderToStaticMarkup(<><Beranda situs={situs()} /><KakiSitus situs={situs()} /></>);
    expect(html).not.toContain('wa.me');
    expect(html).toContain('Lihat alamat kami');
  });
  it('nomor WhatsApp terisi → pintu acara membuka pesan yang sudah disiapkan', () => {
    const s = situs({ kontak: { ...ISI_BAWAAN.kontak, wa: '6281234567890' } });
    const html = renderToStaticMarkup(<><Beranda situs={s} /><KakiSitus situs={s} /></>);
    expect(html).toContain('https://wa.me/6281234567890?text=');
    expect(decodeURIComponent(html.match(/text=([^"]+)/)![1].replace(/&#x27;/g, "'"))).toContain('Rencana tanggal: ');
    expect(html).toContain('WhatsApp 0812-3456-7890');
  });
  it('foto memakai beberapa ukuran dan menjaga bagian pentingnya', () => {
    const html = renderToStaticMarkup(<Beranda situs={situs({ sekilas: { ...ISI_BAWAAN.sekilas, foto } })} />);
    expect(html).toContain(`https://db.contoh.org/storage/v1/object/public/situs/${foto.path}-640.webp 640w`);
    expect(html).toContain('object-position:40% 50%');
    expect(html).toContain('alt="Ladang"');
  });
});

describe('beranda situs, di browser', () => {
  let wadah: HTMLDivElement, akar: Root;
  const pasang = async (kurangiGerak: boolean, html = <Beranda situs={situs()} />) => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduced-motion') && kurangiGerak, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal('scrollTo', () => {});
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    sessionStorage.clear();
    wadah = document.body.appendChild(document.createElement('div'));
    akar = createRoot(wadah);
    await act(async () => { akar.render(html); });
    return wadah.querySelector<HTMLElement>('.s-beranda')!;
  };
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(async () => { await act(async () => { akar.unmount(); }); vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('pembuka berjalan sampai "apa saja." lalu tidak diputar lagi di sesi yang sama', async () => {
    const b = await pasang(false);
    expect(b.dataset.mode).toBe('gerak');
    expect(b.dataset.ad).toBe('0');
    await act(async () => { await vi.advanceTimersByTimeAsync(1950); });
    expect(b.dataset.ad).toBe('1');
    await act(async () => { await vi.advanceTimersByTimeAsync(9000); });
    expect(b.dataset.ad).toBe('usai');
    expect(sessionStorage.length).toBe(1);
  });
  it('"Lewati" langsung ke akhir dan fokusnya tidak hilang', async () => {
    const b = await pasang(false);
    const tombol = b.querySelector<HTMLButtonElement>('.s-lewati')!;
    tombol.focus();
    await act(async () => { tombol.click(); });
    expect(b.dataset.ad).toBe('usai');
    expect(document.activeElement?.textContent).toBe('Lihat ceritanya');
    await act(async () => { await vi.advanceTimersByTimeAsync(12_000); });
    expect(b.dataset.ad).toBe('usai');
  });
  it('mode kurangi gerak: tidak ada pembuka dan tidak ada adegan yang menempel', async () => {
    const b = await pasang(true);
    expect(b.dataset.mode).toBe('diam');
    await act(async () => { await vi.advanceTimersByTimeAsync(12_000); });
    expect(b.dataset.ad).toBe('usai');
  });
  it('cerita: hanya satu yang terbuka, menekan yang terbuka menutupnya', async () => {
    const b = await pasang(true);
    const tombol = [...b.querySelectorAll<HTMLButtonElement>('.s-baris button')];
    const status = () => tombol.map(t => t.getAttribute('aria-expanded')).join();
    expect(status()).toBe('true,false,false,false,false');
    await act(async () => { tombol[2].click(); });
    expect(status()).toBe('false,false,true,false,false');
    await act(async () => { tombol[2].click(); });
    expect(status()).toBe('false,false,false,false,false');
  });
});
