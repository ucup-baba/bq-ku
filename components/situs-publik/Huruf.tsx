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
      <svg viewBox="150 90 212 332" width="19" height="30" aria-hidden="true" fill="currentColor">
        <path fillRule="evenodd" d="M248 95L155 148V362L248 417V250L219 229 248 207ZM217 143V204L187 221V161ZM187 252H200L217 264V364L187 346Z" />
        <path d="M263 95L357 149V362L340 372 304 343 325 331V160L294 143V358L285 387 265 373ZM294 358L352 405 331 417 285 387Z" />
      </svg>
      <span>Baitul Qowwam</span>
    </Link>
  );
}
