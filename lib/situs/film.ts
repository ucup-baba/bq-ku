/** Batas bucket `situs` (migrasi 0021). Film pembuka tanpa suara dan pendek, jadi 15 MB sudah longgar. */
export const MAKS_FILM = 15 * 1024 * 1024;

/** MP4 selalu menyebut "ftyp" di byte ke-4 sampai ke-7. */
export const iniMp4 = (awal: Uint8Array): boolean => String.fromCharCode(...awal.slice(4, 8)) === 'ftyp';
