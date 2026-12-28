/** Id video dari alamat YouTube (watch, youtu.be, live, shorts, embed). Null bila bukan alamat video YouTube. */
export function idYoutube(alamat: string): string | null {
  let url: URL;
  try { url = new URL(alamat.trim()); } catch { return null; }
  const host = url.hostname.replace(/^(www|m)\./, '');
  const id = host === 'youtu.be' ? url.pathname.slice(1).split('/')[0]
    : host === 'youtube.com' || host === 'youtube-nocookie.com'
      ? url.searchParams.get('v') ?? /^\/(?:live|shorts|embed)\/([^/]+)/.exec(url.pathname)?.[1]
      : null;
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}
export const alamatYoutube = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const gambarYoutube = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
