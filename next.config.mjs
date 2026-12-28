/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ['*.trycloudflare.com', 'localhost:3001', 'localhost:3000', 'perpus.localhost', 'situs.localhost'],
  experimental: { globalNotFound: true },
  async redirects() {
    // Halaman Akun per ruangan sudah digabung; tautan & pintasan lama tetap berfungsi.
    return ['donatur', 'lembaga', 'perpus'].map(r => ({ source: `/${r}/akun`, destination: '/akun', permanent: false }));
  },
  async headers() {
    return [
      {
        // Service worker selalu dicek ulang agar versi baru langsung terdeteksi.
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
        ],
      },
    ];
  },
};

export default nextConfig;
