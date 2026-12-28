/** 6281234567890 → 0812-3456-7890 */
export const nomorTampil = (wa: string): string =>
  wa.replace(/^62/, '0').replace(/^(\d{4})(\d{3,4})(\d+)$/, '$1-$2-$3');

/** Tautan WhatsApp dengan pesan siap kirim. Tanpa nomor, pengirimnya memilih sendiri mau dikirim ke siapa. */
export const pesanWa = (teks: string, ke = ''): string => `https://wa.me/${ke}${teks ? `?text=${encodeURIComponent(teks)}` : ''}`;

/** WhatsApp dengan pesan yang tinggal dilengkapi, untuk yang mau bikin acara bareng santri. */
export const pesanAcara = (wa: string): string => pesanWa([
  "Assalamu'alaikum BQ, kami mau bikin acara untuk santri.", '',
  'Dari: ', 'Acaranya: ', 'Rencana tanggal: ', 'Yang datang kira-kira: ',
].join('\n'), wa);
