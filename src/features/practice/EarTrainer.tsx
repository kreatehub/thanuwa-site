import { useRef, useState } from 'preact/hooks';
import { playChord } from '../../audio/engine';
import { EAR_POOLS } from '../../content/practice';
import { t, tx } from '../../i18n';
import { addXP, checkBadges, earBest } from '../../state/progress';

const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)]!;

interface Round {
  answer: string;
  label: string;
  options: string[];
  chosen?: string;
}

export function EarTrainer() {
  const [level, setLevel] = useState(0);
  const [round, setRound] = useState<Round | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [score, setScore] = useState({ ok: 0, n: 0 });
  const run = useRef(0);
  const doneRef = useRef(false);

  const next = (lvl = level) => {
    let r: Round;
    if (lvl === 0) {
      const root = pick(['C', 'D', 'E', 'G', 'A']);
      const minor = Math.random() < 0.5;
      r = { answer: minor ? root + 'm' : root, label: minor ? 'Minor' : 'Major', options: ['Major', 'Minor'] };
    } else {
      const pool = EAR_POOLS[lvl]!;
      const answer = pick(pool);
      const o = new Set([answer]);
      while (o.size < 4) o.add(pick(pool));
      r = { answer, label: answer, options: [...o].sort(() => Math.random() - 0.5) };
    }
    doneRef.current = false;
    setRound(r);
    setMsg(t('practice.earAsk'));
    playChord(r.answer);
  };
  const choose = (o: string) => {
    if (!round || doneRef.current) return;
    doneRef.current = true;
    const ok = o === round.label;
    setRound({ ...round, chosen: o });
    setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), n: s.n + 1 }));
    if (ok) {
      run.current++;
      addXP(2, 'ear');
      if (run.current > earBest.value) {
        earBest.value = run.current;
        checkBadges();
      }
      setMsg(t('practice.earYes', { chord: round.answer, n: run.current }));
    } else {
      run.current = 0;
      setMsg(t('practice.earNo', { chord: round.answer }));
    }
    setTimeout(
      () => {
        if (doneRef.current) next();
      },
      ok ? 1300 : 2600,
    );
  };
  const optionLabel = (o: string) => (o === 'Major' ? t('practice.major') : o === 'Minor' ? t('practice.minor') : o);
  const optionClass = (o: string) => {
    if (!round?.chosen) return '';
    if (o === round.chosen) return o === round.label ? 'ok' : 'no';
    return o === round.label ? 'ok' : '';
  };
  return (
    <div class="card" id="tEar">
      <h3>{t('practice.ear')}</h3>
      <p class="mu sm">{t('practice.earLead')}</p>
      <div class="row">
        <select
          id="earLvl"
          aria-label={t('practice.difficulty')}
          value={String(level)}
          onChange={(e) => {
            setLevel(+(e.currentTarget as HTMLSelectElement).value);
            setRound(null);
          }}
        >
          {[0, 1, 2].map((i) => (
            <option key={i} value={i}>
              {tx(`practice.earLevels.${i}`)}
            </option>
          ))}
        </select>
        <button
          class="btn p"
          id="earPlay"
          onClick={() => (round && !doneRef.current ? playChord(round.answer) : next())}
        >
          {score.n ? t('practice.nextChord') : t('practice.playChord')}
        </button>
      </div>
      <div class="opts" id="earOpts">
        {round?.options.map((o) => (
          <button key={o} data-o={o} class={optionClass(o)} onClick={() => choose(o)}>
            {optionLabel(o)}
          </button>
        ))}
      </div>
      <p class="score">
        <span id="earMsg" aria-live="polite">
          {msg ?? t('practice.earStart')}
        </span>
        <span id="earSc">
          {score.ok} / {score.n}
        </span>
      </p>
    </div>
  );
}
