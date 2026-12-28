/** Bucket publik untuk semua foto dan film situs (migrasi 0021). */
export const BUCKET_SITUS = 'situs';

/** Tiap foto disimpan dalam tiga lebar; browser mengambil yang paling pas dengan layarnya. */
export const LEBAR_GAMBAR = [640, 1200, 1920] as const;

const dasar = () => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${BUCKET_SITUS}`;

export const berkasGambar = (path: string, lebar: number) => `${path}-${lebar}.webp`;
export const urlGambar = (path: string, lebar: number = 1200) => `${dasar()}/${berkasGambar(path, lebar)}`;
export const srcSetGambar = (path: string) => LEBAR_GAMBAR.map(l => `${urlGambar(path, l)} ${l}w`).join(', ');
/** Film disimpan apa adanya, jadi path-nya sudah lengkap dengan akhiran .mp4. */
export const urlFilm = (path: string) => `${dasar()}/${path}`;
