import type { ReactNode } from 'react';
import { Merek } from './Huruf';

/** Bagian atas halaman selain beranda: merek, judul besar, lalu pengantar singkat. */
export function KepalaSitus({ judul, label, children }: { judul: ReactNode; label?: string; children?: ReactNode }) {
  return (
    <header className="s-kepala">
      <Merek />
      <h1 className="s-tebal" aria-label={label}>{label ? <span aria-hidden="true">{judul}</span> : judul}</h1>
      {children && <div className="s-pengantar">{children}</div>}
    </header>
  );
}
