import { BERKAS_DAFTAR } from '@/lib/pendaftaran/berkas';
import { IZIN, JENJANG, KEADAAN, KELAMIN, kelasUntuk, KET_IZIN, PERNYATAAN, TANYA_IZIN } from '@/lib/pendaftaran/pilihan';
import { cariPertanyaan, labelUmum, LANGKAH, pemicuKolom, type Bagian, type Kolom, type Pertanyaan } from '@/lib/wawancara/pertanyaan';
import { NAMA_KELOMPOK, pisahTatib, type Tatib } from '@/lib/wawancara/tatib';
import { Centang, Garis, Judul, Kepala, Kotak, KotakAngka, TandaTangan } from './kertas';

export type Pengembalian = { tempat: string; batas: string };
/** 6281234567890 → 0812-3456-7890. */
const nomorLokal = (wa: string) => wa.replace(/^62/, '0').replace(/(\d{4})(?=\d)/g, '$1-');

/**
 * Formulir pendaftaran, tepat satu lembar bolak-balik. Urutannya sama dengan formulir online supaya mudah disalin.
 * Tanda terima disobek dari kaki halaman kedua, jadi kaki halaman pertama di baliknya harus tetap kosong.
 */
export function KertasPendaftaran({ tahun, kontakWa, kembali }: { tahun: string; kontakWa: string | null; kembali: Pengembalian }) {
  const berkas = (wajib: boolean) => BERKAS_DAFTAR.filter(b => b.wajib === wajib).map(b => ({ label: b.label }));
  return (
    <>
      <section>
        <Kepala judul="Formulir pendaftaran santri baru" tahun={tahun}
          kanan={<div className="w-[48mm] border border-neutral-600 p-[2mm] text-[9pt]">Diisi panitia<br />Nomor pendaftaran<div className="h-[7mm]" /></div>} />
        <p className="mt-[3mm] text-[10pt]">Isi dengan pulpen dan huruf cetak. Kalau bingung, kosongkan dulu lalu tanyakan ke panitia{kontakWa ? ` di ${nomorLokal(kontakWa)}` : ''}.</p>

        <Judul>1. Calon santri</Judul>
        <div className="mt-[2.5mm] grid grid-cols-2 gap-x-[8mm] gap-y-[3.5mm]">
          <Garis label="Nama lengkap calon santri" ket="sesuai akta kelahiran" className="col-span-2" />
          <Garis label="Nama panggilan" ket="boleh kosong" />
          <Centang label="Jenis kelamin" opsi={KELAMIN} />
          <div className="col-span-2 flex justify-between">
            <KotakAngka label="NIK" ket="16 angka, ada di kartu keluarga" kelompok={[4, 4, 4, 4]} />
            <KotakAngka label="NISN" ket="ada di rapor, boleh kosong" kelompok={[5, 5]} />
          </div>
          <Garis label="Tempat lahir" />
          <KotakAngka label="Tanggal lahir" ket="tanggal, bulan, tahun" kelompok={[2, 2, 4]} />
        </div>

        <Judul>2. Orang tua dan alamat</Judul>
        <div className="mt-[2.5mm] grid grid-cols-2 gap-x-[8mm] gap-y-[3.5mm]">
          <Centang label="Keadaan orang tua" opsi={KEADAAN} className="col-span-2" />
          <Garis label="Nama ayah" ket="boleh kosong" />
          <Garis label="Nama ibu" ket="boleh kosong" />
          <Garis label="Pekerjaan orang tua atau wali" ket="boleh kosong" className="col-span-2" />
          <Garis label="Nomor WhatsApp wali" ket="boleh nomor keluarga atau tetangga, tulis juga namanya" className="col-span-2" />
          <KotakAngka label="Nomor kartu keluarga" ket="16 angka, boleh kosong" kelompok={[4, 4, 4, 4]} className="col-span-2" />
          <Garis label="Alamat rumah" ket="jalan, RT/RW, desa, kecamatan, kota" baris={2} className="col-span-2" />
        </div>
      </section>

      <section className="mt-[14mm] flex break-before-page flex-col print:mt-0 print:min-h-[275mm]">
        <h3 className="text-[12pt] font-extrabold">3. Sekolah</h3>
        <div className="mt-[2.5mm] grid grid-cols-2 gap-x-[8mm] gap-y-[3.5mm]">
          <Centang label="Jenjang yang akan ditempuh" opsi={JENJANG} />
          <Centang label="Masuk ke kelas" opsi={[...kelasUntuk('SMP'), ...kelasUntuk('SMA')].map(k => ({ label: k.nilai }))} />
          <Garis label="Sekolah asal" ket="terakhir atau yang sekarang" />
          <Garis label="Sekolah tujuan" ket="kalau sudah tahu" />
          <Garis label="Hafalan Al-Qur’an" ket="boleh kosong, contoh: juz 30" className="col-span-2" />
        </div>

        <Judul>4. Berkas</Judul>
        <p className="mt-[1mm] text-[10pt]">Lampirkan fotokopinya dan centang yang sudah ada. Yang belum ada boleh menyusul.</p>
        <Centang opsi={berkas(true)} />
        <Centang label="Kalau punya" opsi={berkas(false)} className="mt-[3mm]" />

        <Judul>5. {TANYA_IZIN}</Judul>
        <p className="mt-[1mm] text-[10pt]">{KET_IZIN}</p>
        <Centang opsi={IZIN.map(([, label]) => ({ label }))} />

        <Judul>6. Pernyataan orang tua atau wali</Judul>
        <p className="mt-[1mm] text-[10pt]">{PERNYATAAN}</p>
        <TandaTangan siapa={['Tanda tangan orang tua atau wali']} />

        <div className="my-[5mm] break-inside-avoid border border-black p-[3mm] text-[10pt]">
          <p className="font-extrabold">Mengembalikan formulir</p>
          <p className="mt-[1mm]">Masukkan formulir dan fotokopi berkas ke amplop, lalu tutup rapat karena berisi data pribadi.</p>
          <div className="mt-[1mm] grid grid-cols-[1fr_55mm] gap-x-[6mm]">
            {([['Serahkan ke', kembali.tempat], ['Paling lambat', kembali.batas]] as const).map(([l, v]) => (
              v.trim() ? <p key={l} className="mt-[1mm]">{l}: <b>{v}</b></p> : <Garis key={l} awalan={`${l}:`} />
            ))}
          </div>
        </div>

        <div data-sobek className="mt-auto break-inside-avoid border-t border-dashed border-black pt-[3mm] text-[10pt]">
          <p className="font-extrabold">Tanda terima untuk keluarga <span className="font-normal">(sobek di garis putus-putus)</span></p>
          <div className="mt-[1mm] grid grid-cols-2 gap-x-[8mm]">
            <Garis awalan="Nama calon santri:" /><Garis awalan="Tanggal diterima:" />
            <Garis awalan="Nomor pendaftaran:" /><Garis awalan="Diterima oleh:" />
          </div>
          <p className="mt-[2mm]">{kontakWa ? `Pertanyaan bisa disampaikan ke panitia Baitul Qowwam di ${nomorLokal(kontakWa)}, lewat telepon atau WhatsApp.` : 'Simpan bagian ini sampai pengumuman.'}</p>
        </div>
      </section>
    </>
  );
}

