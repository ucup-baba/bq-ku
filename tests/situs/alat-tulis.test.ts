import { describe, expect, it } from 'vitest';
import { awali, bungkus, enterDaftar, geserFoto, rapikanBagian, type Pilihan, type Sunting } from '@/lib/situs/alat-tulis';
import type { BagianEditor } from '@/lib/situs/tulisan';

/** `|` menandai kursor atau dua ujung pilihan. */
function baca(s: string): Pilihan {
  const a = s.indexOf('|'), b = s.lastIndexOf('|');
  return a === b ? { teks: s.replace('|', ''), mulai: a, akhir: a } : { teks: s.replace(/\|/g, ''), mulai: a, akhir: b - 1 };
}
function tulis(p: Pilihan, s: Sunting): string {
  const t = p.teks.slice(0, s.mulai) + s.ganti + p.teks.slice(s.akhir), [a, b] = s.pilih;
  return a === b ? `${t.slice(0, a)}|${t.slice(a)}` : `${t.slice(0, a)}|${t.slice(a, b)}|${t.slice(b)}`;
}
const jalankan = (s: string, f: (p: Pilihan) => Sunting) => { const p = baca(s); return tulis(p, f(p)); };

describe('bungkus', () => {
  const tebal = (s: string) => jalankan(s, p => bungkus(p, '*'));
  it('memberi dan melepas tanda pada pilihan', () => {
    expect(tebal('ini |kabar| baru')).toBe('ini *|kabar|* baru');
    expect(tebal('ini *|kabar|* baru')).toBe('ini |kabar| baru');
    expect(tebal('ini |*kabar*| baru')).toBe('ini |kabar| baru');
  });
  it('tanpa pilihan memakai kata di kursor, spasi di ujung pilihan dibuang', () => {
    expect(tebal('ini ka|bar baru')).toBe('ini *|kabar|* baru');
    expect(tebal('ini| kabar |baru')).toBe('ini *|kabar|* baru');
    expect(tebal('|')).toBe('*|*');
  });
  it('beberapa baris: tiap baris punya tandanya sendiri', () => {
    expect(tebal('|satu\n\ndua|')).toBe('|*satu*\n\n*dua*|');
  });
});

describe('awali', () => {
  it('memberi, melepas, dan mengganti awalan baris', () => {
    expect(jalankan('a\njud|ul\nb', p => awali(p, '## '))).toBe('a\n## judul|\nb');
    expect(jalankan('a\n## jud|ul\nb', p => awali(p, '## '))).toBe('a\njudul|\nb');
    expect(jalankan('## jud|ul', p => awali(p, '> '))).toBe('> judul|');
    expect(jalankan('|satu\ndua|', p => awali(p, '- '))).toBe('|- satu\n- dua|');
    expect(jalankan('|', p => awali(p, '- '))).toBe('- |');
  });
});

describe('enterDaftar', () => {
  const enter = (s: string) => { const p = baca(s), h = enterDaftar(p); return h && tulis(p, h); };
  it('melanjutkan daftar, mengakhirinya di butir kosong, dan tidak mengganggu baris biasa', () => {
    expect(enter('- tikar|')).toBe('- tikar\n- |');
    expect(enter('9. tikar|')).toBe('9. tikar\n10. |');
    expect(enter('- tikar\n- |')).toBe('- tikar\n|');
    expect(enter('tikar|')).toBeNull();
  });
});

describe('foto di editor', () => {
  const foto = (path: string): BagianEditor => ({ jenis: 'foto', path, rasio: 1.5, keterangan: '' });
  const teks = (isi: string): BagianEditor => ({ jenis: 'teks', isi });
  it('digeser per paragraf, bukan per kotak', () => {
    expect(geserFoto([teks('satu\n\ndua'), foto('a'), teks('tiga')], 1, -1)).toEqual([teks('satu'), foto('a'), teks('dua\n\ntiga')]);
    expect(geserFoto([teks('satu'), foto('a'), teks('')], 1, -1)).toEqual([teks(''), foto('a'), teks('satu')]);
  });
  it('dua foto bersebelahan bertukar tempat, di ujung tidak bergerak', () => {
    expect(geserFoto([teks('satu'), foto('a'), foto('b'), teks('')], 1, 1)).toEqual([teks('satu'), foto('b'), foto('a'), teks('')]);
    const awal = [teks(''), foto('a'), teks('')];
    expect(geserFoto(awal, 1, 1)).toBe(awal);
  });
  it('kotak tulisan bersebelahan digabung setelah foto di antaranya dihapus', () => {
    expect(rapikanBagian([teks('satu'), teks('dua')])).toEqual([teks('satu\n\ndua')]);
    expect(rapikanBagian([foto('a')])).toEqual([teks(''), foto('a'), teks('')]);
  });
});
