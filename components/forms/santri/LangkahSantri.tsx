'use client';

import dynamic from 'next/dynamic';
import { Camera, CircleNotch, Crop, IdentificationCard, User } from '@phosphor-icons/react';
import { PilihTanggal } from '@/components/ui/PilihTanggal';
import { calculateAge, formatNikDisplay, cleanNumericInput, rapikanNamaTempat } from '@/lib/utils/formatters';
import type { KolomFoto } from '@/lib/santri/foto';
import { BagianForm, Kolom, TombolPilih } from './bagian';
import type { SantriFormCtx } from './useSantriForm';

// Pemotong foto (react-easy-crop) hanya dimuat saat jendela Atur Foto dibuka.
const AturFoto = dynamic(() => import('../AturFoto').then((m) => m.AturFoto), { ssr: false });

/** Langkah 2: foto formal & santai, data kependudukan. */
export function LangkahSantri({ f }: { f: SantriFormCtx }) {
  const { formData, setFormData, ocrFilledFields, fieldErrors, setGenderTheme, aturFoto, galatFoto, tutupAturFoto, pakaiFoto } = f;
  const usia = calculateAge(formData.tanggalLahir);
  return (
    <div className="space-y-4">
      <div id="santri-form-section" className="scroll-mt-6">
        <BagianForm ikon={Camera} judul="Foto santri" sub="Pas foto dipakai untuk rapor dan ijazah. Foto santai tampil di CV santri.">
          <div className="grid grid-cols-2 gap-3 sm:gap-6">
            <KotakFoto f={f} kolom="fotoFormalUrl" label="Pas foto (3x4)" keterangan="Latar merah atau biru, pakaian rapi" rasio="aspect-[3/4]" />
            <KotakFoto f={f} kolom="fotoProfilUrl" label="Foto santai" keterangan="Bebas, wajah terlihat jelas" rasio="aspect-[4/5]" />
          </div>
          {galatFoto && <p role="alert" className="text-center text-sm font-semibold text-rose-600 dark:text-rose-400">{galatFoto}</p>}
          {aturFoto && <AturFoto src={aturFoto.src} kolom={aturFoto.kolom} onBatal={tutupAturFoto} onPakai={pakaiFoto} />}
        </BagianForm>
      </div>

      <BagianForm ikon={IdentificationCard} judul="Data diri" sub={formData.namaLengkap ? `Untuk ${formData.namaLengkap}` : undefined}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Kolom label="NIK santri" wajib dariBerkas={ocrFilledFields.nik} petunjuk="16 angka, ada di kartu keluarga" galat={fieldErrors.nik}>
            {p => <input {...p} name="nik" type="text" inputMode="numeric" required maxLength={19} value={formatNikDisplay(formData.nik)}
              onChange={e => setFormData({ ...formData, nik: cleanNumericInput(e.target.value, 16) })} className={`${p.className} tabular-nums tracking-wide`} />}
          </Kolom>
          <Kolom label="Nomor kartu keluarga" dariBerkas={ocrFilledFields.noKk} petunjuk="16 angka" galat={fieldErrors.noKk}>
            {p => <input {...p} name="noKk" type="text" inputMode="numeric" maxLength={19} value={formatNikDisplay(formData.noKk)}
              onChange={e => setFormData({ ...formData, noKk: cleanNumericInput(e.target.value, 16) })} className={`${p.className} tabular-nums tracking-wide`} />}
          </Kolom>
          <Kolom label="NISN" dariBerkas={ocrFilledFields.nisn} petunjuk="10 angka, ada di rapor atau ijazah" galat={fieldErrors.nisn}>
            {p => <input {...p} name="nisn" type="text" inputMode="numeric" maxLength={10} value={formData.nisn}
              onChange={e => setFormData({ ...formData, nisn: cleanNumericInput(e.target.value, 10) })} className={`${p.className} tabular-nums tracking-wide`} />}
          </Kolom>
          <Kolom label="Tempat lahir" wajib dariBerkas={ocrFilledFields.tempatLahir} galat={fieldErrors.tempatLahir}>
            {p => <input {...p} name="tempatLahir" type="text" required value={formData.tempatLahir}
              onChange={e => setFormData({ ...formData, tempatLahir: e.target.value })}
              onBlur={() => setFormData(prev => ({ ...prev, tempatLahir: rapikanNamaTempat(prev.tempatLahir) }))} />}
          </Kolom>
          <Kolom label="Tanggal lahir" wajib grup dariBerkas={ocrFilledFields.tanggalLahir} petunjuk={usia ? `Usia ${usia.text}` : undefined} galat={fieldErrors.tanggalLahir}>
            {p => <PilihTanggal nama="tanggalLahir" label="Tanggal lahir" nilai={formData.tanggalLahir} galat={!!fieldErrors.tanggalLahir} idKeterangan={p['aria-describedby']}
              onUbah={v => setFormData(prev => ({ ...prev, tanggalLahir: v }))} />}
          </Kolom>
          <Kolom label="Jenis kelamin" wajib grup dariBerkas={ocrFilledFields.jenisKelamin} galat={fieldErrors.jenisKelamin}>
            {() => (
              <div className="grid grid-cols-2 gap-2 focus:outline-none" role="group" aria-label="Jenis kelamin" tabIndex={-1} data-name="jenisKelamin">
                {([['IKHWAN', 'Ikhwan (putra)'], ['AKHWAT', 'Akhwat (putri)']] as const).map(([id, label]) => (
                  <TombolPilih key={id} aktif={formData.jenisKelamin === id} label={label}
                    onPilih={() => { setFormData({ ...formData, jenisKelamin: id }); setGenderTheme(id); }} />
                ))}
              </div>
            )}
          </Kolom>
        </div>
      </BagianForm>
    </div>
  );
}

