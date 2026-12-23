'use client';
import { useEffect, useState } from 'react';
import { FolderSimple } from '@phosphor-icons/react';
import { IkonUbin } from '@/components/ui/IkonUbin';
import { GambarSaklar } from '@/components/ui/Saklar';

/**
 * Saklar Superadmin: "Pengurus boleh mengelola berkas lembaga". Ditegakkan RLS (migrasi 0011);
 * bila pengaturan belum tersedia (migrasi belum jalan), saklar tidak ditampilkan.
 */
export function SaklarKelolaBerkas() {
  const [nyala, setNyala] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  useEffect(() => {
    let batal = false;
    fetch('/api/lembaga/pengaturan').then(r => (r.ok ? r.json() : null))
      .then(j => { if (!batal && j?.data) setNyala(!!j.data.pengurusKelolaBerkas); })
      .catch(() => {});
    return () => { batal = true; };
  }, []);

  if (nyala === null) return null;

  const ubah = async () => {
    const baru = !nyala;
    setBusy(true); setGalat(null); setNyala(baru);
    try {
      const r = await fetch('/api/lembaga/pengaturan', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pengurusKelolaBerkas: baru }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Gagal menyimpan');
    } catch (e) { setNyala(!baru); setGalat(e instanceof Error ? e.message : 'Gagal menyimpan'); }
    finally { setBusy(false); }
  };

  return (
    <div className="rounded-2xl border border-bq-garis p-3.5">
      <button type="button" role="switch" aria-checked={nyala} onClick={ubah} disabled={busy}
        className="flex w-full items-center gap-3 rounded-xl text-left disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru">
        <IkonUbin ikon={FolderSimple} warna="ungu" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-bq-tinta">Pengurus boleh mengelola berkas lembaga</span>
          <span className="block text-xs text-bq-redup">{nyala ? 'Pengurus bisa mengunggah, mengganti, dan membagikan' : 'Pengurus hanya bisa melihat dan mengunduh'}</span>
        </span>
        <GambarSaklar nyala={nyala} />
      </button>
      {galat && <p role="alert" className="mt-2 text-xs text-rose-600">{galat}</p>}
    </div>
  );
}
