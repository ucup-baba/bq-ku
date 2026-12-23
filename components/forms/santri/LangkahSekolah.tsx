'use client';

import { BookOpen, GraduationCap, Plus, X } from '@phosphor-icons/react';
import { TombolLembut } from '@/components/ui/Tombol';
import { deriveEducationFromPreviousSchool, rapikanNamaTempat } from '@/lib/utils/formatters';
import { BagianForm, Kolom } from './bagian';
import type { SantriFormCtx } from './useSantriForm';

/** Langkah 4: pendidikan & isi CV. */
export function LangkahSekolah({ f }: { f: SantriFormCtx }) {
  const { formData, setFormData, ocrFilledFields, newSkillInput, setNewSkillInput, fieldErrors, handleAddSkill, handleRemoveSkill } = f;
  const alumni = formData.jenjang === 'ALUMNI';
  /** Asal sekolah menentukan jenjang berikutnya (mis. dari SD → SMP); kelas yang sudah diisi manual dibiarkan. */
  const ubahAsal = (val: string) => {
    const derived = deriveEducationFromPreviousSchool(val);
    setFormData(prev => (derived ? {
      ...prev,
      asalSekolahSebelumnya: val,
      jenjang: derived.jenjang,
      kelas: (prev.kelas === '7' || prev.kelas === '10' || prev.kelas.startsWith('Lulus') || !prev.kelas) ? derived.kelas : prev.kelas,
    } : { ...prev, asalSekolahSebelumnya: val }));
  };
  return (
    <div className="space-y-4">
      <BagianForm ikon={GraduationCap} judul="Sekolah" sub={alumni ? 'Alumni: isi tahun lulus dan kegiatan sekarang (kuliah, bekerja, atau khidmah).' : undefined}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kolom label="Jenjang" wajib dariBerkas={ocrFilledFields.jenjang} galat={fieldErrors.jenjang}>
            {p => (
              <select {...p} name="jenjang" value={formData.jenjang} onChange={e => setFormData({ ...formData, jenjang: e.target.value as typeof formData.jenjang })}>
                <option value="SMP">SMP</option>
                <option value="SMA">SMA</option>
                <option value="SMK">SMK</option>
                <option value="ALUMNI">Alumni (lulusan SMA/SMK)</option>
              </select>
            )}
          </Kolom>
          <Kolom label={alumni ? 'Tahun lulus' : 'Kelas'} wajib dariBerkas={ocrFilledFields.kelas} petunjuk={alumni ? 'Contoh: Lulus 2024' : 'Contoh: 7A atau 10 IPA'} galat={fieldErrors.kelas}>
            {p => <input {...p} name="kelas" type="text" required value={formData.kelas} onChange={e => setFormData({ ...formData, kelas: e.target.value })} />}
          </Kolom>
          <Kolom label={alumni ? 'Kegiatan sekarang' : 'Sekolah sekarang'} wajib dariBerkas={ocrFilledFields.sekolahSekarang} className="sm:col-span-2"
            petunjuk={alumni ? 'Contoh: Mahasiswa UNY' : 'Contoh: SMA Negeri 1 Tempel'} galat={fieldErrors.sekolahSekarang}>
            {p => <input {...p} name="sekolahSekarang" type="text" required value={formData.sekolahSekarang} onChange={e => setFormData({ ...formData, sekolahSekarang: e.target.value })}
              onBlur={() => setFormData(prev => ({ ...prev, sekolahSekarang: rapikanNamaTempat(prev.sekolahSekarang) }))} />}
          </Kolom>
          <Kolom label={alumni ? 'Lulusan dari' : 'Sekolah sebelumnya'} dariBerkas={ocrFilledFields.asalSekolahSebelumnya} className="sm:col-span-2 lg:col-span-4"
            petunjuk={alumni ? 'SMA atau SMK terakhir' : 'Contoh: SD Negeri 1 Sleman. Jenjang di atas menyesuaikan sendiri.'}>
            {p => <input {...p} type="text" value={formData.asalSekolahSebelumnya} onChange={e => ubahAsal(e.target.value)}
              onBlur={() => setFormData(prev => ({ ...prev, asalSekolahSebelumnya: rapikanNamaTempat(prev.asalSekolahSebelumnya) }))} />}
          </Kolom>
        </div>
      </BagianForm>

      <BagianForm ikon={BookOpen} judul="Isi CV santri" sub="Boleh dikosongkan. Yang diisi di sini tampil di halaman CV santri.">
        <Kolom label="Tentang santri" petunjuk="Minat belajar, cita-cita, atau kepribadiannya">
          {p => <textarea {...p} rows={3} value={formData.ringkasanTentang} onChange={e => setFormData({ ...formData, ringkasanTentang: e.target.value })} />}
        </Kolom>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Kolom label="Hafalan Al-Qur'an" petunjuk="Contoh: 5 juz (juz 26 sampai 30)">
            {p => <input {...p} type="text" value={formData.riwayatTahfidz} onChange={e => setFormData({ ...formData, riwayatTahfidz: e.target.value })} />}
          </Kolom>
          <div>
            <Kolom label="Keahlian & minat" petunjuk="Contoh: Desain grafis. Tekan Tambah untuk tiap keahlian.">
              {p => (
                <div className="flex gap-2">
                  <input {...p} type="text" value={newSkillInput} onChange={e => setNewSkillInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddSkill(); } }} className={`${p.className} min-w-0 flex-1`} />
                  <TombolLembut ikon={Plus} onClick={handleAddSkill}>Tambah</TombolLembut>
                </div>
              )}
            </Kolom>
            {formData.keahlian.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {formData.keahlian.map((skill: string, i: number) => (
                  <li key={i} className="inline-flex items-center rounded-full bg-emerald-50 pl-3 text-sm font-medium text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
                    {skill}
                    <button type="button" onClick={() => handleRemoveSkill(skill)} aria-label={`Hapus keahlian ${skill}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:text-rose-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru"><X size={14} weight="bold" aria-hidden="true" /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </BagianForm>
    </div>
  );
}
