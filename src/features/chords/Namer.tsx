import { useState } from 'preact/hooks';
import { strumShape } from '../../audio/engine';
import { t } from '../../i18n';
import { STRING_NAMES } from '../../theory/notes';
import { nameFromShape } from '../../theory/namer';

const fx = (k: number) => 70 + k * 112;
const sy = (i: number) => 22 + (5 - i) * 33;

/**
 * Tap frets to build a chord and get its name. Keyboard: Tab to a string's fret buttons,
 * Enter or Space to toggle (each fret cell is a button).
 */
export function Namer() {
  const [frets, setFrets] = useState<number[]>([-1, 3, 2, 0, 1, 0]);
  const names = nameFromShape(frets);
  const tap = (s: number, f: number | 'm') => {
    const next = [...frets];
    if (f === 'm') next[s] = next[s]! < 0 ? 0 : next[s] === 0 ? -1 : 0;
    else next[s] = next[s] === f ? 0 : f;
    setFrets(next);
    strumShape(next, 'D');
  };
  const onKey = (e: KeyboardEvent, s: number, f: number | 'm') => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      tap(s, f);
    }
  };
  return (
    <div class="card" id="namerCard" style="margin-bottom:24px">
      <h3>{t('chords.namer')}</h3>
      <p class="mu sm" style="margin-top:-4px">
        {t('chords.namerLead')}
      </p>
      <div class="namer">
        <svg id="nmSvg" viewBox="0 0 640 210" role="group" aria-label={t('chords.namerLabel')}>
          <rect x="0" y="6" width="640" height="200" rx="16" fill="var(--p2)" />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <rect
              key={`f${k}`}
              x={fx(k) - (k ? 1 : 4)}
              y="10"
              width={k ? 2 : 8}
              height="192"
              fill="currentColor"
              opacity={k ? 0.18 : 0.7}
            />
          ))}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <line
              key={`s${i}`}
              x1="40"
              x2="640"
              y1={sy(i)}
              y2={sy(i)}
              stroke="currentColor"
              stroke-width={2.6 - i * 0.35}
              opacity=".5"
            />
          ))}
          {frets.map((v, i) => (
            <g key={`str${i}`}>
              <g
                data-s={i}
                data-f="m"
                style="cursor:pointer"
                role="button"
                tabIndex={0}
                aria-label={`${STRING_NAMES[i]} string: ${v < 0 ? 'muted' : 'open'}`}
                onClick={() => tap(i, 'm')}
                onKeyDown={(e) => onKey(e, i, 'm')}
              >
                <rect x="0" y={sy(i) - 16} width="58" height="32" fill="transparent" />
                <text
                  x="28"
                  y={sy(i) + 6}
                  text-anchor="middle"
                  font-weight="800"
                  font-size="16"
                  fill={v < 0 ? '#dc2626' : 'currentColor'}
                >
                  {v < 0 ? '×' : v === 0 ? '○' : STRING_NAMES[i]}
                </text>
              </g>
              {[1, 2, 3, 4, 5].map((k) => (
                <rect
                  key={k}
                  data-s={i}
                  data-f={k}
                  x={fx(k - 1) + 2}
                  y={sy(i) - 16}
                  width="108"
                  height="32"
                  fill="transparent"
                  style="cursor:pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`${STRING_NAMES[i]} string fret ${k}`}
                  aria-pressed={v === k}
                  onClick={() => tap(i, k)}
                  onKeyDown={(e) => onKey(e, i, k)}
                />
              ))}
              {v > 0 && (
                <circle
                  cx={fx(v) - 56}
                  cy={sy(i)}
                  r="14"
                  fill="var(--a)"
                  stroke="var(--ol)"
                  stroke-width="3"
                  pointer-events="none"
                  class="dot"
                  style={{ transformOrigin: `${fx(v) - 56}px ${sy(i)}px` }}
                />
              )}
            </g>
          ))}
        </svg>
        <div class="nmres">
          <b id="nmName" aria-live="polite">
            {names && names.length ? names[0] : '?'}
          </b>
          <span class="mu sm" id="nmAlt">
            {names && names.length > 1
              ? t('chords.also', { list: names.slice(1, 3).join(', ') })
              : names && names.length
                ? ''
                : t('chords.notStandard')}
          </span>
          <div style="display:flex;gap:8px;justify-content:center;margin-top:12px">
            <button class="btn s p" id="nmPlay" onClick={() => strumShape(frets, 'D')}>
              {t('chords.hear')}
            </button>
            <button class="btn s" id="nmClear" onClick={() => setFrets([0, 0, 0, 0, 0, 0])}>
              {t('chords.clear')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
