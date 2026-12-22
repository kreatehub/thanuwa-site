import { useRef, useState } from 'preact/hooks';
import { HERO_CHORDS } from '../../content/practice';
import { arpShape, strumShape } from '../../audio/engine';
import { t } from '../../i18n';
import { shapeFor, type Shape } from '../../theory/shapes';
import { STRING_NAMES } from '../../theory/notes';
import { reducedMotion } from '../../ui/feedback';
import { describeShape } from '../../ui/ChordDiagram';

const fx = (k: number) => 60 + k * 120;
const sy = (i: number) => 34 + (5 - i) * 33;

/** The big guitar neck on the home page: tap a chord to see and hear it. */
export function Stage() {
  const [cur, setCur] = useState('G');
  const [arp, setArp] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const f = shapeFor(cur);
  const hint = HERO_CHORDS.find((h) => h.chord === cur)?.hint;

  const vibrate = (shape: Shape | null, arpeggio: boolean) => {
    if (reducedMotion() || !shape) return;
    for (let i = 0; i < 6; i++) {
      const s = svg.current?.querySelector(`#hs${i}`);
      if (s && shape[i]! >= 0) {
        s.classList.remove('vib');
        void (s as SVGGraphicsElement).getBBox();
        setTimeout(() => s.classList.add('vib'), i * (arpeggio ? 160 : 18));
      }
    }
  };
  const play = (chord: string, arpeggio: boolean) => {
    const shape = shapeFor(chord);
    if (arpeggio) arpShape(shape);
    else strumShape(shape, 'D');
    vibrate(shape, arpeggio);
  };

  return (
    <div class="stage" id="stage">
      <div class="top">
        <div>
          <b id="stName">{cur}</b> <span id="stHint">{hint ? t(`home.hint.${hint}`) : ''}</span>
        </div>
        <span>{t('home.stageTap')}</span>
        <button
          class="btn s"
          id="stArp"
          onClick={() => {
            setArp(!arp);
            play(cur, !arp);
          }}
        >
          {arp ? t('home.arpeggio') : t('home.strum')}
        </button>
      </div>
      <svg
        id="neckSvg"
        ref={svg}
        viewBox="0 0 800 230"
        role="img"
        aria-label={`${t('home.neckLabel')}: ${cur}${f ? `, ${describeShape(f)}` : ''}`}
      >
        <rect x="6" y="10" width="788" height="210" rx="18" fill="#7a4524" stroke="#000" stroke-width="5" />
        {[0, 1, 2, 3, 4, 5, 6].map((k) =>
          k ? (
            <rect key={k} x={fx(k) - 3} y="12" width="6" height="206" fill="#e9d7a6" stroke="#000" stroke-width="2" />
          ) : (
            <rect key={k} x={fx(0) - 9} y="10" width="16" height="210" fill="#fff4d6" stroke="#000" stroke-width="4" />
          ),
        )}
        {[3, 5].map((k) => (
          <circle key={`i${k}`} cx={fx(k) - 60} cy="117" r="9" fill="#fff4d6" stroke="#000" stroke-width="2.5" />
        ))}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line
            key={`s${i}`}
            class="str"
            id={`hs${i}`}
            x1={fx(0)}
            x2="794"
            y1={sy(i)}
            y2={sy(i)}
            stroke="#f4e3b5"
            stroke-width={4.4 - i * 0.55}
            stroke-linecap="round"
          />
        ))}
        {STRING_NAMES.map((n, i) => {
          const muted = !!f && f[i]! < 0;
          return (
            <g key={`n${i}`}>
              <circle cx="26" cy={sy(i)} r="13" fill={muted ? '#ff6b57' : '#fff4d6'} stroke="#000" stroke-width="2.5" />
              <text
                x="26"
                y={sy(i) + 5}
                text-anchor="middle"
                font-size="14"
                font-family="Lilita One,Nunito"
                fill="#1b1b1f"
              >
                {muted ? '×' : n}
              </text>
            </g>
          );
        })}
        {f?.map((x, i) =>
          x > 0 && x <= 6 ? (
            <g
              key={`${cur}${i}`}
              class="dot"
              style={{ transformOrigin: `${fx(x) - 60}px ${sy(i)}px`, animationDelay: `${i * 50}ms` }}
            >
              <circle cx={fx(x) - 60} cy={sy(i)} r="15" fill="var(--a)" stroke="#000" stroke-width="3.5" />
              <circle cx={fx(x) - 64} cy={sy(i) - 5} r="4" fill="#fff" opacity=".8" />
            </g>
          ) : null,
        )}
      </svg>
      <div class="pills" id="neckBtns">
        {HERO_CHORDS.map(({ chord }) => (
          <button
            key={chord}
            data-c={chord}
            class={chord === cur ? 'on' : ''}
            aria-pressed={chord === cur}
            onClick={() => {
              setCur(chord);
              play(chord, arp);
            }}
          >
            {chord}
          </button>
        ))}
      </div>
    </div>
  );
}
