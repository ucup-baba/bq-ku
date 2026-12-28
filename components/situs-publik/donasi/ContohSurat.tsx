import kop from '@/app/situsbq/donasi/kop.webp';
import type { Panggilan } from '@/lib/situs/donasi';
import { terbilang } from '@/lib/utils/terbilang';
import { gaya } from './Titik';

const SAPAAN: Record<Panggilan, string> = { Bapak: 'Bapak', Ibu: 'Ibu', Mas: 'Sdr.', Mbak: 'Sdri.', '': 'Bapak/Ibu' };
const ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const Tulis = ({ jeda, children }: { jeda: string; children: React.ReactNode }) => <span className="dn-tn" style={gaya({ '--d': jeda })}>{children}</span>;

/** Contoh surat dengan nama donaturnya. Selalu bertanda "Contoh", tanpa nomor, tanda tangan, dan stempel. */
export function ContohSurat({ panggilan, nama, nominal }: { panggilan: Panggilan; nama: string; nominal: number }) {
  const kini = new Date();
  return (
    <>
      <div className="dn-surat" role="img" aria-label="Contoh surat terima kasih dari Baitul Qowwam, sudah berisi nama dan nominal donasi">
        <img src={kop.src} width={kop.width} height={kop.height} alt="" />
        <div className="dn-t">
          <span>No :</span><u style={{ flex: '0 0 3em' }} /><span>/PBQ/{ROMAWI[kini.getMonth()]}/{kini.getFullYear()}</span>
          <span style={{ marginLeft: 'auto' }}>Tempel,</span><u style={{ flex: '0 0 9.4em' }}><Tulis jeda=".5s">{kini.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</Tulis></u>
        </div>
        <p style={{ marginTop: '.5em' }}>Hal : Ucapan Terima Kasih</p>
        <p>Kepada Yth.</p>
        <div className="dn-t"><span>Bapak/Ibu/Sdr :</span><u><Tulis jeda=".9s">{nama.trim() ? `${SAPAAN[panggilan]} ${nama.trim()}` : 'Hamba Allah'}</Tulis></u></div>
        <p>Assalammu’alaikum Wr. Wb</p>
        <p style={{ marginTop: '.5em' }}>Dengan surat ini kami mengucapkan banyak terima kasih kepada Bapak/Ibu/Sdr. atas penyaluran zakat/infaq/shadaqah kepada Panti Asuhan BAITUL QOWWAM, sebesar:</p>
        <div className="dn-t" style={{ paddingLeft: '5%' }}><span style={{ width: '6em' }}>Rp.</span><span>:</span><u><Tulis jeda="1.7s">{nominal.toLocaleString('id-ID')},-</Tulis></u></div>
        <div className="dn-t" style={{ paddingLeft: '5%' }}><span style={{ width: '6em' }}>Terbilang</span><span>:</span><u><Tulis jeda="2.3s">{terbilang(nominal)} Rupiah</Tulis></u></div>
        <p style={{ textAlign: 'center' }}>Teriring Do’a</p>
        <p style={{ marginTop: 0, textAlign: 'center', fontWeight: 700, fontSize: '1.3em' }}>JAZAKUMULLAHU KHAIRAN JAZAA</p>
        <p style={{ marginTop: '.5em', textAlign: 'center' }}>“Semoga Allah memberi pahala dengan apa yang engkau berikan dan Allah memberkahi apa saja yang masih ada pada diri engkau dan semoga Allah menjadikannya suci bagi engkau” Aamiin...</p>
        <p>Dana yang kami terima dialokasikan untuk penyelenggaraan Panti Asuhan Baitul Qowwam.</p>
      </div>
      <p className="dn-stiker"><b>Contoh</b>Aslinya bernomor dan berstempel</p>
    </>
  );
}
