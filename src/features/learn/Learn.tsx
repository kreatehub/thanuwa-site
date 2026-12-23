import { href } from '../../base';
import { LEVELS, PROBLEM_COUNT } from '../../content/levels';
import { findSong } from '../../data/library';
import { t, tx } from '../../i18n';
import { currentLevel, done, toggleLesson } from '../../state/progress';
import { learnLevel, openSong } from '../../state/ui';
import { ChordDiagram } from '../../ui/ChordDiagram';
import { Ring } from '../../ui/Ring';
import { Mascot } from '../../ui/Sym';
import { Band } from '../shell/Band';
import { Playable } from '../../ui/Playable';

const CHECK = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="3"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

/** Guitar words a complete beginner meets in the lessons, explained in plain language. */
const GLOSSARY = ['chord', 'strum', 'fret', 'tuning', 'tempo', 'capo', 'arpeggio', 'barre'] as const;

export function Learn() {
  const d = done.value;
  const sel = learnLevel.value ?? currentLevel().n;
  const lv = LEVELS[sel]!;
  const count = lv.lessons.filter((l) => d.has(l.id)).length;
  return (
    <section class="view on" id="v-learn">
      <Band colour="var(--mint)" title={t('learn.title')} scene="fretboard" lead={<p>{t('learn.lead')}</p>} />
      <div class="wrap">
        <div class="learn-help">
          <a class="card learn-chords" id="learnChords" href={href('/chords')}>
            <b>{t('learn.chordsLink')}</b>
            <span class="mu sm">{t('learn.chordsLinkLead')}</span>
          </a>
          <details class="card glossary" id="glossary">
            <summary>
              <b>{t('learn.glossary')}</b>
              <span class="mu sm">{t('learn.glossaryLead')}</span>
            </summary>
            <dl>
              {GLOSSARY.map((k) => (
                <div key={k}>
                  <dt>{tx(`glossary.${k}.term`)}</dt>
                  <dd>{tx(`glossary.${k}.text`)}</dd>
                </div>
              ))}
            </dl>
          </details>
        </div>
        <div class="lvtabs" id="lvTabs">
          {LEVELS.map((l) => {
            const c = l.lessons.filter((x) => d.has(x.id)).length;
            return (
              <button
                key={l.n}
                data-lv={l.n}
                class={l.n === sel ? 'on' : ''}
                aria-pressed={l.n === sel}
                onClick={() => (learnLevel.value = l.n)}
              >
                <span>
                  {c === l.lessons.length ? '✓ ' : ''}
                  {t('learn.tab', { n: l.n, title: tx(`levels.${l.n}.title`) })}
                  <small>{t('learn.tabDone', { done: c, total: l.lessons.length })}</small>
                </span>
              </button>
            );
          })}
        </div>
        <div class="lvhead" id="lvHead">
          <Ring p={count / lv.lessons.length} size={80} />
          <div>
            <div class="mu sm" style="font-weight:900">
              {t('learn.levelLabel', { n: lv.n })}
            </div>
            <h2 style="margin:0">{tx(`levels.${lv.n}.title`)}</h2>
          </div>
        </div>
        <div class="lessons" id="lessons">
          {lv.lessons.map((l) => {
            const isDone = d.has(l.id);
            const title = tx(`lessons.${l.id}.title`);
            const song = l.song ? findSong(l.song) : undefined;
            return (
              <div key={l.id} class={isDone ? 'les dn' : 'les'}>
                <button
                  class="chk"
                  data-id={l.id}
                  aria-label={t('learn.markDone', { title })}
                  aria-pressed={isDone}
                  onClick={() => toggleLesson(l.id)}
                >
                  {CHECK}
                </button>
                <div>
                  <h3>{title}</h3>
                  <div class="mu">{tx(`lessons.${l.id}.desc`)}</div>
                  <div class="goal">
                    <b>{t('learn.goal')}</b>
                    <span>{tx(`lessons.${l.id}.task`)}</span>
                  </div>
                  {l.chords && (
                    <div class="mini">
                      {l.chords.map((c) => (
                        <Playable key={c} chord={c}>
                          <ChordDiagram name={c} />
                        </Playable>
                      ))}
                    </div>
                  )}
                  {l.link && (
                    <a class="btn s" style="margin-top:10px" href={href(l.link)}>
                      {t('common.arrow', { label: tx(`lessons.${l.id}.linkLabel`) })}
                    </a>
                  )}
                  {song && (
                    <button
                      class="btn s"
                      style="margin-top:10px"
                      data-open={song.id}
                      onClick={() => openSong(song.slug)}
                    >
                      {t('learn.openSong')}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div class="card" style="margin:30px 0" id="stuck">
          <div style="display:flex;gap:12px;align-items:center">
            <Mascot style="width:70px;height:93px;flex:none" aria-hidden="true" />
            <h2 style="margin:0">{t('learn.stuck')}</h2>
          </div>
          <div class="acc" id="probs">
            {Array.from({ length: PROBLEM_COUNT }, (_, i) => (
              <details key={i}>
                <summary>{tx(`problems.${i}.q`)}</summary>
                <p class="mu" style="margin:8px 0 0">
                  {tx(`problems.${i}.a`)}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
