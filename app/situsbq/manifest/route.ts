import { NextResponse } from 'next/server';

/** `app/manifest.ts` tertaut di semua situs; proxy mengarahkan milik host situs ke sini supaya tidak memasang aplikasi dasbor. */
export function GET() {
  return new NextResponse(JSON.stringify({
    name: 'Baitul Qowwam',
    short_name: 'Baitul Qowwam',
    lang: 'id',
    start_url: '/',
    scope: '/',
    display: 'browser',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [{ src: '/icons/situs.svg', sizes: 'any', type: 'image/svg+xml' }],
  }), { headers: { 'Content-Type': 'application/manifest+json' } });
}
