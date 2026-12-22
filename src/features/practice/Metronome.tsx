import { useEffect, useRef, useState } from 'preact/hooks';
import { audio, click } from '../../audio/engine';
import { atAudioTime, Loop } from '../../audio/transport';
import { t } from '../../i18n';

/** Estimates BPM from taps within the last 3 seconds (clamped 40–200). */
export function tapTempo(taps: number[]): number | null {
  if (taps.length < 2) return null;
  const avg = (taps[taps.length - 1]! - taps[0]!) / (taps.length - 1);
  return Math.round(Math.min(200, Math.max(40, 60000 / avg)));
}

export function Metronome() {
  const [bpm, setBpm] = useState(80);
  const [sig, setSig] = useState(4);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(-1);
  const live = useRef({ bpm, sig, next: 0, n: 0 });
  live.current.bpm = bpm;
  live.current.sig = sig;
  const taps = useRef<number[]>([]);
  const loop = useRef<Loop>(undefined);
  if (!loop.current)
    loop.current = new Loop(() => {
      const L = live.current;
      const c = audio();
      const step = (60 / L.bpm) * (L.sig === 6 ? 0.5 : 1);
      while (L.next < c.currentTime + 0.1) {
        const b = L.n % L.sig;
        click(L.next, b === 0 || (L.sig === 6 && b === 3));
        atAudioTime(L.next, () => setBeat(b));
        L.next += step;
        L.n++;
      }
    });
  useEffect(() => () => loop.current?.stop(), []);

  const toggle = () => {
    if (running) {
      loop.current!.stop();
      setRunning(false);
      return;
    }
    live.current.next = audio().currentTime + 0.05;
    live.current.n = 0;
    loop.current!.start();
    setRunning(true);
  };
  const tap = () => {
    const n = performance.now();
    taps.current = [...taps.current.filter((x) => n - x < 3000), n];
    const v = tapTempo(taps.current);
    if (v) setBpm(v);
  };
  return (
    <div class="card" id="tMetro">
      <h3>{t('practice.metronome')}</h3>
      <p class="mu sm">{t('practice.metroLead')}</p>
      <div class="big">
        <span id="mBpm">{bpm}</span>
        <span style="font:800 16px Nunito;color:var(--mu);text-shadow:none"> {t('common.bpm')}</span>
      </div>
      <input
        type="range"
        id="mRange"
        min="40"
        max="200"
        value={bpm}
        style="width:100%;padding:0;accent-color:var(--a);box-shadow:none;border:0"
        aria-label={t('practice.tempo')}
        onInput={(e) => setBpm(+(e.currentTarget as HTMLInputElement).value)}
      />
      <div class="beats" id="mBeats" aria-hidden="true">
        {Array.from({ length: sig }, (_, i) => (
          <i key={i} class={running && i === beat ? 'on' : ''} />
        ))}
      </div>
      <div class="row">
        <select
          id="mSig"
          aria-label={t('practice.beatsPerBar')}
          value={String(sig)}
          onChange={(e) => setSig(+(e.currentTarget as HTMLSelectElement).value)}
        >
          <option value="4">4/4</option>
          <option value="3">3/4</option>
          <option value="6">6/8</option>
          <option value="2">2/4</option>
        </select>
        <button class="btn p" id="mGo" onClick={toggle}>
          {running ? t('common.stop') : t('common.start')}
        </button>
        <button class="btn" id="mTap" onClick={tap}>
          {t('practice.tap')}
        </button>
      </div>
    </div>
  );
}
