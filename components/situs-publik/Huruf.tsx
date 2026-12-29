import Link from 'next/link';

/** "Bisa jadi" dengan titik berwarna. Hurufnya memakai ı dan ȷ tanpa titik; pembaca layar memakai aria-label judulnya. */
export function BisaJadi() {
  return (
    <>
      <span className="b1">B<span className="s-i">ı<b className="s-tt s-t1" /></span>sa</span><span className="sela"> </span>
      <span className="b2"><span className="s-i s-j" data-bagian="huruf-j">ȷ<b className="s-tt s-t2" data-bagian="titik" /></span>ad<span className="s-i">ı<b className="s-tt s-t3" /></span></span>
    </>
  );
}

export function Merek() {
  return (
    <Link className="s-merek" href="/" data-bagian="merek">
      <img src="/icons/logo-situs.webp" alt="" width={48} height={48} />
      <span>Baitul Qowwam</span>
    </Link>
  );
}
