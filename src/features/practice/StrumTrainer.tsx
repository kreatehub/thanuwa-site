import { useEffect, useRef, useState } from 'preact/hooks';
import { audio, click, mute, strumShape } from '../../audio/engine';
import { atAudioTime, Loop } from '../../audio/transport';
import { PATTERNS, PROGRESSIONS } from '../../content/practice';
import { t, tx } from '../../i18n';
import { shapeFor } from '../../theory/shapes';

const SYMBOL: Record<string, string> = { '.': '·', X: '✕', D: '↓', U: '↑' };
const TRAINER_PATTERNS = PATTERNS.slice(0, 7);

export function StrumTrainer() {
  const [pat, setPat] = useState(0);
  const [prog, setProg] = useState(0);
  const [bpm, setBpm] = useState('70');
  const [running, setRunning] = useState(false);
  const [slot, setSlot] = useState(-1);
  const [chord, setChord] = useState('G');
  const live = useRef({ pat, prog, bpm, next: 0, i: 0 });
  Object.assign(live.current, { pat, prog, bpm });
  const loop = useRef<Loop>(undefined);
  if (!loop.current)
    loop.current = new Loop(() => {
      const L = live.current;
      const c = audio();
      const p = TRAINER_PATTERNS[L.pat]!;
      const pr = PROGRESSIONS[L.prog]!;
      const len = p.steps.length;
      const sd = 60 / (+L.bpm || 70) / 2;
      while (L.next < c.currentTime + 0.1) {
        const k = L.i % len;
        const bar = Math.floor(L.i / len) % pr.length;
        const ch = pr[bar]!;
        const sym = p.steps[k];
        if (sym === 'D' || sym === 'U') strumShape(shapeFor(ch), sym, L.next, k === 0 ? 0.38 : 0.28);
        if (sym === 'X') mute(L.next);
        if (k === 0) click(L.next, bar === 0, 0.15);
        atAudioTime(L.next, () => {
          setSlot(k);
          setChord(ch);
        });
        L.next += sd;
        L.i++;
      }
    });
  useEffect(() => () => loop.current?.stop(), []);
  const p = TRAINER_PATTERNS[pat]!;
  const toggle = () => {
    if (running) {
      loop.current!.stop();
      setRunning(false);
      return;
    }
    live.current.i = 0;
    live.current.next = audio().currentTime + 0.1;
    loop.current!.start();
    setRunning(true);
  };
  return (
    <div class="card" id="tStrum">
      <h3>{t('practice.strum')}</h3>
      <p class="mu sm">{t('practice.strumLead')}</p>
      <div class="row">
        <select
          id="stPat"
          style="flex:1"
          aria-label={t('practice.pattern')}
          value={String(pat)}
          onChange={(e) => setPat(+(e.currentTarget as HTMLSelectElement).value)}
        >
          {TRAINER_PATTERNS.map((x, i) => (
            <option key={x.id} value={i}>
              {tx(`patterns.${x.id}`)}
            </option>
          ))}
        </select>
      </div>
      <div class="row">
        <select
          id="stProg"
          style="flex:1"
          aria-label={t('practice.progression')}
          value={String(prog)}
          onChange={(e) => setProg(+(e.currentTarget as HTMLSelectElement).value)}
        >
          {PROGRESSIONS.map((x, i) => (
            <option key={i} value={i}>
              {x.join(' – ')}
            </option>
          ))}
        </select>
      </div>
      <div
        class="slots"
        id="stSlots"
        style={{ gridTemplateColumns: `repeat(${p.steps.length},minmax(0,1fr))` }}
        aria-hidden="true"
      >
        {[...p.steps].map((c, i) => (
          <span key={i} class={running && i === slot ? 'on' : ''}>
            {SYMBOL[c]}
          </span>
        ))}
      </div>
      <div class="row">
        <b
          id="stChord"
          style="font-family:'Lilita One';font-weight:400;font-size:36px;min-width:64px"
          aria-live="polite"
        >
          {chord}
        </b>
        <label class="sm mu">
          {t('common.bpm')}{' '}
          <input
            type="number"
            id="stBpm"
            min="40"
            max="180"
            style="width:88px"
            value={bpm}
            onInput={(e) => setBpm((e.currentTarget as HTMLInputElement).value)}
          />
        </label>
        <button class="btn p" id="stGo" onClick={toggle}>
          {running ? t('common.stop') : t('common.play')}
        </button>
      </div>
      <p class="mu sm" id="stNote">
        {p.steps.includes('X') ? t('practice.muteNote') : t('practice.strumNote')}
      </p>
    </div>
  );
}