/** Satu kotak foto: pratinjau berasio sama dengan bingkai hasil potongan, tombol pilih & atur ulang. */
function KotakFoto({ f, kolom, label, keterangan, rasio }: { f: SantriFormCtx; kolom: KolomFoto; label: string; keterangan: string; rasio: string }) {
  const url = f.formData[kolom];
  const mengunggah = f.fotoMengunggah === kolom;
  const tombol = 'tekan inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-bq-garis bg-bq-surface px-3 text-xs font-bold text-bq-tinta cursor-pointer hover:border-bq-biru has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-bq-biru focus:outline-none focus-visible:ring-2 focus-visible:ring-bq-biru';
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-bq-garis bg-bq-bg p-3 text-center sm:flex-row sm:gap-4 sm:p-4 sm:text-left">
      <div className={`relative flex w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-bq-garis bg-slate-200 dark:bg-slate-700 sm:w-24 ${rasio}`}>
        {url ? <img src={url} alt={label} className="h-full w-full object-cover" /> : <User size={36} className="text-slate-500 dark:text-slate-300" aria-hidden="true" />}
        {mengunggah && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-slate-900/60 text-white" role="status">
            <CircleNotch size={22} className="animate-spin" aria-hidden />
            <span className="text-xs font-semibold">Mengunggah…</span>
          </div>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-bold text-bq-tinta">{label}</p>
        <p className="mb-2 text-xs text-bq-redup">{keterangan}</p>
        <div className="flex flex-wrap justify-center gap-1.5 sm:justify-start">
          <label className={`${tombol} ${mengunggah ? 'pointer-events-none opacity-50' : ''}`}>
            <Camera size={16} aria-hidden /> {url ? 'Ganti' : 'Pilih foto'}
            <input type="file" accept="image/*" className="sr-only" disabled={mengunggah} aria-label={`${url ? 'Ganti' : 'Pilih'} ${label.toLowerCase()}`} onChange={(e) => f.handlePhotoUpload(e, kolom)} />
          </label>
          {url && !mengunggah && (
            <button type="button" className={tombol} onClick={() => f.bukaAturUlangFoto(kolom)}><Crop size={16} aria-hidden /> Atur ulang</button>
          )}
        </div>
      </div>
    </div>
  );
}
