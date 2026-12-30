import { labelJam, nomorUndangan, type Undangan } from '@/lib/surat/undangan';
import { labelHariTanggal, labelTanggal } from '@/lib/surat/tanggal-undangan';

/** Satu surat undangan berkop. `umum` = ditujukan ke semua wali tanpa menyebut nama santri. */
export function SuratUndangan({ u, nama, umum = false, ttd = null }: { u: Undangan; ttd?: string | null; nama: string | null; umum?: boolean }) {
  const belum = (teks: string) => teks || <span className="text-neutral-400">........................</span>;
  return (
    <article className="text-[11.5pt] leading-[1.5]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/kop-surat.webp" alt="Pondok Pesantren Baitul Qowwam" className="block w-full" />
      <div className="mt-[7mm] flex items-start justify-between gap-[6mm]">
        <dl className="grid grid-cols-[16mm_auto]">
          <dt>Nomor</dt><dd>: {nomorUndangan(u)}</dd>
          <dt>Hal</dt><dd>: <strong>Undangan</strong></dd>
        </dl>
        <p className="shrink-0">Tempel, {belum(labelTanggal(u.tanggalSurat))}</p>
      </div>
      <p className="mt-[7mm]">Kepada Yth.<br />{umum ? <strong>Bapak/Ibu Wali Santri Baitul Qowwam</strong> : <>Bapak/Ibu wali dari ananda {nama ? <strong>{nama}</strong> : '........................................................'}</>}<br />di Tempat</p>
      <p className="mt-[7mm]">Assalamu’alaikum Wr. Wb.</p>
      <p className="mt-[3mm] whitespace-pre-line text-justify">{u.pembuka.trim()}</p>
      <div className="mt-[5mm] text-center font-bold">
        <h2 className="text-balance text-[14pt] leading-tight">{belum(u.acara.trim())}</h2>
        {u.keterangan.trim() && <p>{u.keterangan.trim()}</p>}
      </div>
      <dl className="ml-[12mm] mt-[4mm] grid grid-cols-[34mm_auto] gap-y-[1mm]">
        {([['Hari, tanggal', labelHariTanggal(u.tanggal)], ['Waktu', labelJam(u.jam)], ['Tempat', u.tempat.trim()]] as const).map(([l, v]) => (
          <div key={l} className="contents"><dt>{l}</dt><dd className="flex gap-[2mm]">: <strong>{belum(v)}</strong></dd></div>
        ))}
      </dl>
      {u.catatan.trim() && <p className="mt-[5mm] whitespace-pre-line text-justify">{u.catatan.trim()}</p>}
      <p className="mt-[3mm] text-justify">Demikian undangan ini kami sampaikan. Atas perhatian dan kehadiran Bapak/Ibu, kami ucapkan terima kasih.</p>
      <p className="mt-[3mm]">Wassalamu’alaikum Wr. Wb.</p>
      <div className="ml-auto mt-[7mm] w-[70mm] break-inside-avoid text-center">
        <p>{u.jabatan.trim()}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {ttd ? <img src={ttd} alt="" className="mx-auto my-[1mm] h-[24mm] w-auto" /> : <div className="h-[22mm]" />}
        <p>{u.nama.trim() ? <strong>{u.nama.trim()}</strong> : '( ........................................ )'}</p>
      </div>
    </article>
  );
}
