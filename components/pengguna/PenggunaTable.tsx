'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowsClockwise, CheckCircle, GearSix, Prohibit, Trash, UserPlus, Users } from '@phosphor-icons/react';
import { UndangPenggunaModal } from './UndangPenggunaModal';
import { InisialUbin } from '@/components/ui/InisialUbin';
import { KeadaanKosong } from '@/components/ui/KeadaanKosong';
import { LembarBawah } from '@/components/ui/LembarBawah';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { TombolIkon, TombolLembut, TombolUtama } from '@/components/ui/Tombol';
import { ChipPilihan } from '@/components/ui/ChipPilihan';
import { kelasKartu } from '@/components/ui/Kartu';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { ALL_ROLES, getRoleLabel, type UserRole } from '@/lib/auth/roles';
import { roomsFor, ROOM_LABEL, type Room } from '@/lib/auth/rooms';

type Row = { id: string; nama: string; email: string; roles: UserRole[]; aktif: boolean; createdAt: string; status: 'PROFIL' | 'MENUNGGU'; lastSignInAt: string | null };

const ROLE_BADGE: Record<UserRole, string> = {
  SUPERADMIN: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
  PENGURUS: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200',
  ADMIN_SANTRI: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-200',
  ADMIN_DONATUR: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200',
  PUSTAKAWAN: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
  HUMAS: 'bg-pink-100 text-pink-800 dark:bg-pink-900/40 dark:text-pink-200',
  VIEWER: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};
const RUANGAN_FILTER: { value: 'semua' | Room; label: string }[] = [
  { value: 'semua', label: 'Semua' },
  { value: 'santri', label: ROOM_LABEL.santri },
  { value: 'donatur', label: ROOM_LABEL.donatur },
  { value: 'lembaga', label: ROOM_LABEL.lembaga },
  { value: 'perpus', label: ROOM_LABEL.perpus },
  { value: 'situs', label: ROOM_LABEL.situs },
];
const fmt = (iso: string) => new Date(iso).toLocaleDateString('id-ID', { dateStyle: 'medium' });

