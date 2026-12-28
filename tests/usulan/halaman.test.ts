// @vitest-environment node
import { statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GET } from '@/app/usulan-pendaftaran-bq/route';
import { isPublicPath } from '@/lib/auth/public-paths';

const buka = async (host: string) => (await GET(new Request('https://x.test/usulan-pendaftaran-bq', { headers: { host } }))).text();

describe('halaman usulan pendaftaran', () => {
  it('bisa dibuka tanpa masuk, tetapi tidak membuka alamat lain', () => {
    expect(isPublicPath('/usulan-pendaftaran-bq')).toBe(true);
    expect(isPublicPath('/usulan-pendaftaran-bqx')).toBe(false);
  });
  it('memberi alamat lengkap untuk pratinjau tautan', async () => {
    const html = await buka('contoh.test');
    expect(html).toContain('property="og:image" content="https://contoh.test/usulan-pendaftaran-bq.jpg"');
    expect(html).toContain('property="og:url" content="https://contoh.test/usulan-pendaftaran-bq"');
    expect(html).not.toContain('{{ASAL}}');
  });
  it('tidak menyalin host yang aneh ke halaman', async () => {
    expect(await buka('"><script>x')).not.toContain('"><script>x');
  });
  it('gambar pratinjaunya cukup kecil untuk WhatsApp', () => {
    expect(statSync('public/usulan-pendaftaran-bq.jpg').size).toBeLessThan(300_000);
  });
});
