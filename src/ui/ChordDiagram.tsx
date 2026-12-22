import { t } from '../i18n';
import { shapeFor } from '../theory/shapes';
import { STRING_NAMES } from '../theory/notes';

/** Text description of a shape for screen readers, e.g. "string 6 fret 3, string 5 fret 2, …". */
export function describeShape(f: number[]): string {
  return f.map((x, i) => `${STRING_NAMES[i]} ${x < 0 ? 'muted' : x === 0 ? 'open' : `fret ${x}`}`).join(', ');
}

/** A chord box diagram, drawn the same way as the prototype's diagram(). */
export function ChordDiagram({ name, easy = false }: { name: string; easy?: boolean }) {
  const f = shapeFor(name, easy);
  if (!f)
    return (
      <svg viewBox="0 0 100 124">
        <text x="50" y="14" text-anchor="middle" font-weight="800" font-size="13" fill="currentColor">
          {name}
        </text>
        <text x="50" y="70" text-anchor="middle" font-size="10" fill="currentColor" opacity=".5">
          {t('chords.noShape')}
        </text>
      </svg>
    );
  const pos = f.filter((x) => x > 0);
  const max = pos.length ? Math.max(...pos) : 0;
  const min = pos.length ? Math.min(...pos) : 0;
  const base = max <= 4 ? 1 : min;
  const atMin = f.map((x, i) => (x === min ? i : -1)).filter((i) => i >= 0);
  const low = f.findIndex((x) => x >= 0);
  const barre = min > 0 && atMin.length >= 3 && f[low] === min;
  return (
    <svg viewBox="0 0 100 124" role="img" aria-label={`${t('chords.diagramLabel', { name })}: ${describeShape(f)}`}>
      <text x="50" y="13" text-anchor="middle" font-family="Lilita One,Nunito" font-size="14" fill="currentColor">
        {name}
      </text>
      {[0, 1, 2, 3, 4].map((k) => (
        <line
          key={`f${k}`}
          x1="15"
          x2="85"
          y1={32 + k * 20}
          y2={32 + k * 20}
          stroke="currentColor"
          stroke-width={k === 0 && base === 1 ? 4 : 1}
          opacity={k === 0 && base === 1 ? 0.9 : 0.25}
        />
      ))}
      {[0, 1, 2, 3, 4, 5].map((s) => (
        <line
          key={`s${s}`}
          y1="32"
          y2="112"
          x1={15 + s * 14}
          x2={15 + s * 14}
          stroke="currentColor"
          stroke-width={1.5 - s * 0.12}
          opacity=".45"
        />
      ))}
      {base > 1 && (
        <text x="1" y="46" font-size="9" fill="currentColor" opacity=".7">
          {base}fr
        </text>
      )}
      {barre && (
        <rect
          x={15 + atMin[0]! * 14 - 6}
          y={32 + (min - base + 0.5) * 20 - 6}
          width={(atMin[atMin.length - 1]! - atMin[0]!) * 14 + 12}
          height="12"
          rx="6"
          fill="var(--a)"
          stroke="var(--ol)"
          stroke-width="1.8"
        />
      )}
      {f.map((x, s) => {
        const cx = 15 + s * 14;
        if (x < 0)
          return (
            <text key={`m${s}`} x={cx} y="27" text-anchor="middle" font-size="10" fill="currentColor" opacity=".55">
              ×
            </text>
          );
        if (x === 0)
          return <circle key={`o${s}`} cx={cx} cy="23" r="3.6" fill="none" stroke="currentColor" opacity=".6" />;
        return (
          <circle
            key={`d${s}`}
            cx={cx}
            cy={32 + (x - base + 0.5) * 20}
            r="6.4"
            fill="var(--a)"
            stroke="var(--ol)"
            stroke-width="1.8"
          />
        );
      })}
    </svg>
  );
}