export function PenggunaTable({ currentUserId }: { currentUserId: string }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dikelola, setDikelola] = useState<Row | null>(null);
  const [peranBaru, setPeranBaru] = useState<UserRole[]>([]);
  const [yakinHapus, setYakinHapus] = useState(false);
  const [galatKelola, setGalatKelola] = useState<string | null>(null);
  const [ruangan, setRuangan] = useState<'semua' | Room>('semua');

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const res = await fetch('/api/pengguna');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat pengguna');
      setRows(data.data);
    } catch (e: any) { setError(e.message); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const filteredRows = useMemo(() => {
    if (ruangan === 'semua') return rows;
    return rows.filter(r => roomsFor(r.roles).includes(ruangan));
  }, [rows, ruangan]);

  const buka = (r: Row) => { setDikelola(r); setPeranBaru(r.roles); setYakinHapus(false); setGalatKelola(null); };
  const tutup = () => { if (!busyId) setDikelola(null); };
  /** Satu perubahan dari lembar "Kelola"; lembar baru tertutup setelah server menerimanya. */
  const jalankan = async (r: Row, init: RequestInit, gagal: string) => {
    setBusyId(r.id); setGalatKelola(null);
    try {
      const res = await fetch(`/api/pengguna/${encodeURIComponent(r.id)}`, init);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || gagal);
      setDikelola(null);
      await load();
    } catch (e: any) { setGalatKelola(e.message); } finally { setBusyId(null); }
  };
  const patch = (r: Row, body: { roles?: UserRole[]; aktif?: boolean }) =>
    jalankan(r, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, 'Gagal memperbarui');
  const hapus = (r: Row) => jalankan(r, { method: 'DELETE' }, 'Gagal menghapus');
  const ubahPeran = (role: UserRole) => setPeranBaru(p => (p.includes(role) ? p.filter(x => x !== role) : [...p, role]));

  const peran = (r: Row) => (
    <span className="flex flex-wrap gap-1.5">
      {r.roles.map(role => <span key={role} className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${ROLE_BADGE[role]}`}>{getRoleLabel(role)}</span>)}
    </span>
  );
  const status = (r: Row) => {
    const [teks, warna] = !r.aktif ? ['Diblokir', 'bg-rose-500']
      : r.status === 'MENUNGGU' || !r.lastSignInAt ? ['Belum pernah masuk', 'bg-amber-500'] : [`Terakhir masuk ${fmt(r.lastSignInAt)}`, 'bg-emerald-500'];
    return <span className="inline-flex items-center gap-1.5 text-xs text-bq-redup"><span aria-hidden="true" className={`h-2 w-2 rounded-full ${warna}`} />{teks}</span>;
  };
  const tombolKelola = (r: Row) => (r.id === currentUserId
    ? <span className="px-2 text-xs font-semibold text-bq-redup">Akun Anda</span>
    : <TombolLembut ikon={GearSix} onClick={() => buka(r)} aria-label={`Kelola ${r.nama}`} className="px-3 text-xs">Kelola</TombolLembut>);

  const d = dikelola;
  const sibuk = d !== null && busyId === d.id;
  const peranBerubah = d !== null && [...peranBaru].sort().join() !== [...d.roles].sort().join();

  return (
    <section className="space-y-4">
      <KepalaHalaman judul="Pengguna & peran" kembali={{ href: '/akun', label: 'Kembali ke Akun' }} sub="Siapa saja yang boleh masuk, dan bagian apa yang mereka pegang."
        aksi={<>
          <TombolUtama ikon={UserPlus} onClick={() => setModal(true)} className="hidden sm:inline-flex">Tambah pengguna</TombolUtama>
          <TombolIkon ikon={UserPlus} label="Tambah pengguna" varian="utama" onClick={() => setModal(true)} className="sm:hidden" />
        </>} />
      <div className="flex items-center gap-2">
        <ChipPilihan label="Filter bagian" opsi={RUANGAN_FILTER} nilai={ruangan} onPilih={setRuangan} className="min-w-0" />
        <TombolIkon ikon={ArrowsClockwise} label="Muat ulang" varian="polos" onClick={load} className={loading ? '[&_svg]:animate-spin' : ''} />
      </div>
      {error && <PesanGalat pesan={error} />}

      {loading && rows.length === 0 && (
        <div className="space-y-2.5" aria-label="Memuat pengguna">{[0, 1, 2, 3].map(i => <div key={i} className="h-20 animate-pulse rounded-kartu bg-slate-200/60 dark:bg-slate-800/60" />)}</div>
      )}
      {!loading && !error && filteredRows.length === 0 && (
        <KeadaanKosong ikon={Users} judul="Belum ada pengguna di bagian ini">Tambahkan email Google panitia supaya bisa masuk ke BQ-ku.</KeadaanKosong>
      )}
      {filteredRows.length > 0 && (
        <ul className={kelasKartu('biasa', 'divide-y divide-bq-garis')}>
          {filteredRows.map((r, i) => (
            <li key={r.id} className="flex items-start gap-3 p-3.5 md:items-center md:px-5">
              <InisialUbin nama={r.nama} indeks={i} />
              <div className="min-w-0 flex-1 md:grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.3fr)_minmax(0,1fr)] md:items-center md:gap-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-bq-tinta">{r.nama}</p>
                  <p className="truncate text-xs text-bq-redup">{r.email}</p>
                </div>
                <div className="mt-2 md:mt-0">{peran(r)}</div>
                <div className="mt-1.5 md:mt-0">{status(r)}</div>
              </div>
              <div className="shrink-0">{tombolKelola(r)}</div>
            </li>
          ))}
        </ul>
      )}

      <UndangPenggunaModal open={modal} onClose={() => setModal(false)} onInvited={load} />

      <LembarBawah buka={d !== null} onTutup={tutup} judul={d ? `Kelola ${d.nama}` : 'Kelola pengguna'}>
        {d && (
          <div className="space-y-5">
            <p className="-mt-2 break-words text-sm text-bq-redup">{d.email}</p>
            {galatKelola && <PesanGalat pesan={galatKelola} />}
            <fieldset className="space-y-0.5">
              <legend className="mb-1 text-sm font-extrabold text-bq-tinta">Peran</legend>
              {ALL_ROLES.map(role => (
                <label key={role} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-1 hover:bg-slate-50 dark:hover:bg-slate-800/60">
                  <input type="checkbox" checked={peranBaru.includes(role)} onChange={() => ubahPeran(role)} className="h-5 w-5 shrink-0 accent-bq-tombol" />
                  <span className="text-sm text-bq-tinta">{getRoleLabel(role)}</span>
                </label>
              ))}
              {peranBaru.length === 0 && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">Pilih minimal satu peran.</p>}
            </fieldset>
            <TombolUtama disabled={sibuk || !peranBerubah || peranBaru.length === 0} onClick={() => patch(d, { roles: peranBaru })} className="w-full">
              {sibuk ? 'Menyimpan…' : 'Simpan peran'}
            </TombolUtama>
            <div className="space-y-2.5 border-t border-bq-garis pt-4">
              <h3 className="text-sm font-extrabold text-bq-tinta">Akses</h3>
              {yakinHapus ? (
                <div className="space-y-3 rounded-2xl bg-rose-50 p-3.5 dark:bg-rose-950/30">
                  <p className="text-sm text-bq-tinta"><b>Hapus {d.nama}?</b> Akunnya dihapus dan orang ini tidak bisa masuk lagi. Tindakan ini tidak bisa dibatalkan.</p>
                  <div className="flex gap-2">
                    <TombolUtama ikon={Trash} disabled={sibuk} onClick={() => hapus(d)} className="flex-1 bg-rose-600 shadow-none hover:bg-rose-700">{sibuk ? 'Menghapus…' : 'Ya, hapus'}</TombolUtama>
                    <TombolLembut disabled={sibuk} onClick={() => setYakinHapus(false)} className="flex-1">Batal</TombolLembut>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {d.status !== 'MENUNGGU' && (
                    <TombolLembut ikon={d.aktif ? Prohibit : CheckCircle} disabled={sibuk} onClick={() => patch(d, { aktif: !d.aktif })} className="flex-1">{d.aktif ? 'Blokir' : 'Buka blokir'}</TombolLembut>
                  )}
                  <TombolLembut ikon={Trash} disabled={sibuk} onClick={() => setYakinHapus(true)} className="flex-1 text-rose-700 hover:border-rose-400 hover:text-rose-800 dark:text-rose-300">Hapus</TombolLembut>
                </div>
              )}
            </div>
          </div>
        )}
      </LembarBawah>
    </section>
  );
}
