'use client';

import { Users, WhatsappLogo } from '@phosphor-icons/react';
import { cleanNumericInput, rapikanNamaOrang } from '@/lib/utils/formatters';
import { BagianForm, Kolom, TombolPilih } from './bagian';
import type { SantriFormCtx } from './useSantriForm';

const KEADAAN = [
  { id: 'REGULER', label: 'Reguler', ket: 'Orang tua lengkap' },
  { id: 'YATIM', label: 'Yatim', ket: 'Ayah telah wafat' },
  { id: 'PIATU', label: 'Piatu', ket: 'Ibu telah wafat' },
  { id: 'YATIM_PIATU', label: 'Yatim piatu', ket: 'Ayah dan ibu wafat' },
  { id: 'DHUAFA', label: 'Dhuafa', ket: 'Keluarga kurang mampu' },
] as const;

/** Langkah 3: orang tua, wali & domisili. */
export function LangkahKeluarga({ f }: { f: SantriFormCtx }) {
  const { formData, setFormData, ocrFilledFields, fieldErrors } = f;
  const pilihKeadaan = (id: string) => {
    let { namaAyah, namaIbu } = formData;
    if (id === 'YATIM' && namaAyah && !namaAyah.includes('(Alm')) namaAyah = `${namaAyah} (Alm.)`;
    if (id === 'PIATU' && namaIbu && !namaIbu.includes('(Almh')) namaIbu = `${namaIbu} (Almh.)`;
    setFormData({ ...formData, statusSosial: id as typeof formData.statusSosial, namaAyah, namaIbu });
  };
  return (
    <BagianForm ikon={Users} judul="Orang tua & tempat tinggal">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Kolom label="Keadaan orang tua" grup dariBerkas={ocrFilledFields.statusSosial && formData.statusSosial !== 'REGULER'} className="sm:col-span-2 lg:col-span-3">
          {() => (
            <div role="group" aria-label="Keadaan orang tua" className="grid grid-cols-2 gap-2 lg:grid-cols-5">
              {KEADAAN.map(k => <TombolPilih key={k.id} aktif={formData.statusSosial === k.id} label={k.label} ket={k.ket} onPilih={() => pilihKeadaan(k.id)} />)}
            </div>
          )}
        </Kolom>
        <Kolom label="Nama ayah" dariBerkas={ocrFilledFields.namaAyah}>
          {p => <input {...p} type="text" value={formData.namaAyah} onChange={e => setFormData({ ...formData, namaAyah: e.target.value })}
            onBlur={() => setFormData(prev => ({ ...prev, namaAyah: rapikanNamaOrang(prev.namaAyah) }))} />}
        </Kolom>
        <Kolom label="Nama ibu" dariBerkas={ocrFilledFields.namaIbu}>
          {p => <input {...p} type="text" value={formData.namaIbu} onChange={e => setFormData({ ...formData, namaIbu: e.target.value })}
            onBlur={() => setFormData(prev => ({ ...prev, namaIbu: rapikanNamaOrang(prev.namaIbu) }))} />}
        </Kolom>
        <Kolom label="Pekerjaan orang tua">
          {p => <input {...p} type="text" value={formData.pekerjaanOrtu} onChange={e => setFormData({ ...formData, pekerjaanOrtu: e.target.value })} />}
        </Kolom>
        <Kolom label="WhatsApp wali" petunjuk="Contoh: 08123456789" galat={fieldErrors.kontakWali}
          kanan={formData.kontakWali && (
            <a href={`https://wa.me/${formData.kontakWali.replace(/\D/g, '').replace(/^0/, '62')}`} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-bq-hijau hover:underline">
              <WhatsappLogo size={14} weight="fill" aria-hidden="true" /> Coba kirim pesan
            </a>
          )}>
          {p => <input {...p} name="kontakWali" type="tel" inputMode="tel" value={formData.kontakWali}
            onChange={e => setFormData({ ...formData, kontakWali: cleanNumericInput(e.target.value, 16) })} />}
        </Kolom>
        <Kolom label="Alamat rumah" dariBerkas={ocrFilledFields.alamat} petunjuk="Jalan, RT/RW, desa, kecamatan, kota" className="lg:col-span-2">
          {p => <input {...p} type="text" value={formData.alamat} onChange={e => setFormData({ ...formData, alamat: e.target.value })} />}
        </Kolom>
      </div>
    </BagianForm>
  );
}