function KolomKertas({ p, k }: { p: Pertanyaan; k: Kolom }) {
  const pemicu = pemicuKolom(p, k);
  const label = pemicu.length ? `Kalau ${pemicu.map(x => `“${x}”`).join(' atau ')}: ${k.label.toLowerCase()}` : k.jenis === 'banyak' ? 'Boleh lebih dari satu' : labelUmum(k.label) || p.kolom.length === 1 ? undefined : k.label;
  const ket = [k.petunjuk?.replace(/^./, h => h.toLowerCase()), k.opsional && 'boleh kosong'].filter(Boolean).join(', ') || undefined;
  if (k.opsi) return <Centang label={k.jenis === 'banyak' && !labelUmum(k.label) ? k.label : label} ket={ket} opsi={k.opsi} />;
  return <Garis label={label ?? (ket ? k.label : undefined)} ket={ket} baris={k.jenis === 'panjang' ? 2 : 1} awalan={k.jenis === 'rupiah' ? 'Rp' : undefined} />;
}

const PEMBUKA: Record<Bagian, { judul: string; teks: string }> = {
  ortu: { judul: 'Formulir wawancara, bagian orang tua', teks: 'Diisi orang tua atau wali. Jawabannya hanya dibaca panitia dan akan dibicarakan lagi saat wawancara. Setelah selesai, masukkan ke amplop tertutup.' },
  anak: { judul: 'Formulir wawancara, bagian calon santri', teks: 'Isi sendiri dengan bahasamu. Tidak ada jawaban yang salah, dan nanti kita ngobrol lagi soal ini.' },
};

