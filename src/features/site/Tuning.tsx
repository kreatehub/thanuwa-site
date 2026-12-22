import { href } from '../../base';
import { LOCALES, locale, t, tx } from '../../i18n';
import { Mascot } from '../../ui/Sym';
import { Band } from '../shell/Band';

export const TUNING_STEPS = 8;
const STRINGS = [
  { n: 6, name: 'E', w: 5 },
  { n: 5, name: 'A', w: 4.2 },
  { n: 4, name: 'D', w: 3.4 },
  { n: 3, name: 'G', w: 2.6 },
  { n: 2, name: 'B', w: 1.9 },
  { n: 1, name: 'e', w: 1.3 },
];
const INK = '#1b1b1f';

/** The neck seen from above, as it sits on your lap: thickest string at the top, each going to its peg. */
function StringsDiagram() {
  const y = (i: number) => 52 + i * 26;
  return (
    <svg class="tg-art" viewBox="0 0 560 250" role="img" aria-label={t('pages.tuning.art.strings')}>
      <path
        d="M20 30 L150 40 L150 206 L20 216 Z"
        fill="#c98a4b"
        stroke={INK}
        stroke-width="4"
        stroke-linejoin="round"
      />
      <rect x="150" y="38" width="330" height="170" fill="#8a5a33" stroke={INK} stroke-width="4" />
      {[230, 300, 365, 420, 470].map((x) => (
        <line key={x} x1={x} y1="38" x2={x} y2="208" stroke="#d9d9d9" stroke-width="4" />
      ))}
      {STRINGS.map((s, i) => {
        const pegX = 40 + (i % 3) * 38;
        const pegY = i < 3 ? 14 : 232;
        return (
          <g key={s.n}>
            <path
              d={`M480 ${y(i)} L150 ${y(i)} L${pegX + 6} ${i < 3 ? 36 : 210}`}
              fill="none"
              stroke="#e8e3d3"
              stroke-width={s.w}
              stroke-linecap="round"
            />
            <circle cx={pegX + 6} cy={pegY} r="11" fill="#ffc93c" stroke={INK} stroke-width="3" />
            <text x={pegX + 6} y={pegY + 5} text-anchor="middle" font-size="13" font-weight="900" fill={INK}>
              {s.n}
            </text>
            <text x="496" y={y(i) + 7} font-size="20" font-weight="900" fill={INK}>
              {s.n} · {s.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** One peg with the two directions: tighten makes the note higher, loosen makes it lower. */
function PegDiagram() {
  return (
    <svg class="tg-art" viewBox="0 0 560 200" role="img" aria-label={t('pages.tuning.art.peg')}>
      <defs>
        <marker
          id="tgArrow"
          viewBox="0 0 10 10"
          refX="5"
          refY="5"
          markerWidth="16"
          markerHeight="16"
          markerUnits="userSpaceOnUse"
          orient="auto"
        >
          <path d="M0 0 L10 5 L0 10 z" fill={INK} />
        </marker>
      </defs>
      <rect x="230" y="70" width="100" height="60" rx="14" fill="#c98a4b" stroke={INK} stroke-width="4" />
      <circle cx="280" cy="100" r="30" fill="#ffc93c" stroke={INK} stroke-width="4" />
      <line x1="280" y1="100" x2="540" y2="100" stroke="#e8e3d3" stroke-width="4" />
      <path d="M248 52 A44 44 0 0 1 312 52" fill="none" stroke="#2fb67c" stroke-width="7" marker-end="url(#tgArrow)" />
      <path
        d="M312 148 A44 44 0 0 1 248 148"
        fill="none"
        stroke="#ff6b57"
        stroke-width="7"
        marker-end="url(#tgArrow)"
      />
      <foreignObject x="0" y="6" width="225" height="80">
        <div class="tg-lbl up">{t('pages.tuning.art.tighten')}</div>
      </foreignObject>
      <foreignObject x="0" y="118" width="225" height="80">
        <div class="tg-lbl down">{t('pages.tuning.art.loosen')}</div>
      </foreignObject>
    </svg>
  );
}

/** The tuner's needle: left is too low, the green middle is in tune, right is too high. */
function MeterDiagram() {
  return (
    <div class="tg-meter" role="img" aria-label={t('pages.tuning.art.meter')}>
      <span class="lo">◀ {t('pages.tuning.art.tooLow')}</span>
      <span class="ok">✓ {t('pages.tuning.art.inTune')}</span>
      <span class="hi">{t('pages.tuning.art.tooHigh')} ▶</span>
    </div>
  );
}

const ART: Record<number, () => preact.JSX.Element> = { 1: StringsDiagram, 2: PegDiagram, 5: MeterDiagram };

/** "How to tune your guitar": a narrated video, then the same steps written out with pictures. */
export function Tuning() {
  const video = (p: string) => href(`/videos/${p}`);
  return (
    <section class="view on info-page" id="v-tuning">
      <Band
        colour="var(--sky)"
        title={t('pages.tuning.title')}
        lead={<p>{t('pages.tuning.lead')}</p>}
        art={<Mascot class="art bob" aria-hidden="true" />}
      />
      <div class="wrap">
        <div class="card tg-video">
          <video
            id="tgVideo"
            controls
            playsInline
            preload="metadata"
            poster={video('tuning-guide.jpg')}
            aria-label={t('pages.tuning.videoLabel')}
          >
            <source src={video('tuning-guide.mp4')} type="video/mp4" />
            {LOCALES.map((l) => (
              <track
                key={`${l}-${locale.value}`}
                kind="subtitles"
                srclang={l}
                label={tx(`lang.${l}`)}
                src={video(`tuning-guide.${l}.vtt`)}
                default={l === locale.value}
              />
            ))}
          </video>
          <p class="sm mu">{t('pages.tuning.videoNote')}</p>
          <a class="btn p" id="tgOpenTuner" href={href('/practice#tTuner')}>
            {t('pages.tuning.openTuner')}
          </a>
        </div>
        <ol class="tg-steps">
          {Array.from({ length: TUNING_STEPS }, (_, i) => {
            const Art = ART[i];
            return (
              <li key={i} class="card" id={`tg-${i}`}>
                <span class="tg-n" aria-hidden="true">
                  {i + 1}
                </span>
                <h3>{tx(`pages.tuning.steps.${i}.title`)}</h3>
                <p>{tx(`pages.tuning.steps.${i}.text`)}</p>
                {Art && <Art />}
              </li>
            );
          })}
        </ol>
        <div class="card" id="tgNoMic">
          <h3>{t('pages.tuning.noMic.title')}</h3>
          <p>{t('pages.tuning.noMic.text')}</p>
        </div>
        <div class="card" id="tgSafety">
          <h3>{t('pages.tuning.safety.title')}</h3>
          <p>{t('pages.tuning.safety.text')}</p>
        </div>
      </div>
    </section>
  );
}
