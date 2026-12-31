// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GET } from '@/app/sop-pendaftaran-bq/route';
import { GET as usulan } from '@/app/usulan-pendaftaran-bq/route';
import { SPP, UANG_MASUK } from '@/lib/wawancara/biaya';
import { isPublicPath } from '@/lib/auth/public-paths';

const buka = async (host: string) => (await GET(new Request('https://x.test/sop-pendaftaran-bq', { headers: { host } }))).text();

describe('halaman SOP pendaftaran', () => {
  it('bisa dibuka tanpa masuk, tetapi tidak membuka alamat lain', () => {
    expect(isPublicPath('/sop-pendaftaran-bq')).toBe(true);
    expect(isPublicPath('/sop-pendaftaran-bqx')).toBe(false);
  });
  it('memberi alamat lengkap untuk pratinjau tautan', async () => {
    const html = await buka('contoh.test');
    expect(html).toContain('property="og:image" content="https://contoh.test/sop-pendaftaran-bq.jpg"');
    expect(html).toContain('property="og:url" content="https://contoh.test/sop-pendaftaran-bq"');
    expect(html).not.toContain('{{ASAL}}');
  });
  it('tidak menyalin host yang aneh ke halaman', async () => {
    expect(await buka('"><script>x')).not.toContain('"><script>x');
  });
  it('tautan usulan yang lama membuka SOP', () => {
    expect(isPublicPath('/usulan-pendaftaran-bq')).toBe(true);
    const r = usulan();
    expect([r.status, r.headers.get('location')]).toEqual([308, '/sop-pendaftaran-bq']);
  });
  it('biaya penuhnya sama dengan yang ada di formulir', () => {
    const html = readFileSync('assets/sop/pendaftaran.html', 'utf8');
    for (const n of [UANG_MASUK, SPP]) expect(html).toContain(`Rp${n.toLocaleString('id-ID')}`);
  });
  it('nama tombol di panduan petugas sama dengan yang ada di aplikasi', () => {
    const html = readFileSync('assets/sop/pendaftaran.html', 'utf8');
    const isi = html.slice(html.indexOf('const D=['), html.indexOf('const tombol='));
    const nama = [...new Set([...isi.matchAll(/\[([A-Z][^\]'"]+)\]/g)].map(m => m[1]))];
    const aplikasi = ['components/pendaftaran', 'components/wawancara', 'components/cetak']
      .flatMap(d => readdirSync(d).map(f => readFileSync(`${d}/${f}`, 'utf8'))).join('\n');
    expect(nama.length).toBeGreaterThan(15);
    expect(nama.filter(n => !aplikasi.includes(n))).toEqual([]);
  });
  it('gambar pratinjaunya cukup kecil untuk WhatsApp', () => {
    expect(statSync('public/sop-pendaftaran-bq.jpg').size).toBeLessThan(300_000);
  });
});
