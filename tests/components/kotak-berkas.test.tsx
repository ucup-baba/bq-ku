import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('@/lib/supabase/client', () => ({ createBrowserSupabase: vi.fn() }));
import { DocumentUploadBox } from '@/components/forms/DocumentUploadBox';
import { Saklar } from '@/components/ui/Saklar';

const kk = { kategori: 'KARTU_KELUARGA', fileUrl: 'https://contoh.test/kk.pdf?token=1', nomorDokumen: '3404' };

describe('Kotak berkas santri', () => {
  it('tanpa nama santri: hanya memberi tahu langkah berikutnya', () => {
    const h = renderToStaticMarkup(<DocumentUploadBox />);
    expect(h).toContain('Isi nama santri di atas dulu.');
    expect(h).not.toContain('Pindai beberapa sekaligus');
  });
  it('membuka berkas wajib pertama yang belum ada', () => {
    const h = renderToStaticMarkup(<DocumentUploadBox targetNamaSantri="Zaki" uploadedDocuments={[kk]} />);
    expect(h).toMatch(/<b[^>]*>1 dari 4<\/b> berkas wajib sudah ada/);
    expect(h).toContain('Sudah ada, nomor 3404');
    expect(h).toMatch(/aria-expanded="true"(?:(?!<\/button>)[^])*KTP orang tua/);
    expect(h).toMatch(/aria-expanded="false"(?:(?!<\/button>)[^])*Kartu keluarga/);
  });
  it('input kamera selalu ada, supaya "Foto ulang" berfungsi pada berkas yang sudah terlampir', () => {
    const h = renderToStaticMarkup(<DocumentUploadBox targetNamaSantri="Zaki" uploadedDocuments={[kk]} />);
    expect(h).toContain('capture="environment"');
  });
});

describe('Saklar', () => {
  it('seluruh baris adalah satu tombol bernama', () => {
    expect(renderToStaticMarkup(<Saklar nyala onUbah={() => {}} label="Tandai terkirim otomatis" />))
      .toMatch(/^<button[^>]*role="switch"[^>]*aria-checked="true"[^>]*><span[^>]*>Tandai terkirim otomatis/);
  });
});
