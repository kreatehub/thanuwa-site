import { appPath } from '../../base';
import { useEffect, useRef, useState } from 'preact/hooks';
import { CHANGE_CHORDS } from '../../content/practice';
import { t } from '../../i18n';
import { addXP, changeScores } from '../../state/progress';
import { today } from '../../state/dates';
import { confetti } from '../../ui/feedback';

/** Best score per chord pair, highest first (top six). */
export function bestPerPair(h: Record<string, { n: number }[]>) {
  return Object.entries(h)
    .map(([k, v]) => [k, Math.max(...v.map((x) => x.n))] as const)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
}

export function Changes() {
  const [a, setA] = useState('Em');
  const [b, setB] = useState('Am');
  const [running, setRunning] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const count = useRef(0);
  const end = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const tapBtn = useRef<HTMLButtonElement>(null);
  const runningRef = useRef(false);

  const stop = () => {
    runningRef.current = false;
    setRunning(false);
    clearInterval(timer.current);
    const key = a + '↔' + b;
    const h = { ...changeScores.value };
    const prev = Math.max(0, ...(h[key] || []).map((x) => x.n));
    h[key] = [...(h[key] || []), { d: today(), n: count.current }];
    changeScores.value = h;
    const best = count.current > prev && prev;
    setLabel(t('practice.result', { n: count.current }) + (best ? t('practice.newBest') : ''));
    addXP(5, 'changes');
    if (best) confetti();
  };
  const start = () => {
    count.current = 0;
    end.current = Date.now() + 60000;
    runningRef.current = true;
    setRunning(true);
    setLabel(t('practice.tapEach'));
    setTimeout(() => tapBtn.current?.focus(), 0);
    clearInterval(timer.current);
    timer.current = setInterval(() => {
      const s = Math.ceil((end.current - Date.now()) / 1000);
      if (s <= 0) stop();
      else setLabel(t('practice.running', { n: count.current, s }));
    }, 250);
  };
  const hit = () => {
    if (runningRef.current) count.current++;
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (runningRef.current && e.code === 'Space' && appPath() === '/practice') {
        e.preventDefault();
        hit();
      }
    };
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('keydown', onKey);
      clearInterval(timer.current);
    };
  }, []);

  const rows = bestPerPair(changeScores.value);
  const max = Math.max(30, ...rows.map((r) => r[1]));
  return (
    <div class="card" id="tChanges">
      <h3>{t('practice.changes')}</h3>
      <p class="mu sm">{t('practice.changesLead')}</p>
      <div class="row">
        <select
          id="chA"
          aria-label={t('practice.firstChord')}
          value={a}
          onChange={(e) => setA((e.currentTarget as HTMLSelectElement).value)}
        >
          {CHANGE_CHORDS.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <span aria-hidden="true">↔</span>
        <select
          id="chB"
          aria-label={t('practice.secondChord')}
          value={b}
          onChange={(e) => setB((e.currentTarget as HTMLSelectElement).value)}
        >
          {CHANGE_CHORDS.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button class="btn p" id="chGo" onClick={start}>
          {t('common.start')}
        </button>
      </div>
      <button class="tap" id="chTap" ref={tapBtn} disabled={!running} onClick={hit} aria-live="polite">
        {label ?? t('practice.ready')}
      </button>
      <div id="chHist" style="margin-top:12px">
        {rows.length > 0 && (
          <>
            <p class="mu sm" style="margin:0 0 4px">
              {t('practice.bestPerPair')}
            </p>
            {rows.map(([k, best]) => (
              <div key={k} class="hbar">
                <span>{k}</span>
                <div>
                  <i style={{ width: `${(best / max) * 100}%` }} />
                </div>
                <b>{best}</b>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
