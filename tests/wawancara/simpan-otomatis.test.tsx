import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCatat } from '@/components/wawancara/useCatat';

const api = vi.hoisted(() => ({ kirim: vi.fn() }));
vi.mock('@/components/pendaftaran/kirim', () => ({ kirimApi: api.kirim }));

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, h: ReturnType<typeof useCatat>;
const Uji = () => { h = useCatat('s1'); return null; };
const ketik = (catatan: string) => act(async () => { h.catat({ kolom: 'catatan', kunci: 'hp', isi: { catatan } }, 700); });
const maju = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const terkirim = () => api.kirim.mock.calls.map(c => c[2].isi.catatan);

beforeEach(async () => {
  vi.useFakeTimers(); api.kirim.mockReset().mockResolvedValue({});
  root = createRoot(document.createElement('div'));
  await act(async () => root.render(<Uji />));
});
afterEach(async () => { await act(async () => root.unmount()); vi.useRealTimers(); });

describe('simpan otomatis wawancara', () => {
  it('ketikan beruntun dikirim sekali, isi terakhir', async () => {
    await ketik('a'); await maju(300); await ketik('ab'); await maju(699);
    expect(terkirim()).toEqual([]);
    await maju(1);
    expect(terkirim()).toEqual(['ab']);
    expect(h.status['catatan:hp']).toBe('tersimpan');
  });
  it('ketikan saat kiriman lama berjalan tetap menyusul, berurutan', async () => {
    let selesai!: () => void;
    api.kirim.mockReturnValueOnce(new Promise<void>(r => { selesai = r; }));
    await ketik('lama'); await maju(700); await ketik('baru'); await maju(700);
    expect(terkirim()).toEqual(['lama']);
    await act(async () => { selesai(); });
    expect(terkirim()).toEqual(['lama', 'baru']);
  });
  it('gagal ditandai, lalu dikirim lagi saat sinyal kembali', async () => {
    api.kirim.mockRejectedValueOnce(new Error('putus'));
    await ketik('a'); await maju(700);
    expect(h.status['catatan:hp']).toBe('gagal');
    await act(async () => { window.dispatchEvent(new Event('online')); });
    expect(h.status['catatan:hp']).toBe('tersimpan');
    expect(terkirim()).toEqual(['a', 'a']);
  });
  it('tuntaskan mengirim yang tertunda dan jujur bila gagal; pindah halaman juga mengirim', async () => {
    await ketik('a');
    let ok: boolean | undefined; await act(async () => { ok = await h.tuntaskan(); });
    expect([ok, terkirim()]).toEqual([true, ['a']]);
    api.kirim.mockRejectedValueOnce(new Error('putus'));
    await ketik('b'); await act(async () => { ok = await h.tuntaskan(); });
    expect(ok).toBe(false);
    await ketik('c'); await act(async () => root.unmount());
    expect(terkirim().at(-1)).toBe('c');
    root = createRoot(document.createElement('div'));
  });
});
