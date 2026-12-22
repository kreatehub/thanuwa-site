import { useEffect, useRef, useState } from 'preact/hooks';
import { now, pluck } from '../../audio/engine';
import { href } from '../../base';
import { t, tx } from '../../i18n';
import { OPEN_STRINGS } from '../../theory/notes';
import { MicTuner } from './MicTuner';

const NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];

/** Tuner: listens through the microphone, or plays reference tones to match by ear. */
export function Tuner() {
  const [on, setOn] = useState(-1);
  const [ring, setRing] = useState(false);
  const [mic, setMic] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const stop = () => clearInterval(timer.current);
  useEffect(() => stop, []);
  const play = (i: number) => {
    stop();
    setOn(i);
    const m = OPEN_STRINGS[i]!;
    pluck(m, now() + 0.01, 0.5);
    if (ring) timer.current = setInterval(() => pluck(m, now() + 0.01, 0.5), 2000);
  };
  return (
    <div class="card" id="tTuner">
      <h3>{t('practice.tuner')}</h3>
      <p class="mu sm">
        {t('practice.tunerLead')}{' '}
        <a href={href('/tuning')} id="tunGuide">
          {t('tuner.guide')}
        </a>
      </p>
      {mic && (
        <MicTuner
          onString={setOn}
          onClose={() => {
            setMic(false);
            setOn(-1);
          }}
        />
      )}
      <div class="tun" id="tunBtns">
        {NAMES.map((n, i) => (
          <button key={n} data-i={i} class={on === i ? 'on' : ''} aria-pressed={on === i} onClick={() => play(i)}>
            {n}
            <small>{tx(`practice.strings.${i}`)}</small>
          </button>
        ))}
      </div>
      <label class="row sm">
        <input
          type="checkbox"
          id="tunLoop"
          style="min-height:0;width:22px;height:22px;accent-color:var(--a);box-shadow:none"
          checked={ring}
          onChange={(e) => {
            const v = (e.currentTarget as HTMLInputElement).checked;
            setRing(v);
            if (!v) stop();
          }}
        />{' '}
        {t('practice.ring')}
      </label>
      {!mic && (
        <button
          type="button"
          class="btn ghost sm"
          id="tunMic"
          onClick={() => {
            stop();
            setOn(-1);
            setMic(true);
          }}
        >
          {t('tuner.useMic')}
        </button>
      )}
    </div>
  );
}