/** Formulir wawancara satu bagian, satu lembar bolak-balik. Pertanyaannya diambil dari sumber yang sama dengan formulir online. */
export function KertasWawancara({ bagian, tahun }: { bagian: Bagian; tahun: string }) {
  const semua = LANGKAH[bagian].flatMap(l => l.pertanyaan).map(id => cariPertanyaan(id)!);
  // Pertanyaan tambahan dikumpulkan di akhir supaya petunjuknya cukup ditulis sekali.
  const umum = semua.filter(p => !p.tambahan), tambahan = semua.filter(p => p.tambahan);
  const tanya = (p: Pertanyaan, no: number) => {
    // Dua jawaban pendek berdampingan supaya kertasnya cukup selembar.
    const pendek = p.kolom.filter(k => (k.jenis === 'teks' || k.jenis === 'angka') && !k.bila);
    return (
    <li key={p.id} className="flex break-inside-avoid gap-[2.5mm]">
      <span className="w-[6mm] shrink-0 text-[10.5pt] font-bold leading-tight tabular-nums">{no}.</span>
      <div className="min-w-0 flex-1">
        <p className="text-[10.5pt] font-bold leading-tight">{p.tanya}{p.id === 'lanjutSekolah' && <span className="font-normal"> (khusus yang masuk SMA atau SMK)</span>}</p>
        {p.petunjuk && <p className="mt-[0.5mm] text-[9.5pt] leading-snug">{p.petunjuk}</p>}
        <div className="mt-[1.5mm] grid grid-flow-dense grid-cols-2 items-end gap-x-[8mm] gap-y-[2mm]">
          {p.kolom.map(k => <div key={k.kunci} className={pendek.length > 1 && pendek.includes(k) ? '' : 'col-span-2'}><KolomKertas p={p} k={k} /></div>)}
        </div>
      </div>
    </li>
    );
  };
  return (
    <section>
      <Kepala judul={PEMBUKA[bagian].judul} tahun={tahun} />
      <div className="mt-[1mm] grid grid-cols-[1fr_70mm] gap-x-[8mm]"><Garis awalan="Nama calon santri:" /><Garis awalan="Nomor pendaftaran:" /></div>
      <p className="mt-[3mm] text-[10pt]">{PEMBUKA[bagian].teks}</p>
      <ol className="mt-[3mm] space-y-[3mm]">{umum.map((p, i) => tanya(p, i + 1))}</ol>
      {tambahan.length > 0 && (
        <>
          <p className="mb-[4mm] mt-[6mm] break-after-avoid border-y border-black py-[2mm] text-[10pt]"><b>Pertanyaan tambahan.</b> Diisi kalau anak yatim, piatu, atau dhuafa, atau keluarga belum sanggup membayar biaya penuh.</p>
          <ol className="space-y-[4.5mm]">{tambahan.map((p, i) => tanya(p, umum.length + i + 1))}</ol>
        </>
      )}
    </section>
  );
}

/** Aturan pokok dengan kotak centang untuk orang tua dan anak, diisi sebelum wawancara. */
export function KertasTatib({ tatib, tahun }: { tatib: Tatib; tahun: string }) {
  const { pokok, lain } = pisahTatib(tatib.butir);
  const sel = 'border border-neutral-600 px-[2mm] py-[1.5mm] align-top';
  const jawab = <td className={`${sel} w-[20mm]`}>{['Setuju', 'Tanya'].map(t => <span key={t} className="mb-[1.5mm] flex gap-[1.5mm]"><Kotak />{t}</span>)}</td>;
  return (
    <section>
      <Kepala judul={`${lain.length ? 'Aturan pokok' : 'Tata tertib'} santri ${NAMA_KELOMPOK[tatib.kelompok].toLowerCase()}`} tahun={tahun} />
      <div className="mt-[1mm] grid grid-cols-[1fr_70mm] gap-x-[8mm]"><Garis awalan="Nama calon santri:" /><Garis awalan="Nomor pendaftaran:" /></div>
      <p className="mt-[3mm] text-[10pt]">{lain.length ? 'Ini aturan pokoknya' : 'Ini ringkasannya'}. Baca bersama, lalu orang tua dan anak mencentang masing-masing. {lain.length ? 'Aturan lainnya dibaca lengkap saat daftar ulang.' : 'Teks lengkapnya bisa dibaca di pondok saat wawancara.'}</p>
      <table className="mt-[3mm] w-full border-collapse text-[9pt] leading-snug">
        <thead><tr>{['Aturan', 'Orang tua', 'Anak'].map(t => <th key={t} className={`${sel} text-left`}>{t}</th>)}</tr></thead>
        <tbody>
          {pokok.map(b => (
            <tr key={b.id} className="break-inside-avoid">
              <td className={sel}><b>{b.judul}</b>{b.pasal && ` (${b.pasal})`}<ul className="mt-[0.5mm] list-disc pl-[4.5mm]">{b.inti.map((t, i) => <li key={i}>{t}</li>)}</ul></td>
              {jawab}{jawab}
            </tr>
          ))}
        </tbody>
      </table>
      <Garis label="Yang mau ditanyakan" baris={2} className="mt-[4mm]" />
      {/* Kalau hanya yang pokok, tanda tangannya di lembar daftar ulang setelah semua aturan dibaca. */}
      {!lain.length && <TandaTangan siapa={['Orang tua atau wali', 'Calon santri']} />}
    </section>
  );
}

