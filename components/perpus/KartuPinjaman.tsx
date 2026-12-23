'use client';
import { useState } from 'react';
import { WhatsappLogo } from '@phosphor-icons/react';
import { Kartu } from '@/components/ui/Kartu';
import { TombolLembut, TombolUtama } from '@/components/ui/Tombol';
import { kelasInput, kelasLabel } from '@/components/ui/kelas';
import { LABEL_STATUS, hariIniWib, jatuhTempoBawaan, pesanPengingatWa, terlambat } from '@/lib/perpus/pinjaman';
import type { PinjamanAdmin, StatusPinjaman } from '@/lib/perpus/tipe';
import { waLink } from '@/lib/surat/pesan';
import { tanggalPendek } from './format';
import type { KirimAksi } from './usePinjaman';

/** Tindakan kecil di dalam kalimat; bidang sentuhnya tetap 44px. */
const kelasTeks = '-my-3 ml-1 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-xs font-bold text-bq-biru hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru';
const NETRAL = 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
const WARNA_STATUS: Record<StatusPinjaman, string> = {
  diajukan: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200',
  dipinjam: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
  menunggu_verifikasi: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200',
  dikembalikan: NETRAL, ditolak: NETRAL, dibatalkan: NETRAL,
};

/** Satu pinjaman. Isian tanggal dan alasan baru muncul setelah tombolnya ditekan. */
export function KartuPinjaman({ p, sibuk, kirim }: { p: PinjamanAdmin; sibuk: boolean; kirim: KirimAksi }) {
  const hari = hariIniWib();
  const [tanggal, setTanggal] = useState(p.jatuhTempo && p.jatuhTempo > hari ? p.jatuhTempo : jatuhTempoBawaan());
  const [catatan, setCatatan] = useState('');
  const [panel, setPanel] = useState<'tanggal' | 'tolak' | null>(null);
  const lewat = terlambat(p, hari);
  const wa = p.status === 'dipinjam' && p.jatuhTempo
    ? waLink(p.anggota.noWa, pesanPengingatWa({ nama: p.anggota.nama, judul: p.buku.judul, jatuhTempo: p.jatuhTempo }, hari))
    : null;
  const isianTanggal = (label: string) => (
    <label className="block space-y-1"><span className={kelasLabel}>{label}</span>
      <input type="date" className={`${kelasInput} sm:max-w-56`} min={hari} value={tanggal} onChange={e => setTanggal(e.target.value)} /></label>
  );

  return (
    <Kartu className="space-y-3 p-4 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-extrabold leading-snug text-bq-tinta">{p.buku.judul}</p>
          <p className="mt-0.5 text-bq-redup">{p.anggota.nama}{p.anggota.status === 'diblokir' ? ' (diblokir)' : ''}</p>
          <p className="font-mono text-xs text-bq-redup">{p.buku.nomorPanggil}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${lewat ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200' : WARNA_STATUS[p.status]}`}>
          {lewat ? 'Terlambat' : LABEL_STATUS[p.status]}
        </span>
      </div>
      {p.jatuhTempo && p.status === 'dipinjam' && (
        <p className="text-bq-tinta">
          Jatuh tempo <b>{tanggalPendek(p.jatuhTempo)}</b>
          {wa && <a href={wa} target="_blank" rel="noopener" className={kelasTeks}><WhatsappLogo size={16} weight="bold" aria-hidden /> Ingatkan</a>}
        </p>
      )}
      {p.catatan && <p className="text-bq-redup">Catatan: {p.catatan}</p>}

      {p.status === 'diajukan' && panel !== 'tolak' && (
        <>
          {panel === 'tanggal' ? isianTanggal('Harus kembali sebelum') : (
            <p className="text-bq-tinta">
              Dipinjamkan sampai <b>{tanggalPendek(tanggal)}</b>
              <button type="button" onClick={() => setPanel('tanggal')} className={kelasTeks}>Ubah tanggal</button>
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <TombolUtama disabled={sibuk || !tanggal} onClick={() => kirim(p.id, { aksi: 'acc', jatuhTempo: tanggal })}>Setujui & serahkan</TombolUtama>
            <TombolLembut disabled={sibuk} onClick={() => setPanel('tolak')}>Tolak</TombolLembut>
          </div>
        </>
      )}
      {p.status === 'diajukan' && panel === 'tolak' && (
        <div className="space-y-3">
          <label className="block space-y-1"><span className={kelasLabel}>Alasan penolakan (boleh dikosongkan)</span>
            <input autoFocus className={kelasInput} value={catatan} onChange={e => setCatatan(e.target.value)} /></label>
          <div className="flex flex-wrap gap-2">
            <TombolLembut disabled={sibuk} onClick={() => kirim(p.id, { aksi: 'tolak', catatan: catatan || null })}
              className="border-rose-300 text-rose-700 hover:border-rose-500 hover:text-rose-800 dark:border-rose-800 dark:text-rose-300">Tolak pengajuan</TombolLembut>
            <TombolLembut disabled={sibuk} onClick={() => setPanel(null)}>Batal</TombolLembut>
          </div>
        </div>
      )}
      {p.status === 'menunggu_verifikasi' && (
        <TombolUtama disabled={sibuk} onClick={() => kirim(p.id, { aksi: 'verifikasi' })}>Buku sudah diterima</TombolUtama>
      )}
      {p.status === 'dipinjam' && panel === null && (
        <div className="flex flex-wrap gap-2">
          <TombolUtama disabled={sibuk} onClick={() => kirim(p.id, { aksi: 'tandai_kembali' })}>Sudah kembali</TombolUtama>
          <TombolLembut disabled={sibuk} onClick={() => setPanel('tanggal')}>Perpanjang</TombolLembut>
        </div>
      )}
      {p.status === 'dipinjam' && panel === 'tanggal' && (
        <div className="space-y-3">
          {isianTanggal('Perpanjang sampai')}
          <div className="flex flex-wrap gap-2">
            <TombolUtama disabled={sibuk || !tanggal} onClick={async () => { await kirim(p.id, { aksi: 'perpanjang', jatuhTempo: tanggal }); setPanel(null); }}>Simpan perpanjangan</TombolUtama>
            <TombolLembut disabled={sibuk} onClick={() => setPanel(null)}>Batal</TombolLembut>
          </div>
        </div>
      )}
    </Kartu>
  );
}
