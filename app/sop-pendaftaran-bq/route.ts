import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { env } from '@/lib/env';

/**
 * SOP penerimaan santri baru untuk pengurus dan petugas. Satu berkas HTML utuh supaya bisa juga
 * disimpan dan dibuka tanpa internet. Terbuka bagi siapa pun yang memegang tautannya, jadi
 * jangan menaruh data santri di dalamnya.
 *
 * WhatsApp hanya menampilkan gambar pratinjau dari alamat lengkap, karena itu {{ASAL}} diisi di sini.
 */
export async function GET(request: Request) {
  const host = request.headers.get('host') ?? '';
  const proto = request.headers.get('x-forwarded-proto') === 'http' ? 'http' : 'https';
  const asal = /^[a-z0-9.-]+(:\d+)?$/i.test(host) ? `${proto}://${host}` : env.APP_URL;
  const html = await readFile(path.join(process.cwd(), 'assets', 'sop', 'pendaftaran.html'), 'utf8');
  return new Response(html.replaceAll('{{ASAL}}', asal), {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Robots-Tag': 'noindex' },
  });
}
