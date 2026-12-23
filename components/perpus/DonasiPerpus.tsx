'use client';
import { useEffect, useState } from 'react';
import { HandCoins, Plus, ShoppingBag } from '@phosphor-icons/react';
import type { DonasiPerpus as Donasi, Pengadaan } from '@/lib/perpus/tipe';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { Kartu } from '@/components/ui/Kartu';
import { KeadaanKosong } from '@/components/ui/KeadaanKosong';
import { TombolLembut, TombolUtama } from '@/components/ui/Tombol';
import { LembarBawah } from '@/components/ui/LembarBawah';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { kelasInput, kelasLabel } from '@/components/ui/kelas';
import { rupiah, tanggalPendek } from './format';

export function DonasiPerpus() {
  const [donasi, setDonasi] = useState<Donasi[] | null>(null);
  const [pengadaan, setPengadaan] = useState<Pengadaan[] | null>(null);
  const [form, setForm] = useState<'donasi' | 'pengadaan' | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [galatMuat, setGalatMuat] = useState<string | null>(null);
  const [isi, setIsi] = useState({ nama: '', jenis: 'uang', tanggal: '', angka: '', toko: '', catatan: '' });

  useEffect(() => {
    // Gagal memuat tidak boleh tampak seperti "belum ada donasi".
    const muat = async <T,>(url: string, simpan: (isi: T) => void) => {
      try {
        const res = await fetch(url);
        const d = await res.json();
        if (!res.ok) throw new Error(d.error);
        simpan(d.data);
      } catch { setGalatMuat('Sebagian data gagal dimuat. Muat ulang halaman ini.'); }
    };
    void muat<Donasi[]>('/api/perpus/donasi', setDonasi);
    void muat<Pengadaan[]>('/api/perpus/pengadaan', setPengadaan);
  }, []);

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault(); setGalat(null);
    const angka = Number(isi.angka.replace(/\D/g, ''));
    const body = form === 'donasi'
      ? { nama: isi.nama, jenis: isi.jenis, tanggal: isi.tanggal || null, catatan: isi.catatan, ...(isi.jenis === 'uang' ? { jumlah: angka } : { jumlahBuku: angka }) }
      : { toko: isi.toko, tanggal: isi.tanggal || null, total: angka, catatan: isi.catatan };
    const res = await fetch(`/api/perpus/${form}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await res.json();
    if (!res.ok) { setGalat(d.fields ? Object.values(d.fields).join(' · ') : d.error || 'Gagal menyimpan'); return; }
    if (form === 'donasi') setDonasi(p => [d.data, ...(p ?? [])]); else setPengadaan(p => [d.data, ...(p ?? [])]);
    setForm(null); setIsi({ nama: '', jenis: 'uang', tanggal: '', angka: '', toko: '', catatan: '' });
  };

  const infaq = (donasi ?? []).reduce((a, d) => a + (d.jenis === 'uang' ? d.jumlah ?? 0 : 0), 0);
  const belanja = (pengadaan ?? []).reduce((a, p) => a + p.total, 0);

  return (
    <div className="space-y-5">
      <KepalaHalaman judul="Donasi & pengadaan" sub="Infaq dan wakaf buku yang masuk, serta pembelian buku" aksiTurun aksi={<>
        <TombolUtama ikon={Plus} onClick={() => setForm('donasi')}>Catat donasi</TombolUtama>
        <TombolLembut ikon={Plus} onClick={() => setForm('pengadaan')}>Catat pembelian</TombolLembut>
      </>} />
      {galatMuat && <PesanGalat pesan={galatMuat} />}
      {donasi && pengadaan && (donasi.length > 0 || pengadaan.length > 0) && (
        <Kartu className="p-4">
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
            {([['Infaq terkumpul', infaq], ['Dibelikan buku', belanja], ['Sisa', infaq - belanja]] as const).map(([label, nilai]) => (
              <div key={label} className="flex items-baseline justify-between gap-3 sm:block">
                <dt className="text-xs font-semibold text-bq-redup">{label}</dt>
                <dd className="text-base font-black tabular-nums text-bq-tinta sm:text-lg">{rupiah(nilai)}</dd>
              </div>
            ))}
          </dl>
        </Kartu>
      )}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <section aria-labelledby="judul-donasi" className="space-y-2">
          <h2 id="judul-donasi" className="px-1 text-sm font-extrabold text-bq-tinta">Infaq & wakaf buku</h2>
          {donasi?.length === 0 && (
            <KeadaanKosong ikon={HandCoins} warna="hijau" judul="Belum ada donasi">Catat infaq uang atau wakaf buku yang diterima perpustakaan.</KeadaanKosong>
          )}
          {donasi?.map(d => (
            <Kartu key={d.id} className="flex items-center justify-between gap-3 p-3 text-sm">
              <span className="min-w-0"><b className="block truncate text-bq-tinta">{d.nama}</b><span className="text-xs text-bq-redup">{tanggalPendek(d.tanggal, d.tanggalTeks)}</span></span>
              <span className="shrink-0 font-bold tabular-nums">{d.jenis === 'uang' ? rupiah(d.jumlah ?? 0) : `${d.jumlahBuku} buku`}</span>
            </Kartu>
          ))}
        </section>
        <section aria-labelledby="judul-pengadaan" className="space-y-2">
          <h2 id="judul-pengadaan" className="px-1 text-sm font-extrabold text-bq-tinta">Pembelian buku</h2>
          {pengadaan?.length === 0 && (
            <KeadaanKosong ikon={ShoppingBag} warna="jingga" judul="Belum ada pembelian">Catat setiap belanja buku supaya sisa infaq selalu benar.</KeadaanKosong>
          )}
          {pengadaan?.map(p => (
            <Kartu key={p.id} className="flex items-center justify-between gap-3 p-3 text-sm">
              <span className="min-w-0"><b className="block truncate text-bq-tinta">{p.toko || 'Toko tidak dicatat'}</b><span className="text-xs text-bq-redup">{tanggalPendek(p.tanggal, p.tanggalTeks)}</span></span>
              <span className="shrink-0 font-bold tabular-nums">{rupiah(p.total)}</span>
            </Kartu>
          ))}
        </section>
      </div>
      <LembarBawah buka={form !== null} onTutup={() => setForm(null)} judul={form === 'pengadaan' ? 'Catat pembelian buku' : 'Catat donasi'}>
        <form onSubmit={simpan} className="space-y-3">
          {form === 'donasi' ? (<>
            <label className="block space-y-1"><span className={kelasLabel}>Nama donatur</span>
              <input className={kelasInput} value={isi.nama} onChange={e => setIsi({ ...isi, nama: e.target.value })} required /></label>
            <label className="block space-y-1"><span className={kelasLabel}>Jenis</span>
              <select className={kelasInput} value={isi.jenis} onChange={e => setIsi({ ...isi, jenis: e.target.value })}>
                <option value="uang">Infaq uang</option><option value="buku">Wakaf buku</option>
              </select></label>
          </>) : (
            <label className="block space-y-1"><span className={kelasLabel}>Toko / olshop</span>
              <input className={kelasInput} value={isi.toko} onChange={e => setIsi({ ...isi, toko: e.target.value })} /></label>
          )}
          <label className="block space-y-1"><span className={kelasLabel}>Tanggal</span>
            <input type="date" className={kelasInput} value={isi.tanggal} onChange={e => setIsi({ ...isi, tanggal: e.target.value })} /></label>
          <label className="block space-y-1">
            <span className={kelasLabel}>{form === 'donasi' && isi.jenis === 'buku' ? 'Jumlah buku' : 'Nominal (Rp)'}</span>
            <input inputMode="numeric" className={kelasInput} value={isi.angka} onChange={e => setIsi({ ...isi, angka: e.target.value })} required /></label>
          <label className="block space-y-1"><span className={kelasLabel}>Catatan</span>
            <input className={kelasInput} value={isi.catatan} onChange={e => setIsi({ ...isi, catatan: e.target.value })} /></label>
          {galat && <PesanGalat pesan={galat} />}
          <TombolUtama type="submit" className="w-full">Simpan</TombolUtama>
        </form>
      </LembarBawah>
    </div>
  );
}
