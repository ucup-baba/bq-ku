'use client';
import { useEffect, useState } from 'react';
import { Books, CloudArrowDown, HandCoins, ListChecks, Wallet } from '@phosphor-icons/react';
import type { RingkasanPerpus } from '@/lib/perpus/tipe';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { DeretAngka, KartuAngka } from '@/components/ui/KartuAngka';
import { Kartu } from '@/components/ui/Kartu';
import { TombolUtama } from '@/components/ui/Tombol';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { AntrianPinjaman } from './AntrianPinjaman';
import { rupiahRingkas } from '@/lib/lembaga/tampilan';

type Pratinjau = { buku: number; donasi: number; pengadaan: number; perluAudit: number; tidakCocok: { sumber: string; judul: string }[]; sudahAda: number };

/** Ringkasan perpustakaan. `kepala` diisi Beranda (sapaan) bagi pustakawan yang hanya memegang bagian ini. */
export function BerandaPerpus({ kepala }: { kepala?: { judul: string; sub: string } }) {
  const [r, setR] = useState<RingkasanPerpus | null>(null);
  const [pratinjau, setPratinjau] = useState<Pratinjau | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  const muat = async () => {
    const res = await fetch('/api/perpus/ringkasan');
    const d = await res.json();
    if (!res.ok) { setGalat(d.error || 'Gagal memuat ringkasan'); return; }
    setR(d.data);
  };
  useEffect(() => { muat(); }, []);

  const lihatPratinjau = async () => {
    setSibuk(true); setGalat(null);
    const res = await fetch('/api/perpus/impor');
    const d = await res.json();
    setSibuk(false);
    if (!res.ok) { setGalat(d.error || 'Gagal membaca Google Sheets'); return; }
    setPratinjau(d.data);
  };
  const impor = async () => {
    setSibuk(true); setGalat(null);
    const res = await fetch('/api/perpus/impor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const d = await res.json();
    setSibuk(false);
    if (!res.ok) { setGalat(d.error || 'Impor gagal'); return; }
    setPratinjau(null);
    await muat();
  };

  return (
    <div className="space-y-5">
      <KepalaHalaman judul={kepala?.judul ?? 'Perpustakaan'} sub={kepala?.sub ?? 'Antrean, pinjaman, dan koleksi buku'} subTampilDiHp />
      {galat && <PesanGalat pesan={galat} />}
      <AntrianPinjaman />
      {r && (
        <DeretAngka label="Angka perpustakaan">
          <KartuAngka ikon={Books} warna="jingga" href="/perpus/buku" nilai={r.judul} label="Judul buku" />
          <KartuAngka ikon={ListChecks} warna="ungu" href="/perpus/audit" nilai={r.perluAudit} label="Perlu audit kode" />
          <KartuAngka ikon={HandCoins} warna="hijau" href="/perpus/donasi" nilai={rupiahRingkas(r.totalInfaq)} label="Infaq terkumpul" />
          <KartuAngka ikon={Wallet} warna="biru" nilai={r.saldo < 0 ? `−${rupiahRingkas(-r.saldo)}` : rupiahRingkas(r.saldo)} label="Sisa infaq" />
        </DeretAngka>
      )}
      {r && r.judul === 0 && (
        <Kartu className="p-5 space-y-3">
          <h2 className="font-extrabold text-bq-tinta">Impor dari Google Sheets</h2>
          <p className="text-sm text-bq-redup">Mengambil sheet <em>Copy of Daftar Buku</em>, <em>Infaq</em>, dan <em>Pengadaan Buku</em>. Semua buku hasil impor ditandai “perlu audit” untuk dipindah ke DDC baku.</p>
          {!pratinjau && <TombolUtama ikon={CloudArrowDown} onClick={lihatPratinjau} disabled={sibuk}>{sibuk ? 'Membaca…' : 'Lihat pratinjau'}</TombolUtama>}
          {pratinjau && (
            <div className="space-y-3 text-sm">
              <p>{pratinjau.buku} judul · {pratinjau.donasi} donasi · {pratinjau.pengadaan} pengadaan · {pratinjau.perluAudit} kode bermasalah</p>
              {pratinjau.tidakCocok.length > 0 && (
                <details>
                  <summary className="cursor-pointer font-semibold">{pratinjau.tidakCocok.length} judul wakaf/pengadaan tidak tertaut (tautkan manual nanti)</summary>
                  <ul className="mt-2 list-disc pl-5 text-bq-redup">{pratinjau.tidakCocok.map((t, i) => <li key={i}>{t.sumber}: {t.judul}</li>)}</ul>
                </details>
              )}
              <TombolUtama ikon={CloudArrowDown} onClick={impor} disabled={sibuk}>{sibuk ? 'Mengimpor…' : 'Impor sekarang'}</TombolUtama>
            </div>
          )}
        </Kartu>
      )}
    </div>
  );
}
