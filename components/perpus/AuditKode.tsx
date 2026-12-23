'use client';
import { useEffect, useState } from 'react';
import { Sparkle, CheckCircle, DownloadSimple } from '@phosphor-icons/react';
import type { Buku } from '@/lib/perpus/tipe';
import { KELAS_DDC } from '@/lib/perpus/ddc';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { Kartu } from '@/components/ui/Kartu';
import { KeadaanKosong } from '@/components/ui/KeadaanKosong';
import { TombolLembut, TombolUtama, kelasTombolLembut } from '@/components/ui/Tombol';
import { PesanGalat } from '@/components/ui/PesanGalat';
import { kelasInput } from '@/components/ui/kelas';

type Usulan = { kelasDdc: string; alasan: string; yakin: number };
const UKURAN_BATCH = 10;
const SEJALAN = 3;

export function AuditKode() {
  const [buku, setBuku] = useState<Buku[] | null>(null);
  const [pilihan, setPilihan] = useState<Record<string, string>>({});
  const [usulan, setUsulan] = useState<Record<string, Usulan>>({});
  const [centang, setCentang] = useState<Set<string>>(new Set());
  const [progres, setProgres] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  const muat = async () => {
    const res = await fetch('/api/perpus/buku?status=perlu_audit');
    const d = await res.json();
    if (!res.ok) { setGalat(d.error || 'Gagal memuat'); return; }
    setBuku(d.data);
  };
  useEffect(() => { muat(); }, []);
  const daftar = buku ?? [];

  /**
   * Hanya buku yang belum punya usulan; SEJALAN batch dikirim bersamaan. Batch yang gagal (mis. Gemini 503)
   * dilewati agar sisanya tetap jalan; tekan tombol lagi untuk mencoba yang tersisa. Batas AI habis → berhenti.
   */
  const usulkanSemua = async () => {
    setGalat(null);
    const sisa = daftar.filter(b => !usulan[b.id]);
    const batch: Buku[][] = [];
    for (let i = 0; i < sisa.length; i += UKURAN_BATCH) batch.push(sisa.slice(i, i + UKURAN_BATCH));
    let selesai = 0, gagal = 0, berhenti: string | null = null;
    const kerjakan = async (isi: Buku[]) => {
      if (berhenti) return;
      try {
        const res = await fetch('/api/perpus/klasifikasi', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ buku: isi.map(b => ({ judul: b.judul, penulis: b.penulis })) }),
        });
        const d = await res.json();
        if (res.status === 429) { berhenti = d.error || 'Batas AI tercapai'; return; }
        if (!res.ok) { gagal += isi.length; return; }
        const baru: Record<string, Usulan> = {};
        isi.forEach((b, j) => { if (d.data[j]) baru[b.id] = d.data[j]; });
        setUsulan(p => ({ ...p, ...baru }));
        setPilihan(p => ({ ...Object.fromEntries(Object.entries(baru).map(([id, u]) => [id, u.kelasDdc])), ...p }));
        setCentang(p => new Set([...p, ...Object.entries(baru).filter(([, u]) => u.yakin >= 0.8).map(([id]) => id)]));
      } catch {
        gagal += isi.length;
      } finally {
        selesai += isi.length;
        setProgres(`AI ${selesai}/${sisa.length}…`);
      }
    };
    setProgres(`AI 0/${sisa.length}…`);
    for (let i = 0; i < batch.length; i += SEJALAN) await Promise.all(batch.slice(i, i + SEJALAN).map(kerjakan));
    setProgres(null);
    if (berhenti) setGalat(berhenti);
    else if (gagal) setGalat(`${gagal} buku belum mendapat usulan (AI sedang sibuk). Tekan "Usulkan" lagi untuk mencoba sisanya.`);
  };
  const belumDiusulkan = daftar.filter(b => !usulan[b.id]).length;

  const terapkan = async () => {
    const items = [...centang].filter(id => pilihan[id]).map(id => ({ id, kelasDdc: pilihan[id] }));
    if (!items.length) return;
    setProgres(`Menerapkan ${items.length} nomor…`); setGalat(null);
    const res = await fetch('/api/perpus/audit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }) });
    const d = await res.json();
    setProgres(null);
    if (!res.ok) { setGalat(d.error || 'Gagal menerapkan'); return; }
    setCentang(new Set());
    await muat();
  };

  const ubahCentang = (id: string, v: boolean) => setCentang(p => { const s = new Set(p); if (v) s.add(id); else s.delete(id); return s; });

  return (
    <div className="space-y-4">
      <KepalaHalaman judul="Audit kode" sub={buku ? `${buku.length} buku perlu dipindah ke kode DDC baku` : 'Memuat daftar buku…'} subTampilDiHp aksiTurun
        aksi={/* <a> biasa: next/link akan mem-prefetch rute API */ <>
          <a href="/api/perpus/label?format=pdf" download className={kelasTombolLembut}><DownloadSimple size={18} weight="bold" aria-hidden /> Label PDF</a>
          <a href="/api/perpus/label" download className={kelasTombolLembut}><DownloadSimple size={18} weight="bold" aria-hidden /> Label CSV</a>
        </>} />
      {buku?.length === 0 && !galat && (
        <KeadaanKosong ikon={CheckCircle} warna="hijau" doodle="bintang" judul="Semua kode buku sudah baku">
          Label siap diunduh lewat tombol di atas. Buku baru yang kodenya belum baku akan muncul di sini.
        </KeadaanKosong>
      )}
      {daftar.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {belumDiusulkan > 0 && (
              <TombolLembut ikon={Sparkle} onClick={usulkanSemua} disabled={!!progres}>
                {belumDiusulkan === daftar.length ? 'Usulkan kode dengan AI' : `Usulkan ${belumDiusulkan} sisanya`}
              </TombolLembut>
            )}
            <TombolUtama ikon={CheckCircle} onClick={terapkan} disabled={!!progres || !centang.size}>{centang.size ? `Terapkan ${centang.size} buku` : 'Terapkan'}</TombolUtama>
            {progres && <span role="status" className="text-sm text-bq-redup">{progres}</span>}
          </div>
          <p className="text-xs text-bq-redup">Usulan dengan keyakinan 80% ke atas dicentang otomatis. Periksa sisanya satu per satu.</p>
        </div>
      )}
      {galat && <PesanGalat pesan={galat} />}
      <div className="space-y-2">
        {daftar.map(b => (
          <Kartu key={b.id} className="p-3 space-y-2">
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-bq-tombol" checked={centang.has(b.id)} onChange={e => ubahCentang(b.id, e.target.checked)} aria-label={`Pilih ${b.judul}`} />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-bq-tinta">{b.judul}</p>
                <p className="text-xs text-bq-redup">{b.penulis || 'Penulis belum diisi'} · kode lama: <span className="font-mono">{b.nomorPanggilLama || 'tidak ada'}</span>{b.catatanAudit ? ` · ${b.catatanAudit}` : ''}</p>
                {usulan[b.id] && <p className="text-xs text-bq-redup">AI: {usulan[b.id].alasan} ({Math.round(usulan[b.id].yakin * 100)}%)</p>}
              </div>
            </label>
            <select className={kelasInput} value={pilihan[b.id] ?? ''} aria-label={`Kelas ${b.judul}`}
              onChange={e => { setPilihan(p => ({ ...p, [b.id]: e.target.value })); ubahCentang(b.id, !!e.target.value); }}>
              <option value="">Pilih kelas…</option>
              {KELAS_DDC.map(k => <option key={k.kode} value={k.kode}>{k.kode} — {k.id}</option>)}
            </select>
          </Kartu>
        ))}
      </div>
    </div>
  );
}