/** Teks lengkap untuk dibaca keluarga sebelum menandatangani lembar daftar ulang. */
export function KertasTatibLengkap({ tatib, tahun }: { tatib: Tatib; tahun: string }) {
  return (
    <section>
      <Kepala judul={`Tata tertib lengkap santri ${NAMA_KELOMPOK[tatib.kelompok].toLowerCase()}`} tahun={tahun} />
      <p className="mt-[3mm] text-[10pt]">Dibaca orang tua dan santri sebelum menandatangani lembar daftar ulang.</p>
      <div className="mt-[3mm] columns-2 gap-[7mm] text-[8.5pt] leading-snug">
        {tatib.butir.map(b => (
          <div key={b.id} className="mb-[4mm]">
            <h3 className="break-after-avoid text-[10.5pt] font-extrabold">{b.pasal && `${b.pasal}. `}{b.judul}</h3>
            {(b.lengkap.length ? b.lengkap : b.inti).map((t, i) => <p key={i} className={`whitespace-pre-wrap break-words ${/^Pasal \d+/.test(t) ? 'mt-[1.5mm] break-after-avoid font-bold' : ''}`}>{t}</p>)}
          </div>
        ))}
      </div>
    </section>
  );
}

/** Data calon yang sudah diterima; tanpa ini lembarnya kosong untuk diisi tangan. */
export type CalonDiterima = { id: string; nama: string; nomor: string; tujuan: string };

const BAWA = ['Kartu keluarga', 'Akta kelahiran', 'KTP orang tua atau wali', 'Ijazah atau surat keterangan lulus'];

/** Lembar terakhir: berkas asli dicocokkan, biaya disepakati, lalu ditandatangani. Biayanya sengaja tidak diisikan otomatis karena itu kesepakatan saat bertemu. */
export function KertasDaftarUlang({ tahun, calon }: { tahun: string; calon: CalonDiterima | null }) {
  return (
    <section>
      <Kepala judul="Lembar daftar ulang" tahun={tahun} />
      <div className="mt-[3mm] grid grid-cols-2 gap-x-[8mm] gap-y-[2mm]">
        {([['Nama santri:', calon?.nama], ['Nomor pendaftaran:', calon?.nomor], ['Sekolah dan kelas:', calon?.tujuan]] as const).map(([l, v], i) => <Garis key={l} awalan={v ? `${l} ${v}` : l} className={i ? '' : 'col-span-2'} />)}
      </div>
      <Judul>1. Berkas asli sudah dicocokkan petugas</Judul>
      <Centang opsi={BAWA.map(label => ({ label }))} className="mt-[1mm]" />
      <Garis awalan="Yang masih menyusul:" className="mt-[1mm]" />
      <Judul>2. Kesanggupan biaya</Judul>
      <p className="mt-[1mm] text-[10pt]">Diisi bersama petugas, sesuai hasil pembicaraan dan keputusan pengurus.</p>
      <Centang opsi={[{ label: 'Biaya penuh' }, { label: 'Sebagian' }, { label: 'Dibebaskan' }]} className="mt-[1mm]" />
      <div className="mt-[1mm] grid grid-cols-2 gap-x-[8mm]"><Garis awalan="Dibayar per bulan: Rp" /><Garis awalan="Paling lambat tanggal:" /></div>
      <Judul>3. Kontak darurat selain wali</Judul>
      <div className="mt-[1mm] grid grid-cols-[1.2fr_1fr_1.2fr] gap-x-[6mm]"><Garis awalan="Nama:" /><Garis awalan="Hubungan:" /><Garis awalan="Nomor HP:" /></div>
      <Judul>4. Pernyataan</Judul>
      <ol className="mt-[1mm] list-decimal space-y-[1mm] pl-[5mm] text-[10pt] leading-snug">
        <li>Kami sudah membaca tata tertib santri dan setuju menjalankannya.</li>
        <li>Wali sanggup memenuhi biaya sesuai bagian 2, dan memberi tahu pengurus kalau keadaan keluarga berubah.</li>
        <li>Wali bersedia dihubungi, datang saat diundang, serta menjemput anak saat sakit atau libur.</li>
        <li>Data dan berkas yang diserahkan benar.</li>
      </ol>
      <TandaTangan siapa={['Orang tua atau wali', 'Santri', 'Petugas']} />
    </section>
  );
}
