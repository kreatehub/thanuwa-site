import { useEffect, useRef, useState } from 'preact/hooks';
import type { MicSession } from '../../audio/mic';
import { centsFrom, nearestNote, PitchSmoother } from '../../audio/pitch';
import { t, tx } from '../../i18n';
import { persisted } from '../../state/storage';
import { OPEN_STRINGS } from '../../theory/notes';

/** Concert pitch the tuner aims for; a few bands tune to 432 or 442. */
export const a4 = persisted<number>('tz-a4', 440);
const A4_CHOICES = [432, 436, 438, 440, 442, 444];
const IN_TUNE = 5; // cents

type Reading = { note: string; octave: number; cents: number; string: number };
type Problem = 'denied' | 'nomic' | 'unsupported' | 'failed';

/** The nearest open string to a pitch, so the tuner can say which one you are tuning. */
function nearestString(freq: number, ref: number): number {
  let best = 0;
  OPEN_STRINGS.forEach((m, i) => {
    if (Math.abs(centsFrom(freq, m, ref)) < Math.abs(centsFrom(freq, OPEN_STRINGS[best]!, ref))) best = i;
  });
  return best;
}

/** Microphone tuner: a needle, the note you are playing, and which way to turn the peg. */
export function MicTuner({ onString, onClose }: { onString: (i: number) => void; onClose: () => void }) {
  const [reading, setReading] = useState<Reading | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [said, setSaid] = useState('');
  const session = useRef<MicSession | null>(null);
  const lastHeard = useRef(0);

  useEffect(() => {
    let alive = true;
    const smooth = new PitchSmoother(5);
    void import('../../audio/mic')
      .then(({ listen }) =>
        listen((p) => {
          if (!alive) return;
          const nowMs = performance.now();
          if (!p || p.clarity < 0.88 || p.freq < 60 || p.freq > 1100) {
            // keep the last reading on screen briefly, so the needle does not flicker between plucks
            if (nowMs - lastHeard.current > 1200) {
              smooth.reset();
              setReading(null);
            }
            return;
          }
          lastHeard.current = nowMs;
          const f = smooth.push(p.freq);
          const n = nearestNote(f, a4.value);
          const s = nearestString(f, a4.value);
          setReading({ note: n.name, octave: n.octave, cents: n.cents, string: s });
          onString(s);
        }),
      )
      .then((s) => {
        if (alive) session.current = s;
        else s.stop();
      })
      .catch((e: unknown) => alive && setProblem(typeof e === 'string' ? (e as Problem) : 'failed'));
    return () => {
      alive = false;
      session.current?.stop();
      session.current = null;
    };
  }, []);

  const cents = reading ? Math.max(-50, Math.min(50, reading.cents)) : 0;
  const state = !reading ? 'idle' : Math.abs(reading.cents) <= IN_TUNE ? 'ok' : reading.cents < 0 ? 'flat' : 'sharp';

  // Screen readers hear the direction only when it changes, not 45 times a second.
  useEffect(() => {
    if (!reading) return;
    const msg = `${reading.note} ${tx(`tuner.${state}`)}`;
    if (msg !== said) setSaid(msg);
  }, [reading?.note, state]);

  if (problem)
    return (
      <div class="mic-tuner" id="tunMeter">
        <p class="mic-msg" role="alert">
          {t(`tuner.problem.${problem}`)}
        </p>
        <button type="button" class="btn ghost sm" onClick={onClose}>
          {t('tuner.useTones')}
        </button>
      </div>
    );

  return (
    <div class={`mic-tuner ${state}`} id="tunMeter">
      <div class="gauge" aria-hidden="true">
        <svg viewBox="0 0 200 110">
          <path d="M20 100A80 80 0 0 1 180 100" class="arc" />
          <path d="M92 22A80 80 0 0 1 108 22" class="zone" />
          {[-50, -25, 0, 25, 50].map((c) => (
            <line
              key={c}
              x1="100"
              y1="24"
              x2="100"
              y2={c ? 32 : 36}
              transform={`rotate(${c * 1.6} 100 100)`}
              class="tick"
            />
          ))}
          <line x1="100" y1="100" x2="100" y2="30" class="needle" transform={`rotate(${cents * 1.6} 100 100)`} />
          <circle cx="100" cy="100" r="8" class="hub" />
        </svg>
      </div>
      <div class="readout">
        <b class="mt-note">{reading ? reading.note : '–'}</b>
        <span class="cents">
          {reading
            ? `${reading.cents > 0 ? '+' : ''}${Math.round(reading.cents)} ${t('tuner.cents')}`
            : t('tuner.listening')}
        </span>
        <span class="hint">
          {reading ? `${tx(`practice.strings.${reading.string}`)} · ${tx(`tuner.${state}`)}` : t('tuner.pluck')}
        </span>
      </div>
      <p class="sr-only" role="status" aria-live="polite">
        {said}
      </p>
      <div class="row sm mic-foot">
        <label>
          {t('tuner.a4')}{' '}
          <select
            id="tunA4"
            value={String(a4.value)}
            onChange={(e) => (a4.value = Number((e.currentTarget as HTMLSelectElement).value))}
          >
            {A4_CHOICES.map((f) => (
              <option key={f} value={f}>
                {f} Hz
              </option>
            ))}
          </select>
        </label>
        <button type="button" class="btn ghost sm" id="tunMicStop" onClick={onClose}>
          {t('tuner.stop')}
        </button>
      </div>
    </div>
  );
}
