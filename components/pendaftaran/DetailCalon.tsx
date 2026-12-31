import { PencilSimple } from '@phosphor-icons/react/dist/ssr';
import { kelasKartu } from '@/components/ui/Kartu';
import { KepalaHalaman } from '@/components/ui/KepalaHalaman';
import { TombolIkon } from '@/components/ui/Tombol';
import type { Santri } from '@/lib/db/santri-repo';
import { tahunAjaran, type StatusPendaftaran } from '@/lib/pendaftaran/status';
import { calculateAge, formatDateIndonesian, formatNikDisplay } from '@/lib/utils/formatters';
import { nomorWali } from '@/lib/santri/pengingat';
import { IzinPublikasi } from '@/components/santri/IzinPublikasi';
import { PanelWawancara, type RingkasPanel } from '@/components/wawancara/PanelWawancara';
import { HapusCalon } from './HapusCalon';
import { LencanaStatus } from './LencanaStatus';
import { PanelKeputusan } from './PanelKeputusan';
import { PeriksaBerkas } from './PeriksaBerkas';

const KEADAAN: Record<string, string> = { REGULER: 'Orang tua lengkap', YATIM: 'Yatim', PIATU: 'Piatu', YATIM_PIATU: 'Yatim piatu', DHUAFA: 'Dhuafa' };

function Rincian({ judul, isi, awal }: { judul: string; isi: [string, React.ReactNode][]; awal?: React.ReactNode }) {
  return (
    <section className={kelasKartu('biasa', 'p-4 sm:p-5')}>
      <h2 className="text-base font-extrabold">{judul}</h2>
      <div className="mt-3 flex flex-col gap-5 sm:flex-row">
        {awal}
        <dl className="grid flex-1 gap-x-6 gap-y-3 sm:grid-cols-2">
          {isi.map(([label, nilai]) => (
            <div key={label} className="min-w-0"><dt className="text-xs text-bq-redup">{label}</dt><dd className="break-words text-sm font-semibold">{nilai || <span className="font-normal text-bq-redup">Tidak diisi</span>}</dd></div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** Satu pendaftar: berkas & biodata untuk diperiksa, keputusan di samping. */
export function DetailCalon({ santri, bolehHapus, wawancara, timLain, daftarUlang }: { santri: Santri; bolehHapus: boolean; timLain: Record<'pengurus' | 'petugas', string[]>; daftarUlang: string | null; /** undefined = migrasi wawancara belum dijalankan. */ wawancara?: RingkasPanel | null }) {
  const wa = nomorWali(santri.kontakWali);
  const usia = calculateAge(santri.tanggalLahir);
  return (
    <div className="space-y-4">
      <KepalaHalaman judul={santri.namaLengkap} subTampilDiHp sub={santri.nomorPendaftaran ?? undefined}
        kembali={{ href: '/pendaftaran', label: 'Kembali ke pendaftaran' }}
        aksi={<><LencanaStatus status={(santri.statusPendaftaran ?? 'CALON') as StatusPendaftaran} /><TombolIkon href={`/santri/${santri.id}/edit`} ikon={PencilSimple} label="Ubah biodata" /></>} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6">
        <aside className="tanpa-scrollbar space-y-4 lg:sticky lg:top-6 lg:order-2 lg:-mx-4 lg:max-h-[calc(100dvh-1.5rem)] lg:overflow-y-auto lg:px-4 lg:pb-6">
          {wawancara !== undefined && <PanelWawancara santriId={santri.id} nama={santri.namaLengkap} nomor={santri.nomorPendaftaran ?? ''} wa={wa} w={wawancara} masihCalon={(santri.statusPendaftaran ?? 'CALON') === 'CALON'} timLain={timLain} />}
          <PanelKeputusan santri={santri} daftarUlang={daftarUlang} />
        </aside>
        <div className="min-w-0 space-y-4">
          <PeriksaBerkas santriId={santri.id} nama={santri.namaLengkap} docs={santri.documents ?? []} />
          <Rincian judul="Calon santri"
            awal={santri.fotoFormalUrl
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={santri.fotoFormalUrl} alt={`Pas foto ${santri.namaLengkap}`} className="aspect-[3/4] w-28 shrink-0 self-start rounded-xl border border-bq-garis object-cover" /> : null}
            isi={[
              ['Nama panggilan', santri.namaPanggilan], ['Jenis kelamin', santri.jenisKelamin === 'IKHWAN' ? 'Laki-laki' : 'Perempuan'],
              ['Tempat lahir', santri.tempatLahir], ['Tanggal lahir', `${formatDateIndonesian(santri.tanggalLahir)}${usia ? ` (${usia.text})` : ''}`],
              ['NIK', formatNikDisplay(santri.nik)], ['NISN', santri.nisn],
            ]} />
          <Rincian judul="Keluarga" isi={[
            ['Keadaan orang tua', KEADAAN[santri.statusSosial ?? 'REGULER']], ['Nomor KK', santri.noKk ? formatNikDisplay(santri.noKk) : null],
            ['Nama ayah', santri.namaAyah], ['Nama ibu', santri.namaIbu], ['Pekerjaan', santri.pekerjaanOrtu],
            ['WhatsApp wali', wa ? <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="text-bq-biru underline">+{wa}</a> : null],
            ['Alamat', santri.alamat],
          ]} />
          <Rincian judul="Sekolah" isi={[
            ['Tujuan', `${santri.jenjang} kelas ${santri.kelas}`], ['Tahun ajaran', santri.tahunMasuk ? tahunAjaran(santri.tahunMasuk) : null],
            ['Sekolah asal', santri.asalSekolahSebelumnya], ['Sekolah tujuan', santri.sekolahSekarang], ['Hafalan', santri.riwayatTahfidz],
          ]} />
          <IzinPublikasi santri={santri} />
          {bolehHapus && santri.statusPendaftaran !== 'DITERIMA' && <HapusCalon id={santri.id} nama={santri.namaLengkap} nomor={santri.nomorPendaftaran ?? ''} />}
        </div>
      </div>
    </div>
  );
}
