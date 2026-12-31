import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import config from '../../tailwind.config';

const css = readFileSync('app/globals.css', 'utf8');
const TOKEN = ['bg', 'surface', 'garis', 'tinta', 'redup', 'hijau', 'biru', 'jingga'];

describe('token desain', () => {
  it('setiap token didefinisikan', () => {
    for (const t of TOKEN) expect(css).toContain(`--bq-${t}:`);
  });
  it('tampilan selalu terang, juga saat perangkat bermode gelap', () => {
    expect(css).toContain('color-scheme: only light;');
    for (const f of ['app/globals.css', 'components/theme/ThemeProvider.tsx', 'assets/sop/pendaftaran.html', 'public/offline.html']) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/prefers-color-scheme|light-dark\(|color-scheme: ?dark|add\('dark'\)/);
    }
  });
  it('Tailwind memetakan warna bq ke CSS variable', () => {
    const warna = (config.theme?.extend?.colors as Record<string, Record<string, string>>).bq;
    for (const t of TOKEN) expect(warna[t]).toBe(`rgb(var(--bq-${t}) / <alpha-value>)`);
  });
  it('ada penonaktifan animasi untuk prefers-reduced-motion', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
