'use client';
import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ImageSquare, Link as IkonTautan, ListBullets, Quotes, TextB, TextH, TextItalic, Trash, type Icon } from '@phosphor-icons/react';
import { LembarBawah } from '@/components/ui/LembarBawah';
import { TombolIkon, TombolUtama } from '@/components/ui/Tombol';
import { kelasInput, kelasLabel } from '@/components/ui/kelas';
import { awali, bungkus, enterDaftar, geserFoto, rapikanBagian, type Pilihan, type Sunting } from '@/lib/situs/alat-tulis';
import { urlGambar } from '@/lib/situs/gambar';
import { gabungTulisan, pisahTulisan, type BagianEditor } from '@/lib/situs/tulisan';
import { unggahGambar } from '@/lib/situs/unggah';

type Kotak = BagianEditor & { kunci: number };
type Kursor = { kunci: number; mulai: number; akhir: number };

const pilihan = (el: HTMLTextAreaElement): Pilihan => ({ teks: el.value, mulai: el.selectionStart, akhir: el.selectionEnd });
/** Lewat perintah browser supaya Ctrl+Z tetap bisa membatalkannya. */
function terapkan(el: HTMLTextAreaElement, s: Sunting) {
  el.focus();
  el.setSelectionRange(s.mulai, s.akhir);
  if (!document.execCommand(s.ganti ? 'insertText' : 'delete', false, s.ganti)) {
    el.setRangeText(s.ganti, s.mulai, s.akhir, 'end');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  el.setSelectionRange(...s.pilih);
}

/**
 * Editor kabar: kotak tulisan dan foto berselang-seling. `awal` hanya dibaca saat dipasang; ganti `key`-nya
 * bila isinya ditukar dari luar (draf dipulihkan).
 */
export function EditorTulisan({ awal, onUbah }: { awal: string; onUbah: (isi: string) => void }) {
  const nomor = useRef(0);
  const beri = (daftar: BagianEditor[]): Kotak[] => daftar.map(b => ({ ...b, kunci: nomor.current++ }));
  const [kotak, setKotak] = useState<Kotak[]>(() => beri(pisahTulisan(awal)));
  const terbaru = useRef(kotak);
  const teks = useRef(new Map<number, HTMLTextAreaElement>());
  const kursor = useRef<Kursor | null>(null);
  const [mengunggah, setMengunggah] = useState<{ ke: number; dari: number } | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [tautan, setTautan] = useState<{ tulisan: string; alamat: string } | null>(null);

  const simpan = (baru: Kotak[]) => { terbaru.current = baru; setKotak(baru); onUbah(gabungTulisan(baru)); };
  const ubah = (kunci: number, isi: Partial<Kotak>) => simpan(terbaru.current.map(k => (k.kunci === kunci ? { ...k, ...isi } as Kotak : k)));

  /** Kotak yang terakhir ditulisi, atau kotak terakhir bila belum ada yang disentuh. */
  const kotakAktif = (): HTMLTextAreaElement | null => {
    const k = kursor.current && teks.current.get(kursor.current.kunci);
    if (k) return k;
    const akhir = [...terbaru.current].reverse().find(b => b.jenis === 'teks');
    return (akhir && teks.current.get(akhir.kunci)) ?? null;
  };
  const sunting = (buat: (p: Pilihan) => Sunting) => { const el = kotakAktif(); if (el) terapkan(el, buat(pilihan(el))); };

  const bukaTautan = () => {
    const el = kotakAktif();
    if (!el) return;
    kursor.current = { kunci: Number(el.dataset.kunci), mulai: el.selectionStart, akhir: el.selectionEnd };
    setTautan({ tulisan: el.value.slice(el.selectionStart, el.selectionEnd).trim(), alamat: '' });
  };
  const pasangTautan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tautan) return;
    const mentah = tautan.alamat.trim(), alamat = /^(https?:\/\/|mailto:|tel:|\/)/i.test(mentah) ? mentah : `https://${mentah}`;
    const tulisan = tautan.tulisan.replace(/[[\]\n]/g, ' ').trim(), ganti = tulisan ? `[${tulisan}](${alamat})` : alamat;
    const k = kursor.current;
    setTautan(null);
    // Menunggu dialog tertutup, supaya fokusnya tidak ditarik kembali ke tombol.
    setTimeout(() => {
      const el = k && teks.current.get(k.kunci);
      if (el) terapkan(el, { mulai: k.mulai, akhir: k.akhir, ganti, pilih: [k.mulai + ganti.length, k.mulai + ganti.length] });
    }, 60);
  };

  /** Foto masuk di tempat kursor; yang dipilih sekaligus menjadi satu deret. */
  const sisipFoto = async (berkas: File[]) => {
    if (berkas.length === 0 || mengunggah) return;
    setGalat(null);
    const el = kotakAktif(), kunci = Number(el?.dataset.kunci), di = el?.selectionStart ?? 0;
    let setelah: number | null = null;
    for (const [i, b] of berkas.entries()) {
      setMengunggah({ ke: i + 1, dari: berkas.length });
      try {
        const [foto] = beri([{ jenis: 'foto', ...(await unggahGambar(b)), keterangan: '' }]);
        const isi = terbaru.current, acuan: number = isi.findIndex(k => k.kunci === (setelah ?? kunci)), k = isi[acuan];
        if (setelah === null && k?.jenis === 'teks') {
          const [awalan, akhiran] = beri([{ jenis: 'teks', isi: k.isi.slice(0, di).trimEnd() }, { jenis: 'teks', isi: k.isi.slice(di).trimStart() }]);
          simpan([...isi.slice(0, acuan), awalan, foto, akhiran, ...isi.slice(acuan + 1)]);
        } else {
          const sesudah = acuan < 0 ? isi.length - 1 : acuan + 1;
          simpan([...isi.slice(0, sesudah), foto, ...isi.slice(sesudah)]);
        }
        setelah = foto.kunci;
      } catch (e) { setGalat((e as Error).message); break; }
    }
    setMengunggah(null);
  };
  const susunUlang = (daftar: BagianEditor[]) => { if (daftar !== terbaru.current) simpan(beri(daftar)); };

  const alat: { ikon: Icon; label: string; jalankan: () => void; className?: string }[] = [
    { ikon: TextB, label: 'Tebal', jalankan: () => sunting(p => bungkus(p, '*')) },
    { ikon: TextItalic, label: 'Miring', jalankan: () => sunting(p => bungkus(p, '_')), className: 'hidden sm:grid' },
    { ikon: TextH, label: 'Judul kecil', jalankan: () => sunting(p => awali(p, '## ')) },
    { ikon: Quotes, label: 'Kutipan', jalankan: () => sunting(p => awali(p, '> ')) },
    { ikon: ListBullets, label: 'Daftar', jalankan: () => sunting(p => awali(p, '- ')) },
    { ikon: IkonTautan, label: 'Tautan', jalankan: bukaTautan },
  ];
  const samaIsi = 'col-start-1 row-start-1 min-h-24 w-full whitespace-pre-wrap break-words px-1 py-1.5 text-base leading-relaxed';

  return (
    <div onPaste={e => {
      const foto = [...e.clipboardData.files].filter(f => f.type.startsWith('image/'));
      if (foto.length) { e.preventDefault(); sisipFoto(foto); }
    }}>
      <div role="toolbar" aria-label="Bentuk tulisan" className="tanpa-scrollbar sticky top-0 z-10 -mx-1 flex items-center gap-0.5 overflow-x-auto border-b border-bq-garis bg-bq-surface py-1.5">
        {alat.map(a => <TombolIkon key={a.label} ikon={a.ikon} label={a.label} varian="polos" ukuran="sm" className={a.className} onMouseDown={e => e.preventDefault()} onClick={a.jalankan} />)}
        <label className="tekan ml-1 inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm font-bold text-bq-biru hover:bg-slate-100 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-bq-biru dark:hover:bg-slate-800">
          <ImageSquare size={18} weight="bold" aria-hidden="true" />
          {mengunggah ? `Mengunggah ${mengunggah.ke} dari ${mengunggah.dari}…` : <><span className="sm:hidden">Foto</span><span className="hidden sm:inline">Sisipkan foto</span></>}
          <input type="file" accept="image/*" multiple className="sr-only" disabled={!!mengunggah} aria-label="Sisipkan foto"
            onChange={e => { const f = [...(e.target.files ?? [])]; e.target.value = ''; sisipFoto(f); }} />
        </label>
      </div>
      {galat && <p role="alert" className="mt-2 text-sm font-semibold text-rose-600 dark:text-rose-300">{galat}</p>}

      <div className="mt-2 space-y-3">
        {kotak.map((k, i) => (k.jenis === 'teks' ? (
          // Salinan tak terlihat menentukan tingginya, jadi kotaknya memanjang tanpa membuat halaman melompat.
          <div key={k.kunci} className="grid">
            <div aria-hidden="true" className={`invisible ${samaIsi} ${kotak.length > 1 ? 'min-h-12' : 'min-h-64'}`}>{`${k.isi}\n`}</div>
            <textarea ref={el => { if (el) teks.current.set(k.kunci, el); else teks.current.delete(k.kunci); }} data-kunci={k.kunci} value={k.isi}
              aria-label={i === 0 ? 'Isi kabar' : `Isi kabar, lanjutan ${i}`}
              placeholder={i === 0 ? 'Tulis ceritanya di sini. Enter dua kali untuk paragraf baru.' : 'Lanjutkan di sini'}
              onChange={e => ubah(k.kunci, { isi: e.target.value })}
              onSelect={e => { kursor.current = { kunci: k.kunci, mulai: e.currentTarget.selectionStart, akhir: e.currentTarget.selectionEnd }; }}
              onKeyDown={e => {
                const el = e.currentTarget;
                if (e.nativeEvent.isComposing) return;
                if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'b' || e.key === 'i')) { e.preventDefault(); terapkan(el, bungkus(pilihan(el), e.key === 'b' ? '*' : '_')); return; }
                const s = e.key === 'Enter' && !e.shiftKey ? enterDaftar(pilihan(el)) : null;
                if (s) { e.preventDefault(); terapkan(el, s); }
              }}
              className={`resize-none overflow-hidden rounded-xl bg-transparent text-bq-tinta placeholder:text-bq-redup/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru/40 ${samaIsi}`} />
          </div>
        ) : (
          <figure key={k.kunci} className="space-y-2 rounded-2xl border border-bq-garis p-2.5">
            <img src={urlGambar(k.path, 640)} alt="" className="max-h-80 w-full rounded-xl object-contain" style={{ aspectRatio: k.rasio }} />
            <div className="flex flex-wrap items-center justify-end gap-1 sm:flex-nowrap">
              <input className={kelasInput} value={k.keterangan} maxLength={200} onChange={e => ubah(k.kunci, { keterangan: e.target.value })} aria-label="Keterangan foto" placeholder="Keterangan foto: apa, di mana, kapan" />
              <TombolIkon ikon={ArrowUp} label="Naikkan foto" varian="polos" ukuran="sm" onClick={() => susunUlang(geserFoto(terbaru.current, i, -1))} />
              <TombolIkon ikon={ArrowDown} label="Turunkan foto" varian="polos" ukuran="sm" onClick={() => susunUlang(geserFoto(terbaru.current, i, 1))} />
              <TombolIkon ikon={Trash} label="Hapus foto" varian="polos" ukuran="sm" onClick={() => susunUlang(rapikanBagian(terbaru.current.filter(x => x.kunci !== k.kunci)))} />
            </div>
          </figure>
        )))}
      </div>

      <LembarBawah buka={!!tautan} onTutup={() => setTautan(null)} judul="Sisipkan tautan">
        <form onSubmit={pasangTautan} className="space-y-3">
          <label className="block space-y-1.5"><span className={kelasLabel}>Alamat</span>
            <input className={kelasInput} required inputMode="url" placeholder="https://…" value={tautan?.alamat ?? ''} onChange={e => setTautan(t => t && { ...t, alamat: e.target.value })} /></label>
          <label className="block space-y-1.5"><span className={kelasLabel}>Tulisan yang tampil (boleh kosong)</span>
            <input className={kelasInput} maxLength={300} value={tautan?.tulisan ?? ''} onChange={e => setTautan(t => t && { ...t, tulisan: e.target.value })} /></label>
          <TombolUtama type="submit" className="w-full">Sisipkan</TombolUtama>
        </form>
      </LembarBawah>
    </div>
  );
}
