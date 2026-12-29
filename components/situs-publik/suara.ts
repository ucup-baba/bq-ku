import { susunSuara } from '@/lib/situs/adegan';

/** Musiknya dibuat sendiri untuk pembuka ini, jadi bebas hak cipta pihak lain. */
const BERKAS = '/suara/pembuka.mp3';
/** Paling lama menunggu musik selesai dimuat; lewat dari itu pembuka berjalan tanpa suara. */
const BATAS_TUNGGU = 5000;
const SAMBUNG = 0.02;

export type SuaraPembuka = {
  /** Harus dipanggil langsung dari tekanan tombol, karena browser menahan suara tanpa itu. */
  siapkan(): void;
  /** Menunggu musik siap. `false` = gagal atau terlalu lama. */
  tunggu(): Promise<boolean>;
  /** Mulai memutar untuk `jumlahKata` kata. Hasilnya jeda (milidetik) sampai bunyi pertama benar-benar terdengar. */
  putar(jumlahKata: number, saatHabis: () => void): number;
  redam(detik?: number): void;
  lepas(): void;
};

/** Musik pembuka. Berkasnya baru diunduh setelah pengunjung menekan tombol suara. */
export function suaraPembuka(): SuaraPembuka {
  let ctx: AudioContext | null = null, isi: Promise<AudioBuffer> | null = null, musik: AudioBuffer | null = null;
  let main: { gain: GainNode; sumber: AudioBufferSourceNode[] } | null = null;

  function redam(detik = 0.4) {
    if (!main || !ctx) return;
    const { gain, sumber } = main, t = ctx.currentTime;
    main = null;
    gain.gain.setTargetAtTime(0, t, detik / 4);
    for (const s of sumber) { s.onended = null; s.stop(t + detik); }
  }

  return {
    siapkan() {
      try {
        if (!ctx) {
          // iPhone dalam mode senyap tetap memutar suara yang sengaja dinyalakan, seperti video.
          const sesi = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
          if (sesi) sesi.type = 'playback';
          ctx = new AudioContext();
        }
        ctx.resume().catch(() => {});
        const c = ctx;
        isi ??= fetch(BERKAS).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then(b => c.decodeAudioData(b));
        isi.then(b => { musik = b; }, () => { isi = null; });
      } catch { ctx = null; }
    },
    async tunggu() {
      if (!isi) return false;
      const habis = new Promise<false>(ok => setTimeout(() => ok(false), BATAS_TUNGGU));
      return Promise.race([isi.then(async () => { await ctx?.resume(); return ctx?.state === 'running'; }).catch(() => false), habis]);
    },
    putar(jumlahKata, saatHabis) {
      redam(0.05);
      if (!ctx || !musik) return 0;
      const mulai = ctx.currentTime + 0.06, gain = ctx.createGain();
      gain.connect(ctx.destination);
      const potongan = susunSuara(jumlahKata, musik.duration);
      const sumber = potongan.map(({ pada, dari, lama }, i) => {
        const s = ctx!.createBufferSource(), g = ctx!.createGain(), a = mulai + pada, z = a + lama;
        s.buffer = musik; s.connect(g); g.connect(gain);
        // Sambungan antarpotongan dibuat silang sebentar supaya tidak berbunyi "klik".
        if (i > 0) { g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(1, a + SAMBUNG); }
        if (i < potongan.length - 1) { g.gain.setValueAtTime(1, z); g.gain.linearRampToValueAtTime(0, z + SAMBUNG); }
        s.start(a, dari, lama + SAMBUNG);
        return s;
      });
      main = { gain, sumber };
      sumber[sumber.length - 1].onended = () => { main = null; saatHabis(); };
      // Pengeras suara Bluetooth terlambat berbunyi, jadi gambarnya ikut menunggu.
      return (0.06 + Math.min(0.4, ctx.outputLatency || ctx.baseLatency || 0)) * 1000;
    },
    redam,
    lepas() { redam(0.05); ctx?.close().catch(() => {}); ctx = null; },
  };
}
