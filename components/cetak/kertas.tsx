/** Unsur formulir kertas: hitam di atas putih, cukup lega untuk tulisan tangan. Ukuran memakai mm supaya sama di layar dan di kertas. */

export function Kepala({ judul, tahun, kanan }: { judul: string; tahun: string; kanan?: React.ReactNode }) {
  return (
    <header className="flex items-center gap-[4mm] border-b-2 border-black pb-[3mm]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" className="h-[14mm] w-[14mm] rounded-[3mm]" />
      <div className="min-w-0 flex-1">
        <h2 className="text-[15pt] font-extrabold leading-tight">{judul}</h2>
        <p className="text-[10pt]">Baitul Qowwam, tahun ajaran {tahun}</p>
      </div>
      {kanan}
    </header>
  );
}

export const Judul = ({ children }: { children: React.ReactNode }) => <h3 className="mt-[5mm] text-[12pt] font-extrabold">{children}</h3>;

const Label = ({ teks, ket }: { teks: string; ket?: string }) => (
  <span className="block text-[10pt] font-bold leading-tight">{teks}{ket && <span className="font-normal"> ({ket})</span>}</span>
);

/** Garis tulis. */
export function Garis({ label, ket, baris = 1, className = '', awalan }: { label?: string; ket?: string; baris?: number; className?: string; awalan?: string }) {
  return (
    <div className={`break-inside-avoid ${className}`}>
      {label && <Label teks={label} ket={ket} />}
      {Array.from({ length: baris }, (_, i) => <span key={i} className="flex h-[8mm] items-end border-b border-neutral-500 text-[10pt]">{i === 0 && awalan}</span>)}
    </div>
  );
}

/** Kotak per angka, dikelompokkan supaya mudah dihitung. */
export function KotakAngka({ label, ket, kelompok, className = '' }: { label: string; ket?: string; kelompok: number[]; className?: string }) {
  return (
    <div className={`break-inside-avoid ${className}`}>
      <Label teks={label} ket={ket} />
      <span className="mt-[1.5mm] flex gap-[2.5mm]">
        {kelompok.map((n, i) => <span key={i} className="flex">{Array.from({ length: n }, (_, j) => <span key={j} className="-ml-px h-[8mm] w-[6mm] border border-neutral-600 first:ml-0" />)}</span>)}
      </span>
    </div>
  );
}

export const Kotak = () => <span aria-hidden="true" className="mt-[0.3mm] inline-block h-[4mm] w-[4mm] shrink-0 border border-black" />;

/** Pilihan yang dicentang. */
export function Centang({ label, ket, opsi, className = '' }: { label?: string; ket?: string; opsi: { label: string; ket?: string }[]; className?: string }) {
  return (
    <div className={`break-inside-avoid ${className}`}>
      {label && <Label teks={label} ket={ket} />}
      <span className={`${label ? 'mt-[1.8mm]' : 'mt-[0.5mm]'} flex flex-wrap gap-x-[6mm] gap-y-[2mm] text-[10pt] leading-tight`}>
        {opsi.map(o => <span key={o.label} className="flex items-start gap-[2mm]"><Kotak /><span>{o.label}{o.ket && ` (${o.ket.toLowerCase()})`}</span></span>)}
      </span>
    </div>
  );
}

export function TandaTangan({ siapa }: { siapa: string[] }) {
  return (
    <div className="mt-[4mm] flex break-inside-avoid justify-end gap-[12mm] text-[10pt]">
      {siapa.map(s => (
        <div key={s} className="w-[60mm]">
          <p>{s}</p>
          <div className="h-[17mm] border-b border-neutral-500" />
          <p className="mt-[1mm]">Nama jelas dan tanggal</p>
        </div>
      ))}
    </div>
  );
}
