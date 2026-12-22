import { useEffect, useRef, useState } from 'preact/hooks';
import { now, pluck } from '../../audio/engine';
import { t } from '../../i18n';
import { addXP } from '../../state/progress';
import { NOTES, OPEN_STRINGS, STRING_NAMES } from '../../theory/notes';

const fx = (k: number) => 40 + k * 46;
const sy = (i: number) => 18 + (5 - i) * 27;

interface Q {
  s: number;
  f: number;
  answer: string;
  options: string[];
  chosen?: string;
}
function newQuestion(): Q {
  const s = Math.floor(Math.random() * 6);
  const f = Math.floor(Math.random() * 13);
  const answer = NOTES[(OPEN_STRINGS[s]! + f) % 12]!;
  const op = new Set([answer]);
  while (op.size < 4) op.add(NOTES[Math.floor(Math.random() * 12)]!);
  return { s, f, answer, options: [...op].sort(() => Math.random() - 0.5) };
}

export function FretQuiz() {
  const [q, setQ] = useState<Q | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [score, setScore] = useState({ ok: 0, n: 0 });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    setQ(newQuestion());
    return () => clearTimeout(timer.current);
  }, []);
  if (!q) return <div class="card" id="tFret" />;
  const cx = q.f === 0 ? 24 : fx(q.f) - 23;
  const choose = (o: string) => {
    if (q.chosen) return;
    const ok = o === q.answer;
    setQ({ ...q, chosen: o });
    setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), n: s.n + 1 }));
    if (ok) addXP(2, 'fretboard');
    pluck(OPEN_STRINGS[q.s]! + q.f, now() + 0.01, 0.45);
    setMsg(ok ? t('practice.fretYes') : t('practice.fretNo', { note: q.answer, string: 6 - q.s, fret: q.f }));
    timer.current = setTimeout(() => setQ(newQuestion()), ok ? 1000 : 2200);
  };
  const cls = (o: string) =>
    !q.chosen ? '' : o === q.chosen ? (o === q.answer ? 'ok' : 'no') : o === q.answer ? 'ok' : '';
  return (
    <div class="card" id="tFret">
      <h3>{t('practice.fret')}</h3>
      <p class="mu sm">{t('practice.fretLead')}</p>
      <svg
        id="frSvg"
        viewBox="0 0 640 170"
        style="width:100%"
        role="img"
        aria-label={`String ${6 - q.s} (${STRING_NAMES[q.s]}), fret ${q.f}`}
      >
        <rect x="0" y="4" width="640" height="160" rx="14" fill="var(--p2)" />
        {Array.from({ length: 13 }, (_, k) => (
          <rect
            key={`f${k}`}
            x={fx(k)}
            y="8"
            width={k ? 2 : 6}
            height="152"
            fill="currentColor"
            opacity={k ? 0.2 : 0.7}
          />
        ))}
        {[3, 5, 7, 9].map((k) => (
          <circle key={`i${k}`} cx={fx(k) - 23} cy="84" r="5" fill="currentColor" opacity=".15" />
        ))}
        <circle cx={fx(12) - 30} cy="70" r="5" fill="currentColor" opacity=".15" />
        <circle cx={fx(12) - 16} cy="98" r="5" fill="currentColor" opacity=".15" />
        {STRING_NAMES.map((n, i) => (
          <g key={`s${i}`}>
            <line
              x1="0"
              x2="640"
              y1={sy(i)}
              y2={sy(i)}
              stroke="currentColor"
              stroke-width={2.4 - i * 0.3}
              opacity=".5"
            />
            <text
              x="16"
              y={sy(i) + 5}
              font-size="12"
              font-weight="800"
              fill="currentColor"
              opacity=".6"
              text-anchor="middle"
            >
              {n}
            </text>
          </g>
        ))}
        <circle
          key={`${q.s}-${q.f}-${score.n}`}
          cx={cx}
          cy={sy(q.s)}
          r="13"
          fill="var(--a)"
          stroke="var(--ol)"
          stroke-width="3"
          class="dot"
          style={{ transformOrigin: `${cx}px ${sy(q.s)}px` }}
        />
      </svg>
      <div class="opts" id="frOpts">
        {q.options.map((o) => (
          <button key={o} data-o={o} class={cls(o)} onClick={() => choose(o)}>
            {o}
          </button>
        ))}
      </div>
      <p class="score">
        <span id="frMsg" aria-live="polite">
          {msg ?? t('practice.fretPick')}
        </span>
        <span id="frSc">
          {score.ok} / {score.n}
        </span>
      </p>
    </div>
  );
}
